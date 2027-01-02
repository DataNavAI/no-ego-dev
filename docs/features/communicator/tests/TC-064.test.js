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
  await expect(heading).toHaveText('Goal · In progress '+goal.title);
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
  await expect(heading).toHaveText('Goal · Blocked '+goal.title);
  await expect(goals).toContainText('No tasks running');
  await expect(workers).toBeHidden();
  await expect(goals).toContainText('Session ended');
  await expect(taskTitles).toHaveText(['Build the sign-in flow','Review the mobile layout']);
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
  await expect(heading).toHaveText('Goal · In progress '+goal.title);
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
  await expect(page.locator('#transcript .task-outcome')).toHaveCount(1);
  await task.completeTask(goal.id,'private completion sentinel');
  await expect(page.locator('#transcript .task-outcome')).toHaveCount(0);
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

test('TC-064: cancelling work stops dispatch and preserves dependent blockers',async t=>{
  const {core,projectId,task}=await domainFixture(t);
  const goal=await core.createGoal(projectId,{title:'Publish a report'},'goal');
  const create=title=>core.createTask(projectId,{title,parentId:goal.id},title.replaceAll(' ','-'));
  const first=await create('Gather data'),second=await create('Publish');
  await task.addDependency(second.id,first.id);
  await core.enroll(projectId,first.id,{enabled:true},'enroll');
  const attempt=await core.createAttempt(projectId,first.id,{instructions:'Gather'},'gather');
  const cancel=()=>core.cancelTask(projectId,first.id,{},'cancel');
  assert.equal((await cancel()).status,'cancelled');
  assert.equal((await cancel()).status,'cancelled');
  assert.equal(core.store.getAttempt(projectId,attempt.id).state,'cancelled');
  assert.equal((await task.getItem(second.id)).status,'blocked');
  assert.equal((await task.getActivity(first.id)).filter(e=>e.type==='cancelled').length,1);
  await assert.rejects(()=>task.startTask(first.id));
  await assert.rejects(()=>core.cancelTask(projectId,goal.id,{},'cancel-goal'));
  const run=await create('Work in progress');
  await core.enroll(projectId,run.id,{enabled:true},'enroll-run');
  const active=await core.createAttempt(projectId,run.id,{instructions:'Work'},'work');
  core.store.updateAttempt(projectId,active.id,{state:'running',runId:'live'});
  await core.cancelTask(projectId,run.id,{},'cancel-active');
  assert.equal(core.store.getAttempt(projectId,active.id).state,'stopping');
  assert.equal(core.store.getAttempt(projectId,active.id).stopRequested,1);
});

test('TC-064: confirm cancellation in Goals and see the latest status in Chat',{timeout:25000},async t=>{
  const {core,projectId,databasePath,task}=await domainFixture(t);
  const goal=await core.createGoal(projectId,{title:'Publish the weekly report'},'goal');
  const create=title=>core.createTask(projectId,{title,parentId:goal.id},title.replaceAll(' ','-'));
  const report=await create('Write the summary');
  const charts=await create('Prepare charts');
  await create('Review the draft');
  const reason='Choose a date range for the comparison. The previous report used the last seven days. Select the same range to compare the results.';
  await task.blockTask(charts.id,{reason});
  const dir=process.env.NED_CANCEL_VIDEO_DIR;
  const viewport=process.env.NED_GOALS_MOBILE?{width:390,height:844}:{width:1280,height:900};
  const {page,ready}=await browserChat(t,{viewport,recordVideo:dir?{dir,size:viewport}:undefined,async startApp(options){
    const app=createCommunicatorServer({...options,databasePath,operatorService:core,env:{}});
    await app.listen();return app;
  }});
  await ready();
  const pause=async()=>{if(dir)await page.waitForTimeout(950);};
  const cards=page.locator('#transcript .work-update');
  await expect(cards).toContainText(['Task · Ready Write the summary']);
  await pause();
  await page.locator(viewport.width<768?'#mobile-goals-nav':'#goals-pane-tab').click();
  const panel=page.locator('#goals-panel');
  const row=panel.locator('article').filter({hasText:report.title});
  const hiddenBlocks=panel.locator('.blocked-toggle');
  await expect(hiddenBlocks).toHaveText('1 blocked task');
  await hiddenBlocks.click();
  await expect(panel.getByText('Show more')).toBeVisible();
  if(dir)await page.screenshot({path:dir+'/goals.png'});
  await panel.getByText('Show more').click();
  await expect(panel).toContainText(reason);
  await panel.getByText('Show less').click();
  await pause();
  await row.locator('summary').first().click();
  await row.getByText('Cancel task',{exact:true}).click();
  await row.getByText('Keep task').click();
  assert.equal((await task.getItem(report.id)).status,'ready');
  await row.getByText('Cancel task',{exact:true}).click();
  await pause();
  const response=page.waitForResponse(r=>r.url().endsWith('/cancel'));
  await row.getByText('Confirm cancellation').click();
  assert.equal((await response).status(),200);
  await expect(panel).toContainText('2 left');
  await expect(panel).toContainText('1 cancelled');
  await pause();
  if(viewport.width<768)await page.locator('#mobile-chat-nav').click();
  await expect(cards).toHaveCount(1);
  await expect(cards).toContainText('Task · Cancelled Write the summary');
  await expect(cards).not.toContainText('Task · Ready Write the summary');
  await pause();
});

