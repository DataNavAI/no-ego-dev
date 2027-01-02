import test from 'node:test';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {browserChat as currentChat,expect} from './browser-chat-fixture.js';

// Compatibility with instances predating live turn steering.
const browserChat=(t,options)=>currentChat(t,{...options,legacyQueue:true});
const queueButton=page=>page.getByRole('button',{name:'Queue message',exact:true});
const queueList=page=>page.locator('#chat-queue-list');
const expectTurns=(turns,count)=>expect.poll(()=>turns.length).toBe(count);

test('TC-069: desktop Enter and mobile Queue preserve FIFO, cancel and draft context',{timeout:40000},async t=>{
  for(const mode of ['desktop','mobile'])await t.test(mode,async t=>{
    const viewport=mode==='mobile'?{width:390,height:600}:{width:1280,height:900};
    const fixture=await browserChat(t,{viewport,stopAvailable:true});
    const {page,draft,turns}=fixture;
    await fixture.ready();
    const firstStream=page.waitForResponse(response=>/\/turns\/[^/]+\/events$/.test(response.url()));
    await draft.fill('First request');
    await draft.press('Enter');
    await expectTurns(turns,1);
    turns[0].partial();
    await expect(page.locator('[data-state="streaming"]')).toContainText('Visible partial 1');

    await draft.fill('Cancel this follow-up');
    await draft.press('Enter');
    await expect(queueList(page)).toContainText('Cancel this follow-up');
    await page.locator('#chat-files').setInputFiles({name:'note.txt',mimeType:'text/plain',buffer:Buffer.from('Synthetic context')});
    await expect(page.locator('#chat-attachments')).toContainText('note.txt · Ready');
    await draft.fill('Follow-up with file');
    await queueButton(page).click();
    await expect(page.locator('#chat-attachments li')).toHaveCount(0);
    await draft.fill('Last queued follow-up');
    await draft.press('Enter');
    await page.getByRole('button',{name:'Remove queued message 1',exact:true}).click();
    await expect(queueList(page).locator('li span')).toHaveText(['Follow-up with file','Last queued follow-up']);
    await draft.fill('Unsubmitted later draft');
    assert.equal(turns.length,1);
    await expect(page.getByRole('button',{name:'Stop response',exact:true})).toBeEnabled();
    if(process.env.NED_UI_EVIDENCE_DIR)await page.screenshot({path:join(process.env.NED_UI_EVIDENCE_DIR,`queue-${mode}.png`)});
    if(mode==='mobile'){
      const stopAck=page.waitForResponse(response=>response.url().endsWith('/stop')&&response.status()===200);
      await page.getByRole('button',{name:'Stop response',exact:true}).click();
      await expect(page.getByRole('button',{name:'Stopping response',exact:true})).toBeDisabled();
      await stopAck;
      assert.equal(turns.length,1);
    }else await page.getByRole('button',{name:'Remove queued message 2',exact:true}).focus();
    turns[0].finish();
    await expectTurns(turns,2);
    if(mode==='mobile'){
      const turnUrl=(await firstStream).url().replace(/\/events$/,'');
      const stopped=await page.request.get(turnUrl,{headers:{Authorization:`Bearer ${fixture.accessToken}`}});
      assert.equal((await stopped.json()).turn.status,'stopped');
    }
    if(mode==='desktop')await expect(page.getByRole('button',{name:'Remove queued message 1',exact:true})).toBeFocused();
    assert.deepEqual(turns[1].input,[
      {type:'text',text:'Follow-up with file'},
      {type:'text',text:'Attachment: note.txt\nSynthetic context'},
    ]);
    await expect(draft).toHaveValue('Unsubmitted later draft');
    turns[1].finish();
    await expectTurns(turns,3);
    assert.equal(turns[2].input,'Last queued follow-up');
    turns[2].finish();
    await expect(page.locator('#chat-queue')).toBeHidden();
    await expect(page.getByRole('button',{name:'Send message',exact:true})).toBeEnabled();
    await expect(draft).toHaveValue('Unsubmitted later draft');
    assert.deepEqual(turns.map(turn=>turn.input).filter(value=>typeof value==='string'),['First request','Last queued follow-up']);
    assert.deepEqual(fixture.errors,[]);
  });
});

