import test from 'node:test';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {browserChat,expect} from './browser-chat-fixture.js';

test('TC-075: business starter prepares a draft and standalone NED offers no switcher', {timeout:30000}, async t=>{
  for(const width of [1280,320])await t.test(String(width),async t=>{
    const chat=await browserChat(t,{existing:true,viewport:{width,height:780}});
    await chat.ready();
    const starter=chat.page.getByRole('button',{name:'Make a website',exact:true});
    await expect(starter).toBeVisible();
    if(process.env.NED_FTUX_EVIDENCE)await chat.page.screenshot({path:join(process.env.NED_FTUX_EVIDENCE,`first-chat-${width}.png`)});
    await expect(chat.page.getByRole('button',{name:'Switch NED'})).toBeHidden();
    await starter.click();
    await expect(chat.draft).toHaveValue('Help me make a simple website for my business.');
    await expect(chat.draft).toBeFocused();
    assert.equal(chat.turns.length,0);
  });
});

test('TC-075: hosted picker opens in place and ignores a message from the parent', {timeout:30000}, async t=>{
  const chat=await browserChat(t,{existing:true,preparePage:async (page,origin)=>{
    await page.route('**/__ned/navigation',route=>route.fulfill({json:{picker:origin+'/switch-ned?from=sample',name:'Business A'}}));
    await page.route('**/switch-ned?from=sample',route=>route.fulfill({contentType:'text/html',body:'<h1>Your NEDs</h1>'}));
  }});
  await chat.ready();
  const trigger=chat.page.getByRole('button',{name:'Switch NED. Current NED: Business A',exact:true});
  await expect(trigger).toContainText('Business A');
  await expect(chat.page.locator('#ned-picker-frame')).toHaveCount(0);
  await trigger.click();
  const dialog=chat.page.getByRole('dialog',{name:'Switch NED'});
  await expect(dialog).toBeVisible();
  const before=chat.page.url();
  await chat.page.evaluate(()=>globalThis.postMessage({type:'ned-picker-selected',url:'https://example.com/connect?ticket=synthetic'}, '*'));
  assert.equal(chat.page.url(),before);
  await chat.page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(chat.page.locator('#ned-picker-frame')).toHaveCount(0);
  await expect(trigger).toBeFocused();
});


test('TC-075: the switcher remains keyboard accessible above first-use model setup', {timeout:30000}, async t=>{
  const modelSetup={
    handle:async(_req,_res,send)=>send(200,{configured:false,source:'hub',models:{openai:['gpt-4.1']},nonce:'synthetic-setup'}),
    close:async()=>{},
  };
  const chat=await browserChat(t,{existing:true,modelSetup,preparePage:async (page,origin)=>{
    await page.route('**/__ned/navigation',route=>route.fulfill({json:{picker:origin+'/switch-ned?from=sample',name:'Business A'}}));
  }});
  const gate=chat.page.locator('#model-setup');
  await expect(gate).toBeVisible();
  const trigger=gate.getByRole('button',{name:'Switch NED. Current NED: Business A'});
  await trigger.click();
  const dialog=chat.page.getByRole('dialog',{name:'Switch NED'});
  const close=dialog.getByRole('button',{name:'Close'});
  await expect(close).toBeFocused();
  assert.equal(await close.evaluate(button=>button.dispatchEvent(new globalThis.KeyboardEvent('keydown',{
    key:'Tab',bubbles:true,cancelable:true,
  }))),true);
  await chat.page.keyboard.press('Tab');
  assert.equal(await gate.evaluate(model=>model.contains(globalThis.document.activeElement)),false);
  await close.focus();
  await chat.page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});

test('TC-075: empty desktop chat keeps the Project workspace on demand across reload', {timeout:30000}, async t=>{
  const chat=await browserChat(t,{existing:true,viewport:{width:1280,height:800}});
  const {page,draft}=chat;
  const panel=page.getByRole('main',{name:'Project workspace'});
  const toggle=page.locator('#context-toggle');
  await chat.ready();
  if(process.env.NED_FTUX_EVIDENCE)await page.screenshot({path:join(process.env.NED_FTUX_EVIDENCE,'empty-desktop-chat.png')});
  await expect(panel).toBeHidden();
  await expect(toggle).toHaveAttribute('aria-expanded','false');
  await draft.fill('Draft preserved when opening Projects');
  await page.getByRole('button',{name:'Projects',exact:true}).click();
  await expect(panel).toBeVisible();
  await expect(draft).toHaveValue('Draft preserved when opening Projects');
  await page.reload();
  await chat.ready();
  await expect(panel).toBeVisible();
  await page.getByRole('button',{name:'Close project panel'}).click();
  await expect(toggle).toBeFocused();
  await page.reload();
  await chat.ready();
  await expect(panel).toBeHidden();
  await expect(toggle).toHaveAttribute('aria-expanded','false');
  assert.equal(chat.turns.length,0);
});

test('TC-075: an existing project defaults to an open desktop workspace until closed', {timeout:30000}, async t=>{
  const chat=await browserChat(t,{existing:true,viewport:{width:1280,height:800},preparePage:async page=>{
    await page.route('**/api/v1/capabilities',route=>route.fulfill({json:{capabilities:{projects:true}}}));
    await page.route('**/api/v1/projects',route=>route.fulfill({json:{projects:[{id:'project-one',name:'Salon'}]}}));
  }});
  const {page}=chat;
  const panel=page.getByRole('main',{name:'Project workspace'});
  await chat.ready();
  await expect(panel).toBeVisible();
  await page.getByRole('button',{name:'Close project panel'}).click();
  await page.reload();
  await chat.ready();
  await expect(panel).toBeHidden();
  await page.setViewportSize({width:390,height:800});
  await page.locator('#mobile-projects-nav').click();
  await expect(panel).toBeVisible();
  await page.setViewportSize({width:1280,height:800});
  await expect(panel).toBeHidden();
  assert.equal(chat.turns.length,0);
});
