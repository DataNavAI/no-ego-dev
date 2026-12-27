import test from 'node:test';
import assert from 'node:assert/strict';
import {chatHarness} from './chat-harness.js';

const page=(start,count=50)=>Array.from({length:count},(_,index)=>({id:start+index,role:'assistant',content:`Message ${start+index}`}));
const turnId='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
async function exhaustUnavailable(chat){await chat.respond({},503);await chat.tick();await chat.respond({},503);await chat.tick();await chat.respond({},503);}
test('TC-010: transient history failures retry the same read twice while input stays disabled',async()=>{
  const chat=await chatHarness();await chat.respond({session:{id:'nedcom-main',title:'NED Chat',source:'api_server'}});
  await chat.respond({},502);assert.deepEqual(chat.delays(),[250]);assert.equal(chat.elements.get('chat-message').disabled,true);assert.equal(chat.elements.get('chat-retry').hidden,true);
  await chat.tick();assert.equal(chat.requests[0].url,'/api/v1/chat/sessions/nedcom-main/messages?offset=0');
  await chat.respond({},504);assert.deepEqual(chat.delays(),[750]);await chat.tick();
  assert.equal(chat.requests[0].url,'/api/v1/chat/sessions/nedcom-main/messages?offset=0');await chat.respond({data:page(1,1)});
  assert.equal(chat.elements.get('chat-message').disabled,false);assert.equal(chat.elements.get('transcript').children.length,1);assert.deepEqual(chat.delays(),[]);
});
test('TC-010: fixed-session transient network errors are bounded but authorization, timeout and malformed data are not retried',async()=>{
  const chat=await chatHarness();await chat.fail(new TypeError('Failed to fetch'));
  assert.deepEqual(chat.delays(),[250]);await chat.tick();assert.equal(chat.requests[0].url,'/api/v1/chat/sessions/fixed');await chat.respond({},503);await chat.tick();await chat.respond({},502);
  assert.equal(chat.elements.get('chat-retry').hidden,false);assert.equal(chat.elements.get('chat-message').disabled,true);assert.deepEqual(chat.delays(),[]);assert.equal(chat.requests.length,0);
  for(const status of [400,401,403]){const denied=await chatHarness();await denied.respond({},status);assert.deepEqual(denied.delays(),[]);assert.equal(denied.elements.get('chat-retry').hidden,false);}
  for(const name of ['TimeoutError','AbortError']){const timeout=await chatHarness();await timeout.fail(Object.assign(new Error('PRIVATE'),{name}));assert.deepEqual(timeout.delays(),[]);assert.equal(timeout.elements.get('chat-retry').hidden,false);}
  const malformed=await chatHarness();await malformed.respond({session:{id:'wrong'}});assert.deepEqual(malformed.delays(),[]);assert.equal(malformed.requests.length,0);assert.equal(malformed.elements.get('chat-retry').hidden,false);
});
test('TC-010: composer resizes multiline input and shrinks after a confirmed send',async()=>{
  const {elements,respond}=await selected();const draft=elements.get('chat-message');
  draft.value='First\nSecond\nThird';draft.measuredScrollHeight=90;draft.dispatch('input');
  assert.equal(draft.style.height,'90px');
  draft.clientWidth=0;draft.measuredScrollHeight=0;draft.dispatch('input');
  assert.equal(draft.style.height,'90px');
  draft.clientWidth=390;
  draft.value='Short';draft.measuredScrollHeight=34;draft.dispatch('input');
  assert.equal(draft.style.height,'34px');
  draft.value='First\nSecond';draft.measuredScrollHeight=62;draft.dispatch('input');
  elements.get('chat-form').dispatch('submit');
  await respond({turn:{id:turnId,status:'pending'}},202);
  await respond({turn:{id:turnId,status:'completed'},message:{content:'Done'},session_id:'nedcom-main'});
  draft.measuredScrollHeight=34;
  await respond({data:page(952)});
  assert.equal(draft.value,'');assert.equal(draft.style.height,'34px');
});
test('TC-010: send restores composer focus after settlement without stealing intentionally moved focus',async()=>{
  for(const moved of [false,true]){
    const {elements,document,respond}=await selected();const draft=elements.get('chat-message');
    draft.value='Focus after send';elements.get('chat-send').focus();
    elements.get('chat-form').dispatch('submit');
    if(moved)elements.get('transcript').focus();
    await respond({turn:{id:turnId,status:'pending'}},202);
    await respond({turn:{id:turnId,status:'completed'},message:{content:'Done'},session_id:'nedcom-main'});
    await respond({data:page(952)});
    assert.equal(document.activeElement,moved?elements.get('transcript'):draft);
    assert.equal(draft.disabled,false);
  }
});
test('TC-010: startup ensures the canonical session before history and Reload recovers',async()=>{
  const existing=await chatHarness();
  assert.equal(existing.requests[0]?.url,'/api/v1/chat/sessions/fixed');
  assert.deepEqual(JSON.parse(existing.requests[0].options.body),{});
  await existing.respond({session:{id:'nedcom-main',title:'NED Chat',source:'api_server'}});
  assert.equal(existing.requests[0]?.url,'/api/v1/chat/sessions/nedcom-main/messages?offset=0');
  assert.equal(existing.elements.get('chat-message').disabled,true);
  await existing.respond({data:page(1,1)});
  assert.equal(existing.elements.get('chat-message').disabled,false);
  const failed=await chatHarness();await exhaustUnavailable(failed);
  assert.equal(failed.elements.get('chat-message').disabled,true);
  failed.elements.get('chat-retry').dispatch('click');
  await failed.respond({session:{id:'nedcom-main',title:'NED Chat',source:'api_server'}});
  await failed.respond({data:[]});assert.equal(failed.elements.get('chat-message').disabled,false);
  const historyFailure=await chatHarness();
  await historyFailure.respond({session:{id:'nedcom-main',title:'NED Chat',source:'api_server'}});
  await exhaustUnavailable(historyFailure);
  assert.equal(historyFailure.elements.get('chat-message').disabled,true);
  assert.equal(historyFailure.elements.get('chat-send').disabled,true);
  historyFailure.elements.get('chat-message').value='Do not send without history';
  historyFailure.elements.get('chat-form').dispatch('submit');
  assert.equal(historyFailure.requests.length,0);
  historyFailure.elements.get('chat-retry').dispatch('click');
  await historyFailure.respond({session:{id:'nedcom-main',title:'NED Chat',source:'api_server'}});
  assert.equal(historyFailure.requests[0].url,'/api/v1/chat/sessions/nedcom-main/messages?offset=0');
  await historyFailure.respond({data:[]});
  assert.equal(historyFailure.elements.get('chat-message').disabled,false);
});

