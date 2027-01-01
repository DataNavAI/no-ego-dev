import {spawn, spawnSync} from 'node:child_process';
import {mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync} from 'node:fs';
import {mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {IdentityError} from './identity-errors.js';

const unavailable = () => new IdentityError('aws_console_unavailable', 'AWS Console sign-in could not complete. Start a new AWS Console sign-in.', 503);
const regionPattern = /^(?!us-(?:gov|iso)|cn-)[a-z]{2}(?:-[a-z]+)+-[1-9][0-9]?$/;
export const validAwsRegion = region => typeof region === 'string' && regionPattern.test(region);

export function awsCli(args, env, {launch, signal, input, onOutput, timeout}) {
  return new Promise((resolve, reject) => {
    if (signal.aborted) return reject(unavailable());
    const child = launch('aws', args, {cwd:env.HOME,env, stdio:['pipe','pipe','pipe']});
    let output = '';
    let stderr = '';
    let failed = false;
    const stop = () => {failed = true; child.kill('SIGKILL');};
    const timer = setTimeout(stop, timeout).unref();
    signal.addEventListener('abort', stop, {once:true});
    child.stdin.on('error', () => {});
    child.stdout.setEncoding('utf8').on('data', chunk => {
      output += chunk;
      if (output.length > 32768) stop();
      else onOutput?.(output, stderr);
    });
    child.stderr.setEncoding('utf8').on('data', chunk => {
      stderr += chunk;
      if (stderr.length > 32768) stop();
      else onOutput?.(output, stderr);
    });
    child.once('error', () => {failed = true;});
    child.once('close', code => {
      clearTimeout(timer);
      signal.removeEventListener('abort', stop);
      if (code === 0 && !failed) resolve(output);
      else {
        const error = unavailable();
        if (!failed) error.awsCode = stderr.match(/(?:^|\n)(?:aws: \[ERROR\]: )?An error occurred \(([A-Za-z0-9]+)\) when calling /)?.[1];
        reject(error);
      }
    });
    if (input) input.then(code => {
      if (!failed) child.stdin.end(code + '\n');
    });
    else child.stdin.end();
  });
}

function challenge(output, region) {
  const hosts = new Set(['signin.aws.amazon.com', `signin.${region}.amazonaws.com`,
    `${region}.signin.aws.amazon.com`, `${region}.signin.aws`]);
  for (const value of output.match(/https:\/\/[^\s]+/g) || []) {
    try {
      const url = new URL(value);
      if (hosts.has(url.hostname)
        && !url.username && !url.password && !url.port && !url.hash
        && /(^|\/)authorize$/.test(url.pathname) && url.search) return url.href;
    } catch { /* Ignore non-URL CLI output. */ }
  }
}

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((accept, refuse) => {resolve = accept; reject = refuse;});
  return {promise, resolve, reject};
}

export function awsEnvironment(home, region, env) {
  return {
    PATH:env?.PATH || process.env.PATH, LANG:'C.UTF-8', PYTHONUNBUFFERED:'1', HOME:home, USERPROFILE:home,
    XDG_CONFIG_HOME:home, AWS_CONFIG_FILE:join(home,'config'), AWS_SHARED_CREDENTIALS_FILE:join(home,'credentials'),
    AWS_LOGIN_CACHE_DIRECTORY:join(home,'login'), AWS_EC2_METADATA_DISABLED:'true',
    AWS_PAGER:'', AWS_CLI_AUTO_PROMPT:'off', AWS_REGION:region, AWS_DEFAULT_REGION:region,
  };
}

export async function verifyAwsAccessKey({accessKeyId, secretAccessKey, region = 'us-east-1', env, signal, launch = spawn}) {
  if (!/^AKIA[A-Z0-9]{16}$/.test(accessKeyId) || !/^[A-Za-z0-9/+=]{40}$/.test(secretAccessKey)
    || !validAwsRegion(region)) {
    throw new IdentityError('invalid_input', 'Enter an IAM user access key ID and secret access key.');
  }
  const home = await mkdtemp(join(tmpdir(), 'ned-aws-key-'));
  const credentials = {AWS_ACCESS_KEY_ID:accessKeyId, AWS_SECRET_ACCESS_KEY:secretAccessKey};
  try {
    const output = await awsCli(['sts','get-caller-identity','--output','json'],
      {...awsEnvironment(home, region, env), ...credentials}, {launch, signal, timeout:30000});
    const {Account, Arn} = JSON.parse(output);
    if (typeof Account !== 'string' || !/^\d{12}$/.test(Account) || typeof Arn !== 'string'
      || !Arn.startsWith(`arn:aws:iam::${Account}:user/`) || !/^[!-~]{1,2048}$/.test(Arn)) throw new Error();
    return {method:'access_key', identity:{account:Account, role:Arn.split('/').at(-1), region}, expiresAt:null, credentials};
  } catch {
    throw new IdentityError('invalid_input', 'Could not verify this IAM user key. Check that it is active and belongs to a dedicated IAM user.');
  } finally {
    await rm(home, {recursive:true, force:true});
  }
}

