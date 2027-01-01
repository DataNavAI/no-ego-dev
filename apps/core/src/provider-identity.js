import {checkReleaseAccess} from '../../../src/release-access.js';
import {randomUUID} from 'node:crypto';
import {createIdentityProviders, IdentityError, providers} from '../../../src/identity-providers.js';
import {createIdentityStore, identityStatus} from '../../../src/identity-store.js';
import {SecretError} from '../../../src/secrets.js';

const tenMinutes = 600_000;

async function body(req, required, optional = []) {
  if (!/^application\/json(?:;|$)/i.test(req.headers['content-type'] || ''))
    throw new IdentityError('invalid_body', 'Use a JSON request.', 415);
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 12_288) throw new IdentityError('too_large', 'The identity request is too large.', 413);
    chunks.push(chunk);
  }
  try {
    const data = JSON.parse(new TextDecoder('utf-8', {fatal: true}).decode(Buffer.concat(chunks)));
    if (!data || typeof data !== 'object' || Array.isArray(data)
      || !required.every(key => Object.hasOwn(data, key))
      || !Object.entries(data).every(([key, value]) =>
        (required.includes(key) || optional.includes(key)) && typeof value === 'string')) throw new Error();
    return data;
  } catch {
    throw new IdentityError('invalid_body', 'The identity request was invalid.');
  }
}

const fields = {
  github: [],
  aws: [],
  godaddy: ['domain', 'token'],
};