test('TC-069: uncertain reply pauses waiting messages until explicit resume and page refresh retains paused entries',{timeout:30000},async t=>{
  const fixture=await browserChat(t);
  const {page,draft,turns}=fixture;
  await fixture.ready();
  await draft.fill('Interrupted first request');
  await draft.press('Enter');
  await expectTurns(turns,1);
  await draft.fill('Follow-up after recovery');
  await draft.press('Enter');
  await expect(queueList(page)).toContainText('Follow-up after recovery');
  turns[0].interrupt();
  await expect(page.locator('#chat-status')).toContainText('Delivery could not be confirmed');
  const resume=page.getByRole('button',{name:'Resume queue',exact:true});
  await expect(resume).toBeDisabled();
  await page.getByRole('button',{name:'Reload',exact:true}).click();
  await fixture.ready();
  await expect(resume).toBeEnabled();
  assert.equal(turns.length,1);
  await resume.click();
  await expectTurns(turns,2);
  assert.equal(turns[1].input,'Follow-up after recovery');
  await draft.fill('Waiting after refresh');
  await draft.press('Enter');
  await expect(queueList(page)).toContainText('Waiting after refresh');
  await page.reload();
  await expect(page.getByRole('button',{name:'Stop response',exact:true})).toBeEnabled();
  await expect(queueList(page)).toContainText('Waiting after refresh');
  turns[1].finish();
  await fixture.ready();
  await expect(resume).toBeEnabled();
  await queueList(page).locator('button').first().click();
  await expect(page.locator('#chat-queue')).toBeHidden();
  assert.equal(turns.length,2);
  assert.deepEqual(fixture.errors,[]);
});

test('TC-069: the queue is bounded and access loss discards waiting sends',{timeout:20000},async t=>{
  const fixture=await browserChat(t);
  const {page,draft,turns}=fixture;
  await fixture.ready();
  await draft.fill('First request');
  await draft.press('Enter');
  await expectTurns(turns,1);
  for(let i=1;i<=5;i++){
    await draft.fill(`Waiting message ${i}`);
    await draft.press('Enter');
    await expect(queueList(page).locator('li')).toHaveCount(i);
  }
  await draft.fill('Stay in composer');
  await expect(queueButton(page)).toBeDisabled();
  await draft.press('Enter');
  await expect(draft).toHaveValue('Stay in composer');
  await expect(queueList(page).locator('li')).toHaveCount(5);
  await page.evaluate(()=>globalThis.document.dispatchEvent(new Event('ned-auth-lost')));
  await expect(page.locator('#chat-queue')).toBeHidden();
  assert.equal(await page.evaluate(()=>sessionStorage.getItem('ned.pending-chat.v1')),null);
  turns[0].finish();
  await expect(page.getByRole('button',{name:'Send message',exact:true})).toBeDisabled();
  assert.equal(turns.length,1);
  assert.deepEqual(fixture.errors,[]);
});

test('TC-069: model unavailability leaves a resumable queue after recovery',{timeout:20000},async t=>{
  const fixture=await browserChat(t);
  const {page,draft,turns}=fixture;
  await fixture.ready();
  await draft.fill('Active request');
  await draft.press('Enter');
  await expectTurns(turns,1);
  await draft.fill('Wait for model recovery');
  await draft.press('Enter');
  await expect(queueList(page)).toContainText('Wait for model recovery');
  await page.route('**/api/v1/model-setup',route=>route.fulfill({status:503,json:{}}),{times:1});
  await page.getByRole('button',{name:'Message options',exact:true}).click();
  await page.locator('#model-setup-toggle').click();
  await expect(page.locator('#model-setup-status')).toContainText('unavailable');
  turns[0].finish();
  await expect(page.locator('#chat-queue-status')).toHaveText('Queue paused');
  await expect(page.locator('#chat-resume-queue')).toBeDisabled();
  await page.locator('#model-check').click();
  await expect(page.locator('#model-setup-status')).toHaveText('Model provider is configured.');
  await page.getByRole('button',{name:'Close model settings',exact:true}).click();
  assert.equal(turns.length,1);
  await page.getByRole('button',{name:'Resume queue',exact:true}).click();
  await expectTurns(turns,2);
  assert.equal(turns[1].input,'Wait for model recovery');
  turns[1].finish();
  await fixture.ready();
});

