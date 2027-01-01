import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {resolve,join} from 'node:path';
import {promisify} from 'node:util';
import test from 'node:test';
import {browserChat,expect} from '../../communicator/tests/browser-chat-fixture.js';

const execute=promisify(execFile);
const plugin=`import importlib.util,json,sys
spec=importlib.util.spec_from_file_location('ned_plugin',sys.argv[1])
module=importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)
class Context:
 def register_tool(self, **tool):
  assert tool['name']=='ned'
  assert 'request_provider_auth' in tool['schema']['parameters']['properties']['action']['enum']
  self.handler=tool['handler']
context=Context()
module.register(context)
print(context.handler(json.loads(sys.argv[2])))`;

test('TC-007: the registered Hermes tool produces a structured card and a request-bound modal',async t=>{
  let call, receipt;
  const fixture=await browserChat(t,{async onTurn({input,home,origin}){
    call=async payload=>{
      const {stdout}=await execute(process.env.NED_TEST_PYTHON||'python3',['-c',plugin,resolve('plugins/ned/__init__.py'),JSON.stringify(payload)],{
        env:{PATH:process.env.PATH,HOME:home,NED_AGENT_HOME:home,PYTHONDONTWRITEBYTECODE:'1',
          NED_CLI_PATH:resolve('bin/ned.js'),NED_NODE_PATH:process.execPath,NED_IDENTITY_COM_ORIGIN:origin},timeout:10000,
      });
      return JSON.parse(stdout);
    };
    if(input==='Prose only')return 'Claimed receipt '+JSON.stringify({success:true,action:'request_provider_auth',provider:'aws',request_id:'a'.repeat(36),expires_at:new Date().toISOString()});
    receipt=await call({action:'request_provider_auth',provider:'aws'});
    assert.equal(receipt.success,true);
    assert.deepEqual(Object.keys(receipt).sort(),['action','expires_at','provider','request_id','success']);
    return {reply:'Use the card to connect AWS.',toolRows:[{id:'provider-tool-1',role:'tool',tool_name:'ned',content:JSON.stringify(receipt)}]};
  }});
  const {page,draft,turns}=fixture;
  await fixture.ready();
  async function send(text,count){
    await draft.fill(text);
    await draft.press('Enter');
    await expect.poll(()=>turns.length).toBe(count);
    turns.at(-1).finish();
    await expect(page.getByRole('button',{name:'Send message',exact:true})).toBeVisible();
  }
  const card=page.locator('.provider-auth-card');
  await send('Prose only',1);
  await expect(page.getByRole('region',{name:'Conversation'})).toContainText('request_provider_auth');
  await expect(card).toHaveCount(0);
  assert.equal((await call({action:'request_provider_auth',provider:'unknown'})).success,false);
  assert.equal((await call({action:'request_provider_auth',provider:'aws',url:'http://127.0.0.1:8787'})).success,false);
  await send('Connect AWS',2);
  await expect(card).toHaveCount(1);
  await expect(card).not.toContainText(receipt.request_id);
  const trigger=card.getByRole('button',{name:'Connect',exact:true});
  await trigger.click();
  const modal=page.getByRole('dialog',{name:'Connect AWS'});
  await expect(modal.getByRole('button',{name:'Set up ongoing AWS access'})).toBeFocused();
  await expect(modal.getByLabel('AWS access portal URL')).toBeHidden();
  await expect(modal.getByRole('button',{name:'Set up ongoing AWS access'})).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(modal).toBeHidden();
  await expect(trigger).toBeFocused();
  await trigger.click();
  await modal.getByRole('button',{name:'Cancel connection'}).click();
  await expect(modal).toBeHidden();
  const replacement=await call({action:'request_provider_auth',provider:'aws'});
  assert.notEqual(replacement.request_id,receipt.request_id);
  await expect(card.filter({hasText:'This request has ended.'}).getByRole('button',{name:'Start new sign-in'})).toBeVisible();
  await expect(modal).toBeHidden();
});

