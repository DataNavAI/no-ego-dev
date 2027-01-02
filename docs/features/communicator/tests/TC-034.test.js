import {fetch} from '../../ned-api/tests/auth-client.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {fixture} from './fixtures.js';
import {endStream} from './stream-fixtures.js';
import {executionPlan} from '../../../../apps/com/src/public/work-plan.js';
import {resolveWorkReferences} from '../../../../apps/com/src/work-references.js';
import {chatHarness} from './chat-harness.js';
const item=(id,status='ready',extra={})=>({id,title:id,type:'task',status,parentId:null,priority:2,createdAt:'2026-10-29',dependsOn:[],...extra});
test('TC-034: default plan hides completion, retains ancestors and orders prerequisites before dependents',()=>{
 const items=[item('later','ready',{priority:0,dependsOn:['first']}),item('completed','done'),item('active','working'),item('first'),item('goal','done',{type:'goal'}),item('nested','ready',{parentId:'goal'})];
 const plan=executionPlan(items);const ids=plan.items.map(x=>x.id);
 assert.ok(!ids.includes('completed'));assert.ok(ids.includes('goal'));assert.ok(ids.indexOf('first')<ids.indexOf('later'));assert.equal(ids[0],'active');
 assert.equal(plan.total,5);assert.equal(plan.completed,1);assert.equal(plan.active,1);
 assert.equal(executionPlan(items,true).items.length,6);
 assert.equal(executionPlan([item('done','done')]).items.length,0);
 assert.throws(()=>executionPlan([item('a','ready',{dependsOn:['b']}),item('b','ready',{dependsOn:['a']})]));
});
test('TC-034: authoritative references stay project-scoped and invalid data never reaches gateway',async t=>{
 const calls=[];const gateway=http.createServer(async(req,res)=>{let body='';for await(const chunk of req)body+=chunk;calls.push(JSON.parse(body));endStream(res,'s1','Confirmed');});
 await new Promise(resolve=>gateway.listen(0,'127.0.0.1',resolve));t.after(()=>new Promise(resolve=>{gateway.close(resolve);gateway.closeAllConnections();}));
 const f=await fixture(t,{gateway:{env:{NED_HERMES_URL:`http://127.0.0.1:${gateway.address().port}`,NED_HERMES_API_KEY:'synthetic'}}});
 f.writer.connection.prepare("INSERT INTO ned_work_items(project_id,id,type,title,description,priority,state,created_by,created_at,updated_at) VALUES('project-1','task-sentinel','task','Other project task','PRIVATE DESCRIPTION',2,'open','fixture','2026-10-29','2026-10-29')").run();
 const ref={projectId:'project-0',itemId:'task-sentinel'};
 const resolved=resolveWorkReferences([ref],'Discuss',f.databasePath);assert.match(resolved,/Private task/);assert.doesNotMatch(resolved,/Other project task|Keep private/);assert.ok(resolved.includes(f.roots[0]));
 const other=resolveWorkReferences([{...ref,projectId:'project-1'}],'',f.databasePath);assert.match(other,/Other project task/);assert.doesNotMatch(other,/Private task/);
 const send=references=>fetch(f.app.url+'/api/v1/chat/sessions/s1/chat',{method:'POST',headers:{Origin:f.app.url,'Content-Type':'application/json'},body:JSON.stringify({input:'',references})});
 for(const bad of [[{...ref,itemId:'missing'}],[{...ref,title:'Spoof'}],[ref,ref],Array.from({length:9},()=>ref),{},null]){
  const response=await send(bad);assert.equal(response.status,400);assert.equal(calls.length,0);
 }
 const response=await send([ref]);assert.equal(response.status,202);const {turn}=await response.json();
 const events=await fetch(`${f.app.url}/api/v1/chat/sessions/s1/turns/${turn.id}/events`);await events.text();
 assert.equal(calls.length,1);assert.match(JSON.stringify(calls[0]),/NED_WORK_REFERENCES/);assert.match(JSON.stringify(calls[0]),/task-sentinel/);
});
test('TC-034: reference pills deduplicate, preserve identity/draft on failure and clear after confirmed success',async()=>{
 const h=await chatHarness({references:true}),get=id=>h.elements.get(id);
 await h.respond({session:{id:'nedcom-main',title:'NED Chat',source:'api_server'}});await h.respond({data:[]});
 get('chat-message').value='What remains?';
 const add=detail=>h.document.dispatchEvent({type:'ned-reference-work',detail});
 const ref={projectId:'a',itemId:'same',title:'Plan task',projectName:'Alpha'};
 add(ref);add(ref);assert.equal(get('chat-task-references').children.length,1);assert.equal(get('chat-message').value,'What remains?');
 add({...ref,projectId:'b',projectName:'Beta'});assert.equal(get('chat-task-references').children.length,2);
 get('chat-task-references').children[1].children[2].click();assert.equal(get('chat-task-references').children.length,1);
 get('chat-form').dispatch('submit');assert.deepEqual(JSON.parse(h.requests[0].options.body),{input:'What remains?',references:[{projectId:'a',itemId:'same'}]});
 await h.respond({error:{code:'invalid_reference',message:'Remove stale reference.'}},400);
 assert.equal(get('chat-task-references').children.length,1);assert.equal(get('chat-message').value,'What remains?');assert.equal(get('chat-send').disabled,false);
 const id='00000000-0000-0000-0000-000000000001';get('chat-form').dispatch('submit');
 add({...ref,itemId:'next',title:'Next draft task'});assert.equal(get('chat-task-references').children.length,1);
 await h.respond({turn:{id,status:'pending'}});await h.respond({turn:{id,status:'completed'},session_id:'nedcom-main',message:{content:'Confirmed'}});await h.respond({data:[{id:1,role:'assistant',content:'Confirmed'}]});
 assert.equal(get('chat-task-references').children.length,1);assert.equal(get('chat-task-references').children[0].children[0].textContent,'Next draft task');assert.equal(get('chat-message').value,'');
 get('chat-task-references').children[0].children[2].click();add(ref);get('chat-message').value='';get('chat-message').dispatch('keydown',{key:'Enter'});assert.equal(h.requests.length,1,'reference-only message is accepted by composer');
 await h.respond({error:{code:'invalid_reference',message:'Stale'}},400);
});
test('TC-034: rendered nested task order survives dependencies across goal branches',async()=>{
 const {renderProjectWork}=await import('../../../../apps/com/src/public/project-work.js');
 const create=tag=>({tag,dataset:{},children:[],textContent:'',setAttribute(){},addEventListener(){},append(...nodes){this.children.push(...nodes);},replaceChildren(...nodes){this.children=nodes;}});
 const document={createElement:create},container=create('div');
 const items=[item('goal-a','planned',{type:'goal'}),item('a1','ready',{parentId:'goal-a',priority:0}),item('a2','ready',{parentId:'goal-a',priority:0,dependsOn:['b1']}),item('goal-b','planned',{type:'goal'}),item('b1','ready',{parentId:'goal-b'})];
 renderProjectWork(document,container,{projectId:'a',items});
 const buttons=[];function walk(node){if(node.tag==='button'&&node.dataset.kind==='task')buttons.push(node.textContent);for(const child of node.children)walk(child);}walk(container);
 assert.deepEqual(buttons,['a1','b1','a2']);
});
test('TC-034: uncertain delivery retains references and locks replay/removal',async()=>{
 const h=await chatHarness({references:true}),get=id=>h.elements.get(id);
 await h.respond({session:{id:'nedcom-main',title:'NED Chat',source:'api_server'}});await h.respond({data:[]});
 h.document.dispatchEvent({type:'ned-reference-work',detail:{projectId:'a',itemId:'task',title:'Task',projectName:'Alpha'}});
 get('chat-message').value='Keep draft';get('chat-form').dispatch('submit');
 const id='00000000-0000-0000-0000-000000000002';await h.respond({turn:{id,status:'pending'}});await h.respond({},503);
 assert.equal(h.requests[0].url,`/api/v1/chat/sessions/nedcom-main/turns/${id}/events`);await h.respond({},503);
 for(const delay of [250,750,1500]){
   assert.equal(h.delays()[0],delay);
   await h.tick();assert.equal(h.requests[0].url,`/api/v1/chat/sessions/nedcom-main/turns/${id}/events`);
   await h.respond({},503);
 }
 assert.equal(get('chat-task-references').children.length,1);assert.equal(get('chat-message').value,'');assert.equal(get('chat-send').disabled,true);
 get('chat-task-references').children[0].children[2].click();assert.equal(get('chat-task-references').children.length,1);get('chat-form').dispatch('submit');assert.equal(h.requests.length,0);
});