test('TC-069: reconnecting to a new main session discards the old queue',{timeout:20000},async t=>{
  const fixture=await browserChat(t);
  const {page,draft,turns}=fixture;
  const suffix='12345678-0000-4000-8000-000000000000';
  const session={id:`nedcom-main-${suffix}`,title:`NED Chat · ${suffix}`,source:'api_server'};
  await fixture.ready();
  await draft.fill('Original session turn');
  await draft.press('Enter');
  await expectTurns(turns,1);
  await draft.fill('Belongs to the original session');
  await draft.press('Enter');
  await expect(queueList(page)).toContainText('Belongs to the original session');
  await page.route('**/api/v1/chat/sessions/fixed',route=>route.fulfill({status:200,json:{session}}),{times:1});
  await page.route(`**/api/v1/chat/sessions/${session.id}/messages?*`,route=>route.fulfill({status:200,json:{data:[]}}));
  const newSessionRead=page.waitForResponse(response=>response.url().includes(`/${session.id}/messages?`));
  await page.evaluate(()=>globalThis.document.dispatchEvent(new Event('ned-auth-restored')));
  turns[0].finish();
  await newSessionRead;
  await fixture.ready();
  await expect(page.locator('#chat-queue')).toBeHidden();
  assert.equal(turns.length,1);
  assert.ok(!fixture.network.includes(`/api/v1/chat/sessions/${session.id}/chat`));
});

test('TC-069: a different tab taking the next turn leaves the rejected queued entry waiting',{timeout:20000},async t=>{
  const fixture=await browserChat(t);
  const {page,draft,turns}=fixture;
  await fixture.ready();
  await draft.fill('First request');
  await draft.press('Enter');
  await expectTurns(turns,1);
  await draft.fill('Keep the rejected follow-up');
  await draft.press('Enter');
  await expect(queueList(page)).toContainText('Keep the rejected follow-up');
  await page.route('**/api/v1/chat/sessions/nedcom-main/chat',route=>route.fulfill({
    status:409,json:{error:{code:'turn_pending',message:'NED is already responding in this chat.'}},
  }),{times:1});
  turns[0].finish();
  await expect(page.locator('#chat-status')).toContainText('already responding');
  await expect(queueList(page)).toContainText('Keep the rejected follow-up');
  await expect(page.locator('#chat-resume-queue')).toBeDisabled();
  assert.equal(turns.length,1);
  await page.getByRole('button',{name:'Reload',exact:true}).click();
  await fixture.ready();
  assert.equal(turns.length,1);
  await page.getByRole('button',{name:'Resume queue',exact:true}).click();
  await expectTurns(turns,2);
  assert.equal(turns[1].input,'Keep the rejected follow-up');
  turns[1].finish();
  await fixture.ready();
});

test('TC-069: rejected admission reserves a queue slot and cannot restore work across access changes',{timeout:35000},async t=>{
  for(const variant of ['keep access','reauthenticate'])await t.test(variant,async t=>{
    const fixture=await browserChat(t);
    const {page,draft,turns}=fixture;
    await fixture.ready();
    await draft.fill('Start working');
    await draft.press('Enter');
    await expectTurns(turns,1);
    for(let i=1;i<=5;i++){
      await draft.fill(`Waiting ${i}`);
      await draft.press('Enter');
      await expect(queueList(page).locator('li')).toHaveCount(i);
    }
    let admit,reject;
    const entering=new Promise(resolve=>{admit=resolve;});
    const release=new Promise(resolve=>{reject=resolve;});
    try{
      await page.route('**/api/v1/chat/sessions/nedcom-main/chat',async route=>{
        admit();
        await release;
        await route.fulfill({status:409,json:{error:{code:'turn_pending',message:'Another turn is active.'}}});
      },{times:1});
      turns[0].finish();
      await entering;
      await expect(queueList(page).locator('li')).toHaveCount(4);
      await draft.fill('Stay in the composer');
      await expect(queueButton(page)).toBeDisabled();
      await draft.press('Enter');
      await expect(draft).toHaveValue('Stay in the composer');
      if(variant==='reauthenticate'){
        await page.evaluate(()=>{
          globalThis.document.dispatchEvent(new Event('ned-auth-lost'));
          globalThis.document.dispatchEvent(new Event('ned-auth-entered'));
          globalThis.document.dispatchEvent(new Event('ned-auth-restored'));
        });
        await expect(page.locator('#chat-queue')).toBeHidden();
      }
    }finally{reject();}
    if(variant==='keep access'){
      await expect(page.locator('#chat-queue-status')).toHaveText('Queue paused');
      await expect(queueList(page).locator('li span')).toHaveText(['Waiting 1','Waiting 2','Waiting 3','Waiting 4','Waiting 5']);
    }else{
      await expect(page.getByRole('button',{name:'Send message',exact:true})).toBeEnabled();
      await fixture.ready();
      await expect(page.locator('#chat-queue')).toBeHidden();
    }
    assert.equal(turns.length,1);
    assert.deepEqual(fixture.errors,[]);
  });
});