test('TC-007: mobile cards use current request status and keep idle connection entry in message options',async t=>{
  const requestId='12345678-1234-1234-1234-123456789abc';
  const receipt={success:true,action:'request_provider_auth',provider:'aws',request_id:requestId,expires_at:'2020-01-01T00:00:00.000Z'};
  const url='https://us-east-1.signin.aws/platform/authorize?request_uri='+ 'synthetic'.repeat(40);
  const now=Date.now();
  const signIn={provider:'aws',status:'disconnected',request:{id:requestId,state:'sign_in',expiresAt:now+600000,url,code:'DEMO-1234'}};
  let connection={...signIn,request:{id:requestId,state:'requested',expiresAt:signIn.request.expiresAt}};
  let unavailable=false,posts=0;
  const demoDir=process.env.NED_AWS_COUNTDOWN_DEMO_DIR;
  const f=await browserChat(t,{existing:true,
    viewport:demoDir && process.env.NED_AWS_DEMO_DESKTOP ? {width:1280,height:900} : {width:390,height:844},
    recordVideo:demoDir && {dir:demoDir},
    rows:[{id:'legacy',role:'assistant',content:'Approve here: `'+url+'`'},{id:'card',role:'tool',tool_name:'ned',content:JSON.stringify(receipt)}],preparePage:async page=>{
    await page.addInitScript(now=>{
      globalThis.awsTestNow=now;
      Date.now=()=>globalThis.awsTestNow;
    }, now);
    await page.addInitScript(()=>{Object.defineProperty(globalThis.navigator,'clipboard',{configurable:true,value:{writeText:async text=>{globalThis.copiedCode=text;}}});const original=globalThis.setTimeout;globalThis.setTimeout=(fn,ms,...args)=>{if(ms>590000&&ms<610500)globalThis.expireProvider=()=>{Date.now=()=>new Date().getTime()+601000;fn();};return original(fn,ms,...args);};});
    await page.route('**/api/v1/identity',route=>route.fulfill({status:unavailable?503:200,json:unavailable?{error:{message:'Unavailable'}}:{awsChatShortcut:true,connections:[connection]}}));
    await page.route('**/api/v1/identity/aws/*',route=>{posts++;return route.fulfill({status:409,json:{error:{message:'No duplicate request'}}});});
  }});await f.ready();const {page}=f;
  const card=page.locator('.provider-auth-card');await expect(card).toHaveCount(1);
  await card.getByRole('button',{name:'Connect',exact:true}).click();const modal=page.getByRole('dialog',{name:'Connect AWS'});await expect(modal.getByRole('button',{name:'Continue to AWS'})).toBeFocused();
  await expect(modal.getByLabel('AWS access portal URL')).toBeHidden();
  await expect(card.getByRole('timer',{includeHidden:true})).toHaveText('Expires in 10:00');
  await expect(modal.getByRole('timer')).toHaveText('Expires in 10:00');
  await page.evaluate(()=>{globalThis.awsTestNow+=3000;});
  await expect(modal.getByRole('timer')).toHaveText('Expires in 9:57');
  await expect(card.getByRole('timer',{includeHidden:true})).toHaveText('Expires in 9:57');
  if(demoDir)await page.evaluate(()=>new Promise(resolve=>globalThis.requestAnimationFrame(()=>globalThis.requestAnimationFrame(resolve))));
  unavailable=true;await page.evaluate(()=>globalThis.dispatchEvent(new Event('ned-chat-settled')));await expect(modal).toContainText('Authorization status is unavailable');await expect(modal.locator('input')).toHaveCount(0);await modal.getByRole('button',{name:'Close',exact:true}).click();await expect(card.getByRole('button',{name:'Check again'})).toBeFocused();
  unavailable=false;connection=signIn;await card.getByRole('button',{name:'Check again'}).click();
  await expect(card.getByRole('link',{name:'Open AWS sign-in'})).toHaveAttribute('href',url);
  await expect(card).toContainText('Waiting for approval');await card.getByRole('button',{name:'Copy code'}).click();
  assert.equal(await page.evaluate(()=>globalThis.copiedCode),'DEMO-1234');await expect(card).not.toContainText(url);
  await page.setViewportSize({width:320,height:844});await card.evaluate(root=>{const sizes=[...root.querySelectorAll('*')].map(n=>[n,parseFloat(globalThis.getComputedStyle(n).fontSize)]);for(const[n,size]of sizes)n.style.fontSize=`${size*2}px`;});
  assert.equal(await card.locator('.provider-code code').evaluate(n=>n.getBoundingClientRect().height<parseFloat(globalThis.getComputedStyle(n).fontSize)*2),true,'the short code stays legible without character stacking at200% text');
  if(process.env.NED_UI_EVIDENCE_DIR)await page.screenshot({path:join(process.env.NED_UI_EVIDENCE_DIR,'mobile-aws-large-text.png')});
  await card.evaluate(root=>{for(const n of root.querySelectorAll('*'))n.style.removeProperty('font-size');});await page.setViewportSize({width:390,height:844});
  await expect(page.locator('.assistant-message .approval-link')).toHaveText('Open AWS sign-in');
  await expect(page.locator('#chat-provider-requests')).toBeHidden();
  if(process.env.NED_UI_EVIDENCE_DIR)await page.screenshot({path:join(process.env.NED_UI_EVIDENCE_DIR,'mobile-aws-waiting.png')});
  await expect.poll(()=>page.evaluate(()=>typeof globalThis.expireProvider)).toBe('function');
  const pending=connection;connection={provider:'aws',status:'disconnected',request:null};await page.evaluate(()=>globalThis.expireProvider());await expect(card).toContainText('expired');await expect(card.getByRole('link')).toHaveCount(0);await expect(card.getByRole('timer')).toHaveCount(0);
  connection=pending;await page.evaluate(()=>globalThis.dispatchEvent(new Event('ned-chat-settled')));await expect(card.getByRole('link')).toHaveCount(1);
  unavailable=true;await page.evaluate(()=>globalThis.dispatchEvent(new Event('ned-chat-settled')));
  await expect(card).toContainText('Could not check');await expect(card.getByRole('link')).toHaveCount(0);await expect(card).not.toContainText('DEMO-1234');
  unavailable=false;connection={provider:'aws',status:'disconnected',request:null};await card.getByRole('button',{name:'Check again'}).click();
  await expect(card).toContainText('expired');await expect(card.getByRole('link')).toHaveCount(0);
  await page.locator('#chat-tools-toggle').click();await expect(page.locator('#chat-connect-aws')).toBeVisible();
  connection={provider:'aws',status:'connected',identity:{account:'123456789012',role:'Observer',region:'us-west-2'},request:null};await page.evaluate(()=>globalThis.dispatchEvent(new Event('ned-chat-settled')));
  await expect(card).toContainText('Connected as');await expect(card.getByRole('timer')).toHaveCount(0);await expect(page.locator('#chat-connect-aws')).toBeHidden();
  await page.evaluate(()=>globalThis.document.dispatchEvent(new Event('ned-auth-lost')));await expect(card).not.toContainText('123456789012');await expect(card.getByRole('link')).toHaveCount(0);assert.equal(posts,0);assert.equal(f.turns.length,0);assert.deepEqual(f.errors,[]);
});