test('TC-010: Enter sends once while newline, composition, held keys and empty drafts never send',async()=>{
  const {elements,requests,respond}=await selected();const draft=elements.get('chat-message');draft.value='Keyboard message';
  for(const details of [{key:'Enter',shiftKey:true},{key:'Enter',isComposing:true},{key:'Enter',keyCode:229},{key:'Enter',repeat:true},{key:'a'}]){
    const event=draft.dispatch('keydown',details);assert.equal(Boolean(event.defaultPrevented),false);assert.equal(requests.length,0);
  }
  draft.value='   ';draft.dispatch('keydown',{key:'Enter'});assert.equal(requests.length,0);
  draft.value='Keyboard message';assert.equal(draft.dispatch('keydown',{key:'Enter'}).defaultPrevented,true);
  assert.equal(requests.length,1);assert.equal(JSON.parse(requests[0].options.body).input,'Keyboard message');
  draft.dispatch('keydown',{key:'Enter'});assert.equal(requests.length,1);
  assert.match(elements.get('transcript').textContent,/Keyboard message/);
  await respond({},503);assert.equal(elements.get('chat-send').disabled,true);
  assert.doesNotMatch(elements.get('transcript').textContent,/Keyboard message/);
  draft.dispatch('keydown',{key:'Enter'});assert.equal(requests.length,0);assert.equal(draft.value,'Keyboard message');
});
async function selected(options){const harness=await chatHarness(options);await harness.respond({session:{id:'nedcom-main',title:'NED Chat',source:'api_server'}});await harness.respond({data:page(950)});return harness;}