export async function startAwsConsole({region, launch = spawn, signal, env, clock = Date.now, expiresAt, renewable = false}) {
  if (!validAwsRegion(region)) throw new IdentityError('invalid_input', 'Enter a commercial AWS region, such as us-east-1.');
  const home = await mkdtemp(join(tmpdir(), 'ned-aws-login-'));
  const cliEnv = awsEnvironment(home, region, env);
  const {promise:url, resolve:ready, reject:failed} = deferred();
  const {promise:input, resolve:submit} = deferred();
  const options = {launch, signal, timeout:30000};
  const startup = new AbortController();
  const startTimer = setTimeout(() => startup.abort(), 10000).unref();
  const completed = (async () => {
    let failure = new IdentityError('aws_console_exchange_failed',
      'AWS Console sign-in did not complete after you entered the code. Start a new sign-in and use its new code.', 503);
    try {
      await awsCli(['login','--remote','--region',region], cliEnv, {
        ...options, signal:AbortSignal.any([signal,startup.signal]), timeout:600000, input,
        onOutput(stdout, stderr) {
          // Wait for a complete URL line before handing it to the browser.
          if (!/Enter the authorization code[^:\n]*:/i.test(stdout+'\n'+stderr)) return;
          const value = challenge(stdout.split('\n').slice(0,-1).join('\n'), region)
            || challenge(stderr.split('\n').slice(0,-1).join('\n'), region);
          if (value) { clearTimeout(startTimer); ready(value); }
        },
      });
      failure = new IdentityError('aws_console_credentials_unavailable',
        'AWS sign-in completed, but NED could not retrieve usable temporary credentials. Start a new AWS Console sign-in.', 503);
      const credentials = JSON.parse(await awsCli(['configure','export-credentials','--format','process'], cliEnv, options));
      const {AccessKeyId, SecretAccessKey, SessionToken, Expiration} = credentials;
      const credentialExpiry = Date.parse(Expiration);
      if (credentials.Version !== 1 || ![AccessKeyId,SecretAccessKey,SessionToken].every(value => typeof value === 'string' && /^[!-~]{1,8192}$/.test(value))
        || !Number.isFinite(credentialExpiry) || credentialExpiry <= clock()) throw failure;
      const auth = {AWS_ACCESS_KEY_ID:AccessKeyId, AWS_SECRET_ACCESS_KEY:SecretAccessKey, AWS_SESSION_TOKEN:SessionToken,
        AWS_REGION:region, AWS_DEFAULT_REGION:region};
      failure = new IdentityError('aws_console_identity_unverified',
        'NED received temporary AWS credentials but could not verify the account and role. Start a new AWS Console sign-in.', 503);
      const {Account, Arn, UserId} = JSON.parse(await awsCli(['sts','get-caller-identity','--output','json'], {...cliEnv,...auth}, options));
      if (typeof Account !== 'string' || !/^\d{12}$/.test(Account) || typeof Arn !== 'string'
        || !/^[!-~]{1,2048}$/.test(Arn) || !Arn.startsWith('arn:aws:') || Arn.split(':')[4] !== Account) throw failure;
      if (Arn.endsWith(':root')) {
        failure = new IdentityError('aws_console_root_identity',
          'NED cannot connect an AWS root account. Start a new sign-in and choose an IAM user or assumed role.', 403);
        throw failure;
      }
      const identity = {account:Account, role:Arn.split('/')[1] || Arn.split(':').at(-1), region};
      if (!renewable) return {method:'console',identity,expiresAt:credentialExpiry,credentials:auth};
      failure = new IdentityError('aws_console_refresh_unavailable', 'AWS did not return renewable sign-in credentials. Start a new AWS sign-in.', 422);
      const login = readLoginState(cliEnv);
      const principal = principalArn(Arn);
      const expiresAt = await sessionDeadline(login,identity,auth,cliEnv,options);
      return {method:'console_login',identity,principal,principalId:UserId?.split(':')[0],login,expiresAt};
    } catch {
      failed(unavailable());
      throw failure;
    } finally {
      clearTimeout(startTimer);
      await rm(home, {recursive:true, force:true});
    }
  })();
  void completed.catch(() => {});
  return {method:'console',url:await url,expiresAt,interval:0,complete(code) {submit(code); return completed;}};
}

function principalArn(arn) {
  return arn.startsWith('arn:aws:sts:') && arn.includes(':assumed-role/') ? arn.slice(0,arn.lastIndexOf('/')) : arn;
}