test('TC-069: a late acceptance cannot send a deferred Stop across an access change',{timeout:20000},async t=>{
  const fixture=await browserChat(t);
  const {page,draft,turns,network}=fixture;
  await fixture.ready();
  await draft.fill('First turn');
  await draft.press('Enter');
  await expectTurns(turns,1);
  await draft.fill('Wait before admission');
  await draft.press('Enter');
  await expect(queueList(page)).toContainText('Wait before admission');
  let admit,release;
  const entering=new Promise(resolve=>{admit=resolve;});
  const accepted=new Promise(resolve=>{release=resolve;});
  const turnId='bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb';
  try{
    await page.route('**/api/v1/chat/sessions/nedcom-main/chat',async route=>{
      admit();
      await accepted;
      await route.fulfill({status:202,json:{turn:{id:turnId,status:'pending'}}});
    },{times:1});
    turns[0].finish();
    await entering;
    await page.getByRole('button',{name:'Stop response',exact:true}).click();
    await expect(page.getByRole('button',{name:'Stopping response',exact:true})).toBeDisabled();
    await page.evaluate(()=>{
      globalThis.document.dispatchEvent(new Event('ned-auth-lost'));
      globalThis.document.dispatchEvent(new Event('ned-auth-entered'));
      globalThis.document.dispatchEvent(new Event('ned-auth-restored'));
    });
  }finally{release();}
  await expect(page.getByRole('button',{name:'Send message',exact:true})).toBeVisible();
  await fixture.ready();
  assert.equal(network.some(path=>path.includes(turnId)),false);
  assert.equal(turns.length,1);
});

test('TC-069: recovery cannot bind a stale fixed-session response after access changes',{timeout:20000},async t=>{
  const fixture=await browserChat(t);
  const {page,network}=fixture;
  await fixture.ready();
  const session={id:'nedcom-main',title:'NED Chat',source:'api_server'};
  const turnId='cccccccc-cccc-4ccc-bccc-cccccccccccc';
  let requested,release;
  const started=new Promise(resolve=>{requested=resolve;});
  const held=new Promise(resolve=>{release=resolve;});
  try{
    await page.route('**/api/v1/chat/sessions/fixed',async route=>{
      requested();
      await held;
      await route.fulfill({status:200,json:{session,active_turn:{id:turnId,status:'pending'}}});
    },{times:1});
    await page.evaluate(()=>globalThis.document.dispatchEvent(new Event('ned-auth-restored')));
    await started;
    await page.evaluate(()=>{
      globalThis.document.dispatchEvent(new Event('ned-auth-lost'));
      globalThis.document.dispatchEvent(new Event('ned-auth-entered'));
      globalThis.document.dispatchEvent(new Event('ned-auth-restored'));
    });
  }finally{release();}
  await fixture.ready();
  assert.equal(network.some(path=>path.includes(turnId)),false);
  await expect(page.locator('#chat-queue')).toBeHidden();
});

