import os from 'node:os';
import {DatabaseSync} from 'node:sqlite';
import {createProjectReader} from '../../../../apps/core/src/projects.js';
import sharp from 'sharp';
import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import {readWorkspace} from '../../../../apps/core/src/work.js';
import {createHermesGateway} from '../../../../apps/core/src/hermes.js';
import {domainFixture} from '../../core-orchestration/tests/domain-fixture.js';
import {createCommunicatorServer,fetch} from '../../ned-api/tests/auth-client.js';
import {browserChat,expect} from './browser-chat-fixture.js';
import {configuredModelSetup} from './model-fixture.js';

test('TC-064: project and task API verify a bound run instead of equating a claim with activity',async t=>{
  let state='running',sid='session-synthetic',code=200,reads=0;
  let duringProbe;
  const gatewayServer=http.createServer(async(req,res)=>{
    if(duringProbe)await duringProbe();
    assert.equal(req.url,'/v1/runs/run-synthetic');
    assert.equal(req.method,'GET');
    assert.equal(req.headers.authorization,'Bearer fake-hermes-key');
    reads++;
    res.writeHead(code,{'Content-Type':'application/json'});
    res.end(JSON.stringify({run_id:'run-synthetic',session_id:sid,status:state,output:'private synthetic output'}));
  });
  await new Promise(resolve=>gatewayServer.listen(0,'127.0.0.1',resolve));
  t.after(()=>new Promise(resolve=>{gatewayServer.close(resolve);gatewayServer.closeAllConnections();}));
  const gateway={url:`http://127.0.0.1:${gatewayServer.address().port}`,key:'fake-hermes-key'};
  const fixture=await domainFixture(t,{gateway});
  const {core,projectId,task,root,databasePath,project}=fixture;
  const adapter=createHermesGateway({home:root,env:{},...gateway});
  const identity=await adapter.identity();
  await adapter.close();
  const managed=await core.createTask(projectId,{title:'Verified task'},'managed');
  const orphan=await core.createTask(projectId,{title:'Previously claimed task'},'orphan');
  await task.startTask(orphan.id);
  await core.enroll(projectId,managed.id,{enabled:true},'enroll');
  const attempt=await core.createAttempt(projectId,managed.id,{instructions:'Synthetic'},'attempt');
  const startedAt='2026-11-28T08:00:00.000Z';
  core.store.updateAttempt(projectId,attempt.id,{state:'running',runId:'run-synthetic',gatewayIdentity:identity,sessionId:sid,admissionSentAt:startedAt});
  core.store.bind(projectId,attempt.id,{gatewayIdentity:identity,profileIdentity:identity,sessionId:sid,role:'worker',workerIndex:0,expectedTitle:'Fixture'});
  const app=createCommunicatorServer({modelSetup:configuredModelSetup(),databasePath,home:root,env:{},gateway});
  await app.listen();
  t.after(()=>app.close());
  const scoped=`/api/v1/projects/${projectId}/work`;
  async function read(path=scoped){
    const response=await fetch(app.url+path);
    assert.equal(response.status,200);
    const data=await response.json();
    assert.ok(!JSON.stringify(data).includes('private synthetic output'));
    assert.ok(!JSON.stringify(data).includes(identity));
    return data;
  }
  const map=rows=>new Map(rows.map(row=>[row.id,row]));
  const initial=map((await read()).items);
  assert.equal(initial.get(managed.id).status,'working');
  assert.deepEqual(initial.get(managed.id).sessions,[{attemptId:attempt.id,sessionId:sid,role:'worker',startedAt}]);
  assert.equal(initial.get(orphan.id).status,'claimed');
  assert.equal(initial.get(orphan.id).executionState,'unbound');
  assert.deepEqual(initial.get(orphan.id).sessions,[]);
  assert.equal(reads,1);
  for(const [nextState,responseCode,session,expected] of [
    ['queued',200,'session-synthetic','queued'],
    ['completed',200,'session-synthetic','inactive'],
    ['running',503,'session-synthetic','unverified'],
    ['running',200,'wrong-session','unverified'],
  ]){
    state=nextState;code=responseCode;sid=session;
    const {projects}=await read('/api/v1/projects/work');
    const current=projects.find(entry=>entry.id===projectId);
    const item=map(current.items).get(managed.id);
    const recent=current.activity.find(update=>update.itemId===managed.id);
    assert.equal(recent.status,item.status,'activity and Goals share verified status');
    assert.equal(item.status,'claimed');
    assert.equal(item.claimStatus,'working');
    assert.equal(item.executionState,expected);
    assert.deepEqual(item.sessions,[]);
  }
  const result=await fetch(app.url+'/api/v1/task-management',{
    method:'POST',headers:{'Content-Type':'application/json','Idempotency-Key':'test-read'},
    body:JSON.stringify({project,actor:'agent:ned-core',operation:'getItems',args:[]}),
  });
  assert.equal(result.status,200);
  assert.equal(map((await result.json()).data).get(managed.id).status,'claimed');
  assert.equal((await task.getItem(managed.id)).status,'working');
  let added;
  duringProbe=async()=>{
    duringProbe=null;
    added=await core.createTask(projectId,{title:'Created during worker verification'},'concurrent');
  };
  const snapshot=async()=>(await read('/api/v1/projects/work')).projects.find(entry=>entry.id===projectId);
  const first=await snapshot();
  assert.ok(added);
  assert.ok(Array.isArray(first.activity),'a concurrent task must not wipe project activity');
  assert.ok(first.activity.some(row=>row.itemId===managed.id));
  assert.equal(first.activity.some(row=>row.itemId===added.id),first.items.some(row=>row.id===added.id));
  const next=await snapshot();
  assert.equal(next.activity.filter(row=>row.itemId===added.id).length,1);
  const beforeMismatch=reads;
  core.store.updateAttempt(projectId,attempt.id,{gatewayIdentity:'not-the-gateway'});
  const mismatch=map((await read()).items).get(managed.id);
  assert.equal(mismatch.status,'claimed');
  assert.equal(reads,beforeMismatch);
});