for(const provider of ['aws','github','godaddy']){
  test(`TC-007: expired ${provider} authorization restarts through chat`,async t=>{
    const names={aws:'AWS',github:'GitHub',godaddy:'GoDaddy'};
    const name=names[provider],id='12345678-1234-1234-1234-123456789abc';
    const deadline=Date.now()+600000;
    const receipt={success:true,action:'request_provider_auth',provider,request_id:id,expires_at:new Date(deadline).toISOString()};
    let pending={id,state:'requested',expiresAt:deadline},posts=0;
    const f=await browserChat(t,{existing:true,rows:[{id:'card',role:'tool',tool_name:'ned',content:JSON.stringify(receipt)}],
      async preparePage(page){
        await page.route('**/api/v1/identity',route=>route.fulfill({json:{connections:[{provider,status:'disconnected',request:pending}]}}));
        await page.route('**/api/v1/identity/*/*',route=>{posts++;pending=null;return route.fulfill({status:410,json:{error:{code:'expired'}}});});
      },
    });
    await f.ready();
    await f.draft.fill('An unsent draft');
    const card=f.page.locator('.provider-auth-card');
    await card.getByRole('button',{name:'Connect',exact:true}).click();
    const modal=f.page.getByRole('dialog');
    if(provider!=='github'){
      if (provider === 'aws') await expect(modal.getByRole('button',{name:'Continue to AWS'})).toBeVisible();
      else await expect(modal.locator('input').first()).toBeVisible();
      pending=null;
      await f.page.evaluate(()=>{
        const now=Date.now;
        Date.now=()=>now()+601000;
        globalThis.dispatchEvent(new Event('ned-chat-settled'));
      });
    }
    await expect(modal).toHaveAccessibleName(name+' sign-in expired');
    await expect(modal.locator('input, a')).toHaveCount(0);
    await expect(card).toContainText('Request expired');
    const target=provider==='github'?modal:card;
    if(target===card)await modal.getByRole('button',{name:'Back to chat'}).click();
    await target.getByRole('button',{name:'Start new sign-in'}).click();
    await expect.poll(()=>f.turns.length).toBe(1);
    assert.equal(f.turns[0].input,`Start a new ${name} sign-in.`);
    assert.equal(posts,provider==='github'?1:0);
    await expect(f.draft).toHaveValue('An unsent draft');
    f.turns[0].finish();
  });
}

