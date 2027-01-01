import {spawn} from 'node:child_process';
import {mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, isAbsolute} from 'node:path';
import {awsCli, awsEnvironment, validAwsRegion} from './aws-console-auth.js';
import {IdentityError} from './identity-errors.js';

const roleArnPattern = /^arn:aws:iam::\d{12}:role\/[A-Za-z0-9_+=,.@/-]{1,510}$/;
const unavailable = () => new IdentityError('aws_workload_unavailable',
  'NED could not assume the AWS role. Check that the role is active and the instance workload is authorized.', 503);

export function createOngoingAwsAuth({env, clock, launch = spawn}) {
  const {NED_AWS_WORKLOAD_ROLE_ARN: principal, NED_AWS_WORKLOAD_PROFILE: profile,
    NED_AWS_WORKLOAD_CONFIG_FILE: configFile, NED_AWS_WORKLOAD_CREDENTIALS_FILE: credentialsFile} = env;
  const available = roleArnPattern.test(principal) && typeof profile === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(profile)
    && typeof configFile === 'string' && isAbsolute(configFile)
    && (credentialsFile === undefined || isAbsolute(credentialsFile));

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

  return {credentials};
}