test('TC-034: queued task references travel with their own turn and do not replace a later draft',async()=>{
 const h=await chatHarness({references:true}),get=id=>h.elements.get(id);
 const session={id:'nedcom-main',title:'NED Chat',source:'api_server'};
 const first='00000000-0000-0000-0000-000000000003';
 await h.respond({session});await h.respond({data:[]});
 get('chat-message').value='First turn';get('chat-form').dispatch('submit');
 await h.respond({turn:{id:first,status:'pending'}});
 h.document.dispatchEvent({type:'ned-reference-work',detail:{projectId:'a',itemId:'queued',title:'Queued task',projectName:'Alpha'}});
 get('chat-form').dispatch('submit');
 assert.equal(get('chat-task-references').children.length,0);
 assert.equal(h.requests.length,1,'only the active stream is open');
 h.document.dispatchEvent({type:'ned-reference-work',detail:{projectId:'a',itemId:'later',title:'Later draft task',projectName:'Alpha'}});
 await h.respond({turn:{id:first,status:'completed'},session_id:session.id,message:{role:'assistant',content:'First response'}});
 await h.respond({data:[{id:1,role:'assistant',content:'First response'}]});
 assert.deepEqual(JSON.parse(h.requests[0].options.body),{input:'',references:[{projectId:'a',itemId:'queued'}]});
 assert.equal(get('chat-task-references').children[0].children[0].textContent,'Later draft task');
 await h.respond({error:{code:'invalid_reference',message:'Remove stale reference.'}},400);
});

