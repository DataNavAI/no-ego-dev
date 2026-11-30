import test from 'node:test';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {browserChat,expect} from './browser-chat-fixture.js';

test('TC-068: Chat and Goals share verified running and inactive state',{timeout:60000},async t=>{
 for(const width of [1280,390])await t.test(`${width}px`,async t=>{
 let status='claimed',failure=false;
 const title='Make the dashboard metrics-first';
 const projects=()=>[{id:'alpha',name:'Alpha',items:[
  {id:'goal',type:'goal',title:'Monitor product health',status:'planned',parentId:null,dependsOn:[]},
  {id:'task',type:'task',title,status,parentId:'goal',dependsOn:[],executionState:status==='working'?'running':'unbound',sessions:[]},
 ],activity:[{itemId:'task',kind:'task',title,status,time:'2026-11-29T10:00:00Z',sequence:1}]}];
 const f=await browserChat(t,{viewport:{width,height:900},preparePage:async page=>{
  await page.clock.install();
  await page.route('**/api/v1/projects',route=>route.fulfill({json:{projects:[{id:'alpha',name:'Alpha'}]}}));
  await page.route('**/api/v1/workspace/events',route=>route.fulfill({status:503,body:'Disconnected'}));
  await page.route('**/api/v1/projects/work',route=>route.fulfill(failure?{status:503,json:{}}:{json:{projects:projects()}}));
 }});
 const {page}=f;await f.ready();
 await page.locator('#project').evaluate(node=>{node.value='alpha';node.dispatchEvent(new Event('change'));});
 const activity=page.locator('#chat-activity-content'),goals=page.locator('#goals-panel');
 await expect(activity).toContainText('Task · Claimed');await expect(activity).not.toContainText('In progress');
 await page.clock.pauseAt(await page.evaluate(()=>Date.now()+1000));
 await f.draft.fill('Keep my draft');
 const openGoals=()=>page.locator(width<768?'#mobile-goals-nav':'#goals-shortcut').click();
 const openChat=()=>page.locator(width<768?'#mobile-chat-nav':'#context-close').click();
 await openGoals();await expect(goals).toContainText('No task working now.');
 await expect(goals.getByRole('heading',{name:title,exact:true})).toHaveCount(0);
 await goals.getByRole('checkbox',{name:'Show inactive tasks'}).check();
 await expect(goals.locator('article')).toContainText('Claimed');
 await openChat();
 status='working';await page.clock.runFor(5000);
 await expect(activity).toContainText('Task · In progress');
 await expect(goals.locator('article')).toContainText('Working');
 status='claimed';await page.clock.runFor(5000);
 await expect(activity).toContainText('Task · Claimed');await expect(activity).not.toContainText('In progress');
 await openGoals();await expect(goals.locator('article')).toContainText('Claimed');
 await expect(goals.getByRole('checkbox',{name:'Show inactive tasks'})).toBeChecked();
 if(process.env.NED_UI_EVIDENCE_DIR)await page.screenshot({path:join(process.env.NED_UI_EVIDENCE_DIR,`consistent-goals-${width}.png`)});
 failure=true;await page.locator('#project').evaluate(node=>node.dispatchEvent(new Event('ned-work-refresh')));
 await expect(activity).toHaveText('Updates unavailable.');await expect(goals).toContainText('Progress could not be loaded.');
 failure=false;await page.locator('#project').evaluate(node=>node.dispatchEvent(new Event('ned-work-refresh')));
 await expect(activity).toContainText('Task · Claimed');await expect(goals.locator('article')).toContainText('Claimed');
 await openChat();await expect(f.draft).toHaveValue('Keep my draft');
 if(process.env.NED_UI_EVIDENCE_DIR)await page.screenshot({path:join(process.env.NED_UI_EVIDENCE_DIR,`consistent-chat-${width}.png`)});
 assert.ok(!f.network.includes('/api/v1/activity/events'),'no independent status stream');assert.deepEqual(f.errors,[]);
});
});