function readLoginState(env) {
  const entries = readdirSync(env.AWS_LOGIN_CACHE_DIRECTORY);
  if (entries.length !== 1 || !/^[a-z0-9_-]{16,128}\.json$/i.test(entries[0])) throw unavailable();
  const name = entries[0];
  const path = join(env.AWS_LOGIN_CACHE_DIRECTORY,name);
  const file = statSync(path);
  if (!file.isFile() || file.size > 45000) throw unavailable();
  const cache = JSON.parse(readFileSync(path,'utf8'));
  const config = readFileSync(env.AWS_CONFIG_FILE,'utf8');
  if (!cache.refreshToken || !cache.dpopKey || !/^\[default\]\s+login_session\s*=/m.test(config) && !/^login_session\s*=/m.test(config)
    || config.length > 4096) throw unavailable();
  return {name,cache,config};
}

async function sessionDeadline(login, identity, auth, env, options) {
  try {
    const input = join(env.HOME,'introspection.json');
    writeFileSync(input,JSON.stringify({token:login.cache.refreshToken,tokenTypeHint:'refresh_token'}),{mode:0o600});
    const metadata = JSON.parse(await awsCli(['signin','introspect-oauth2-token-with-iam',
      '--cli-input-json',`file://${input}`,'--output','json'],{...env,...auth},{...options,timeout:3000}));
    const arn = metadata.signinSession ?? metadata.signin_session;
    if (metadata.active!==true || typeof arn !== 'string'
      || !arn.startsWith(`arn:aws:signin:${identity.region}:${identity.account}:session/`)
      || !/^[\w-]+$/.test(arn.split('/').at(-1))) return null;
    const result = JSON.parse(await awsCli(['signin','get-session','--session-arn',arn,'--output','json'],
      {...env,...auth},{...options,timeout:3000}));
    const expiry = typeof result.expiresAt === 'number' ? result.expiresAt * 1000 : Date.parse(result.expiresAt);
    if (result.sessionArn === arn && Number.isSafeInteger(expiry) && expiry > 0) return expiry;
  } catch { /* AWS session metadata is optional and may require additional IAM permission. */ }
  return null;
}

// Hold the vault transaction until the AWS CLI's rotated cache is saved. Concurrent
// CLI processes must never exchange the same rotating refresh token independently.
export function renewAwsLogin(connection, {env,clock = Date.now,run = spawnSync} = {}) {
  const home = mkdtempSync(join(tmpdir(),'ned-aws-refresh-'));
  const cliEnv = awsEnvironment(home,connection.identity.region,env);
  try {
    const {name,cache,config} = connection.login;
    mkdirSync(cliEnv.AWS_LOGIN_CACHE_DIRECTORY,{mode:0o700});
    writeFileSync(cliEnv.AWS_CONFIG_FILE,config,{mode:0o600});
    writeFileSync(join(cliEnv.AWS_LOGIN_CACHE_DIRECTORY,name),JSON.stringify(cache),{mode:0o600});
    const call = (args, auth = {}) => run('aws',args,{cwd:home,env:{...cliEnv,...auth},encoding:'utf8',timeout:15000,maxBuffer:65536});
    const result = call(['configure','export-credentials','--format','process']);
    if (result.status !== 0) {
      const expired = /refresh token (?:has )?expired|session (?:has )?expired|login session.*(?:expired|invalid)|REAUTH_REQUIRED|REFRESH_TOKEN_(?:EXPIRED|INVALID)|reauthenticate (?:with your new password )?using ['"]?aws login/i.test(result.stderr || '');
      return expired ? {connection:{...connection,login:undefined,expiresAt:clock()},error:'expired'} : {error:'unavailable'};
    }
    const {Version,AccessKeyId,SecretAccessKey,SessionToken,Expiration} = JSON.parse(result.stdout);
    if (Version !== 1 || ![AccessKeyId,SecretAccessKey,SessionToken].every(value=>typeof value === 'string' && /^[!-~]{1,8192}$/.test(value))
      || !(Date.parse(Expiration) > clock())) return {error:'unavailable'};
    const credentials = {AWS_ACCESS_KEY_ID:AccessKeyId,AWS_SECRET_ACCESS_KEY:SecretAccessKey,AWS_SESSION_TOKEN:SessionToken,
      AWS_REGION:connection.identity.region,AWS_DEFAULT_REGION:connection.identity.region};
    const refreshed = {...connection,login:readLoginState(cliEnv)};
    const identity = call(['sts','get-caller-identity','--output','json'], credentials);
    if (identity.status !== 0) return {connection:refreshed,error:'unavailable'};
    let caller;
    try {caller=JSON.parse(identity.stdout);}
    catch {return {connection:refreshed,error:'unavailable'};}
    const {Account,Arn,UserId} = caller;
    if (Account !== connection.identity.account || typeof Arn !== 'string' || principalArn(Arn) !== connection.principal
      || (connection.principalId && UserId?.split(':')[0] !== connection.principalId))
      return {connection:{...connection,login:undefined,expiresAt:clock()},error:'changed'};
    return {connection:refreshed,credentials};
  } finally {
    rmSync(home,{recursive:true,force:true});
  }
}
