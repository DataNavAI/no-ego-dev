import test from 'node:test';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {domainFixture} from '../../core-orchestration/tests/domain-fixture.js';
import {readProjectWork} from '../../../../apps/core/src/work.js';
import {browserChat,expect} from './browser-chat-fixture.js';

test('TC-062: Goals shows active work, blocker dependencies and a bound session with a return to main',{timeout:30000},async t=>{
  const row=(id,status,dependsOn=[])=>({id,title:id,status,type:'task',parentId:'goal',dependsOn});
  const startedAt=new Date(Date.now()-125000).toISOString();
  const items=[
    {id:'goal',title:'Release',status:'planned',type:'goal',parentId:null,dependsOn:[]},
    {...row('Build','working'),assignee:'agent:builder',sessions:[{sessionId:'build-session',attemptId:'attempt-one',role:'worker',startedAt}]},
    {id:'milestone',title:'Approval milestone',status:'planned',type:'subgoal',parentId:'goal',dependsOn:[]},
    row('Review','blocked',['Build','Backlog','Archive','milestone']),row('Publish','blocked',['Review']),row('Backlog','ready'),row('Archive','done'),
    {...row('Approve','blocked'),blocker:{reason:'Approve the staging deployment in GitHub.',requiresUserAction:true}},
  ];
  let unavailable=false,reads=0;
  const {page,draft,ready,turns}=await browserChat(t,{
    existing:true,rows:[{id:'main-first',role:'assistant',content:'Main conversation'}],
    preparePage:async page=>{
      await page.route('**/api/v1/projects/work',route=>route.fulfill({json:{projects:[{id:'alpha',name:'Alpha',items}]}}));
      await page.route('**/api/v1/projects/alpha/tasks/Build/attempts/attempt-one/sessions/build-session/messages?offset=0',route=>{
        reads++;
        return route.fulfill(unavailable?{status:404,json:{}}:{json:{projectId:'alpha',sessionId:'build-session',data:[
          {id:'agent-first',role:'assistant',content:reads>1?'Agent update':'Agent is building'},
        ]}});
      });
    },
  });
  await ready();
  await draft.fill('Keep the main draft');
  await page.locator('#goals-shortcut').click();
  const goals=page.locator('#goals-panel');
  await expect(goals.getByRole('checkbox',{name:'Show inactive tasks'})).toHaveCount(0);
  await expect(goals.getByRole('heading',{name:'Build',exact:true})).toBeVisible();
  const build=goals.locator('article').filter({has:page.locator('h4').getByText('Build',{exact:true})});
  const toggle=goals.getByRole('button',{name:'2 other blocked tasks'});
  await expect(toggle).toHaveAttribute('aria-expanded','false');
  await expect(goals.getByText('Your action needed')).toBeVisible();
  await expect(build.locator('.delivery-blocked article').first()).toBeHidden();
  await toggle.click();
  const review=build.locator('.delivery-blocked article').filter({has:page.locator('h4').getByText('Review',{exact:true})});
  await expect(review.locator('.delivery-blocked').getByRole('heading',{name:'Publish'})).toBeVisible();
  await expect(review.locator(':scope > .delivery-unblock li')).toHaveText(['Finish “Build”','Finish “Backlog”','Finish “Approval milestone”']);
  const approval=goals.locator('article').filter({has:page.getByRole('heading',{name:'Approve',exact:true})});
  await expect(approval.locator(':scope > .delivery-unblock')).toHaveText('Your action neededApprove the staging deployment in GitHub.What do you recommend?Keep this on hold');

  await expect(goals.getByRole('heading',{name:'Review',exact:true})).toHaveCount(1);
  await expect(goals.getByRole('heading',{name:'Backlog',exact:true})).toBeVisible();
  const link=goals.getByRole('link',{name:'build-session'});
  await expect(link).toBeHidden();
  await build.locator(':scope > .delivery-details > summary').click();
  await expect(goals.locator('.delivery-sessions time')).toHaveAttribute('datetime',startedAt);
  await expect(goals.locator('.delivery-sessions')).toContainText('2m elapsed');
  const evidence=process.env.NED_UI_EVIDENCE_DIR;
  if(evidence)await page.screenshot({path:join(evidence,'active-goals-desktop.png')});
  await page.setViewportSize({width:390,height:844});
  await page.locator('#mobile-goals-nav').click();
  const reviewWidth=(await review.boundingBox()).width;
  const nestedWidth=(await review.locator(':scope > .delivery-blocked').boundingBox()).width;
  assert.ok(nestedWidth>=reviewWidth-24,'nested work spans the row on mobile');
  await link.click();
  const chat=page.getByRole('region',{name:'Agent session'});
  await expect(chat).toContainText('agent:builder · build-session');
  await expect(chat).toContainText('Agent is building');
  await expect(draft).toBeHidden();
  await expect(chat).toContainText('Agent update',{timeout:10000});
  assert.equal(await page.evaluate(()=>globalThis.document.documentElement.scrollWidth<=globalThis.innerWidth),true);
  if(evidence)await page.screenshot({path:join(evidence,'agent-session-mobile.png')});
  await chat.getByRole('button',{name:'Back to main chat'}).click();
  await expect(chat).toBeHidden();
  await expect(draft).toHaveValue('Keep the main draft');
  await expect(page.locator('#transcript')).toContainText('Main conversation');
  unavailable=true;
  await page.locator('#mobile-goals-nav').click();
  await link.click();
  await expect(chat).toContainText('Agent session unavailable.');
  await chat.getByRole('button',{name:'Back to main chat'}).click();
  await expect(draft).toBeFocused();
  assert.equal(turns.length,0);
});