test('TC-010: uncertain admission keeps the submitted message when a newer draft occupies the composer',async()=>{
  const {elements,requests,respond}=await selected();const draft=elements.get('chat-message');
  draft.value='Original submission';elements.get('chat-form').dispatch('submit');
  draft.value='New unsent draft';draft.dispatch('input');
  await respond({},503);
  assert.equal(draft.value,'New unsent draft');
  assert.match(elements.get('transcript').textContent,/Original submission/);
  assert.doesNotMatch(elements.get('transcript').textContent,/New unsent draft/);
  assert.equal(elements.get('chat-send').disabled,true);assert.equal(requests.length,0);
});

test('TC-010: controller sends once, keeps an acknowledged message out of the draft and refreshes confirmed history without replay',async()=>{
  const harness=await selected();const {elements,requests,respond}=harness;
  elements.get('chat-message').value='Retain this message';
  elements.get('chat-form').dispatch('submit');elements.get('chat-form').dispatch('submit');
  assert.equal(requests.length,1);assert.equal(JSON.parse(requests[0].options.body).input,'Retain this message');
  assert.equal(elements.get('chat-send').disabled,false);assert.equal(elements.get('chat-send').attributes['aria-label'],'Stop response');
  await respond({turn:{id:turnId,status:'pending'}},202);
  await respond({turn:{id:turnId,status:'completed'},message:{content:'Delivered'},session_id:'nedcom-main'});
  assert.equal(requests[0].url,'/api/v1/chat/sessions/nedcom-main/messages?offset=0');
  await exhaustUnavailable(harness);
  await harness.tick();await respond({},503);
  assert.equal(elements.get('chat-message').value,'');
  assert.equal(elements.get('chat-retry').hidden,true);
  assert.match(elements.get('chat-status').textContent,/History is out of date/);
  elements.get('latest').dispatch('click');
  assert.equal(requests[0].url,'/api/v1/chat/sessions/nedcom-main/messages?offset=0');
  await respond({data:page(952)});
  assert.equal(elements.get('chat-message').value,'');assert.equal(requests.length,0);
  elements.get('chat-message').value='New draft';elements.get('chat-message').dispatch('input');
  assert.equal(elements.get('chat-send').disabled,false);
});

test('TC-010: controller preserves a reader during a reply until Latest reconciles',async()=>{
  const {elements,requests,respond}=await selected();
  const transcript=elements.get('transcript');const previous=transcript.textContent;
  elements.get('chat-message').value='Reply later';elements.get('chat-form').dispatch('submit');
  transcript.scrollTop=0;
  await respond({turn:{id:turnId,status:'pending'}},202);
  await respond({turn:{id:turnId,status:'completed'},message:{content:'Reply'},session_id:'nedcom-main'});
  assert.equal(transcript.textContent,previous+'YouReply laterNEDReply');assert.equal(transcript.scrollTop,0);assert.equal(requests.length,0);
  assert.equal(elements.get('older').hidden,true);assert.match(elements.get('chat-status').textContent,/New reply/);
  elements.get('latest').dispatch('click');await respond({data:page(952)});
  assert.equal(transcript.scrollCalls.at(-1).behavior,'instant');assert.equal(elements.get('older').hidden,true);
});

test('TC-010: controller pages partial history without duplicates and honors reduced motion',async()=>{
  const {elements,requests,respond}=await selected({reducedMotion:true});
  const transcript=elements.get('transcript');
  for(const [offset,rows] of [[50,page(900)],[100,page(850)],[150,page(800)],[200,page(775,25)]]){
    elements.get('older').dispatch('click');assert.equal(requests[0].url,`/api/v1/chat/sessions/nedcom-main/messages?offset=${offset}`);await respond({data:rows});await respond({data:page(950)});assert.ok(transcript.children.length<=200);
  }
  assert.equal(elements.get('older').hidden,true);
  elements.get('newer').dispatch('click');assert.equal(requests[0].url,'/api/v1/chat/sessions/nedcom-main/messages?offset=0');await respond({data:page(950)});await respond({data:page(950)});
  const contents=transcript.children.map(article=>article.children[1].textContent);
  assert.equal(new Set(contents).size,200);assert.equal(contents[0],'Message 800');assert.equal(contents.at(-1),'Message 999');
  elements.get('latest').dispatch('click');await respond({data:page(950)});
  assert.equal(transcript.scrollCalls.at(-1).behavior,'instant');
});

