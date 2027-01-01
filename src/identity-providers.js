import {createOngoingAwsAuth} from './aws-ongoing-auth.js';
import {startAwsConsole, validAwsRegion, verifyAwsAccessKey} from './aws-console-auth.js';
import {IdentityError} from './identity-errors.js';
import {createGithubCliAuth} from './github-cli-auth.js';
import {resolveRuntimeHome} from './runtime-home.js';
export {IdentityError} from './identity-errors.js';
const deviceGrant = 'urn:ietf:params:oauth:grant-type:device_code';
const awsPortals = [
  /^https:\/\/[a-z0-9-]{1,63}\.awsapps\.com\/start\/?$/,
  /^https:\/\/ssoins-[a-z0-9]{1,48}\.portal\.[a-z0-9-]{1,30}\.app\.aws\/?$/,
  /^https:\/\/ssoins-[a-z0-9]{1,48}\.[a-z0-9-]{1,30}\.portal\.amazonaws\.com\/?$/,
];
const domainName = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{0,62}$/;
export const providers = ['github', 'aws', 'godaddy'];


function requireInput(condition, message) {
  if (!condition) throw new IdentityError('invalid_input', message);
}

function verified(condition) {
  if (!condition) throw new IdentityError('verification_failed', 'The provider could not verify the selected identity.', 422);
}

function providerExpiry(seconds, clock) {
  verified(Number.isSafeInteger(seconds) && seconds > 0 && seconds <= 31_536_000);
  return clock() + seconds * 1000;
}

function retryInterval(seconds = 5) {
  verified(Number.isSafeInteger(seconds) && seconds > 0 && seconds <= 120);
  return seconds * 1000;
}

function bearer(token) {
  return {Authorization: `Bearer ${token}`};
}

function tokenString(value) {
  return typeof value === 'string' && /^[!-~]{1,8192}$/.test(value);
}