test('TC-007: unavailable GitHub request stays GitHub and retries without AWS fallback',async t=>{
  let failure,posts=0,calls=0;
  const awsUrl='https://us-east-1.signin.aws/platform/authorize?request_uri=synthetic';
  const f=await browserChat(t,{preparePage:async page=>{
    await page.route('**/api/v1/identity',route=>route.fulfill({json:{awsChatShortcut:true,connections:[{provider:'aws',status:'disconnected',request:null}]}}));
    await page.route('**/api/v1/identity/*/*',route=>{posts++;return route.fulfill({status:403,json:{error:{code:'identity_disabled'}}});});
  },onTurn:async({home})=>{
    const {stdout}=await execute(process.env.NED_TEST_PYTHON||'python3',['-c',plugin,resolve('plugins/ned/__init__.py'),JSON.stringify({action:'request_provider_auth',provider:'github'})],{env:{PATH:process.env.PATH,HOME:home,NED_AGENT_HOME:home,NED_CONTAINER:'1',NED_HUB_TOKEN_FILE:join(home,'fixture-token'),NED_INSTANCE_NAME:'fixture',NED_CLI_PATH:join(home,'missing-cli.js'),NED_NODE_PATH:process.execPath,PYTHONDONTWRITEBYTECODE:'1'},timeout:10000});
    failure=JSON.parse(stdout);
    return {reply:`GitHub access is needed. A separate AWS request: [GitHub connection](${awsUrl}).\n\nGitHub device page: https://github.com/login/device`,toolRows:[{id:'failed-github-'+(++calls),role:'tool',tool_name:'ned',content:stdout}]};
  }});
  await f.ready();await f.draft.fill('Connect GitHub');await f.draft.press('Enter');await expect.poll(()=>f.turns.length).toBe(1);f.turns[0].finish();await expect(f.draft).toBeEnabled();
  assert.deepEqual(failure,{success:false,action:'request_provider_auth',provider:'github',error:'provider_auth_unavailable'});
  const card=f.page.locator('.provider-auth-unavailable');await expect(card).toContainText('GitHub connection could not start');await expect(card).not.toContainText('AWS');
  await expect(f.page.getByRole('link',{name:'Open AWS sign-in',exact:true})).toHaveAttribute('href',awsUrl);
  await expect(f.page.getByRole('link',{name:'Open GitHub sign-in',exact:true})).toHaveAttribute('href','https://github.com/login/device');
  await expect(f.page.locator('#chat-provider-requests')).toBeHidden();await f.draft.fill('Keep this draft');
  if(process.env.NED_UI_EVIDENCE_DIR)await f.page.screenshot({path:join(process.env.NED_UI_EVIDENCE_DIR,'github-unavailable-mixed-providers.png')});
  await card.getByRole('button',{name:'Try GitHub again'}).click();await expect.poll(()=>f.turns.length).toBe(2);assert.equal(f.turns[1].input,'Start a new GitHub sign-in.');await expect(f.draft).toHaveValue('Keep this draft');await card.getByRole('button',{name:'Try GitHub again'}).click();await expect(card).toContainText('Wait until chat is ready, then try again.');assert.equal(f.turns.length,2);f.turns[1].finish();await expect(f.page.getByRole('button',{name:'Send message',exact:true})).toBeVisible();assert.equal(posts,0);assert.deepEqual(f.errors,[]);
});