test('TC-064: the workspace stream updates Goals when an agent stops and starts without task events',{timeout:20000+(process.env.NED_UI_VIDEO_DIR?12*750:0)},async t=>{
  const {core,projectId,databasePath,task}=await domainFixture(t);
  const goal=await core.createGoal(projectId,{title:'Launch the customer portal'},'goal');
  const item=await core.createTask(projectId,{title:'Build the sign-in flow',parentId:goal.id,priority:2},'managed');
  const review=await core.createTask(projectId,{title:'Review the mobile layout',parentId:goal.id,priority:1},'review');
  const existing=await core.createGoal(projectId,{title:'Release notes'},'existing');
  core.store.sql.prepare('UPDATE ned_task_events SET created_at=? WHERE item_id=?').run('2025-01-01T00:00:00Z',existing.id);
  await task.blockTask(review.id,{reason:'Await mobile signoff'});
  await core.enroll(projectId,item.id,{enabled:true},'enroll');
  const attempt=await core.createAttempt(projectId,item.id,{instructions:'Synthetic'},'attempt');
  const binding={runId:'fixture-run',sessionId:'live-session',startedAt:'2026-11-28T08:00:00.000Z'};
  let state='running';
  const dir=process.env.NED_UI_VIDEO_DIR;
  const viewport=process.env.NED_GOALS_MOBILE?{width:390,height:844}:{width:1280,height:900};
  const pauseForVideo=async()=>{if(dir)await new Promise(resolve=>setTimeout(resolve,750));};
  const {page,ready,draft,turns}=await browserChat(t,{
    existing:true,rows:[
      {id:1,role:'user',content:'Check the portal'},
      {id:3,role:'assistant',content:'Review `'+task.project.path+'/portal.html`. Ignore `/other/projects/project/portal.html`.'},
      {id:2,role:'user',content:'[ASYNC DELEGATION BATCH COMPLETE — deleg_2aa11a75]\nA background fan-out unit you dispatched earlier returned private evidence'},
    ],
    viewport,recordVideo:dir?{dir,size:viewport}:undefined,
    readRun:id=>id===binding.runId?{run_id:id,session_id:binding.sessionId,status:state}:null,
    async startApp(options){
      const appOptions={...options,databasePath,env:{}};
      const adapter=createHermesGateway({home:options.home,env:{},...options.gateway});
      const identity=await adapter.identity();
      await adapter.close();
      core.store.updateAttempt(projectId,attempt.id,{state:'running',runId:binding.runId,gatewayIdentity:identity,sessionId:binding.sessionId,admissionSentAt:binding.startedAt});
      core.store.bind(projectId,attempt.id,{gatewayIdentity:identity,profileIdentity:identity,sessionId:binding.sessionId,role:'worker',workerIndex:0,expectedTitle:'Fixture'});
      const app=createCommunicatorServer(appOptions);
      await app.listen();
      return app;
    },
    preparePage:page=>page.clock.install(),
  });
  await ready();
  await expect(page.locator('#transcript')).toContainText('Check the portal');
  await expect(page.locator('#transcript')).not.toContainText('private evidence');
  const workers=page.locator('#chat-workers');
  await expect(workers).toContainText('1 subagent running');
  const heading=page.locator('#transcript .work-update > p > button').filter({hasText:goal.title});
  await expect(heading).toHaveText('Goal · In progress — '+goal.title);
  await expect(page.locator('#transcript')).not.toContainText(existing.title);
  await draft.fill('Keep this draft');
  await pauseForVideo();
  await page.locator(viewport.width<768?'#mobile-goals-nav':'#goals-pane-tab').click();
  const goals=page.locator('#goals-panel');
  const session=goals.getByRole('link',{name:binding.sessionId});
  await expect(goals.getByText('NED is working on 1 task')).toBeVisible();
  await expect(session).toBeHidden();
  await pauseForVideo();
  const taskTitles=goals.locator('article > h4');
  await expect(taskTitles).toHaveText(['Build the sign-in flow','Review the mobile layout']);
  const detail=goals.getByRole('heading',{name:'Build the sign-in flow'}).locator('..').locator(':scope > .delivery-details');
  await detail.locator(':scope > summary').click();
  await expect(session).toBeVisible();
  await pauseForVideo();
  await page.clock.pauseAt(await page.evaluate(()=>Date.now()+100));
  const revision=readWorkspace(databasePath);
  state='completed';
  await expect(session).toHaveCount(0,{timeout:4000});
  await expect(heading).toHaveText('Goal · Blocked — '+goal.title);
  await expect(goals).toContainText('No tasks running');
  await expect(workers).toBeHidden();
  await expect(goals).toContainText('Hermes run ended');
  await expect(taskTitles).toHaveText(['Review the mobile layout','Build the sign-in flow']);
  await expect(detail).toHaveJSProperty('open',true);
  if(viewport.width<768)await page.locator('#mobile-chat-nav').click();
  await expect(heading).toBeVisible();
  if(dir)await page.screenshot({path:dir+'/blocked.png'});
  await pauseForVideo();
  if(viewport.width<768)await page.locator('#mobile-goals-nav').click();
  state='running';
  await expect(session).toBeVisible({timeout:4000});
  await expect(goals).toContainText('NED is working on 1 task');
  await expect(taskTitles).toHaveText(['Build the sign-in flow','Review the mobile layout']);
  assert.deepEqual(readWorkspace(databasePath),revision);
  await expect(workers).toContainText('1 subagent running');
  await expect(heading).toHaveText('Goal · In progress — '+goal.title);
  await page.clock.resume();
  await task.unblockTask(review.id);
  await page.clock.setSystemTime(new Date(Date.now()-120000));
  await core.createTask(projectId,{title:'Check password reset',parentId:existing.id},'password');
  await core.createTask(projectId,{title:'New queued work',parentId:existing.id},'new-task');
  await expect(goals.getByRole('heading',{name:'New queued work'})).toBeVisible({timeout:4000});
  await expect(page.locator('#transcript')).toContainText('Check password reset');
  await expect(page.locator('#transcript')).toContainText('New queued work');
  const addedGoal=page.locator('#transcript .work-update').filter({hasText:existing.title});
  await expect(addedGoal.locator('li')).toHaveCount(2);
  if(viewport.width<768)await page.locator('#mobile-chat-nav').click();
  await expect(addedGoal.getByRole('button',{name:/Check password reset/})).toHaveCount(1);
  await expect(addedGoal.getByRole('button',{name:/New queued work/})).toHaveCount(1);
  await page.clock.setSystemTime(new Date());
  // Unchanged stream refreshes must not duplicate inline cards.
  await page.clock.pauseAt(await page.evaluate(()=>Date.now()+100));
  for(let i=0;i<6;i++){
    await page.clock.runFor(1800);
    await page.locator('#project').evaluate(node=>node.dispatchEvent(new Event('ned-work-refresh')));
  }
  await expect(page.locator('#transcript .work-update').filter({hasText:'Launch the customer portal'})).toHaveCount(1);
  await expect(page.locator('#transcript .work-update').filter({hasText:'New queued work'})).toHaveCount(1);
  await expect(page.locator('#chat-activity')).toHaveCount(0);
  await page.clock.resume();
  await expect(workers).toBeVisible();
  await expect(addedGoal).toBeVisible();
  if(dir)await page.screenshot({path:dir+'/added.png'});
  await expect(draft).toHaveValue('Keep this draft');
  await pauseForVideo();
  core.store.updateAttempt(projectId,attempt.id,{state:'awaiting_verification'},'attempt.completed');
  await expect(page.locator('#transcript')).toContainText('Task · Verifying');
  const liveGoal=page.locator('.work-update').filter({hasText:'Launch the customer portal'});
  await expect(liveGoal.locator('li')).toHaveCount(2);
  await expect(liveGoal.locator('.work-follow')).toHaveCount(1);
  await expect(workers).toBeHidden();
  await expect(goals).toContainText('Verifying');
  await pauseForVideo();
  core.store.event(projectId,'attempt',attempt.id,'review.running');
  await expect(goals).toContainText('Reviewing');
  await pauseForVideo();
  core.store.event(projectId,'attempt',attempt.id,'review.attention');
  await expect(goals).toContainText('Ask NED to check this attempt');
  await expect(page.locator('#transcript')).toContainText('Needs attention');
  await pauseForVideo();
  core.verify(projectId,attempt.id,{accepted:true,evidence:[{kind:'test',reference:'Fixture acceptance'}]},'verify');
  await core.complete(projectId,item.id,{evidence:[{kind:'test',reference:'Fixture acceptance'}]},'complete');
  await expect(page.locator('#transcript')).toContainText('Task · Done');
  const outcome=page.locator('#transcript .goal-outcome');
  await expect(outcome).toHaveCount(0);
  await task.startTask(review.id);
  await task.completeTask(review.id,'private check');
  const image=await sharp(Buffer.from('<svg width="420" height="236" xmlns="http://www.w3.org/2000/svg"><rect width="420" height="236" fill="#e5f1fc"/><rect x="94" y="24" width="232" height="188" rx="15" fill="white"/><circle cx="210" cy="63" r="18" fill="#2173c6"/><path d="M196 68l9 7 16-21" stroke="white" fill="none" stroke-width="4"/><rect x="133" y="104" width="154" height="12" rx="6" fill="#24344a"/><rect x="154" y="130" width="112" height="6" rx="3" fill="#adbbc9"/><rect x="144" y="160" width="132" height="28" rx="14" fill="#2173c6"/></svg>')).png().toBuffer();
  const source='<h1>Welcome</h1><script>throw Error("never execute")</script>';
  await core.setDelivery(projectId,goal.id,{outputs:[{id:'brief',kind:'document',title:'Launch notes',text:'Navigation and sign-in checked.'}]},'goal-delivery');
  await core.setDelivery(projectId,item.id,{outputs:[
    {id:'screen',kind:'image',title:'Sign-in confirmation',image:'data:image/png;base64,'+image.toString('base64')},
    {id:'brief',kind:'document',title:'portal.html',text:source},
  ]},'task-delivery');
  await task.completeTask(goal.id,'private completion sentinel');
  await expect(outcome).toContainText('Launch the customer portal');
  await expect(outcome).toContainText('Build the sign-in flow');
  await expect(outcome).toContainText('Review the mobile layout');
  await expect(page.locator('#transcript .work-update').filter({hasText:/Build the sign-in flow|Launch the customer portal/})).toHaveCount(0);
  await expect(draft).toHaveValue('Keep this draft');
  const panel=page.locator('#artifacts-panel');
  const imageButton=outcome.getByRole('button',{name:'Sign-in confirmation'});
  await expect(imageButton.locator('img')).toHaveJSProperty('naturalWidth',420);
  if(dir)await page.screenshot({path:dir+'/completed.png'});
  await pauseForVideo();
  await imageButton.click();
  await expect(panel).toBeVisible();
  await expect(panel.locator('img')).toHaveJSProperty('naturalWidth',420);
  await pauseForVideo();
  const back=async()=>{if(viewport.width<768)await page.locator('#mobile-chat-nav').click();};
  await back();
  await outcome.getByRole('button',{name:'Launch notes'}).click();
  await expect(panel).toContainText('Navigation and sign-in checked.');
  await pauseForVideo();
  await back();
  await expect(page.locator('#transcript .markdown-content')).toContainText('/other/projects/project/portal.html');
  await page.locator('#transcript .markdown-content').getByRole('button',{name:'portal.html'}).click();
  await expect(panel.locator('pre')).toHaveText(source);
  await expect(panel.locator('script,h1')).toHaveCount(0);
  await expect(panel.getByRole('link',{name:'Download'})).toHaveAttribute('download','portal.html');
  await back();
  await expect(draft).toHaveValue('Keep this draft');
  await page.reload();await page.clock.resume();await ready();
  await page.route('**/outputs/brief?revision=*',r=>r.fulfill({status:404}),{times:1});
  await outcome.getByRole('button',{name:'portal.html'}).click();
  await expect(panel).toContainText('Output unavailable');
  await panel.getByRole('button',{name:'Try again'}).click();
  await expect(panel.locator('pre')).toHaveText(source);
  await core.setDelivery(projectId,item.id,{outputs:[]},'remove-output');
  await expect(outcome.getByRole('button',{name:'portal.html'})).toHaveCount(0);
  await expect(panel.locator('pre')).toHaveCount(0);
  await expect(page.locator('#transcript .artifact-reference')).toHaveCount(0);
  await back();
  assert.equal(turns.length,0);
  await expect(outcome).toHaveCount(1);
  await expect(page.locator('#transcript')).not.toContainText('private completion sentinel');
  await expect(draft).toBeEnabled();
  await draft.fill('Keep this draft');
  const reply=outcome.getByRole('button',{name:'Reply',exact:true});
  await expect(reply).toHaveText('');
  await expect(reply).toHaveAttribute('title','Reply');
  await reply.click();
  await expect(draft).toBeFocused();
  await expect(draft).toHaveValue('Keep this draft');
  await expect(page.locator('#chat-task-references')).toContainText(goal.title);
  await pauseForVideo();
  page.once('dialog',dialog=>dialog.accept());
  await page.locator('#debug-reset-chat').evaluate(button=>button.click());
  await expect(page.locator('#debug-reset-status')).toHaveText('Fresh chat ready.');
  await expect(page.locator('#chat-task-references')).toBeEmpty();
  await expect(outcome).toHaveCount(0);
  await expect(page.locator('#transcript .work-update')).toHaveCount(0);
  await draft.fill('What is next?');await draft.press('Enter');
  await expect.poll(()=>turns.length).toBe(1);
  turns[0].partial();
  const streaming=page.locator('#transcript [data-state="streaming"]');
  await expect(streaming).toContainText('Visible partial');
  await page.clock.setSystemTime(new Date());
  const background=await core.createGoal(projectId,{title:'Check offline delivery'},'background');
  await task.completeTask(background.id,'Private background notes');
  await expect(outcome).toContainText(background.title);
  await expect(page.locator('#transcript .user-message ~ .goal-outcome')).toHaveCount(1);
  await expect(page.locator('#transcript article').last()).toContainText('Visible partial');
  await expect(streaming).toBeInViewport();
  await pauseForVideo();
  turns[0].finish();
  await expect(page.locator('#transcript')).toContainText('Completed reply 1');
});

test('TC-064: implicit container home resolves registered output paths for Chat only',async t=>{
  const {databasePath}=await domainFixture(t);
  const db=new DatabaseSync(databasePath);
  const path='/opt/data/projects/pixel-diary-mobile';
  try{db.prepare('UPDATE ned_projects SET path=?').run(path);}finally{db.close();}
  t.mock.method(os,'homedir',()=>'/opt/data');
  const reader=createProjectReader({databasePath});
  t.after(()=>reader.close());
  assert.equal(reader.list().projects[0].outputRoot,undefined);
  assert.equal(reader.list({forWork:true}).projects[0].outputRoot,path);
  const host=createProjectReader({databasePath,home:'/opt'});
  t.after(()=>host.close());
  assert.equal(host.list({forWork:true}).projects[0].outputRoot,undefined);
});