export function createIdentityHandler({home, env, enabled, allowedProviders = providers, awsChatShortcut = false, fetch, clock = Date.now, githubClientId,githubCliFactory} = {}) {
  const pending = new Map();
  let awsProvisioning = false;
  function end(provider) {
    clearTimeout(pending.get(provider)?.timer);
    const current=pending.get(provider);pending.delete(provider);
    current?.controller.abort();
    if(current)adapters.cancel?.(provider,current.id);
  }
  const adapters = createIdentityProviders({fetch, clock, githubClientId,home,env,githubCliFactory});

  if(enabled&&allowedProviders.includes('github'))void adapters.initialize?.().catch(()=>{});

  function details(provider, store) {
    const attempt = pending.get(provider);
    if (attempt && attempt.expiresAt <= clock()) end(provider);
    const active = pending.get(provider);
    const device = active?.device;
    const record = store.get(provider);
    return {
      provider,
      ...identityStatus(record, clock),
      ...(provider==='github' && !githubClientId && record ? {workflowOption:true}:{}),
      connectionId: record?.id ?? null,
      ...(provider === 'aws' && adapters.awsOngoing.available ? {ongoingAvailable:true} : {}),
      ...(record?.method === 'assume_role' ? {ongoing:true} : {}),
      ...(provider === 'aws' && record?.awsPortal ? {portal: record.awsPortal} : {}),
      request: active ? {
        id: active.id,
        state: active.candidate ? 'confirm' : active.assignments ? 'choose' : device?.method === 'console' ? 'console_code' : device ? 'sign_in' : 'requested',
        ...(active.assignments ? {choices: active.assignments.choices} : {}),
        ...(active.autoSave ? {autoPoll: true} : {}),
        expiresAt: active.expiresAt,
        ...(device && !active.candidate && !active.assignments ? {url: device.url, code: device.userCode} : {}),
        ...(active.candidate ? {identity: active.candidate.identity, ...(active.candidate.ongoing && {ongoing:active.candidate.ongoing})} : {}),
      } : null,
    };
  }

  function queueRequest(provider,store) {
    const attempt = {id: randomUUID(), expiresAt: clock() + tenMinutes, previous: store.get(provider), controller: new AbortController()};
    attempt.timer = setTimeout(() => {
      if (pending.get(provider) === attempt) end(provider);
    }, tenMinutes).unref();
    pending.set(provider, attempt);
  }

  function checkActive(provider, attempt) {
    if (pending.get(provider) !== attempt || attempt.expiresAt <= clock()) {
      throw new IdentityError('restart_required', 'The request ended. Start a new connection.', 409);
    }
  }

  function saveConnection(provider, store, attempt, candidate = attempt.candidate) {
    checkActive(provider, attempt);
    try {store.save(provider, {...candidate, id: randomUUID()}, attempt.previous);}
    finally {end(provider);}
  }

  async function progress(provider, attempt, operation) {
    if (attempt.busy) return;
    attempt.busy = true;
    try {
      await operation();
      checkActive(provider, attempt);
    } catch (error) {
      if (pending.get(provider) === attempt && error.code !== 'invalid_input') end(provider);
      throw error;
    } finally {
      attempt.busy = false;
    }
  }

  const handle = async (req, send, origin) => {
    const fail = (status, code, message) => send(status, {error: {code, message}});
    if (!enabled) return fail(403, 'identity_disabled', 'Provider connections require private native NEDCOM.');
    if (req.headers['x-ned-identity'] !== '1' || req.headers['sec-fetch-site'] === 'cross-site'
      || (req.method !== 'GET' && req.headers.origin !== origin))
      return fail(403, 'forbidden', 'Access forbidden.');
    const list = req.method === 'GET' && req.url === '/api/identity';
    const match = /^\/api\/identity\/(github|aws|godaddy)\/(check|request|start|poll|select|complete|confirm|cancel|disconnect)$/.exec(req.url);
    if (!list && !(match && req.method === 'POST')) return fail(404, 'not_found', 'Identity action is unavailable.');
    const [, provider, action] = match || [];
    if (['select','complete'].includes(action) && provider !== 'aws') return fail(404, 'not_found', 'Identity action is unavailable.');
    if (!list && !allowedProviders.includes(provider)) return fail(403, 'identity_disabled', 'This provider is unavailable in this NED instance.');
    if (!['start','select','complete'].includes(action) && (req.headers['transfer-encoding'] || Number(req.headers['content-length'] || 0) > 0))
      return fail(400, 'invalid_body', 'This action does not accept a body.');

    try {
      const store = createIdentityStore(home, env);
      if (list) return send(200, {connections: allowedProviders.map(name => details(name, store)), ...(awsChatShortcut && {awsChatShortcut: true,githubChatShortcut:allowedProviders.includes('github')})});
      details(provider, store);
      const current = pending.get(provider);
      const observedId = req.headers['x-ned-identity-id'];
      if (action==='check') {
        const record=store.get(provider);
        if (!record || observedId!==record.id || !['github','aws'].includes(provider) || identityStatus(record,clock).status!=='connected')
          return fail(409,'changed','Refresh this connection first.');
        const access=await checkReleaseAccess(provider,record,{adapters,env,request:fetch});
        if(store.get(provider)?.id!==observedId)return fail(409,'changed','Refresh this connection first.');
        // A permission check may offer review, never start or replace a sign-in.
        if(access==='missing' && !current && !pending.has(provider))queueRequest(provider,store);
        return send(200,{provider,access});
      }
      if (!['request', 'disconnect'].includes(action) && (!current || observedId !== current.id)) {
        throw new IdentityError('restart_required', 'This connection request changed. Refresh Settings.', 409);
      }
      if (action === 'request' && !current) {
        queueRequest(provider,store);
      } else if (action === 'disconnect') {
        if (provider === 'aws' && awsProvisioning) throw new IdentityError('aws_setup_in_progress', 'AWS setup is in progress. Wait for it to finish.', 409);
        const record = store.get(provider);
        if (!record || observedId !== record.id)
          throw new IdentityError('changed', 'The saved connection changed. Refresh Settings.', 409);
        store.remove(provider, record);
        end(provider);
      } else if (action === 'cancel') {
        if (provider === 'aws' && awsProvisioning) throw new IdentityError('aws_setup_in_progress', 'AWS setup is in progress. Wait for it to finish.', 409);
        end(provider);
      } else if (action !== 'request') {
        if (action === 'start') {
          const input = await body(req, fields[provider], provider === 'github' ? ['login','workflow'] : provider === 'aws' ? ['mode','region','startUrl','account','role','accessKeyId','secretAccessKey'] : []);
          checkActive(provider, current);
          if (!current.device && !current.candidate) {
            await progress(provider, current, async () => {
              if (provider === 'aws' && !['console','access_key','ongoing'].includes(input.mode)
                && (input.mode !== undefined || !input.account || !input.role))
                throw new IdentityError('invalid_input', 'Use AWS Console sign-in to connect.');
              current.ongoing = input.mode === 'ongoing';
              if (current.ongoing && !adapters.awsOngoing.available)
                throw new IdentityError('invalid_input', 'Ongoing access is unavailable on this instance.');
              const result = await adapters.start[provider](current.ongoing ? {...input,mode:'console'} : input, current.expiresAt,{requestId:current.id,signal:current.controller.signal});
              current.autoSave = provider === 'aws' && input.account === undefined;
              if (provider === 'godaddy' || input.mode === 'access_key') current.candidate = result;
              else {
                current.device = result;
                current.expiresAt = result.expiresAt;
                current.nextPoll = clock() + result.interval;
              }
            });
          }
        } else if (action === 'complete' && provider === 'aws' && current.device?.method === 'console') {
          const {code} = await body(req, ['code']);
          if (!/^[!-~]{1,4096}$/.test(code)) throw new IdentityError('invalid_input', 'Enter the authorization code AWS displayed.');
          await progress(provider, current, async () => {
            const connection = await current.device.complete(code);
            current.candidate = current.ongoing ? adapters.awsOngoing.prepare(connection,current.id) : connection;
          });
          if (!current.ongoing && current.candidate && !current.busy && identityStatus(current.candidate, clock).status === 'connected') saveConnection(provider, store, current);
        } else if (action === 'select' && provider === 'aws' && current.assignments) {
          const {account, role} = await body(req, ['account','role']);
          const choice = current.assignments.choices.find(item => item.account === account && item.role === role);
          if (!choice) throw new IdentityError('invalid_input', 'Choose an AWS account and role from the list.');
          await progress(provider, current, async () => { current.candidate = await adapters.awsSelect(current.assignments.grant, choice); });
          if (current.candidate && !current.busy && identityStatus(current.candidate, clock).status === 'connected') saveConnection(provider, store, current);
        } else if (action === 'poll' && current.device && current.device.method !== 'console' && !current.assignments && !current.candidate && clock() >= current.nextPoll) {
          await progress(provider, current, async () => {
            const result = await adapters.poll[provider](current.device);
            if (result === 'slow') current.device.interval += 5000;
            current.nextPoll = clock() + current.device.interval;
            if (result?.choices) current.assignments = result;
            else if (typeof result === 'object') {
              if (identityStatus(result, clock).status !== 'connected')
                throw new IdentityError('expired', 'The verified connection expired. Start again.', 410);
              current.candidate = result;
            }
          });
          if ((provider === 'github' || current.autoSave) && current.candidate && !current.busy) saveConnection(provider, store, current);
        } else if (action === 'confirm') {
          if (!current.candidate || current.busy || identityStatus(current.candidate, clock).status !== 'connected')
            throw new IdentityError('not_verified', 'Verify the selected identity before confirming it.', 409);
          if (current.candidate.ongoing) {
            if (awsProvisioning) throw new IdentityError('aws_setup_in_progress', 'AWS setup is in progress. Wait for it to finish.', 409);
            current.busy = awsProvisioning = true;
            try {
              await adapters.awsOngoing.provision(current.candidate,current.controller.signal,
                grant => saveConnection(provider,store,current,grant));
            } finally {
              current.busy = awsProvisioning = false;
              if (pending.get(provider) === current) end(provider);
            }
          } else saveConnection(provider, store, current);
        }
      }
      return send(200, details(provider, store));
    } catch (error) {
      if (error instanceof IdentityError) return fail(error.status, error.code, error.message);
      if (error instanceof SecretError && error.code === 'changed') return fail(409, error.code, error.message);
      return fail(503, 'identity_unavailable', 'Provider connections are unavailable. Check private storage or try again.');
    }
  };
  handle.isBusy = () => pending.size > 0||awsProvisioning||adapters.isBusy?.()===true;
  handle.close = async() => {providers.forEach(end);await adapters.close?.();};
  return handle;
}
