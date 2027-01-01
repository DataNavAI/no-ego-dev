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

test('TC-076: connected owners can check permissions and explicitly request workflow access',async t=>{
  const starts=[];
  const github={provider:'github',connectionId:'gh',identity:{login:'founder'},status:'connected',workflowOption:true};
  const aws={provider:'aws',connectionId:'aws',identity:{region:'us-east-1',role:'reader',account:'000000000000'},status:'connected',renewable:true};
  const dir=process.env.NED_RECOVERY_VIDEO;
  const chat=await browserChat(t,{existing:true,viewport:{width:390,height:844},recordVideo:dir?{dir,size:{width:390,height:844}}:undefined,
    preparePage:async page=>page.route('**/api/v1/identity**',async route=>{
      const req=route.request(),path=new URL(req.url()).pathname;
      if(path.endsWith('/check')){
        const owner=path.includes('/github/')?github:aws;
        owner.request??={id:owner.provider,expiresAt:Date.now()+60000,state:'requested'};
        return route.fulfill({json:{access:'missing'}});
      }
      if(path.endsWith('/start'))starts.push(req.postDataJSON());
      if(path.endsWith('/request')||path.endsWith('/start')){
        github.request={id:'request',expiresAt:Date.now()+60000,state:'requested'};
        return route.fulfill({json:github});
      }
      return route.fulfill({json:{connections:[github,aws]}});
    })});
  await chat.ready();
  const {page}=chat;
  await page.locator('#chat-tools-toggle').click();
  await page.locator('#connections-toggle').click();
  const panel=page.locator('#provider-manager');
  await panel.getByText('Check workflow access',{exact:true}).click();
  await expect(panel).toContainText('Workflow permission missing');
  await panel.getByText('Check service access',{exact:true}).click();
  await expect(panel).toContainText('cannot list App Runner');
  if(dir)await page.waitForTimeout(1600);
  await panel.locator('[data-close-manager]').click();
  const cards=page.locator('#chat-provider-requests .provider-auth-card');
  await expect(cards).toHaveCount(2);
  await expect(cards.getByRole('button',{name:'Keep current connection'})).toHaveCount(2);
  const awsCard=cards.filter({hasText:'Reconnect AWS'});
  await expect(awsCard).toContainText('reader');
  if(dir)await page.waitForTimeout(1500);
  await awsCard.getByRole('button',{name:'Reconnect AWS'}).click();
  const awsDialog=page.getByRole('dialog',{name:'Reconnect AWS'});
  await expect(awsDialog.getByText('Continue to AWS',{exact:true})).toBeVisible();
  if(dir)await page.waitForTimeout(1000);
  await page.keyboard.press('Escape');
  await cards.getByRole('button',{name:'Reconnect GitHub'}).click();
  const review=page.getByRole('dialog',{name:'Reconnect GitHub'});
  await expect(review).toContainText('across repositories');
  assert.deepEqual(starts,[]);
  if(dir)await page.waitForTimeout(1600);
  await review.getByText('Request workflow access',{exact:true}).click();
  await expect.poll(()=>starts).toEqual([{workflow:'request',login:'founder'}]);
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
