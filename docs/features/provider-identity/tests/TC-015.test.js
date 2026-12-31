import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createCommunicatorServer, fetch as authenticatedFetch} from '../../ned-api/tests/auth-client.js';
import {runCli} from '../../../../src/cli.js';

const account = '123456789012';
const principal = 'arn:aws:iam::210987654321:role/NedWorkload';
const policy = 'arn:aws:iam::aws:policy/job-function/ViewOnlyAccess';

test('TC-015: ongoing AWS access requires approval and renews after a restart', async t => {
  const home = await mkdtemp(join(tmpdir(),'ned-ongoing-test-'));
  t.after(()=>rm(home,{recursive:true,force:true}));
  const calls = join(home,'calls');
  const refusal = join(home,'deny');
  const fallback = await readFile(new URL('./fake-aws-console.sh',import.meta.url),'utf8');
  const script = `case "$1 $2" in
    "iam create-role")
      test "$AWS_SESSION_TOKEN" = mock-console-session
      printf 'create %s %s\\n' "$4" "$6" >> '${calls}'
      printf '{"Role":{"Arn":"arn:aws:iam::${account}:role/%s"}}\\n' "$4"
      exit 0 ;;
    "iam attach-role-policy")
      test "$AWS_SESSION_TOKEN" = mock-console-session
      printf 'attach %s %s\\n' "$4" "$6" >> '${calls}'
      if [ -f '${refusal}' ]; then
        printf 'An error occurred (AccessDenied) when calling AttachRolePolicy: mock-console-secret\\n' >&2
        exit 1
      fi
      exit 0 ;;
    "iam detach-role-policy"|"iam delete-role")
      test "$AWS_SESSION_TOKEN" = mock-console-session
      printf '%s %s\\n' "$2" "$4" >> '${calls}'
      exit 0 ;;
    "sts assume-role")
      test -z "\${AWS_SESSION_TOKEN-}"
      test "$4" = workload
      test "$AWS_CONFIG_FILE" = '${home}/workload.ini'
      printf 'assume %s %s\\n' "$6" "$8" >> '${calls}'
      role="\${6##*/}"
      printf '{"AssumedRoleUser":{"Arn":"arn:aws:sts::${account}:assumed-role/%s/NED"},"Credentials":{"AccessKeyId":"synthetic-assumed-key","SecretAccessKey":"synthetic-assumed-secret","SessionToken":"synthetic-assumed-token","Expiration":"2099-01-01T00:00:00Z"}}\\n' "$role"
      exit 0 ;;
  esac
  `;
  await writeFile(join(home,'aws'),fallback.replace('set -eu\n','set -eu\n'+script),{mode:0o700});
  await writeFile(calls,'');
  const env = {...process.env,PATH:home,NED_AWS_WORKLOAD_ROLE_ARN:principal,
    NED_AWS_WORKLOAD_PROFILE:'workload',NED_AWS_WORKLOAD_CONFIG_FILE:join(home,'workload.ini')};
  let now = Date.now();
  const spawned = [];
  const identityOptions = {clock:()=>now,githubClientId:'Iv1_testapp',spawn(_command,_args,options) {
    spawned.push(options.env);
    const child = new EventEmitter();
    queueMicrotask(()=>child.emit('close',0));
    return child;
  }};
  async function open() {
    const app = createCommunicatorServer({home,env,databasePath:join(home,'test.sqlite'),identityOptions});
    await app.listen();
    t.after(()=>app.close());
    let id;
    return async function api(action, payload) {
      const response = await authenticatedFetch(app.url + '/api/v1/identity' + (action ? '/aws/'+action : ''),{
        method:action ? 'POST' : 'GET',
        headers:{Origin:app.url,'X-NED-Identity':'1',...(id && {'X-NED-Identity-Id':id}),
          ...(payload && {'Content-Type':'application/json'})},
        ...(payload && {body:JSON.stringify(payload)}),
      });
      const raw = await response.text();
      for (const secret of ['mock-console-key','mock-console-secret','mock-console-session','synthetic-assumed-token']) {
        assert.ok(!raw.includes(secret));
      }
      const decoded = JSON.parse(raw);
      const body = action ? decoded : decoded.connections.find(item=>item.provider==='aws');
      if (response.ok) id = body.request?.id || body.connectionId;
      return {status:response.status,body};
    };
  }
  let api = await open();
  async function review() {
    assert.equal((await api('request')).body.ongoingAvailable,true);
    assert.equal((await api('start',{mode:'ongoing'})).body.request.state,'console_code');
    return (await api('complete',{code:'synthetic-code'})).body;
  }
  const pending = await review();
  assert.equal(pending.status,'disconnected');
  assert.equal(pending.request.state,'confirm');
  assert.equal(pending.request.identity.account,account);
  assert.equal(pending.request.ongoing.policy,policy);
  assert.equal(await readFile(calls,'utf8'),'');
  const role = pending.request.ongoing.roleName;
  const saved = (await api('confirm')).body;
  assert.equal(saved.status,'connected');
  assert.equal(saved.identity.role,role);
  assert.equal(saved.expiresAt,null);
  const history = (await readFile(calls,'utf8')).trim().split('\n');
  const trust = JSON.parse(history[0].slice(('create '+role+' ').length));
  assert.equal(trust.Statement[0].Principal.AWS,principal);
  assert.equal(trust.Statement[0].Action,'sts:AssumeRole');
  assert.deepEqual(trust.Statement[1],{Effect:'Allow',Principal:{AWS:principal},
    Action:['sts:SetSourceIdentity','sts:TagSession']});
  const externalId = trust.Statement[0].Condition.StringEquals['sts:ExternalId'];
  assert.match(externalId,/^[a-f0-9-]{36}$/);
  assert.ok(!JSON.stringify(saved).includes(externalId));
  assert.deepEqual(history.slice(1),[
    `attach ${role} ${policy}`,
    `assume arn:aws:iam::${account}:role/${role} ${externalId}`,
  ]);

  now += 2 * 86400_000;
  api = await open();
  assert.equal((await api()).body.connectionId,saved.connectionId);
  const output = [];
  const scoped = await runCli(['identity','exec','aws','--','aws','sts','get-caller-identity'],
    {log:text=>output.push(text),error:text=>output.push(text)},{home,env,identityOptions});
  assert.equal(scoped,0,output.join('\n'));
  assert.equal(spawned[0].AWS_SESSION_TOKEN,'synthetic-assumed-token');
  assert.equal((await readFile(calls,'utf8')).trim().split('\n').at(-1),history.at(-1));

  await writeFile(refusal,'');
  const replacement = (await review()).request.ongoing.roleName;
  const rejected = await api('confirm');
  assert.equal(rejected.status,403);
  assert.equal(rejected.body.error.code,'aws_ongoing_permission_denied');
  assert.equal((await api()).body.connectionId,saved.connectionId);
  assert.deepEqual((await readFile(calls,'utf8')).trim().split('\n').slice(-2),
    [`detach-role-policy ${replacement}`,`delete-role ${replacement}`]);
  assert.equal((await api('disconnect')).body.status,'disconnected');
});
