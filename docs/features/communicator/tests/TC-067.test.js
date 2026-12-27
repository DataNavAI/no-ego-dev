import test from 'node:test';
import assert from 'node:assert/strict';
import {mountProjectWork} from '../../../../apps/com/src/public/project-work.js';
import {browserChat,expect} from './browser-chat-fixture.js';

test('TC-067: visible activation refreshes immediately and coalesces overlapping reads',async()=>{
 const events=new Map(),windowEvents=new Map(),timers=new Map(),requests=[];
 const node=()=>({replaceChildren(){},contains(){return false;},setAttribute(){},append(){},addEventListener(){}});
 const panel={...node(),hidden:true,ancestorHidden:false,closest(){return this.ancestorHidden?{}:null;}};
 const document={hidden:false,createElement:node,getElementById:id=>id==='goals-panel'?panel:['projects-panel','left-pane'].includes(id)?null:node(),addEventListener:(key,fn)=>events.set(key,fn),defaultView:{addEventListener:(key,fn)=>windowEvents.set(key,fn),setInterval:(fn,ms)=>timers.set(ms,fn)}};
 mountProjectWork({document,fetch:url=>new Promise(resolve=>requests.push({url,resolve}))});
 const finish=async()=>{requests.at(-1).resolve({ok:false,json:async()=>({})});await new Promise(resolve=>setImmediate(resolve));};
 await finish();
 const trigger=()=>{events.get('ned-context-layout')?.();windowEvents.get('focus')?.();events.get('visibilitychange')?.();timers.get(5000)();};
 trigger();assert.equal(requests.length,1,'hidden Goals does not fetch');
 panel.hidden=false;events.get('ned-context-layout')?.();assert.equal(requests.length,2,'opening Goals fetches without a timer');
 trigger();assert.equal(requests.length,2,'one active read');await finish();assert.equal(requests.length,3,'one queued read');await finish();
 panel.ancestorHidden=true;trigger();assert.equal(requests.length,3);panel.ancestorHidden=false;
 document.hidden=true;trigger();assert.equal(requests.length,3);document.hidden=false;
 events.get('visibilitychange')?.();assert.equal(requests.length,4,'foreground refresh');await finish();
 windowEvents.get('focus')?.();assert.equal(requests.length,5,'focus refresh');await finish();
 timers.get(5000)();assert.equal(requests.length,6,'visible fallback retained');await finish();
});

test('TC-067: opening Goals and focusing renders current work without waiting for polling',{timeout:30000},async t=>{
 let title='Initial goal';
 const f=await browserChat(t,{preparePage:async page=>{
  await page.clock.install();
  await page.route('**/api/v1/workspace/events',route=>route.fulfill({status:503,body:'Disconnected'}));
  await page.route('**/api/v1/projects/work',route=>route.fulfill({json:{projects:[{id:'alpha',name:'Alpha',items:[{id:'goal',title,type:'goal',status:'planned',parentId:null,dependsOn:[]},{id:'task',title:'Build',type:'task',status:'working',parentId:'goal',dependsOn:[]}]}]}}));
 }});
 await f.ready();const {page}=f;
 await page.locator('#goals-pane-tab').click();await expect(page.getByRole('button',{name:title,exact:true})).toBeVisible();
 await page.clock.pauseAt(await page.evaluate(()=>Date.now()+1000));
 await f.draft.fill('Keep this draft');await page.locator('#projects-tab').click();
 title='Updated while away';await page.locator('#goals-pane-tab').click();await expect(page.getByRole('button',{name:title,exact:true})).toBeVisible({timeout:2000});
 title='Updated on focus';await page.evaluate(()=>globalThis.dispatchEvent(new Event('focus')));await expect(page.getByRole('button',{name:title,exact:true})).toBeVisible({timeout:2000});
 title='Updated by fallback';await page.clock.runFor(5000);await expect(page.getByRole('button',{name:title,exact:true})).toBeVisible();
 await expect(f.draft).toHaveValue('Keep this draft');assert.deepEqual(f.errors,[]);
});