test('TC-034: Reply previews visible text and sends quoted follow-ups directly to the active turn',async t=>{
 const {browserChat,expect}=await import('./browser-chat-fixture.js');
 const dir=process.env.NED_UI_VIDEO_DIR;
 const viewport=process.env.NED_GOALS_MOBILE?{width:390,height:844}:{width:1280,height:900};
 const pause=async()=>{if(dir)await new Promise(resolve=>setTimeout(resolve,1100));};
 const steered=[];
 const {page,draft,ready,turns,errors}=await browserChat(t,{onSteer:text=>steered.push(text),existing:true,viewport,recordVideo:dir?{dir,size:viewport}:undefined,rows:[
   {id:1,role:'user',content:'Check the layout'},
   {id:2,role:'assistant',content:'Two **mockups** are ready'},
 ]});
 await ready();
 const reply=role=>page.locator('#transcript .'+role+'-message').first().getByRole('button',{name:'Reply',exact:true});
 const preview=page.locator('#chat-task-references');
 await draft.fill('Show me the second one');
 const action=reply('assistant');
 await expect(action).toHaveText('');
 await expect(action).toHaveAttribute('title','Reply');
 const bounds=await action.boundingBox();
 const copy=await page.locator('#transcript .assistant-message .message-copy').first().boundingBox();
 assert.deepEqual([bounds.width,bounds.height,bounds.y],[copy.width,copy.height,copy.y]);
 await reply('user').click();
 await expect(preview).toContainText('Check the layout');
 await reply('assistant').click();
 await expect(preview).not.toContainText('Check the layout');
 await expect(preview).toContainText('Two mockups are ready');
 await expect(draft).toBeFocused();
 await preview.getByRole('button',{name:'Cancel reply'}).click();
 await expect(preview).toBeEmpty();
 await expect(draft).toHaveValue('Show me the second one');
 assert.equal(turns.length,0);
 await reply('assistant').click();
 const checkCorners=async button=>{
   const form=await page.locator('#chat-form').boundingBox();
   const top=await preview.locator('.reply-preview').boundingBox();
   const bottom=await page.locator(button).boundingBox();
   assert.ok(Math.min(top.x-form.x,top.y-form.y,form.x+form.width-top.x-top.width,
     form.x+form.width-bottom.x-bottom.width,form.y+form.height-bottom.y-bottom.height)>=10,
     'reply and primary action stay inset from the composer corners');
 };
 await checkCorners('#chat-send');
 if(dir)await page.screenshot({path:dir+'/completed.png'});
 await pause();
 await draft.press('Enter');
 await expect.poll(()=>turns.length).toBe(1);
 assert.equal(turns[0].input,'> NED: Two mockups are ready\n\nShow me the second one');
 await expect(preview).toBeEmpty();
 turns[0].partial();
 await reply('user').click();
 const max=8000-'> User: Check the layout\n\n'.length;
 const atLimit='🙂'.repeat(Math.floor(max/2))+'x'.repeat(max%2);
 await draft.fill(atLimit+'x');
 await expect(page.locator('#chat-queue-send')).toBeDisabled();
 await expect(page.locator('#chat-send-status')).toContainText('Shorten');
 await draft.press('Enter');
 await expect(page.locator('#chat-queue')).toBeHidden();
 await expect(draft).toHaveValue(atLimit+'x');
 await draft.fill(atLimit);
 await expect(page.locator('#chat-queue-send')).toBeEnabled();
 await draft.fill('Check mobile too');
 await checkCorners('#chat-queue-send');
 await pause();
 await draft.press('Enter');
 await expect(draft).toHaveValue('');
 await expect(page.locator('#chat-queue')).toBeHidden();
 assert.deepEqual(steered,['> User: Check the layout\n\nCheck mobile too']);
 await pause();
 turns[0].finish({steered});
 await expect(page.locator('#chat-send')).toHaveAttribute('aria-label','Send message');
 await page.reload();await ready();
 await expect(page.locator('#transcript .reply-quote')).toHaveText(['NED: Two mockups are ready','You: Check the layout']);
 await expect(preview).toBeEmpty();
 await pause();
 assert.deepEqual(errors,[]);
});