async function awsConsoleFlow(t, failure) {
  const authorizationCode = '0'.repeat(2264);
  const requestId='b7b3af88-fcc4-4fa9-b424-6f3de0c2fad8';
  const now=Date.now();
  const expiresAt=now+600000;
  const receipt={success:true,action:'request_provider_auth',provider:'aws',request_id:requestId,expires_at:new Date(expiresAt).toISOString()};
  const url='https://us-east-1.signin.aws.amazon.com/v1/authorize?synthetic=1';
  let connection={provider:'aws',status:'disconnected',request:{id:requestId,state:'requested',expiresAt}};
  let submissions=0, statusUnavailable=false, visits=0;
  const {promise:verification, resolve:finishVerification}=Promise.withResolvers();
  const demoDir=process.env.NED_AWS_DEMO_DIR;
  const desktop = !failure && !process.env.NED_AWS_DEMO_MOBILE;
  const viewport = desktop ? {width:1280,height:900} : {width:320,height:740};
  const f=await browserChat(t,{existing:true,viewport,
    recordVideo:demoDir && {dir:demoDir},
    rows:[{id:'console-card',role:'tool',tool_name:'ned',content:JSON.stringify(receipt)}],
    async preparePage(page){
      await page.addInitScript(now=>{Date.now=()=>now;},now);
      await page.context().grantPermissions(['clipboard-read','clipboard-write']);
      await page.context().route(url,route=>{
        if (!failure && visits++ === 0) return route.fulfill({status:400,body:'400 Bad Request'});
        return route.fulfill({body:'AWS provider sign-in'});
      });
      await page.route('**/api/v1/identity', route=>{
        return statusUnavailable
          ? route.fulfill({status:503,json:{error:{message:'Status unavailable'}}})
          : route.fulfill({json:{connections:[connection]}});
      });
      await page.route('**/api/v1/identity/aws/start',route=>{
        assert.deepEqual(route.request().postDataJSON(),{mode:'console'});
        connection={...connection,request:{id:requestId,state:'console_code',expiresAt:now+120000,url}};
        return route.fulfill({json:connection});
      });
      await page.route('**/api/v1/identity/aws/complete',async route=>{
        assert.deepEqual(route.request().postDataJSON(),{code:authorizationCode});
        submissions++;
        await verification;
        if (failure) {
          connection={...connection,request:null};
          statusUnavailable=true;
          return route.fulfill({status:403,json:{error:{code:'aws_console_root_identity',message:failure}}});
        }
        connection={...connection,status:'connected',connectionId:'a9a8dfe5-7bc1-4f1a-b250-45718196530c',request:null,identity:{account:'123456789012',role:'Observer',region:'us-east-1'}};
        return route.fulfill({json:connection});
      });
    }});
  await f.ready();
  const {page}=f;
  const captureFrame=async()=>{
    if(demoDir)await page.evaluate(()=>new Promise(resolve=>globalThis.requestAnimationFrame(()=>globalThis.requestAnimationFrame(resolve))));
  };
  if (!failure) {
    await f.draft.fill('Already running');
    await f.draft.press('Enter');
    await expect.poll(()=>f.turns.length).toBe(1);
    await f.draft.fill('Queued manual message');
    await f.draft.press('Enter');
    await f.draft.fill('Keep this draft');
  }
  const requestCard = page.locator('.provider-auth-card');
  const connect = requestCard.getByRole('button',{name:'Connect',exact:true});
  await expect(connect).toBeVisible();
  if (desktop) assert.ok((await requestCard.boundingBox()).width >= 360, 'Desktop request card has room for its controls');
  if (process.env.NED_UI_EVIDENCE_DIR) await page.screenshot({path:join(process.env.NED_UI_EVIDENCE_DIR,'aws-card.png')});
  await connect.click();
  const dialog=page.getByRole('dialog',{name:'Connect AWS',exact:true});
  await expect(dialog).toBeVisible();
  const {x, width} = await dialog.boundingBox();
  if (desktop) assert.ok(width >= 540, 'Desktop dialog has room for both sign-in descriptions');
  else assert.ok(x >= 12 && x + width <= viewport.width - 12, 'Phone dialog keeps viewport gutters');
  await expect(dialog.locator('input:visible')).toHaveCount(0);
  await expect(dialog.getByRole('button',{name:'Continue to AWS'})).toHaveAccessibleDescription(/Root accounts can’t connect/);
  await expect(dialog.getByRole('button',{name:/work or school/i})).toHaveCount(0);
  await captureFrame();
  if(process.env.NED_UI_EVIDENCE_DIR)await page.screenshot({path:join(process.env.NED_UI_EVIDENCE_DIR,'aws-connect.png')});
  const opened=page.context().waitForEvent('page');
  await dialog.getByRole('button',{name:'Continue to AWS'}).click();
  const provider=await opened;
  await expect(provider.getByText(failure ? 'AWS provider sign-in' : '400 Bad Request')).toBeVisible();
  await provider.close();
  await expect(dialog.getByRole('timer')).toHaveText('Expires in 2:00');
  await expect(dialog).toContainText('paste the authorization code here');
  if (!failure) {
    await dialog.getByText('AWS showed an error or no code',{exact:true}).click();
    await expect(dialog).toContainText('new private browser window');
    await dialog.getByRole('button',{name:'Copy AWS sign-in link'}).click();
    await expect(dialog.getByRole('status')).toContainText('AWS sign-in link copied');
    const copied = await page.evaluate(()=>navigator.clipboard.readText());
    assert.equal(copied,url);
    await captureFrame();
    const retry = await page.context().newPage();
    await retry.goto(copied);
    await expect(retry.getByText('AWS provider sign-in')).toBeVisible();
    await retry.close();
    await expect(dialog.getByRole('timer')).toHaveText('Expires in 2:00');
    assert.equal(submissions,0);
  }
  await dialog.getByLabel('Authorization code from AWS').focus();
  await page.keyboard.insertText(authorizationCode);
  await expect(dialog.getByLabel('Authorization code from AWS')).toHaveValue(authorizationCode);
  await captureFrame();
  await dialog.getByRole('button',{name:'Connect AWS',exact:true}).click();
  try {
    await expect(dialog.getByRole('status')).toHaveText('Verifying your AWS sign-in…');
    await expect(dialog.getByRole('button',{name:'Connect AWS',exact:true})).toBeDisabled();
    await captureFrame();
  } finally {
    finishVerification();
  }
  if (failure) {
    await expect(dialog).toContainText(failure);
    assert.equal(f.turns.length,0);
    await expect(dialog.getByLabel('Authorization code from AWS')).toHaveCount(0);
    await expect(dialog.getByRole('button',{name:'Start new sign-in'})).toBeFocused();
    assert.equal(await dialog.evaluate(element=>element.scrollWidth<=element.clientWidth),true);
    await captureFrame();
    await dialog.getByRole('button',{name:'Back to chat'}).click();
    const card=page.locator('.provider-auth-card');
    await expect(card.getByRole('button',{name:'Check again'})).toBeVisible();
    statusUnavailable=false;
    await card.getByRole('button',{name:'Check again'}).click();
    await expect(card).toContainText('This request has ended.');
    await expect(card.getByRole('button',{name:'Connect',exact:true})).toHaveCount(0);
    await f.draft.fill('Keep this draft');
    await card.getByRole('button',{name:'Start new sign-in'}).click();
    await expect.poll(()=>f.turns.length).toBe(1);
    assert.equal(f.turns[0].input,'Start a new AWS sign-in.');
    assert.equal(submissions,1);
    await expect(f.draft).toHaveValue('Keep this draft');
    f.turns[0].finish();
    await expect(f.draft).toBeEnabled();
  } else {
    await expect(dialog).toBeHidden();
    assert.equal(f.turns.length,1);
    f.turns[0].finish();
    await expect.poll(()=>f.turns.length).toBe(2);
    assert.equal(f.turns[1].input,'Queued manual message');
    f.turns[1].finish();
    await expect.poll(()=>f.turns.length).toBe(3);
    assert.equal(f.turns[2].input,'AWS connection verified. Continue the task that requested this connection within the original request.');
    await expect(f.draft).toHaveValue('Keep this draft');
    f.turns[2].finish();
    await expect(requestCard).toContainText('Observer');
    assert.equal(f.turns.length,3);
  }
  await expect(page.getByText(authorizationCode)).toHaveCount(0);
  await captureFrame();
}

