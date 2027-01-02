import test from 'node:test';
import assert from 'node:assert/strict';
import {browserChat,expect} from './browser-chat-fixture.js';
import {streamEvents,streamFrame} from './stream-fixtures.js';
import {readChatStream} from '../../../../apps/core/src/chat-stream.js';
import {taskState} from '../../../../apps/com/src/public/activity-ui.js';
import {checkReleaseAccess} from '../../../../src/release-access.js';
import {supervise} from '../../../../skills/task-management/scripts/supervise.mjs';

test('TC-076: validated progress renews the reply deadline, comments do not',async()=>{
  const frames=streamEvents('session','final');
  const stream=new Response(': heartbeat\n\n'+frames.map(streamFrame).join(''),{headers:{'Content-Type':'text/event-stream'}});
  let ticks=0;
  assert.equal(await readChatStream(stream,'session',()=>{},{onProgress:()=>ticks++}),'final');
  assert.equal(ticks,frames.length);
});

test('TC-076: a retry cannot wait on itself and late evidence needs review',async t=>{
  const previous=process.env.HERMES_SESSION_ID;
  process.env.HERMES_SESSION_ID='ned_own';
  t.after(()=>{if(previous===undefined)delete process.env.HERMES_SESSION_ID;else process.env.HERMES_SESSION_ID=previous;});
  const read=t.mock.method(globalThis,'fetch',async()=>Response.json({data:{state:'running',sessionId:'ned_own'}}));
  await assert.rejects(supervise({client:{getStatus:()=>({projectId:'p'})},origin:new URL('http://localhost'),method:'WATCH',id:'own'}),/assigned worker/);
  assert.equal(read.mock.callCount(),1);
  assert.equal(taskState({status:'working',executionState:'waiting_for_approval'}),'Waiting for approval');
  assert.equal(taskState({status:'claimed',attemptPhase:{state:'cancelled',time:'2027-01-01'},delivery:{updatedAt:'2027-01-02'}}),'Result ready for review');
});

test('TC-076: distinguish scope, absence and provider uncertainty',async()=>{
  for(const [scope,expected] of [['repo','missing'],['repo, workflow','available'],[null,'unknown']]){
    const request=async()=>new Response('',{headers:scope?{'x-oauth-scopes':scope}:{}});
    assert.equal(await checkReleaseAccess('github',{token:'synthetic'},{request}),expected);
  }
  const adapters={awsCredentials:async()=>{throw Object.assign(new Error('private'),{awsCode:'AccessDeniedException'});}};
  assert.equal(await checkReleaseAccess('aws',{},{adapters}),'missing');
});

