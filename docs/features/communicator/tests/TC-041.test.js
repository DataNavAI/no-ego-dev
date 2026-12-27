import test from 'node:test';
import assert from 'node:assert/strict';
import {browserChat,expect} from './browser-chat-fixture.js';
const item=(id,type='task',status='ready',parentId=null)=>({id,title:id,type,status,parentId,priority:2,createdAt:'2026-11-07',dependsOn:[]});
test('TC-041: Projects shows the most recent change, follows live updates and links back to Goals',async t=>{
 const dir=process.env.NED_PROJECTS_VIDEO_DIR;
 const viewport=process.env.NED_PROJECTS_MOBILE?{width:390,height:844}:{width:1280,height:900};
 const pause=async()=>{if(dir)await new Promise(resolve=>setTimeout(resolve,1050));};
 const projects=[
  {id:'studio',name:'Sketchbook',items:[]},
  {id:'news',name:'Korean Ground News',items:[
    {...item('launch','goal','planned'),title:'Launch the daily edition'},
    {...item('story','task','blocked','launch'),title:'Restore the morning edition',blocker:{reason:'Choose a publishing schedule.'}}
  ],activity:[{itemId:'story',sequence:1,time:'2026-12-23T12:00:00Z'}]},
  {id:'garden',name:'Pocket Garden',items:[{...item('story','task','done'),title:'Added weekly watering reminders',delivery:{impact:'Gardeners can now set a reminder for each plant.',updatedAt:'2026-12-24T12:10:00Z'}}],
   activity:[{itemId:'story',sequence:2,time:'2026-12-24T12:00:00Z'}]},
 ];
 let error=false;
 const f=await browserChat(t,{viewport,recordVideo:dir?{dir,size:viewport}:undefined,existing:true,
  rows:[{id:1,role:'user',content:'What changed this week?'},{id:2,role:'assistant',content:'Open Projects to see the latest update for each project.'}],
  preparePage:page=>page.route('**/api/v1/projects/work',route=>route.fulfill(error?{status:503,json:{}}:{json:{projects}}))});
 await f.ready();const {page}=f;
 await f.draft.fill('Keep this draft');
 await page.locator(viewport.width<768?'#mobile-projects-nav':'#projects-shortcut').click();
 const panel=page.locator('#projects-panel'),names=panel.locator('h3');
 await expect(names).toHaveText(['Pocket Garden','Korean Ground News','Sketchbook']);
 await expect(panel).toContainText('No updates yet.');
 await expect(panel).toContainText('Gardeners can now set a reminder for each plant.');
 await expect(panel.locator('time').first()).toHaveAttribute('datetime','2026-12-24T12:10:00.000Z');
 await expect(panel).toContainText('Choose a publishing schedule.');
 await expect(page.locator('#preview-tab,#dashboard-tab,#preview-panel,#dashboard')).toHaveCount(0);
 await pause();
 if(dir)await page.screenshot({path:dir+'/projects.png'});
 const refresh=()=>page.locator('#project').evaluate(node=>node.dispatchEvent(new Event('ned-work-refresh')));
 const news=projects[1],story=news.items[1];
 story.status='working';news.activity[0].time='2026-12-25T12:00:00Z';
 await refresh();
 await expect(names.first()).toHaveText(news.name);
 await expect(panel).not.toContainText('Choose a publishing schedule.');
 await expect(panel).toContainText('In progress');
 await pause();
 await panel.getByRole('button',{name:/Restore the morning/}).click();
 await expect(page.locator('#goals-panel').getByRole('heading',{name:story.title})).toBeFocused();
 await pause();
 await page.locator('#projects-tab').click();
 story.title='<img src=x onerror=alert(1)>';await refresh();
 await expect(panel).toContainText(story.title);await expect(panel.locator('img')).toHaveCount(0);
 error=true;await refresh();await expect(panel).toContainText('Could not load projects');
 error=false;story.title='Restore the morning edition';await panel.getByText('Retry').click();
 await expect(names).toHaveCount(3);
 await pause();
 await page.setViewportSize({width:320,height:760});
 if(viewport.width>=768)await expect(page.locator('#mobile-chat-nav')).toHaveAttribute('aria-current','page');
 await page.locator('#mobile-projects-nav').click();
 await expect(panel).toBeVisible();
 assert.equal(await panel.evaluate(node=>node.scrollWidth<=node.clientWidth+1),true);
 await page.locator('#mobile-chat-nav').click();
 await expect(f.draft).toHaveValue('Keep this draft');
 assert.deepEqual(f.errors,[]);
});

test('TC-041: progress counts executable leaves once and handles empty, completed and invalid graphs',async()=>{
  const {dashboardModel}=await import('../../../../apps/com/src/public/dashboard-model.js');
  const items=[item('goal','goal','planned'),item('sub','subgoal','planned','goal'),item('container','task','working','sub'),item('leaf','issue','done','container'),item('blocked','task','blocked','goal'),item('active','task','working'),item('empty','goal','planned')];
  const model=dashboardModel(items);
  assert.deepEqual([model.total,model.completed,model.active,model.blocked,model.openGoals],[3,1,1,1,2]);
  assert.equal(model.items.find(row=>row.id==='goal').status,'blocked');
  assert.deepEqual(model.progressById.get('goal'),{total:2,completed:1,active:0,blocked:1});
  assert.equal(dashboardModel([]).total,0);assert.equal(dashboardModel([item('done','task','done')]).completed,1);
  assert.equal(dashboardModel([item('empty','goal','done')]).openGoals,0);
  for(const invalid of [[item('a'),item('a')],[item('a','task','unknown')],[item('a','task','ready','missing')],[{...item('a'),dependsOn:['a']}],null])assert.throws(()=>dashboardModel(invalid));
  const hostile='<img src=x onerror=alert(1)>';assert.equal(dashboardModel([item(hostile)]).total,1);
});


test('TC-041: repeated refreshes share a pending read and queue one follow-up read',async()=>{
  const {mountProjectWork}=await import('../../../../apps/com/src/public/project-work.js');
  const listeners=new Map(),requests=[];
  const node=()=>({replaceChildren(){},contains(){return false;},setAttribute(){},append(){},addEventListener(){},textContent:''});
  const project={value:'alpha',addEventListener(type,callback){listeners.set(type,callback);}};
  const container=node(),dashboard=node();
  const document={createElement:node,getElementById:id=>id==='project'?project:id==='project-work'?container:dashboard,addEventListener(){}};
  mountProjectWork({document,fetch:url=>new Promise(resolve=>requests.push({url,resolve}))});
  listeners.get('ned-work-refresh')();listeners.get('ned-work-refresh')();assert.equal(requests.length,1);
  assert.equal(requests[0].url,'/api/v1/projects/work');
  requests[0].resolve({ok:false,json:async()=>({})});await new Promise(resolve=>setImmediate(resolve));
  assert.equal(requests.length,2,'overlapping invalidations queue one follow-up read');
  requests[1].resolve({ok:false,json:async()=>({})});await new Promise(resolve=>setImmediate(resolve));
  listeners.get('ned-work-refresh')();assert.equal(requests.length,3,'failed read permits explicit recovery');
});