export function createIdentityProviders({fetch: request = fetch, clock = Date.now, githubClientId = process.env.NED_GITHUB_APP_CLIENT_ID,home,env=process.env,githubCliFactory=createGithubCliAuth} = {}) {
  const awsOngoing = createOngoingAwsAuth({env,clock});
  let githubCli;
  const cli=()=>githubCli??=githubCliFactory({home:resolveRuntimeHome({home,env}),env,clock});
  async function json(url, {headers, body, form, signal} = {}) {
    const response = await request(url, {
      method: body || form ? 'POST' : 'GET',
      headers: {Accept: 'application/json', ...(body && {'Content-Type': 'application/json'}), ...headers},
      body: body ? JSON.stringify(body) : form ? new URLSearchParams(form) : undefined,
      redirect: 'error',
      signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(4000)]) : AbortSignal.timeout(4000),
    });
    const data = await response.json();
    return {ok: response.ok, data};
  }

  function device(input, allowed, limit) {
    const {url, userCode, deviceCode, interval, expiresIn} = input;
    verified(allowed(url) && typeof userCode === 'string' && /^[A-Za-z0-9 -]{4,24}$/.test(userCode) && tokenString(deviceCode));
    return {
      url, userCode, deviceCode, interval: retryInterval(interval),
      expiresAt: Math.min(limit, providerExpiry(expiresIn, clock)),
    };
  }

  function wait(data) {
    const error = data.error;
    if (error === 'authorization_pending') return 'pending';
    if (error === 'slow_down') return 'slow';
    if (error === 'access_denied') throw new IdentityError('denied', 'Authorization was declined.', 422);
    if (error === 'expired_token') throw new IdentityError('expired', 'The sign-in code expired. Start again.', 410);
    return null;
  }

  async function githubStart(input, limit, context={}) {
    requireInput(input.login === undefined || (typeof input.login === 'string' && /^[a-z0-9](?:[a-z0-9-]{0,38})$/i.test(input.login)), 'Enter a valid GitHub username.');
    requireInput(input.workflow===undefined || (input.workflow==='request' && !githubClientId), 'Workflow access needs GitHub CLI sign-in.');
    if(!githubClientId)return cli().start(input,limit,context.requestId);
    if (!githubClientId || !/^[a-zA-Z0-9_]{4,100}$/.test(githubClientId))
      throw new IdentityError('not_configured', 'Configure a device-enabled GitHub App client ID on this NED instance.', 503);
    const {ok, data} = await json('https://github.com/login/device/code', {form: {client_id: githubClientId}});
    verified(ok);
    return {
      ...device({url: data.verification_uri, userCode: data.user_code, deviceCode: data.device_code,
        interval: data.interval, expiresIn: data.expires_in}, url => url === 'https://github.com/login/device', limit),
      login: input.login,
    };
  }

  async function githubPoll(state) {
    if(state.method==='gh-cli')return cli().poll(state);
    const {ok, data} = await json('https://github.com/login/oauth/access_token', {
      form: {client_id: githubClientId, device_code: state.deviceCode, grant_type: deviceGrant},
    });
    const pending = wait(data);
    if (pending) return pending;
    verified(ok && tokenString(data.access_token) && Number.isSafeInteger(data.expires_in));
    const user = await json('https://api.github.com/user', {headers: bearer(data.access_token)});
    verified(user.ok && typeof user.data.login === 'string' && /^[a-z0-9](?:[a-z0-9-]{0,38})$/i.test(user.data.login)
      && (state.login === undefined || user.data.login.toLowerCase() === state.login.toLowerCase())
      && Number.isSafeInteger(user.data.id) && user.data.id > 0);
    return {
      identity: {login: user.data.login, id: user.data.id},
      expiresAt: providerExpiry(data.expires_in, clock),
      token: data.access_token,
    };
  }

  function awsHosts(region) {
    return {oidc: `https://oidc.${region}.amazonaws.com`, portal: `https://portal.sso.${region}.amazonaws.com`};
  }

  async function awsStart(input, limit, {signal} = {}) {
    if (input.mode === 'access_key') return verifyAwsAccessKey({...input, env, signal});
    if (['console','ongoing','renew'].includes(input.mode)) return startAwsConsole({region:input.region || 'us-east-1', env, signal, clock, expiresAt:limit,renewable:input.mode!=='console'});
    const {account, role} = input;
    const startUrl = input.startUrl?.trim().replace(/[#?].*$/, '');
    const region = input.region?.trim() || startUrl?.match(/\.portal\.([a-z0-9-]+)\.app\.aws\/?$|\.([a-z0-9-]+)\.portal\.amazonaws\.com\/?$/)?.slice(1).find(Boolean);
    requireInput(validAwsRegion(region), 'Enter the commercial AWS Identity Center region.');
    requireInput(typeof startUrl === 'string' && awsPortals.some(pattern => pattern.test(startUrl)),
      'Enter the official AWS IAM Identity Center access portal URL.');
    requireInput((account === undefined && role === undefined) || typeof account === 'string' && /^\d{12}$/.test(account)
      && typeof role === 'string' && /^[A-Za-z0-9_+=,.@-]{1,64}$/.test(role), 'Enter the assigned AWS account ID and role name.');
    const {oidc} = awsHosts(region);
    const registration = await json(oidc + '/client/register', {body: {
      clientName: 'NED', clientType: 'public', scopes: ['sso:account:access'], grantTypes: [deviceGrant],
    }});
    const {clientId, clientSecret} = registration.data;
    verified(registration.ok && tokenString(clientId) && tokenString(clientSecret));
    const {ok, data} = await json(oidc + '/device_authorization', {body: {clientId, clientSecret, startUrl}});
    verified(ok);
    const allowed = url => typeof url === 'string' && [
      `https://device.sso.${region}.amazonaws.com`, `https://device.sso.${region}.api.aws`, startUrl.replace(/\/$/, ''),
    ].includes(url.replace(/\/$/, ''));
    const state = device({url: data.verificationUri, userCode: data.userCode, deviceCode: data.deviceCode,
      interval: data.interval, expiresIn: data.expiresIn}, allowed, limit);
    if (typeof data.verificationUriComplete === 'string' && data.verificationUriComplete.length < 4096) {
      try {
        const complete = new URL(data.verificationUriComplete);
        const base = new URL(state.url);
        if (complete.origin === base.origin && !complete.username && !complete.password
          && complete.pathname.replace(/\/$/, '') === base.pathname.replace(/\/$/, '')) state.url = complete.href;
      } catch { /* The base URL and visible code remain usable. */ }
    }
    return {
      ...state,
      clientId, clientSecret, region, account, role, startUrl,
    };
  }

  async function awsCredentials(connection) {
    const {method, credentials, token, identity: {account, role, region}} = connection;
    if (method === 'assume_role') return awsOngoing.credentials(connection);
    if (method === 'console' || method === 'access_key') return {...credentials, AWS_REGION:region, AWS_DEFAULT_REGION:region};
    const url = awsHosts(region).portal + '/federation/credentials?' + new URLSearchParams({account_id: account, role_name: role});
    const {ok, data} = await json(url, {headers: {'x-amz-sso_bearer_token': token}});
    const c = data.roleCredentials;
    verified(ok && c && [c.accessKeyId, c.secretAccessKey, c.sessionToken].every(tokenString)
      && Number.isSafeInteger(c.expiration) && c.expiration > clock());
    return {AWS_ACCESS_KEY_ID: c.accessKeyId, AWS_SECRET_ACCESS_KEY: c.secretAccessKey,
      AWS_SESSION_TOKEN: c.sessionToken, AWS_REGION: region, AWS_DEFAULT_REGION: region};
  }

  async function awsPoll(state) {
    const {clientId, clientSecret, deviceCode, region, account, role} = state;
    const {ok, data} = await json(awsHosts(region).oidc + '/token', {body: {clientId, clientSecret, deviceCode, grantType: deviceGrant}});
    const pending = wait(data);
    if (pending) return pending;
    verified(ok && tokenString(data.accessToken));
    if (account === undefined) {
      const grant = {token: data.accessToken, expiresAt: providerExpiry(data.expiresIn, clock), region, startUrl: state.startUrl};
      const deadline = AbortSignal.timeout(9000);
      const accounts = await awsAssignments(grant, '/assignment/accounts', 'accountList', {}, deadline);
      const choices = [];
      for (const {accountId, accountName} of accounts) {
        verified(typeof accountId === 'string' && /^\d{12}$/.test(accountId));
        const roles = await awsAssignments(grant, '/assignment/roles', 'roleList', {account_id: accountId}, deadline);
        for (const {roleName} of roles) {
          verified(typeof roleName === 'string' && /^[A-Za-z0-9_+=,.@-]{1,64}$/.test(roleName));
          verified(choices.length < 100);
          choices.push({account: accountId, label: typeof accountName === 'string' ? accountName.slice(0, 120) : accountId, role: roleName});
        }
      }
      if (!choices.length) throw new IdentityError('no_assignments', 'AWS did not assign any accounts and roles to this sign-in.', 422);
      if (choices.length === 1) return awsSelect(grant, choices[0]);
      return {grant, choices};
    }
    const connection = {identity: {account, role, region}, expiresAt: providerExpiry(data.expiresIn, clock), token: data.accessToken};
    await awsCredentials(connection);
    return connection;
  }

  async function awsAssignments(grant, path, field, params, signal) {
    const assignments = [];
    let next;
    do {
      const query = new URLSearchParams({...params, ...(next && {next_token: next})});
      const result = await json(awsHosts(grant.region).portal + path + '?' + query, {headers: {'x-amz-sso_bearer_token': grant.token}, signal});
      verified(result.ok && Array.isArray(result.data[field]));
      assignments.push(...result.data[field]);
      verified(assignments.length <= 100);
      next = result.data.nextToken;
      verified(next === undefined || tokenString(next) && result.data[field].length > 0);
    } while (next);
    return assignments;
  }

  async function awsSelect(grant, {account, role}) {
    const {region, startUrl, ...access} = grant;
    const connection = {...access, identity: {account, role, region}, awsPortal: {startUrl, region}};
    await awsCredentials(connection);
    return connection;
  }

  async function domain(connection) {
    const {identity: {domain}, token} = connection;
    const result = await json(`https://api.godaddy.com/v3/domains/domain-names/${encodeURIComponent(domain)}`, {headers: bearer(token)});
    verified(result.ok && typeof result.data.domain === 'string' && result.data.domain.toLowerCase() === domain);
    return {domain};
  }

  async function godaddy(input) {
    const name = typeof input.domain === 'string' ? input.domain.trim().toLowerCase() : '';
    requireInput(domainName.test(name) && tokenString(input.token), 'Enter the managed domain and a scoped GoDaddy personal access token.');
    const connection = {identity: {domain: name}, token: input.token, expiresAt: null};
    await domain(connection);
    return connection;
  }

  return {start: {github: githubStart, aws: awsStart, godaddy}, poll: {github: githubPoll, aws: awsPoll}, awsCredentials, awsOngoing, awsSelect, domain,cancel:(provider,id)=>{if(provider==='github')githubCli?.cancel(id);},isBusy:()=>githubCli?.isBusy()===true,initialize:()=>!githubClientId?cli().initialize():Promise.resolve(),close:()=>githubCli?.close()};
}