test('TC-064: task cards separate long titles from status and open the selected task',async t=>{
  const dir=process.env.NED_TASK_VIDEO_DIR;
  const viewport=process.env.NED_TASK_MOBILE?{width:390,height:844}:{width:1280,height:900};
  const time=new Date(Date.now()-500).toISOString();
  const items=[
    {id:'goal',parentId:null,type:'goal',status:'planned',title:'Restore reliable news comparisons'},
    {id:'deploy',type:'task',parentId:'goal',status:'blocked',title:'Deploy the fix with monitored rollback'},
    {id:'check',type:'task',parentId:'goal',status:'working',title:'Rehearse the update locally and verify rollback readiness'},
    {id:'approval',type:'task',parentId:'goal',status:'blocked',title:'Approve the release',blocker:{requiresUserAction:true,reason:'Which release window should I plan for?',choices:['Friday morning','Keep on hold']}},
  ].map(item=>({...item,priority:2,createdAt:time,dependsOn:[]}));
  const extras=['Verify the health check','Confirm feed freshness','Validate headlines','Check the mobile layout','Review duplicate articles','Test the news archive','Check the alert delivery'];
  for(const [index,title] of extras.entries())items.push({...items[1],id:'wait-'+index,title});
  const activity=items.map(({id,type,status,title},i)=>({itemId:id,kind:type,status,title,time,sequence:i+1}));
  const projects=[{id:'news',name:'Korean Ground News',items,activity}];
  const {page,ready}=await browserChat(t,{viewport,recordVideo:dir?{dir,size:viewport}:undefined,existing:true,
    rows:[
      {id:1,role:'user',timestamp:Date.now()/1000-2,content:'Check the rollback plan before deploying.'},
      {id:2,role:'assistant',timestamp:Date.now()/1000,content:'I’ll test the rollback locally before deploying.'},
    ],
    preparePage:page=>page.route('**/api/v1/projects/work',route=>route.fulfill({json:{projects}}))});
  await ready();
  const update=page.locator('#transcript .work-update');
  const pause=async()=>{if(dir)await page.waitForTimeout(1300);};
  const toggle=update.locator('.blocked-toggle');
  const tasks=update.locator('li button.task-card');
  const deploy=tasks.filter({hasText:items[1].title});
  await expect(toggle).toHaveText('8 other blocked tasks');
  await expect(toggle).toHaveAttribute('aria-expanded','false');
  await expect(deploy).toBeHidden();
  await expect(update.getByText('Needs your input')).toBeVisible();
  await expect(update.getByText(items[2].title)).toBeVisible();
  await pause();
  if(dir)await page.screenshot({path:dir+'/tasks.png'});
  const refresh=()=>page.locator('#project').evaluate(node=>node.dispatchEvent(new Event('ned-work-refresh')));
  await expect(tasks.filter({visible:true})).toHaveCount(2);
  items.splice(4);activity.splice(4);
  await refresh();
  await expect(toggle).toHaveText('1 other blocked task');
  await expect(deploy).toBeHidden();
  const draft=page.locator('#chat-message');
  const friday=update.getByRole('button',{name:'Friday morning'});
  await friday.click();
  await expect(draft).toHaveValue('Friday morning');
  await expect(page.locator('#chat-task-references')).toContainText(items[3].title);
  await pause();
  await page.getByRole('button',{name:'Cancel reply'}).click();
  await draft.fill('');
  await toggle.click();
  await expect(deploy).toBeVisible();
  await expect(tasks.locator('.work-status')).toHaveText(['Task · In progress','Needs your input','Task · Blocked']);
  await expect(tasks.locator('.work-card-title')).toHaveText([items[2].title,items[3].title,items[1].title]);
  for(const button of await tasks.all()){
    assert.ok(await button.evaluate(node=>{
      const style=node.ownerDocument.defaultView.getComputedStyle(node);
      const title=node.querySelector('.work-card-title'),badge=node.querySelector('.work-status');
      return parseFloat(style.borderWidth)>0&&parseFloat(style.borderRadius)>0&&
        title.getBoundingClientRect().top>=badge.getBoundingClientRect().bottom&&
        node.scrollWidth<=node.clientWidth+1&&node.clientHeight>=44;
    }));
  }
  await pause();
  items[3].blocker.requiresUserAction=false;
  await refresh();
  await expect(toggle).toHaveText('2 blocked tasks');
  await expect(friday).toHaveCount(0);
  await expect(toggle).toHaveAttribute('aria-expanded','true');
  await expect(deploy).toBeVisible();
  await expect(toggle).toBeFocused();
  await pause();
  items[2].status='done';
  await refresh();
  await expect(tasks.first().locator('.work-status')).toHaveText('Task · Done');
  await deploy.click();
  const panel=page.locator('#goals-panel');
  await expect(panel.getByRole('heading',{name:items[1].title})).toBeFocused();
  const disclosure=panel.locator('.blocked-toggle');
  await expect(disclosure).toHaveAttribute('aria-expanded','true');
  await pause();
  items[3].blocker.requiresUserAction=true;
  await refresh();
  await expect(disclosure).toHaveText('1 other blocked task');
  await expect(disclosure).toHaveAttribute('aria-expanded','true');
  await disclosure.click();
  await expect(panel.getByText('Your action needed')).toBeVisible();
  await expect(panel.getByText(items[1].title)).toBeHidden();
  await pause();
  if(dir)await page.screenshot({path:dir+'/goals.png'});
  items[1].status='ready';
  await refresh();
  await expect(disclosure).toHaveCount(0);
  await expect(panel.getByText(items[1].title)).toBeVisible();
  await panel.getByRole('button',{name:'Keep on hold'}).click();
  await expect(draft).toBeFocused();
  await expect(draft).toHaveValue('Keep on hold');
  await expect(page.locator('#chat-task-references')).toContainText(items[3].title);
  await pause();
  await draft.fill('My original draft');
  await friday.click();
  await expect(draft).toHaveValue('My original draft');
  await expect(page.locator('#chat-reference-status')).toContainText('clear your current draft');
  await draft.fill('Keep this on hold until Monday');
  await page.route('**/chat',route=>route.fulfill({status:409,json:{error:'test'}}));
  const sent=page.waitForRequest(request=>request.method()==='POST'&&request.url().endsWith('/chat'));
  await page.locator('#chat-send').click();
  assert.deepEqual((await sent).postDataJSON(),{input:'Keep this on hold until Monday',references:[{projectId:'news',itemId:'approval'}]});
});