test('TC-069: an invalid queued upload cannot be replayed ahead of a valid message',{timeout:20000},async t=>{
  const fixture=await browserChat(t);
  const {page,draft,turns}=fixture;
  await fixture.ready();
  await draft.fill('First');
  await draft.press('Enter');
  await expectTurns(turns,1);
  await page.locator('#chat-files').setInputFiles({name:'note.txt',mimeType:'text/plain',buffer:Buffer.from('Synthetic context')});
  await expect(page.locator('#chat-attachments')).toContainText('Ready');
  for(const text of ['Inspect note','Next']){
    await draft.fill(text);
    await draft.press('Enter');
  }
  await expect(queueList(page).locator('li')).toHaveCount(2);
  await page.route('**/api/v1/chat/sessions/nedcom-main/chat',route=>route.fulfill({
    status:400,json:{error:{code:'invalid_attachment',message:'Reattach file.'}}
  }),{times:1});
  turns[0].finish();
  await expect(queueList(page)).toContainText(/Inspect note.*reattach note.txt/);
  const resume=page.locator('#chat-resume-queue');
  await expect(resume).toBeDisabled();
  await queueList(page).locator('button').first().click();
  await expect(resume).toBeEnabled();
  assert.equal(turns.length,1);
  await resume.click();
  await expectTurns(turns,2);
  assert.equal(turns[1].input,'Next');
  turns[1].finish();
});

test('TC-069: recover queued follow-ups in the same tab without replaying an admitted message',{timeout:40000},async t=>{
  const dir=process.env.NED_QUEUE_VIDEO;
  const viewport={width:390,height:844};
  const fixture=await browserChat(t,{viewport,recordVideo:dir?{dir,size:viewport}:undefined});
  const {page,draft,turns}=fixture;
  const show=async()=>{if(dir)await page.waitForTimeout(1500);};
  await fixture.ready();
  await draft.fill('Check the news site');
  await draft.press('Enter');
  await expectTurns(turns,1);
  turns[0].partial();
  await expect(page.locator('[data-state="streaming"]')).toContainText('Visible partial 1');
  await draft.fill('Open the shared story on my phone');
  await draft.press('Enter');
  await draft.fill('Remove this one');
  await draft.press('Enter');
  await expect(queueList(page).locator('li')).toHaveCount(2);
  await show();
  await page.reload();
  await expect(page.getByRole('button',{name:'Stop response',exact:true})).toBeEnabled();
  await show();
  await expect(queueList(page)).toContainText('Open the shared story on my phone');
  await page.getByRole('button',{name:'Remove queued message 2'}).click();
  turns[0].finish();
  const resume=page.locator('#chat-resume-queue');
  await expect(resume).toBeEnabled();
  assert.equal(turns.length,1);
  await show();
  await resume.click();
  await expectTurns(turns,2);
  assert.equal(turns[1].input,'Open the shared story on my phone');
  turns[1].partial();
  await show();
  await page.reload();
  await expect(page.getByRole('button',{name:'Stop response',exact:true})).toBeEnabled();
  await expect(page.locator('#chat-queue')).toBeHidden();
  turns[1].finish();
  await fixture.ready();
  await show();
  assert.equal(turns.length,2);
});

test('TC-069: reload preserves queued upload receipts, never file bytes, and respects removal',{timeout:25000},async t=>{
  const fixture=await browserChat(t);
  const {page,draft,turns}=fixture;
  await fixture.ready();
  await draft.fill('Hold the reply');
  await draft.press('Enter');
  await expectTurns(turns,1);
  await page.locator('#chat-files').setInputFiles({name:'note.txt',mimeType:'text/plain',buffer:Buffer.from('Synthetic context')});
  await expect(page.locator('#chat-attachments')).toContainText('note.txt · Ready');
  await draft.fill('Read the note');
  await draft.press('Enter');
  await expect(queueList(page)).toContainText('Read the note');
  assert.doesNotMatch(await page.evaluate(()=>JSON.stringify(sessionStorage)),/Synthetic context/);
  await page.reload();
  await expect(queueList(page)).toContainText('Read the note');
  turns[0].finish();
  await fixture.ready();
  await page.locator('#chat-resume-queue').click();
  await expectTurns(turns,2);
  assert.deepEqual(turns[1].input,[{type:'text',text:'Read the note'},{type:'text',text:'Attachment: note.txt\nSynthetic context'}]);
  turns[1].finish();
});