test('TC-010: controller treats hostile message content as text at the renderer boundary',async()=>{
  const {elements,respond}=await chatHarness();
  await respond({session:{id:'nedcom-main',title:'NED Chat',source:'api_server'}});
  await respond({data:[{id:1,role:'assistant',content:'<img src=x onerror=alert(1)>'}]});
  assert.equal(elements.get('transcript').children[0].children[1].textContent,'<img src=x onerror=alert(1)>');
});

test('TC-010: shifted history is rejected without changing the reader and Latest reconciles',async()=>{
  const {elements,requests,respond}=await selected();const transcript=elements.get('transcript');
  transcript.scrollTop=120;const previous=transcript.textContent;
  elements.get('older').dispatch('click');await respond({data:page(925)});
  assert.equal(transcript.children.length,50);assert.equal(transcript.textContent,previous);assert.equal(transcript.scrollTop,120);
  assert.match(elements.get('chat-status').textContent,/History changed/);assert.equal(elements.get('older').hidden,true);assert.equal(elements.get('newer').hidden,true);assert.equal(requests.length,0);
  elements.get('latest').dispatch('click');await respond({data:page(975)});
  assert.equal(elements.get('older').hidden,true);assert.equal(transcript.children.length,50);
  elements.get('older').dispatch('click');await respond({data:page(925)});await respond({data:page(975)});
  assert.equal(transcript.children.length,100);assert.equal(new Set(transcript.children.map(article=>article.children[1].textContent)).size,100);
});

test('TC-010: a full-page external append is detected by the retained history head',async()=>{
  const {elements,respond,requests}=await selected();const transcript=elements.get('transcript');const previous=transcript.textContent;
  elements.get('older').dispatch('click');await respond({data:page(1000)});
  assert.equal(requests[0].url,'/api/v1/chat/sessions/nedcom-main/messages?offset=0');
  await respond({data:page(1050)});
  assert.equal(transcript.textContent,previous);assert.equal(transcript.children.length,50);assert.match(elements.get('chat-status').textContent,/History changed/);
  assert.equal(elements.get('older').hidden,true);
});

test('TC-010: repeated or missing message IDs never replace a valid transcript',async()=>{
  const {elements,respond}=await selected();const transcript=elements.get('transcript');const previous=transcript.textContent;
  for(const data of [[{id:1,content:'a'},{id:1,content:'b'}],[{content:'missing identity'}]]){
    elements.get('latest').dispatch('click');await respond({data});
    assert.equal(transcript.textContent,previous);assert.match(elements.get('chat-status').textContent,/History changed/);
  }
});

test('TC-010: pending HTTP stream never replays or restores an acknowledged draft after an unknown terminal status',async()=>{
  const {elements,requests,respond}=await selected();
  elements.get('chat-message').value='Long-running request';elements.get('chat-form').dispatch('submit');
  const accepted=await respond({turn:{id:turnId,status:'pending'}},202);
  assert.equal(accepted.options.method,'POST');
  assert.equal(requests[0].url,`/api/v1/chat/sessions/nedcom-main/turns/${turnId}/events`);
  await respond({turn:{id:turnId,status:'pending'}});
  assert.equal(requests.length,0);assert.equal(elements.get('chat-send').disabled,false);assert.equal(elements.get('chat-send').attributes['aria-label'],'Stop response');
  elements.get('chat-form').dispatch('submit');assert.equal(requests.length,0);
  await respond({error:{code:'not_found'}},404);
  assert.equal(elements.get('chat-message').value,'');assert.match(elements.get('chat-status').textContent,/Delivery could not be confirmed/);
  elements.get('chat-form').dispatch('submit');assert.equal(requests.length,0);assert.equal(elements.get('chat-send').disabled,true);
});
