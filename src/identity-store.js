import {renewAwsLogin} from './aws-console-auth.js';
import {createSecretStore, SecretError} from './secrets.js';
import {IdentityError} from './identity-providers.js';

export function nativeIdentityAllowed(env = process.env) {
  return process.platform !== 'win32' && env.HERMES_PROFILE !== 'ned-staging' && !env.NED_MANAGED_INSTANCE_ID;
}

export function containerAwsIdentityAllowed(env = process.env) {
  return process.platform !== 'win32' && env.NED_CONTAINER === '1' && Boolean(env.NED_HUB_TOKEN_FILE && env.NED_INSTANCE_NAME);
}

export function createIdentityStore(home, env, {busyTimeout} = {}) {
  const vault = createSecretStore({home, env, namespace: 'provider-identities', busyTimeout});
  function key(provider) { return provider.toUpperCase(); }
  return {
    get(provider) {
      try {return JSON.parse(vault.get(key(provider)));}
      catch (error) {
        if (error instanceof SecretError && error.code === 'not_found') return null;
        throw error;
      }
    },
    save(provider, connection, previous) {
      vault.set(key(provider), JSON.stringify(connection), {expected: previous ? JSON.stringify(previous) : null});
    },
    update(provider, observed, run, clock) {
      return vault.updateIdentity(key(provider),value=>{
        const current=JSON.parse(value);
        if(current.id!==observed.id || identityStatus(current, clock).status!=='connected') return {result:{error:'expired'}};
        const {connection, ...result}=run(current);
        return {value:connection && JSON.stringify(connection),result};
      });
    },
    remove(provider, previous) {
      try {vault.delete(key(provider), {expected: previous ? JSON.stringify(previous) : null});}
      catch (error) {
        if (!(error instanceof SecretError && error.code === 'not_found')) throw error;
      }
    },
  };
}

export function identityStatus(record, clock = Date.now) {
  if (!record || record.method === 'assume_role') return {status: 'disconnected'};
  return {
    status: record.expiresAt !== null && record.expiresAt <= clock() ? 'expired' : 'connected',
    identity: record.identity,
    expiresAt: record.expiresAt,
    ...(record.method==='console_login' && {renewable:true,renewalDue: record.expiresAt!==null && record.expiresAt-clock()<=7*86400_000}),
  };
}

export function requireConnection(store, provider, clock) {
  const record = store.get(provider);
  if (identityStatus(record, clock).status !== 'connected') {
    throw new IdentityError('not_connected', 'Connect the provider in private NED Settings before using it.', 409);
  }
  return record;
}

export function renewedAwsCredentials(store, connection, {env, clock}) {
  const result = store.update('aws', connection, current => renewAwsLogin(current, {env, clock}), clock);
  if (result.error === 'expired' || result.error === 'changed')
    throw new IdentityError('aws_reauthentication_required', 'Renew the AWS sign-in in NED Connections.', 409);
  if (result.error)
    throw new IdentityError('aws_renewal_unavailable', 'AWS credentials could not be refreshed. Try again or renew the AWS sign-in.', 503);
  return result.credentials;
}
