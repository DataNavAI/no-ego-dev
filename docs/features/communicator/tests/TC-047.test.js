import test from 'node:test';
import assert from 'node:assert/strict';
import {browserChat,expect} from './browser-chat-fixture.js';

test('TC-047: reload reconnects to the same generation',async t=>{
  for(const width of [1280,390])await t.test(`${width}px viewport`,async t=>{
    const fixture=await browserChat(t,{viewport:{width,height:844},existing:true,rows:[{id:'earlier',role:'assistant',content:'Earlier reply'}]});
    const {page,draft,turns}=fixture;
    const progress=page.locator('#transcript .reply-progress');
    const send=page.locator('#chat-send');
    const retry=page.locator('#chat-retry');
    let resumeFailures=0,heldHistory;
    await page.route('**/turns/*/events',route=>{
      if(!resumeFailures)return route.continue();
      resumeFailures--;
      return route.fulfill({status:503,body:'Temporary edge failure'});
    });
    await page.route('**/api/v1/chat/sessions/*/messages?offset=0',async route=>{
      if(heldHistory){
        const wait=heldHistory;
        heldHistory=undefined;
        await wait;
      }
      return route.continue();
    });
    if(width===390)await page.emulateMedia({reducedMotion:'reduce'});
    await fixture.ready();
    await draft.fill('Keep going after reload');
    await draft.press('Enter');
    await expect(progress).toHaveText('NED is preparing a reply…');
    await expect(page.locator('.assistant-message[data-state="waiting"] > strong')).toHaveText('NED');
    await expect.poll(()=>turns.length).toBe(1);
    fixture.setHistoryFailure(true);
    resumeFailures=2;
    await page.reload();
    await expect(progress).toHaveText(/NED is preparing a reply|Reconnecting to the reply/);
    assert.equal(await progress.evaluate(label=>label.ownerDocument.defaultView.getComputedStyle(label,'::before').animationName),width===390?'none':'reply-pulse');
    await expect(send).toBeEnabled();
    await expect(send).toHaveAttribute('aria-label','Stop response');
    await expect(draft).toHaveValue('');
    await expect(retry).toBeHidden();
    turns[0].partial();
    await expect(page.locator('[data-state="streaming"]')).toContainText('Visible partial 1');
    fixture.setHistoryFailure(false);
    let releaseHistory;
    heldHistory=new Promise(resolve=>{releaseHistory=resolve;});
    try{
      await page.reload();
      await expect(page.locator('[data-state="streaming"]')).toContainText('Visible partial 1');
    }finally{releaseHistory();}
    await expect(page.locator('[data-message-id="earlier"]')).toContainText('Earlier reply');
    await expect(page.locator('[data-state="streaming"]')).toContainText('Visible partial 1');
    await draft.fill('Do not send this yet');
    await draft.press('Enter');
    await page.reload();
    await expect(page.locator('[data-state="streaming"]')).toContainText('Visible partial 1');
    await expect(draft).toHaveValue('');
    await expect(retry).toBeHidden();
    await expect(send).toHaveAttribute('aria-label','Stop response');
    turns[0].finish();
    await expect(send).toHaveAttribute('aria-label','Send message');
    await expect(progress).toHaveCount(0);
    await expect(page.locator('#transcript .assistant-message')).toContainText(['Earlier reply','Completed reply 1']);
    await expect(page.locator('#transcript .user-message')).toHaveText(['YouKeep going after reload']);
    assert.equal(turns.length,1);
    assert.deepEqual(fixture.errors,[]);
  });
});

test('TC-047: history that finishes before the resumed stream cannot show the reply twice',async t=>{
  const fixture=await browserChat(t);
  const {page,draft,turns}=fixture;
  let holdStream=false,holdHistory=false,releaseStream,releaseHistory;
  const streamGate=new Promise(resolve=>{releaseStream=resolve;});
  const historyGate=new Promise(resolve=>{releaseHistory=resolve;});
  await page.route('**/turns/*/events',async route=>{
    if(holdStream)await streamGate;
    return route.continue();
  });
  await page.route('**/api/v1/chat/sessions/*/messages?offset=0',async route=>{
    if(holdHistory){holdHistory=false;await historyGate;}
    return route.continue();
  });
  await fixture.ready();
  await draft.fill('Catch the last part of this reply');
  await draft.press('Enter');
  await expect.poll(()=>turns.length).toBe(1);
  turns[0].partial();
  await expect(page.locator('[data-state="streaming"]')).toBeVisible();
  holdStream=true;
  holdHistory=true;
  try{
    const resumed=page.waitForRequest(request=>request.url().endsWith('/events')&&request.url().includes('/turns/'));
    await page.reload();
    const eventUrl=(await resumed).url();
    turns[0].finish();
    await expect.poll(async()=>{
      const response=await page.request.get(eventUrl.slice(0,-'/events'.length),{headers:{Authorization:`Bearer ${fixture.accessToken}`}});
      return (await response.json()).turn?.status;
    }).toBe('completed');
    const historyCheck=page.waitForResponse(response=>response.url()===eventUrl.slice(0,-'/events'.length));
    releaseHistory();
    await historyCheck;
    await expect(page.locator('#transcript .assistant-message')).toHaveCount(1);
    await expect(page.locator('#transcript .assistant-message')).not.toContainText('Completed reply 1');
  }finally{
    releaseHistory();
    releaseStream();
  }
  await expect(page.locator('#transcript .assistant-message')).toContainText(['Completed reply 1']);
  await expect(page.locator('#chat-retry')).toBeHidden();
  assert.equal(turns.length,1);
});