test('TC-007: AWS Console opens the provider and displays the verified identity after code submission', t=>awsConsoleFlow(t));

test('TC-007: rejected AWS root identity explains the failure and offers a fresh sign-in', t=>
  awsConsoleFlow(t,'NED cannot connect an AWS root account. Start a new sign-in and choose an IAM user or assumed role.'));

test('TC-007: Connect AWS verifies a private access key before saving the IAM user', async t => {
  const requestId='b7b3af88-fcc4-4fa9-b424-6f3de0c2fad8';
  const expiresAt=Date.now()+600000;
  const identity={account:'123456789012',role:'workload',region:'us-east-1'};
  let connection={provider:'aws',status:'disconnected',request:{id:requestId,state:'requested',expiresAt}};
  const key='AKIA0000000000000001';
  const secret='1'.padStart(40,'0');
  let saved=false;
  const f=await browserChat(t,{existing:true,viewport:{width:390,height:844},
    recordVideo:process.env.NED_AWS_DEMO_DIR && {dir:process.env.NED_AWS_DEMO_DIR},
    rows:[{id:'aws-key-card',role:'tool',tool_name:'ned',content:JSON.stringify({
      success:true,action:'request_provider_auth',provider:'aws',request_id:requestId,expires_at:new Date(expiresAt).toISOString(),
    })}],
    async preparePage(page){
      await page.route('**/api/v1/identity',route=>route.fulfill({json:{connections:[connection]}}));
      await page.route('**/api/v1/identity/aws/start',route=>{
        assert.deepEqual(route.request().postDataJSON(),{mode:'access_key',accessKeyId:key,secretAccessKey:secret});
        connection={...connection,request:{id:requestId,state:'confirm',expiresAt,identity}};
        return route.fulfill({json:connection});
      });
      await page.route('**/api/v1/identity/aws/confirm',route=>{
        saved=true;
        connection={provider:'aws',status:'connected',connectionId:'test-key-connection',request:null,identity};
        return route.fulfill({json:connection});
      });
    }});
  await f.ready();
  const card=f.page.locator('.provider-auth-card');
  await card.getByRole('button',{name:'Connect',exact:true}).click();
  const dialog=f.page.getByRole('dialog',{name:'Connect AWS',exact:true});
  await dialog.getByText('Use an access key for unattended access').click();
  await dialog.getByLabel('Access key ID').fill(key);
  await dialog.getByLabel('Secret access key').fill(secret);
  await dialog.getByRole('button',{name:'Verify AWS access key'}).click();
  await expect(dialog).toContainText('123456789012 · workload');
  await expect(dialog.getByLabel('Secret access key')).toHaveCount(0);
  assert.equal(saved,false);
  await dialog.getByRole('button',{name:'Confirm connection'}).click();
  await expect(card).toContainText('Connected as 123456789012 · workload');
  assert.equal(saved,true);
  await expect(f.page.getByText(secret,{exact:true})).toHaveCount(0);
  await expect.poll(()=>f.turns.length).toBe(1);
  f.turns[0].finish();
});