test('TC-069: mismatch or unavailable storage fails safely',{timeout:30000},async t=>{
  for(const variant of ['instance','session','storage disabled'])await t.test(variant,async t=>{
    const fixture=await browserChat(t);
    const {page,draft,turns}=fixture;
    await fixture.ready();
    await draft.fill('Hold');
    await draft.press('Enter');
    await expectTurns(turns,1);
    if(variant==='storage disabled')await page.evaluate(()=>Object.defineProperty(globalThis,'sessionStorage',{get(){throw new Error('disabled');}}));
    await draft.fill('Private follow-up');
    await draft.press('Enter');
    await expect(queueList(page)).toContainText('Private follow-up');
    if(variant==='storage disabled'){
      await expect(page.locator('#chat-queue-status')).toContainText('Keep this tab open');
      await queueList(page).locator('button').click();
    }else{
      await page.evaluate(field=>{
        const key='ned.pending-chat.v1';
        const value=JSON.parse(sessionStorage.getItem(key));
        value[field]='different';
        sessionStorage.setItem(key,JSON.stringify(value));
      },variant);
      await page.reload();
      await expect(page.getByRole('button',{name:'Stop response',exact:true})).toBeEnabled();
    }
    turns[0].finish();
    await fixture.ready();
    await expect(page.locator('#chat-queue')).toBeHidden();
    assert.equal(turns.length,1);
  });
});

test('TC-069: live steering reaches the active run before completion and survives reload',{timeout:50000},async t=>{
  for(const mobile of [false,true])await t.test(mobile?'mobile':'desktop',async t=>{
    const viewport=mobile?{width:390,height:844}:{width:1280,height:900};
    const dir=process.env.NED_STEER_VIDEO;
    const pause=async()=>{if(dir)await new Promise(resolve=>setTimeout(resolve,1250));};
    const received=[];
    const {ready,draft,turns,page}=await currentChat(t,{viewport,recordVideo:dir?{dir:join(dir,mobile?'mobile':'desktop'),size:viewport}:undefined,
      onSteer:text=>received.push(text),onTurn:()=> 'I checked the phone layout first. The headlines fit.'});
    await ready();
    await draft.fill('Check the news page');await draft.press('Enter');
    await expectTurns(turns,1);
    turns[0].partial('I’m reviewing the page.');
    await draft.fill('Start with the phone layout');
    const now=page.getByRole('button',{name:'Send now',exact:true});
    await expect(now).toBeEnabled();await pause();
    if(mobile)await now.click();else await draft.press('Enter');
    await expect(draft).toHaveValue('');
    const follow=page.locator('#transcript .user-message').filter({hasText:'Start with the phone layout'});
    await expect(follow).toHaveCount(1);
    assert.deepEqual(received,['Start with the phone layout']);
    await expect(page.locator('#chat-queue')).toBeHidden();
    await expect(page.getByRole('button',{name:'Stop response'})).toBeEnabled();await pause();
    await page.reload();await ready();
    await expect(follow).toHaveCount(1);
    await expect(page.locator('#transcript')).toContainText('Check the news page');await pause();
    await draft.fill('A later draft');
    turns[0].finish({steered:received});
    await expect(page.locator('#transcript')).toContainText('The headlines fit.');
    await expect(draft).toHaveValue('A later draft');
    await expect(follow).toHaveCount(1);
    await expect(page.locator('#transcript')).not.toContainText('OUT-OF-BAND');
    await pause();await page.reload();await ready();
    await expect(follow).toHaveCount(1);
    await expect(page.locator('#transcript')).toContainText('Check the news page');
    assert.equal(turns.length,1);assert.equal(received.length,1);await pause();
  });
});

test('TC-069: only explicitly unused steering is continued, refusal keeps the draft',async t=>{
  const {ready,page,draft,turns}=await currentChat(t,{onSteer:text=>text!=='Try again'});
  await ready();await draft.fill('First');await draft.press('Enter');await expectTurns(turns,1);
  await draft.fill('Try again');await page.getByRole('button',{name:'Send now'}).click();
  await expect(page.locator('#chat-status')).toContainText('Send your message again');
  await expect(draft).toHaveValue('Try again');
  await draft.fill('Include mobile');await draft.press('Enter');
  await expect(draft).toHaveValue('');
  turns[0].finish({leftover:'Include mobile'});
  await expectTurns(turns,2);assert.equal(turns[1].input,'Include mobile');
  turns[1].finish();
  await expect(page.locator('#transcript')).toContainText('Completed reply 2');
  assert.equal(turns.length,2);
});
