import {randomUUID} from 'node:crypto';
import {spawn} from 'node:child_process';
import {mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, isAbsolute} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {awsCli, awsEnvironment, validAwsRegion} from './aws-console-auth.js';
import {IdentityError} from './identity-errors.js';

const roleArnPattern = /^arn:aws:iam::\d{12}:role\/[A-Za-z0-9_+=,.@/-]{1,510}$/;
const policyPattern = /^arn:aws:iam::aws:policy\/[A-Za-z0-9_+=,.@/-]{1,510}$/;
const unavailable = () => new IdentityError('aws_workload_unavailable',
  'NED could not assume the AWS role. Check that the role is active and the instance workload is authorized.', 503);

export function createOngoingAwsAuth({env, clock, launch = spawn}) {
  const {NED_AWS_WORKLOAD_ROLE_ARN: principal, NED_AWS_WORKLOAD_PROFILE: profile,
    NED_AWS_WORKLOAD_CONFIG_FILE: configFile, NED_AWS_WORKLOAD_CREDENTIALS_FILE: credentialsFile,
    NED_AWS_ONGOING_POLICY_ARN: policy = 'arn:aws:iam::aws:policy/job-function/ViewOnlyAccess'} = env;
  const available = roleArnPattern.test(principal) && typeof profile === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(profile)
    && typeof configFile === 'string' && isAbsolute(configFile)
    && (credentialsFile === undefined || isAbsolute(credentialsFile)) && policyPattern.test(policy);

  function prepare(connection, id) {
    const roleName = 'NED-' + id;
    return {...connection, ongoing: {roleName, policy}};
  }

  async function credentials(connection, signal = AbortSignal.timeout(30000)) {
    const {roleArn, externalId, workloadPrincipal} = connection;
    const {account, role, region} = connection.identity;
    if (!available || workloadPrincipal !== principal || !validAwsRegion(region) ||
      roleArn !== `arn:aws:iam::${account}:role/${role}` || !roleArnPattern.test(roleArn)
      || !/^[a-f0-9-]{36}$/.test(externalId)) throw unavailable();
    const home = await mkdtemp(join(tmpdir(), 'ned-aws-workload-'));
    try {
      const workload = {
        ...awsEnvironment(home, region, env),
        AWS_CONFIG_FILE:configFile,
        ...(credentialsFile && {AWS_SHARED_CREDENTIALS_FILE:credentialsFile}),
        AWS_EC2_METADATA_DISABLED:'false',
      };
      const output = await awsCli(['sts','assume-role','--profile',profile,'--role-arn',roleArn,
        '--external-id',externalId,'--role-session-name','NED','--duration-seconds','3600','--output','json'],
      workload, {launch,signal,timeout:10000});
      const {Credentials:auth, AssumedRoleUser} = JSON.parse(output);
      if (AssumedRoleUser?.Arn !== `arn:aws:sts::${account}:assumed-role/${role}/NED`
        || !auth || !(Date.parse(auth.Expiration) > clock())
        || ![auth.AccessKeyId,auth.SecretAccessKey,auth.SessionToken].every(value => typeof value === 'string' && /^[!-~]{1,8192}$/.test(value))) {
        throw unavailable();
      }
      return {AWS_ACCESS_KEY_ID:auth.AccessKeyId, AWS_SECRET_ACCESS_KEY:auth.SecretAccessKey,
        AWS_SESSION_TOKEN:auth.SessionToken, AWS_REGION:region, AWS_DEFAULT_REGION:region};
    } finally {
      await rm(home,{recursive:true,force:true});
    }
  }

  async function provision(approved, signal, save) {
    const {roleName, policy: reviewedPolicy} = approved.ongoing;
    const {account, region} = approved.identity;
    if (!available || reviewedPolicy !== policy || signal.aborted) throw unavailable();
    const home = await mkdtemp(join(tmpdir(), 'ned-aws-provision-'));
    const customer = {...awsEnvironment(home, region, env), ...approved.credentials};
    const roleArn = `arn:aws:iam::${account}:role/${roleName}`;
    const externalId = randomUUID();
    const workload = {Effect:'Allow', Principal:{AWS:principal}};
    const trust = {Version:'2012-10-17', Statement:[
      {...workload, Action:'sts:AssumeRole', Condition:{StringEquals:{'sts:ExternalId':externalId}}},
      // AWS evaluates these permissions separately when carrying role session attributes.
      {...workload, Action:['sts:SetSourceIdentity','sts:TagSession']},
    ]};
    const api = (action, args, abort = signal) => awsCli(['iam',action,...args,'--output','json'],
      customer,{launch,signal:abort,timeout:10000});
    let created = false;
    let attaching = false;
    try {
      const output = await api('create-role',['--role-name',roleName,'--assume-role-policy-document',JSON.stringify(trust)]);
      created = true;
      if (JSON.parse(output).Role?.Arn !== roleArn) throw unavailable();
      attaching = true;
      await api('attach-role-policy',['--role-name',roleName,'--policy-arn',policy]);
      const grant = {method:'assume_role', identity:{account,role:roleName,region},
        roleArn,externalId,workloadPrincipal:principal,expiresAt:null};
      // IAM changes can take a few seconds to reach STS.
      const propagationWaits = [0, 1000, 2000, 4000, 6000];
      for (const wait of propagationWaits) {
        if (wait) await delay(wait, undefined, {signal});
        try {
          await credentials(grant,signal);
          break;
        } catch (error) {
          if (signal.aborted || wait === propagationWaits.at(-1)) throw error;
        }
      }
      save(grant);
    } catch (error) {
      let cleaned = false;
      if (created) {
        const cleanup = AbortSignal.timeout(22000);
        if (attaching) await api('detach-role-policy',['--role-name',roleName,'--policy-arn',policy],cleanup).catch(()=>{});
        cleaned = await api('delete-role',['--role-name',roleName],cleanup).then(()=>true,()=>false);
      }
      if (!cleaned && (created || !error.awsCode)) throw new IdentityError('aws_ongoing_cleanup_unverified',
        `Setup did not finish. Check IAM in AWS account ${account} and delete role ${roleName} if it exists.`, 503);
      if (['AccessDenied','AccessDeniedException','UnauthorizedOperation'].includes(error.awsCode) && !created) {
        throw new IdentityError('aws_ongoing_permission_denied',
          'This AWS identity cannot create the NED role. Sign in with an AWS identity allowed to create and manage IAM roles.', 403);
      }
      if (!attaching || !['AccessDenied','AccessDeniedException'].includes(error.awsCode)) throw unavailable();
      throw new IdentityError('aws_ongoing_permission_denied',
        'This AWS identity cannot attach the displayed policy. Sign in with an AWS identity allowed to manage that policy.', 403);
    } finally {
      await rm(home,{recursive:true,force:true});
    }
  }
  return {available,prepare,credentials,provision};
}