test('TC-062: work projection reports only bound running sessions and their recorded starts',async t=>{
  const {task,core,projectId,databasePath}=await domainFixture(t);
  const item=await core.createTask(projectId,{title:'Build'},'task');
  await core.enroll(projectId,item.id,{enabled:true},'enroll');
  const attempt=await core.createAttempt(projectId,item.id,{instructions:'Fixture'},'attempt');
  await task.startTask(item.id);
  const startedAt='2026-11-27T20:00:00.000Z';
  core.store.updateAttempt(projectId,attempt.id,{state:'running',admissionSentAt:startedAt});
  const relationship={gatewayIdentity:'fixture',profileIdentity:'fixture',workerIndex:0,expectedTitle:'fixture'};
  core.store.bind(projectId,attempt.id,{...relationship,sessionId:'root',role:'worker'});
  core.store.bind(projectId,attempt.id,{...relationship,sessionId:'child',role:'child',parentSessionId:'root'});
  core.store.recordAgentLifecycle(projectId,attempt.id,'child','subagent.start');
  const active=()=>readProjectWork(databasePath,projectId).items.find(row=>row.id===item.id).sessions;
  assert.deepEqual(active().map(({role,sessionId})=>[role,sessionId]),[['child','child'],['worker','root']]);
  assert.equal(active().find(value=>value.sessionId==='root').startedAt,startedAt);
  assert.ok(Number.isFinite(Date.parse(active().find(value=>value.sessionId==='child').startedAt)));
  core.store.recordAgentLifecycle(projectId,attempt.id,'child','subagent.complete');
  assert.deepEqual(active().map(value=>value.sessionId),['root']);
  core.store.updateAttempt(projectId,attempt.id,{state:'failed'});
  assert.deepEqual(active(),[]);
});

