import test from 'node:test';
import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {fileURLToPath} from 'node:url';
import {EventEmitter} from 'node:events';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createCommunicatorServer, fetch as authenticatedFetch} from '../../ned-api/tests/auth-client.js';
import {createIdentityStore} from '../../../../src/identity-store.js';
import {runCli} from '../../../../src/cli.js';

const account = '123456789012';
const sessionArn = 'arn:aws:signin:us-east-1:123456789012:session/aws-test';

test('TC-015: ongoing AWS access requires approval and renews after a restart', async t => {
  const home = await mkdtemp(join(tmpdir(),'ned-ongoing-test-'));
  t.after(()=>rm(home,{recursive:true,force:true}));
  const calls = join(home,'calls');
  const slow = join(home,'slow');
  const launches = join(home,'launches');
  const refusal = join(home,'deny');
  const other = join(home,'other');
  const fallback = await readFile(new URL('./fake-aws-console.sh',import.meta.url),'utf8');
  const deadline = Math.floor(Date.now()/1000)+90*86400;
  const script = `case "$1 $2" in
    "configure export-credentials")
      cache="$AWS_LOGIN_CACHE_DIRECTORY/01234567890123456789.json"
      if [ ! -f "$cache" ]; then
        /bin/mkdir -p "$AWS_LOGIN_CACHE_DIRECTORY"
        printf '[default]\\nlogin_session = mock\\n' > "$AWS_CONFIG_FILE"
        printf '{"refreshToken":"mock-refresh-private","dpopKey":"mock-key-private"}' > "$cache"
        token=mock-console-session
      elif [ -f '${refusal}' ]; then
        printf 'Your login session expired\\n' >&2
        exit 1
      else
        if [ -f '${slow}' ]; then
          /bin/rm '${slow}'
          /bin/sleep 6
        fi
        case "$(/bin/cat "$cache")" in
          *mock-refresh-private*) token=synthetic-renewed-session ;;
          *mock-rotated-private*) token=synthetic-renewed-again ;;
          *) exit 2 ;;
        esac
        printf '{"refreshToken":"mock-rotated-private","dpopKey":"mock-key-private"}' > "$cache"
        printf 'refresh\\n' >> '${calls}'
      fi
      printf '{"Version":1,"AccessKeyId":"mock-console-key","SecretAccessKey":"mock-console-secret","SessionToken":"%s","Expiration":"2099-01-01T00:00:00Z"}\\n' "$token"
      exit 0 ;;
    "sts get-caller-identity")
      if [ -f '${other}' ]; then
        printf '{"Account":"123456789012","Arn":"arn:aws:sts::123456789012:assumed-role/Other/Test"}'
        exit 0
      fi ;;
    "apprunner describe-service")
      test "$AWS_SESSION_TOKEN" = synthetic-renewed-again
      echo "$4" >> '${launches}'
      exit 0 ;;
    "apprunner list-services")
      test "$AWS_SESSION_TOKEN" = synthetic-renewed-again
      printf '0'
      exit 0 ;;
    "signin introspect-oauth2-token-with-iam")
      printf '{"active":true,"signinSession":"%s"}' '${sessionArn}'
      exit 0 ;;
    "signin get-session")
      printf '{"sessionArn":"%s","expiresAt":%s}' '${sessionArn}' '${deadline}'
      exit 0 ;;
  esac
  `;
  await writeFile(join(home,'aws'),fallback.replace('set -eu\n','set -eu\n'+script).replace(`test "$AWS_SESSION_TOKEN" = 'mock-console-session'`,`test -n "$AWS_SESSION_TOKEN"`),{mode:0o700});
  await writeFile(calls,'');
  const env = {...process.env,PATH:home};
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
    return async function api(action, payload, observedId = id) {
      const response = await authenticatedFetch(app.url + '/api/v1/identity' + (action ? '/aws/'+action : ''),{
        method:action ? 'POST' : 'GET',
        headers:{Origin:app.url,'X-NED-Identity':'1',...(observedId && {'X-NED-Identity-Id':observedId}),
          ...(payload && {'Content-Type':'application/json'})},
        ...(payload && {body:JSON.stringify(payload)}),
      });
      const raw = await response.text();
      for (const secret of ['mock-console-key','mock-console-secret','mock-console-session','mock-refresh-private','mock-rotated-private','mock-key-private','synthetic-renewed-session']) {
        assert.ok(!raw.includes(secret));
      }
      const decoded = JSON.parse(raw);
      const body = action ? decoded : decoded.connections.find(item=>item.provider==='aws');
      if (response.ok && action!=='check') id = body.request?.id || body.connectionId;
      return {status:response.status,body};
    };
  }
  const store=createIdentityStore(home,env);
  store.save('aws',{id:'legacy-grant',method:'assume_role',identity:{account,role:'RetiredRole',region:'us-east-1'},expiresAt:null});
  let api = await open();
  assert.deepEqual((await api()).body,{provider:'aws',status:'disconnected',connectionId:null,ongoingAvailable:true,request:null});
  const retiredOutput=[];
  assert.equal(await runCli(['identity','exec','aws','--','aws','sts','get-caller-identity'],
    {log:text=>retiredOutput.push(text),error:text=>retiredOutput.push(text)},{home,env,identityOptions}),1);
  assert.match(retiredOutput.join('\n'),/Connect the provider/);
  assert.equal(spawned.length,0);
  assert.equal((await api('check',undefined,'legacy-grant')).status,409);
  async function review() {
    assert.equal((await api('request')).body.ongoingAvailable,true);
    assert.equal((await api('start',{mode:'ongoing'})).body.request.state,'console_code');
    return (await api('complete',{code:'synthetic-code'})).body;
  }
  const pending = await review();
  assert.equal(pending.status,'disconnected');
  assert.equal(pending.request.state,'confirm');
  assert.equal(pending.request.identity.account,account);
  assert.equal(pending.request.renewable,true);
  assert.equal(pending.request.sessionExpiresAt,deadline*1000);
  assert.equal(await readFile(calls,'utf8'),'');
  const saved = (await api('confirm')).body;
  assert.equal(saved.status,'connected');
  assert.equal(saved.identity.role,'Observer');
  assert.equal(saved.expiresAt,deadline*1000);
  assert.equal(saved.renewalDue,false);

  now += 85 * 86400_000;
  api = await open();
  const readback = (await api()).body;
  assert.equal(readback.connectionId,saved.connectionId);
  assert.equal(readback.renewalDue,true);
  const output = [];
  const scoped = () => runCli(['identity','exec','aws','--','aws','sts','get-caller-identity'],
    {log:text=>output.push(text),error:text=>output.push(text)},{home,env,identityOptions});
  assert.equal(await scoped(),0,output.join('\n'));
  assert.equal(await scoped(),0,output.join('\n'));
  assert.equal(spawned[0].AWS_SESSION_TOKEN,'synthetic-renewed-session');
  assert.equal(spawned[1].AWS_SESSION_TOKEN,'synthetic-renewed-again');
  assert.equal(await readFile(calls,'utf8'),'refresh\nrefresh\n');

  assert.deepEqual((await api('check')).body,{provider:'aws',access:'available'});
  assert.equal(await readFile(calls,'utf8'),'refresh\nrefresh\nrefresh\n');

  // One slow renewal exceeds the ordinary vault's five-second writer wait.
  await writeFile(slow,'');
  const cli=fileURLToPath(new URL('../../../../bin/ned.js',import.meta.url));
  const concurrent=await Promise.allSettled(['one','two'].map(id=>promisify(execFile)(process.execPath,
    [cli,'identity','exec','aws','--','aws','apprunner','describe-service','--service-arn',id],
    {env:{PATH:home,HOME:home,NED_AGENT_HOME:home},timeout:20000})));
  for(const result of concurrent)assert.equal(result.status,'fulfilled',result.reason?.stderr);
  assert.deepEqual((await readFile(launches,'utf8')).trim().split('\n').sort(),['one','two']);

  await writeFile(refusal,'');
  assert.equal(await scoped(),1);
  assert.match(output.at(-1),/Renew the AWS sign-in/);
  assert.equal((await api()).body.status,'expired');
  await rm(refusal);
  await writeFile(other,'');
  await api('request');
  assert.equal((await api('start',{mode:'renew'})).body.request.state,'console_code');
  const mismatched = await api('complete',{code:'synthetic-code'});
  assert.equal(mismatched.status,409);
  assert.equal((await api()).body.connectionId,saved.connectionId);

  await rm(other);
  await api('request');
  assert.equal((await api('start',{mode:'renew'})).body.request.state,'console_code');
  assert.equal((await api('complete',{code:'synthetic-code'})).body.request.state,'confirm');
  assert.equal((await api('confirm')).body.status,'connected');
  assert.equal((await api('disconnect')).body.status,'disconnected');
});