test('TC-007: ongoing AWS Connect shows the identity and deadline before approval and resumes Chat', async t => {
  const id = '9f0c80b0-2f31-41ef-a6ab-a186214c437b';
  const expiresAt = Date.now()+600000;
  const identity = {account:'123456789012',role:'Observer',region:'us-east-1'};
  let connection = {provider:'aws',status:'disconnected',ongoingAvailable:true,request:{id,state:'requested',expiresAt}};
  let approved = false;
  const f = await browserChat(t,{existing:true,viewport:{width:390,height:844},
    browserOptions:process.env.NED_AWS_ONGOING_DEMO_DIR ? {slowMo:200} : {},
    recordVideo:process.env.NED_AWS_ONGOING_DEMO_DIR && {dir:process.env.NED_AWS_ONGOING_DEMO_DIR},
    rows:[{id:'aws-ongoing-card',role:'tool',tool_name:'ned',content:JSON.stringify({
      success:true,action:'request_provider_auth',provider:'aws',request_id:id,expires_at:new Date(expiresAt).toISOString(),
    })}],
    async preparePage(page) {
      await page.route('**/api/v1/identity', route=>route.fulfill({json:{connections:[connection]}}));
      await page.route('**/api/v1/identity/aws/start', route=>{
        assert.deepEqual(route.request().postDataJSON(),{mode:'ongoing'});
        connection = {...connection,request:{id,expiresAt,state:'console_code',url:'https://signin.aws.amazon.com/authorize?mock=1'}};
        return route.fulfill({json:connection});
      });
      await page.route('**/api/v1/identity/aws/complete', route=>{
        assert.deepEqual(route.request().postDataJSON(),{code:'mock-auth-code'});
        connection = {...connection,request:{id,expiresAt,state:'confirm',identity,
          renewable:true,sessionExpiresAt:expiresAt+86400000}};
        return route.fulfill({json:connection});
      });
      await page.route('**/api/v1/identity/aws/confirm', route=>{
        approved = true;
        connection = {...connection,status:'connected',renewable:true,renewalDue:true,connectionId:'ongoing-grant',
          request:null,expiresAt:expiresAt+86400000,identity};
        return route.fulfill({json:connection});
      });
    }});
  await f.ready();
  await f.page.context().route('https://signin.aws.amazon.com/**',route=>route.fulfill({body:'Synthetic AWS authorization page'}));
  const card = f.page.locator('.provider-auth-card[data-auth-provider=aws]');
  await card.getByRole('button',{name:'Connect',exact:true}).click();
  const dialog = f.page.getByRole('dialog',{name:'Connect AWS',exact:true});
  await dialog.getByRole('button',{name:'Set up ongoing AWS access'}).click();
  await dialog.getByLabel('Authorization code from AWS').fill('mock-auth-code');
  await dialog.getByRole('button',{name:'Connect AWS',exact:true}).click();
  await expect(dialog).toContainText('123456789012 · Observer');
  await expect(dialog).toContainText('AWS sign-in renewal deadline');
  assert.equal(approved,false);
  await dialog.getByRole('button',{name:'Approve ongoing access'}).click();
  await expect(card).toContainText('Connected as');
  assert.equal(approved,true);
  await expect(f.page.getByText(/AWS sign-in expires .*Renew to keep access/)).toBeVisible();
  await expect.poll(()=>f.turns.length).toBe(1);
  f.turns[0].finish();
  await expect(f.page.getByRole('dialog',{name:'Connect AWS',exact:true})).toBeHidden();
});