test('TC-062: unfinished tasks are ordered and goal counts stay visible on desktop and mobile',{timeout:30000},async t=>{
  const goal=(id,title,status='planned',parentId=null)=>({id,title,type:'goal',status,parentId,dependsOn:[]});
  const task=(id,parentId,status,priority=2,createdAt='2026-11-27')=>({id,title:id,type:'task',status,parentId,dependsOn:[],priority,createdAt});
  const titles=['Empty goal','Ready goal','Parent goal','Nested goal','Unfinished goal'];
  const items=[goal('empty',titles[0]),goal('idle',titles[1]),task('Later priority','idle','ready',3),
    task('Oldest high priority','idle','ready',0,'2026-11-26'),task('Second high priority','idle','claimed',0),
    task('First high priority','idle','blocked',0),task('Working task','idle','working',4),
    goal('parent',titles[2]),goal('nested',titles[3],'planned','parent'),task('Blocked task','nested','blocked'),
    goal('unfinished',titles[4]),task('Completed task','unfinished','done'),
    goal('finished','Finished goal','done'),task('Archived task','finished','done')];
  const {page,ready}=await browserChat(t,{preparePage:page=>page.route('**/api/v1/projects/work',route=>
    route.fulfill({json:{projects:[{id:'alpha',name:'Alpha',items}]}}))});
  await ready();await page.locator('#goals-shortcut').click();
  const goals=page.locator('#goals-panel');
  const readyGoal=goals.locator('.delivery-goal').filter({has:page.getByRole('heading',{name:'Ready goal',exact:true})});
  const taskNames=['Working task','Oldest high priority','Second high priority','Later priority','First high priority'];
  for(const width of [1280,390]){
    await page.setViewportSize({width,height:844});
    if(width===390)await page.locator('#mobile-goals-nav').click();
    await expect(goals.getByRole('checkbox',{name:'Show inactive tasks'})).toHaveCount(0);
    for(const title of titles)await expect(goals.getByRole('heading',{name:title,exact:true})).toBeVisible();
    await expect(goals.locator('.delivery-goal > h3').first()).toHaveText('Ready goal');
    await expect(readyGoal.locator('article h4')).toHaveText(taskNames);
    const passiveGoal=goals.locator('.delivery-goal').filter({has:page.getByRole('heading',{name:'Parent goal',exact:true})});
    const disclosure=passiveGoal.getByRole('button',{name:'1 blocked task'});
    if(width!==390)await disclosure.click();
    await expect(disclosure).toHaveAttribute('aria-expanded','true');
    const blocked=goals.locator('article').filter({has:page.getByRole('heading',{name:'Blocked task',exact:true})});
    await expect(blocked.locator(':scope > .delivery-unblock')).toHaveText('No next step has been recorded.');

    await expect(goals.getByRole('heading',{name:'Finished goal',exact:true})).toHaveCount(0);
    const completed=goals.locator('.delivery-completed').filter({hasText:'Completed task'});
    await expect(completed.locator('article')).toBeHidden();
    await completed.locator(':scope > summary').click();
    await expect(completed.getByRole('heading',{name:'Completed task',exact:true})).toBeVisible();
    await completed.locator(':scope > summary').click();
    await expect(goals.locator('.delivery-goal').filter({has:page.getByRole('heading',{name:'Empty goal',exact:true})})).toContainText('0 left');
    const toggle=readyGoal.getByRole('button',{name:'Ready goal'});
    await toggle.click();
    await expect(readyGoal.getByText('1 working · 5 left')).toBeVisible();
    await expect(readyGoal.locator('article').first()).toBeHidden();
    await toggle.click();
    await expect(readyGoal.getByRole('heading',{name:'Working task',exact:true})).toBeVisible();
    assert.equal(await page.evaluate(()=>globalThis.document.documentElement.scrollWidth<=globalThis.innerWidth),true);
    const evidence=process.env.NED_UI_EVIDENCE_DIR;
    if(evidence)await page.screenshot({path:join(evidence,`goals-priority-${width}.png`)});

  }
});

test('TC-062: work projection returns recorded blocker guidance only for blocked tasks',async t=>{
  const {core,task,projectId,databasePath}=await domainFixture(t);
  const item=await core.createTask(projectId,{title:'Approve release'},'approval');
  await task.blockTask(item.id,{reason:'Approve the release in GitHub.',service:'github'});
  const current=()=>readProjectWork(databasePath,projectId).items.find(row=>row.id===item.id);
  assert.equal(current().status,'blocked');
  assert.deepEqual(current().blocker,{reason:'Approve the release in GitHub.',requiresUserAction:true});
  const choices=['Schedule Friday','Stay on hold'];
  await task.blockTask(item.id,{reason:'Choose a window.',choices});
  assert.deepEqual(current().blocker,{reason:'Choose a window.',requiresUserAction:true,choices});
  await task.unblockTask(item.id);
  assert.equal(current().blocker,undefined);
  core.store.sql.prepare('UPDATE ned_work_items SET blocker=? WHERE project_id=? AND id=?')
    .run('{',projectId,item.id);
  assert.equal(current().status,'blocked');
  assert.equal(current().blocker,undefined);
});