test('TC-076: connected owners manage sign-in and recover from blocked work',async t=>{
  const starts=[];
  const awsStarts=[];
  const github={provider:'github',connectionId:'gh',identity:{login:'founder'},status:'connected'};
  const aws={provider:'aws',connectionId:'aws',identity:{region:'us-east-1',role:'reader',account:'000000000000'},status:'connected',renewable:true,renewalDue:true,expiresAt:Date.now()+6*3600000};
  const dir=process.env.NED_RECOVERY_VIDEO;
  const chat=await browserChat(t,{existing:true,viewport:{width:390,height:844},recordVideo:dir?{dir,size:{width:390,height:844}}:undefined,
    preparePage:async page=>page.route('**/api/v1/identity**',async route=>{
      const req=route.request(),path=new URL(req.url()).pathname;
      if(path.endsWith('/aws/start')){
        awsStarts.push(req.postDataJSON());
        aws.request={...aws.request,state:'console_code',url:'https://signin.aws.amazon.com/authorize?mock=1'};
        return route.fulfill({json:aws});
      }
      if(path.endsWith('/aws/request')){
        aws.request={id:'aws-management',expiresAt:Date.now()+60000,state:'requested'};
        return route.fulfill({json:aws});
      }
      if(path.endsWith('/aws/cancel')){
        delete aws.request;
        return route.fulfill({json:aws});
      }
      if(path.endsWith('/start')){
        starts.push(req.postDataJSON());
        github.request={...github.request,state:'sign_in',code:'TEST-CODE',url:'https://github.com/login/device'};
        return route.fulfill({json:github});
      }
      if(path.endsWith('/poll'))return route.fulfill({json:github});
      if(path.endsWith('/request')){
        github.request??={id:'request',expiresAt:Date.now()+60000,state:'requested'};
        return route.fulfill({json:github});
      }
      return route.fulfill({json:{connections:[github,aws]}});
    })});
  await chat.ready();
  const {page}=chat;
  await page.locator('#chat-tools-toggle').click();
  await page.locator('#connections-toggle').click();
  const panel=page.locator('#provider-manager');
  const awsSettings=panel.locator('[data-provider=aws]');
  await expect(awsSettings.getByRole('button',{name:'Renew AWS sign-in'})).toBeVisible();
  await expect(awsSettings.getByRole('button',{name:'Change AWS account'})).toBeHidden();
  await expect(awsSettings.locator('time')).toHaveText(/\d/);
  const screenshotDir=process.env.NED_CONNECTIONS_SCREENSHOTS;
  if(screenshotDir){
    await page.screenshot({path:screenshotDir+'/connections-mobile.png'});
    await page.setViewportSize({width:1280,height:844});
    await page.locator("#connections-shortcut").click();
    await expect(awsSettings.getByRole("button",{name:"Renew AWS sign-in"})).toBeVisible();
    await page.screenshot({path:screenshotDir+'/connections-desktop.png'});
    await page.setViewportSize({width:390,height:844});
    await page.locator("#mobile-connections-nav").click();
  }
  await page.context().route('https://signin.aws.amazon.com/**',route=>route.fulfill({body:'AWS sign-in fixture'}));
  for (const [action,cta,mode] of [
    ['Renew AWS sign-in','Renew AWS sign-in','renew'],
    ['Change AWS account','Sign in to AWS','ongoing'],
  ]) {
    if(mode==='ongoing')await awsSettings.locator('summary').click();
    await awsSettings.getByRole('button',{name:action,exact:true}).click();
    const popup=page.waitForEvent('popup');
    await awsSettings.getByRole('button',{name:cta,exact:true}).click();
    const authorization=await popup;
    await expect(authorization.getByText('AWS sign-in fixture')).toBeVisible();
    assert.deepEqual(awsStarts.at(-1),{mode});
    await authorization.close();
    await awsSettings.getByRole('button',{name:'Keep current connection'}).click();
    await expect(awsSettings).toContainText('reader');
  }
  await expect(panel.getByRole('button',{name:/Refresh connections|Check workflow access|Check service access/})).toHaveCount(0);
  for (const owner of [github,aws]) {
    owner.request={id:owner.provider,expiresAt:Date.now()+60000,state:'requested'};
  }
  await page.locator('#mobile-chat-nav').click();
  await page.evaluate(()=>globalThis.dispatchEvent(new Event('ned-chat-settled')));
  const cards=page.locator('#chat-provider-requests .provider-auth-card');
  await expect(cards).toHaveCount(2);
  await expect(cards.getByRole('button',{name:'Keep current connection'})).toHaveCount(2);
  await cards.getByRole('button',{name:'Reconnect GitHub',exact:true}).click();
  const review=page.getByRole('dialog',{name:'Reconnect GitHub'});
  await expect(review).toContainText('repositories and workflows');
  assert.deepEqual(starts,[]);
  if(dir)await page.waitForTimeout(1600);
  await review.getByRole('button',{name:'Sign in to GitHub',exact:true}).click();
  await expect.poll(()=>starts).toEqual([{login:'founder'}]);
  await expect(review.getByText('TEST-CODE',{exact:true})).toBeVisible();
  await expect(review.getByRole('link',{name:'Open GitHub sign-in'})).toHaveText('Continue to GitHub');
  if(dir)await page.waitForTimeout(1000);
  await page.keyboard.press('Escape');
  const awsCard=cards.filter({hasText:'Reconnect AWS'});
  await expect(awsCard).toContainText('reader');
  await awsCard.getByRole('button',{name:'Reconnect AWS'}).click();
  const awsDialog=page.getByRole('dialog',{name:'Reconnect AWS'});
  await expect(awsDialog.getByText('Renew AWS sign-in',{exact:true})).toBeVisible();
  assert.deepEqual(chat.errors,[]);
});

test('TC-076: check binds to the saved connection and exposes no provider response',async t=>{
  const {createIdentityHandler}=await import('../../../../apps/core/src/provider-identity.js');
  const {createIdentityStore}=await import('../../../../src/identity-store.js');
  const {mkdtemp,rm}=await import('node:fs/promises');
  const {tmpdir}=await import('node:os');
  const {join}=await import('node:path');
  const home=await mkdtemp(join(tmpdir(),'release-probe-'));
  t.after(()=>rm(home,{recursive:true,force:true}));
  createIdentityStore(home,{}).save('github',{id:'selected',token:'synthetic',identity:{login:'founder'},expiresAt:null});
  let calls=0;
  const handler=createIdentityHandler({home,env:{},enabled:true,githubClientId:'fixture',fetch:async(url,options)=>{
    assert.equal(url,'https://api.github.com/user');
    assert.equal(options.redirect,'error');
    calls++;
    return new Response('private',{headers:{'x-oauth-scopes':'repo'}});
  }});
  t.after(()=>handler.close());
  const origin='http://localhost';
  const check=id=>handler({method:'POST',url:'/api/identity/github/check',headers:{origin,'x-ned-identity':'1','x-ned-identity-id':id}},(status,value)=>({status,value}),origin);
  assert.equal((await check('old')).status,409);
  assert.equal(calls,0);
  assert.deepEqual(await check('selected'),{status:200,value:{provider:'github',access:'missing'}});
  assert.equal(calls,1);
  const read=async()=> (await handler({method:'GET',url:'/api/identity',headers:{origin,'x-ned-identity':'1'}},(_,v)=>v,origin)).connections.find(c=>c.provider==='github');
  const queued=await read();
  assert.equal(queued.request.state,'requested');
  assert.equal(queued.connectionId,'selected');
  await check('selected');
  assert.deepEqual(await read(),queued);
});