test('TC-064: task results survive refresh while the goal waits for release',{timeout:50000},async t=>{
  const dir=process.env.NED_RESULT_VIDEO;
  const pause=async()=>{if(dir)await new Promise(resolve=>setTimeout(resolve,1400));};
  const viewport=process.env.NED_RESULTS_DESKTOP?{width:1280,height:900}:{width:390,height:844};
  const {core,projectId,databasePath,task}=await domainFixture(t);
  const goal=await core.createGoal(projectId,{title:'Restore the news site'},'goal');
  const item=await core.createTask(projectId,{title:'Check shared stories',parentId:goal.id},'check');
  const release=await core.createTask(projectId,{title:'Publish the repair',parentId:goal.id},'release');
  await task.blockTask(release.id,{reason:'Publication on hold'});
  const {page,draft,ready,turns}=await browserChat(t,{
    existing:true,rows:[
      {id:1,role:'user',content:'Can readers open the shared story?'},
      {id:2,role:'assistant',content:'I’m checking the link on a phone.'}
    ],viewport,recordVideo:dir?{dir,size:viewport}:undefined,
    async startApp(options){
      const app=createCommunicatorServer({...options,databasePath,env:{}});
      await app.listen();return app;
    }
  });
  await ready();
  const result=page.locator('#transcript .task-outcome');
  const impact='The same headline opened twice in testing. The public site still needs the repair.';
  const image=await sharp({create:{width:80,height:40,channels:3,background:'#226b9c'}}).png().toBuffer();
  await task.startTask(item.id);
  await core.setDelivery(projectId,item.id,{impact,outputs:[
    {id:'brief',kind:'document',title:'Test report',text:'The headline matched after refresh.'},
    {id:'screen',kind:'image',title:'Mobile check',image:'data:image/png;base64,'+image.toString('base64')}
  ]},'delivery');
  await draft.fill('What happens next?');
  await expect(page.locator('#transcript')).not.toContainText(impact);
  await pause();
  await task.completeTask(item.id,'private completion note');
  await pause();
  await expect(result).toHaveCount(1);
  await expect(result).toContainText(impact);
  await expect(page.locator('#transcript .goal-outcome')).toHaveCount(0);
  await expect(page.locator('#transcript')).not.toContainText('private completion note');
  await expect(draft).toHaveValue('What happens next?');
  await expect(result.locator('img')).toHaveJSProperty('naturalWidth',80);
  await pause();
  await result.getByRole('button',{name:'Test report'}).click();
  await expect(page.locator('#artifacts-panel')).toContainText('The headline matched after refresh.');
  await pause();
  // A cold return must not depend on the 90-second activity window.
  core.store.sql.prepare('UPDATE ned_task_events SET created_at=? WHERE item_id=?').run('2025-01-01T00:00:00Z',item.id);
  await page.reload();await ready();
  await expect(result).toHaveCount(1);
  await expect(result).toContainText(impact);
  await expect(page.locator('#transcript')).not.toContainText('private completion note');
  await pause();
  await result.getByRole('button',{name:'Reply',exact:true}).click();
  await expect(page.locator('#chat-task-references')).toContainText(item.title);
  assert.equal(turns.length,0);
  page.once('dialog',dialog=>dialog.accept());
  await page.locator('#debug-reset-chat').evaluate(button=>button.click());
  await expect(page.locator('#debug-reset-status')).toHaveText('Fresh chat ready.');
  await expect(result).toHaveCount(0);
});
