import {modelCatalog} from './catalog-fixture.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,readFile,writeFile,rm} from 'node:fs/promises';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {randomUUID} from 'node:crypto';
import {createModelSetup} from '../../../../apps/core/src/model-setup.js';
import {browserChat,expect} from '../../communicator/tests/browser-chat-fixture.js';

test('TC-002: served local provider setup clears secrets, preserves draft and bypasses configured profiles',{timeout:45000},async t=>{
  const root=await mkdtemp(path.join(tmpdir(),'ned-model-ui-'));t.after(()=>rm(root,{recursive:true,force:true}));
  let reject=true,calls=0;
  const models=createModelSetup({modelCatalog,home:root,env:{HERMES_HOME:path.join(root,'profile')},fetch:async(url,options)=>{calls++;assert.equal(options.headers.Authorization,'Bearer synthetic-local-provider-key');
    if(url==='https://openrouter.ai/api/v1/models/user')return Response.json({data:[{id:'openai/fixture-new-chat'}]});
    assert.equal(url,'https://openrouter.ai/api/v1/key');return new Response('{}',{status:reject?401:200});}});
  const chat=await browserChat(t,{modelSetup:models});await chat.ready();
  const card=chat.page.locator('#model-setup');await expect(card).toBeVisible();await expect(chat.page.locator('#chat-send')).toBeDisabled();
  await expect(card).toHaveAttribute('open','');
  await chat.page.keyboard.press('Escape');await expect(card).toBeVisible();
  await chat.draft.evaluate(e=>{e.value='Keep this draft during setup';e.dispatchEvent(new Event('input',{bubbles:true}));});await chat.page.getByLabel('Provider',{exact:true}).selectOption('openrouter');await expect(chat.page.getByLabel('Model',{exact:true})).toHaveValue('openai/gpt-4.1');
  await chat.page.getByLabel('API key',{exact:true}).fill('synthetic-local-provider-key');await chat.page.getByRole('button',{name:'Connect provider'}).click();await expect(chat.page.locator('#model-setup-status')).toContainText('could not be saved');await expect(chat.page.getByLabel('API key',{exact:true})).toHaveValue('');await expect(chat.draft).toHaveValue('Keep this draft during setup');
  await chat.page.getByRole('button',{name:'Check connection'}).click();await expect(chat.page.locator('#model-setup-status')).toHaveText('Connect a provider to start chatting.');
  const capture=process.env.NED_MODEL_SCREENSHOT_DIR;
  if(capture)await mkdir(capture,{recursive:true});
  for(const viewport of [{width:1280,height:900},{width:320,height:740}]){await chat.page.setViewportSize(viewport);await expect(card).toBeVisible();const box=await card.boundingBox();assert.deepEqual({x:box.x,y:box.y,width:box.width,height:box.height},{x:0,y:0,...viewport});await chat.page.keyboard.press('Tab');assert(await card.evaluate(e=>e.contains(globalThis.document.activeElement)));assert.equal(await chat.page.evaluate(()=>globalThis.document.documentElement.scrollWidth>globalThis.innerWidth),false);if(capture)await chat.page.screenshot({path:path.join(capture,`setup-${viewport.width}.png`)});}
  reject=false;await chat.page.getByLabel('API key',{exact:true}).fill('synthetic-local-provider-key');
  await chat.page.getByRole('button',{name:'Refresh models',exact:true}).click();
  await expect(chat.page.getByLabel('Model',{exact:true})).toHaveValue('openai/fixture-new-chat');
  await chat.page.getByRole('button',{name:'Connect provider'}).click();await expect(card).toBeHidden();await expect(chat.page.locator('#chat-send')).toBeEnabled();await expect(chat.draft).toHaveValue('Keep this draft during setup');
  await chat.page.reload();await chat.ready();await expect(card).toBeHidden();assert.equal(calls,3);assert(!(await chat.page.content()).includes('synthetic-local-provider-key'));assert(!(await chat.page.evaluate(()=>JSON.stringify({...localStorage,...sessionStorage}))).includes('synthetic-local-provider-key'));
  const config=await readFile(path.join(root,'profile/config.yaml'),'utf8');assert(config.includes('synthetic-local-provider-key'));assert(config.includes('openai/fixture-new-chat'));
  await chat.page.getByRole('button',{name:'Message options',exact:true}).click();
  await chat.page.getByRole('button',{name:'Model provider',exact:true}).click();await expect(card).toBeVisible();await chat.page.getByRole('button',{name:'Close model settings',exact:true}).click();await expect(card).toBeHidden();await expect(chat.page.locator('#model-setup-toggle')).toBeFocused();
  await chat.send('Configured local provider interaction');assert.deepEqual(chat.errors,[]);
});

test('TC-002: hosted setup offers instance configuration and optional account inheritance without copying an account key',{timeout:45000},async t=>{
  const root=await mkdtemp(path.join(tmpdir(),'ned-hosted-model-ui-'));t.after(()=>rm(root,{recursive:true,force:true}));
  const id=randomUUID(),origin='https://staging.ned.datanav.app',token='ned_'+'h'.repeat(43),connection={id:randomUUID(),version:randomUUID(),provider:'openrouter',model:'openai/gpt-4.1'};let configured=false;
  const models=createModelSetup({modelCatalog,home:root,env:{HERMES_HOME:path.join(root,'profile')},fetch:async()=>Response.json({configured,connection:configured?connection:null,baseUrl:origin+'/api/models/instances/'+id+'/v1'})});
  await models.register({origin,id,token,kind:'hosted'});
  const chat=await browserChat(t,{modelSetup:models});await chat.ready();await expect(chat.page.locator('#model-setup')).toBeVisible();await expect(chat.page.locator('#model-setup-form')).toBeVisible();await expect(chat.page.getByRole('link',{name:'Set up in NED Hub'})).toHaveCount(0);
  await expect(chat.page.getByRole('heading',{name:'Model access required'})).toBeVisible();
  await expect(chat.page.locator('#model-setup-status')).toHaveText('Connect a provider for this instance or use your NED Hub account default.');
  const capture=process.env.NED_MODEL_SCREENSHOT_DIR;
  if(capture)for(const viewport of [{width:1280,height:900},{width:320,height:740}]){
    await chat.page.setViewportSize(viewport);
    await chat.page.screenshot({path:path.join(capture,`hosted-setup-${viewport.width}.png`)});
  }
  const check=chat.page.getByRole('button',{name:'Use account default'});
  const missing=chat.page.waitForResponse(response=>response.request().method()==='POST'&&response.url().endsWith('/api/v1/model-setup')&&response.status()===409);
  await check.click();await missing;
  await expect(chat.page.locator('#model-setup-status')).toHaveText('No account default is available. Connect a provider to start chatting.');
  await expect(chat.page.locator('#model-connect')).toBeEnabled();
  let failOnce=true;
  await chat.page.route('**/api/v1/model-setup',route=>{
    const request=route.request();
    if(request.method()!=='POST'||request.postDataJSON().action!=='inherit'||!failOnce)return route.continue();
    failOnce=false;
    return route.fulfill({status:503,json:{error:{code:'model_setup_unavailable'}}});
  });
  await check.click();
  await expect(chat.page.locator('#model-setup-status')).toHaveText('Could not use your NED Hub account default. Connect a provider or try again.');
  await expect(chat.page.locator('#model-connect')).toBeEnabled();
  if(capture)await chat.page.screenshot({path:path.join(capture,'hosted-default-error.png')});
  configured=true;await check.click();await expect(chat.page.locator('#model-setup')).toBeHidden();await chat.draft.fill('Ready after setup');await expect(chat.page.locator('#chat-send')).toBeEnabled();
  const profile=await readFile(path.join(root,'profile/config.yaml'),'utf8');assert(profile.includes(token));assert(!profile.includes('synthetic-local-provider-key'));await chat.send('Hosted inherited connection');assert.deepEqual(chat.errors,[]);
});

test('TC-002: instance device login shows only challenge, supports cancel/retry and resumes configured chat',{timeout:45000},async t=>{
  const root=await mkdtemp(path.join(tmpdir(),'ned-device-ui-')),profile=path.join(root,'profile');await mkdir(profile,{mode:0o700});t.after(()=>rm(root,{recursive:true,force:true}));
  let approve,stops=0;
  const adapter={available:async()=>true,async start(input,hooks){let reject,resolve;const done=new Promise((yes,no)=>{resolve=yes;reject=no;});approve=async()=>{let release;try{release=await hooks.beforeCommit();await import('node:fs/promises').then(fs=>fs.writeFile(path.join(profile,'config.yaml'),'model: {provider: openai, default: fixture, api_key: synthetic-configured-key}\n',{mode:0o600}));resolve();}finally{await release?.();}};queueMicrotask(()=>hooks.event({type:'challenge',verificationUri:'https://auth.openai.com/codex/device',userCode:'NED-TEST',deviceSecret:'never-display'}));return {done,stop(){stops++;reject(Error('cancelled'));}};}};
  const models=createModelSetup({modelCatalog,home:root,env:{HERMES_HOME:profile},hermesAdapter:adapter});
  const chat=await browserChat(t,{modelSetup:models});await chat.ready();await expect(chat.page.locator('#model-setup')).toBeVisible();
  await chat.page.getByLabel('Provider',{exact:true}).selectOption('openai-codex');await expect(chat.page.locator('#model-key')).toBeHidden();await chat.page.getByRole('button',{name:'Sign in with OpenAI',exact:true}).click();await expect(chat.page.locator('#model-device-code')).toHaveText('NED-TEST');assert(!(await chat.page.content()).includes('never-display'));
  if(process.env.NED_MODEL_SCREENSHOT_DIR){await mkdir(process.env.NED_MODEL_SCREENSHOT_DIR,{recursive:true});for(const width of [1280,320]){await chat.page.setViewportSize({width,height:900});assert.equal(await chat.page.evaluate(()=>globalThis.document.documentElement.scrollWidth>globalThis.innerWidth),false);await chat.page.screenshot({path:path.join(process.env.NED_MODEL_SCREENSHOT_DIR,'device-'+width+'.png')});}}

  await chat.page.getByRole('button',{name:'Cancel sign-in',exact:true}).click();await expect(chat.page.locator('#model-setup-status')).toContainText('cancelled');assert(stops>0);await chat.page.keyboard.press('Escape');await expect(chat.page.locator('#model-setup')).toBeVisible();
  await chat.page.getByRole('button',{name:'Sign in with OpenAI',exact:true}).click();await expect(chat.page.locator('#model-device-code')).toHaveText('NED-TEST');await approve();await expect(chat.page.locator('#model-setup')).toBeHidden();await chat.draft.fill('Ready after device sign-in');await expect(chat.page.locator('#chat-send')).toBeEnabled();assert(!(await chat.page.evaluate(()=>JSON.stringify({...localStorage,...sessionStorage}))).includes('NED-TEST'));
});


test('TC-002: a delayed configured status never displays the provider picker',{timeout:45000},async t=>{
  const chat=await browserChat(t,{deferLogin:true,viewport:{width:390,height:844}});
  const {page,draft}=chat;
  let release;
  const held=new Promise(resolve=>{release=resolve;});
  try{
    await page.route('**/api/v1/model-setup',async route=>{await held;await route.continue();},{times:1});
    await page.locator('#access-token').fill(chat.accessToken);
    await page.locator('#access-submit').focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading',{name:'Getting NED ready'})).toBeVisible();
    await expect(page.getByRole('heading',{name:'Model access required'})).toBeHidden();
    await expect(page.locator('#model-setup-form')).toBeHidden();
    await expect(page.locator('#model-catalog-status')).toBeHidden();
    await expect(page.getByRole('button',{name:'Check connection'})).toBeHidden();
    await expect(page.locator('#chat-send')).toBeDisabled();
    const title=page.locator('#model-setup-title');
    await expect(title).toBeFocused();
    await expect(title).toHaveCSS('outline-style','none');
    for(const viewport of [{width:1280,height:900},{width:666,height:334},{width:320,height:740}]){
      await page.setViewportSize(viewport);
      assert.equal(await page.evaluate(()=>globalThis.document.documentElement.scrollWidth>globalThis.innerWidth),false);
      const content=await page.locator('.model-setup-content').boundingBox();
      assert(content.x>=20&&content.x+content.width<=viewport.width-20);
      await expect(page.locator('#model-setup')).toHaveClass(/model-loading/);
      await page.emulateMedia({reducedMotion:'reduce'});
      assert.equal(await page.locator('#model-setup-status').evaluate(e=>globalThis.getComputedStyle(e,'::before').animationName),'none');
      if(process.env.NED_MODEL_SCREENSHOT_DIR){
        await mkdir(process.env.NED_MODEL_SCREENSHOT_DIR,{recursive:true});
        await page.screenshot({path:path.join(process.env.NED_MODEL_SCREENSHOT_DIR,'loading-'+viewport.width+'.png')});
      }
    }
  }finally{release();}
  await expect(page.locator('#model-setup')).toBeHidden();
  await draft.fill('Ready after model verification');
  await expect(page.locator('#chat-send')).toBeEnabled();
});

test('TC-002: status failure cannot bypass first-use setup and lost access clears the flow before reauthentication',{timeout:45000},async t=>{
  const root=await mkdtemp(path.join(tmpdir(),'ned-model-gate-'));t.after(()=>rm(root,{recursive:true,force:true}));
  const models=createModelSetup({modelCatalog,home:root,env:{HERMES_HOME:path.join(root,'profile')}});
  const chat=await browserChat(t,{modelSetup:models,deferLogin:true});
  let release;const waiting=new Promise(resolve=>{release=resolve;});
  let first=true;
  await chat.page.route('**/api/v1/model-setup',async route=>{
    if(first&&route.request().method()==='GET'){first=false;await waiting;return route.fulfill({status:503,json:{error:{code:'unavailable'}}});}
    await route.continue();
  });
  await chat.page.locator('#access-token').fill(chat.accessToken);await chat.page.locator('#access-submit').click();
  const card=chat.page.locator('#model-setup');await expect(card).toBeVisible();await expect(chat.page.locator('#model-setup-status')).toContainText('Checking model configuration');
  await chat.page.keyboard.press('Escape');await expect(card).toBeVisible();release();
  await expect(chat.page.locator('#model-setup-status')).toContainText('unavailable');
  await expect(card).not.toHaveClass(/model-loading/);
  await chat.page.keyboard.press('Tab');
  const retry=chat.page.getByRole('button',{name:'Check connection',exact:true});
  await expect(retry).toBeFocused();await expect(retry).toHaveCSS('outline-style','solid');
  if(process.env.NED_MODEL_SCREENSHOT_DIR)await chat.page.screenshot({path:path.join(process.env.NED_MODEL_SCREENSHOT_DIR,'unavailable-keyboard.png')});
  await retry.click();
  await expect(chat.page.locator('#model-setup-form')).toBeVisible();await chat.page.getByLabel('Provider',{exact:true}).selectOption('openai');await chat.page.getByLabel('API key',{exact:true}).fill('synthetic-unsaved-key');
  await chat.page.evaluate(async()=>{const {apiClient}=await import('/api-client.js');apiClient.forget();});
  await expect(card).toBeHidden();await expect(chat.page.locator('#access-gate')).toBeVisible();await expect(chat.page.locator('#model-key')).toHaveValue('');
  await chat.page.locator('#access-token').fill(chat.accessToken);await chat.page.locator('#access-submit').click();
  await expect(card).toBeVisible();await expect(chat.page.locator('#model-setup-form')).toBeVisible();await expect(chat.page.locator('#chat-send')).toBeDisabled();assert.deepEqual(chat.errors,[]);
});


test('TC-002: provider choices, unavailable retry and existing unlisted model stay user friendly', {timeout:45000},async t=>{
 const root=await mkdtemp(path.join(tmpdir(),'ned-model-picker-'));t.after(()=>rm(root,{recursive:true,force:true}));let inventory=await modelCatalog();
 const models=createModelSetup({home:root,env:{HERMES_HOME:path.join(root,'profile')},modelCatalog:async()=>inventory});
 const chat=await browserChat(t,{modelSetup:models});await chat.ready();const provider=chat.page.getByLabel('Provider',{exact:true}),select=chat.page.getByLabel('Model',{exact:true});
 await expect(select).toHaveJSProperty('tagName','SELECT');await expect(chat.page.locator('#model-hub-link')).toHaveCount(0);
 for(const [id,ids] of Object.entries(inventory)){if(id==='openai-codex')continue;await provider.selectOption(id);await expect(select.locator('option')).toHaveText(ids);await expect(select).toHaveValue(ids[0]);}
 await chat.page.getByLabel('API key',{exact:true}).fill('synthetic-unsaved-provider-key');await provider.selectOption('openai');await expect(chat.page.getByLabel('API key',{exact:true})).toHaveValue('');await select.selectOption('gpt-4.1-mini');await chat.page.getByRole('button',{name:'Check connection',exact:true}).click();await expect(select).toHaveValue('gpt-4.1-mini');
 inventory={};await chat.page.getByRole('button',{name:'Check connection',exact:true}).click();await expect(select).toHaveValue('');await expect(chat.page.getByRole('button',{name:'Connect provider',exact:true})).toBeDisabled();await expect(chat.page.locator('#model-catalog-status')).toContainText('unavailable');
 inventory=await modelCatalog();await chat.page.getByRole('button',{name:'Check connection',exact:true}).click();await expect(select).toHaveValue('gpt-4.1');
 await mkdir(path.join(root,'profile'),{recursive:true,mode:0o700});await (await import('node:fs/promises')).writeFile(path.join(root,'profile/config.yaml'),'model: {provider: openai, default: existing-custom-model, api_key: synthetic-existing-key}\n',{mode:0o600});
 await chat.page.getByRole('button',{name:'Check connection',exact:true}).click();await expect(chat.page.locator('#model-setup')).toBeHidden();await chat.page.getByRole('button',{name:'Message options',exact:true}).click();await chat.page.getByRole('button',{name:'Model provider',exact:true}).click();await expect(select).toHaveValue('existing-custom-model');await expect(select.locator('option:checked')).toBeDisabled();await expect(chat.page.getByRole('button',{name:'Connect provider',exact:true})).toBeDisabled();await expect(chat.page.locator('#model-setup-close')).toBeVisible();assert.deepEqual(chat.errors,[]);
});


test('TC-002: first setup defaults to ChatGPT Subscription, preserves choices and falls back when unavailable',{timeout:45000},async t=>{
 const root=await mkdtemp(path.join(tmpdir(),'ned-chatgpt-default-'));t.after(()=>rm(root,{recursive:true,force:true}));let available=true;
 const models=createModelSetup({home:root,env:{HERMES_HOME:path.join(root,'profile')},modelCatalog,hermesAdapter:{available:async()=>available,close:async()=>{}}});
 const chat=await browserChat(t,{modelSetup:models});await chat.ready();const provider=chat.page.getByLabel('Provider',{exact:true}),model=chat.page.getByLabel('Model',{exact:true});
 await expect(provider).toHaveValue('openai-codex');await expect(provider.locator('option:checked')).toHaveText('ChatGPT Subscription');await expect(model).toHaveValue('gpt-5-codex');await expect(chat.page.locator('#model-key')).toBeHidden();await expect(chat.page.getByRole('button',{name:'Sign in with OpenAI',exact:true})).toBeEnabled();
 await provider.selectOption('openrouter');await chat.page.getByRole('button',{name:'Check connection',exact:true}).click();await expect(provider).toHaveValue('openrouter');
 await provider.selectOption('openai-codex');available=false;await chat.page.getByRole('button',{name:'Check connection',exact:true}).click();await expect(provider).toHaveValue('openai');await expect(provider.locator('[value="openai-codex"]')).toBeDisabled();await expect(chat.page.locator('#model-key')).toBeVisible();await chat.page.reload();await chat.ready();await expect(provider).toHaveValue('openai');
 await mkdir(path.join(root,'profile'),{recursive:true,mode:0o700});await (await import('node:fs/promises')).writeFile(path.join(root,'profile/config.yaml'),'model: {provider: anthropic, default: chosen, api_key: synthetic-existing-key}\n',{mode:0o600});available=true;
 await chat.page.getByRole('button',{name:'Check connection',exact:true}).click();await expect(chat.page.locator('#model-setup')).toBeHidden();await chat.page.getByRole('button',{name:'Message options',exact:true}).click();await chat.page.getByRole('button',{name:'Model provider',exact:true}).click();await expect(provider).toHaveValue('anthropic');await expect(model).toHaveValue('chosen');assert.deepEqual(chat.errors,[]);
});

test('TC-002: subscription sign-in offers a one-shot private authorization code field in the full-screen flow',{timeout:45000},async t=>{
  const root=await mkdtemp(path.join(tmpdir(),'ned-subscription-ui-')),profile=path.join(root,'profile');await mkdir(profile,{mode:0o700});t.after(()=>rm(root,{recursive:true,force:true}));
  const provider='antigravity-subscription-directsdk',claude='claude-subscription-directsdk-experimental';let starts=0,submissions=0;
  const adapter={available:async()=>true,async start(input,hooks){
    starts++;assert.equal(input.provider,provider);let resolve,reject;const done=new Promise((yes,no)=>{resolve=yes;reject=no;});
    queueMicrotask(()=>hooks.event({type:'challenge',method:'manual_code',verificationUri:'https://accounts.google.com/o/oauth2/auth?state=synthetic'}));
    return {done,stop(){reject(Error('cancelled'));},submit(code){submissions++;assert.equal(code,'synthetic-authorization-code');void(async()=>{let release;try{release=await hooks.beforeCommit();await import('node:fs/promises').then(fs=>fs.writeFile(path.join(profile,'config.yaml'),'model: {provider: openai, default: fixture, api_key: synthetic-configured-key}\n',{mode:0o600}));resolve();}catch(error){reject(error);}finally{await release?.();}})();}};
  }};
  const models=createModelSetup({home:root,env:{HERMES_HOME:profile},hermesAdapter:adapter,modelCatalog:async()=>({...await modelCatalog(),[provider]:['gemini-fixture','gemini-second'],[claude]:['claude-fixture']})});
  const chat=await browserChat(t,{modelSetup:models});await chat.ready();
  await chat.page.getByLabel('Provider',{exact:true}).selectOption(claude);await expect(chat.page.getByRole('button',{name:'Sign in with Claude',exact:true})).toBeVisible();assert.equal(starts,0);
  await chat.page.getByLabel('Provider',{exact:true}).selectOption(provider);await expect(chat.page.getByLabel('Model',{exact:true})).toHaveValue('gemini-fixture');await expect(chat.page.getByLabel('API key',{exact:true})).toBeHidden();
  await chat.page.getByLabel('Model',{exact:true}).selectOption('gemini-second');await chat.page.getByRole('button',{name:'Sign in with Google',exact:true}).click();await expect(chat.page.getByLabel('Authorization code',{exact:true})).toBeVisible();
  await chat.page.reload();await chat.ready();await expect(chat.page.getByLabel('Model',{exact:true})).toHaveValue('gemini-second');await expect(chat.page.getByLabel('Authorization code',{exact:true})).toBeVisible();assert.equal(starts,1);
  await expect(chat.page.locator('#model-device-link')).toHaveAttribute('href','https://accounts.google.com/o/oauth2/auth?state=synthetic');
  await expect(chat.page.getByRole('button',{name:'Complete sign-in',exact:true})).toBeDisabled();
  for(const width of [1280,320]){await chat.page.setViewportSize({width,height:900});assert.equal(await chat.page.evaluate(()=>globalThis.document.documentElement.scrollWidth>globalThis.innerWidth),false);if(process.env.NED_MODEL_SCREENSHOT_DIR){await mkdir(process.env.NED_MODEL_SCREENSHOT_DIR,{recursive:true});await chat.page.screenshot({path:path.join(process.env.NED_MODEL_SCREENSHOT_DIR,'subscription-'+width+'.png')});}}
  await chat.page.getByLabel('Authorization code',{exact:true}).fill('synthetic-authorization-code');await expect(chat.page.getByLabel('Authorization code',{exact:true})).toHaveAttribute('type','password');
  await chat.page.getByRole('button',{name:'Complete sign-in',exact:true}).click();await expect(chat.page.locator('#model-setup')).toBeHidden();assert.equal(starts,1);assert.equal(submissions,1);
  assert(!(await chat.page.content()).includes('synthetic-authorization-code'));assert(!(await chat.page.evaluate(()=>JSON.stringify({...localStorage,...sessionStorage}))).includes('synthetic-authorization-code'));assert.deepEqual(chat.errors,[]);
});


test('TC-002: header follows verified instance model and clears stale identity',{timeout:45000},async t=>{
  let saved={configured:true,source:'profile',provider:'openai',model:'saved-model',models:{openai:['saved-model','unsaved-model']}};
  let fail=false;
  const service={status:async()=>saved,prepare:async()=>({}),close:async()=>{},handle:async(_req,_res,send)=>send(fail?503:200,fail?{error:'unavailable'}:saved)};
  const chat=await browserChat(t,{modelSetup:service,viewport:{width:320,height:844}});await chat.ready();
  const label=chat.page.locator('#current-model');await expect(label).toHaveText('saved-model');
  await chat.page.getByRole('button',{name:'Message options',exact:true}).click();
  await chat.page.getByRole('button',{name:'Model provider',exact:true}).click();
  await chat.page.locator('#model-name').selectOption('unsaved-model');await expect(label).toHaveText('saved-model');
  saved={...saved,model:'new-saved-model'};await chat.page.getByRole('button',{name:'Check connection',exact:true}).click();await expect(label).toHaveText('new-saved-model');
  await chat.page.getByRole('button',{name:'Close model settings',exact:true}).click();
  assert.equal(await chat.page.evaluate(()=>globalThis.document.documentElement.scrollWidth>globalThis.innerWidth),false);
  if(await chat.page.locator('#model-setup-toggle').isHidden())await chat.page.getByRole('button',{name:'Message options',exact:true}).click();await chat.page.getByRole('button',{name:'Model provider',exact:true}).click();
  saved={...saved,configured:false};await chat.page.getByRole('button',{name:'Check connection',exact:true}).click();await expect(label).toHaveText('No model configured');
  fail=true;await chat.page.getByRole('button',{name:'Check connection',exact:true}).click();await expect(label).toHaveText('Model unavailable');
  await chat.page.evaluate(()=>globalThis.document.dispatchEvent(new Event('ned-auth-lost')));await expect(label).toBeHidden();await expect(label).toHaveText('');
});

test('TC-002: main Chat streams with low reasoning while the profile remains medium',{timeout:45000},async t=>{
  const root=await mkdtemp(path.join(tmpdir(),'ned-planner-'));
  t.after(()=>rm(root,{recursive:true,force:true}));
  const profile=path.join(root,'profile');
  await mkdir(profile,{mode:0o700});
  const config='model: {provider: openai-codex, default: gpt-6-sol, api_key: synthetic}\nagent: {reasoning_effort: medium}\n';
  const file=path.join(profile,'config.yaml');
  await writeFile(file,config,{mode:0o600});
  const models=createModelSetup({modelCatalog,home:root,env:{HERMES_HOME:profile}});
  const dir=process.env.NED_UI_VIDEO_DIR;
  const chat=await browserChat(t,{modelSetup:models,recordVideo:dir?{dir,size:{width:1280,height:900}}:undefined});
  await expect(chat.page.locator('#current-model')).toContainText('gpt-6-sol');
  await chat.ready();
  await chat.draft.fill('Check the welcome document');
  await expect(chat.page.locator('#chat-send')).toBeEnabled();
  await chat.send('Check the welcome document');
  const call=chat.requests.find(r=>r.url==='/api/sessions/nedcom-main/chat/stream');
  assert.deepEqual(call.payload,{input:'Check the welcome document',model:'gpt-6-sol',provider:'openai-codex',model_options:{reasoning:{enabled:true,effort:'low'}}});
  assert.equal(await readFile(file,'utf8'),config);
  if(dir)await chat.page.waitForTimeout(1300);
  chat.page.once('dialog',dialog=>dialog.accept());
  await chat.page.locator('#debug-reset-chat').evaluate(button=>button.click());
  await expect(chat.page.locator('#debug-reset-status')).toHaveText('Fresh chat ready.');
  await chat.send('Check the delivery');
  const reset=chat.requests.find(r=>r.url.startsWith('/api/sessions/nedcom-main-')&&r.url.endsWith('/chat/stream'));
  assert.deepEqual(reset.payload.model_options,call.payload.model_options);
  if(dir)await chat.page.waitForTimeout(1000);
});

test('TC-002: first setup offers the starter catalog for OpenAI, Claude, Gemini and OpenRouter before a key is entered', {timeout:45000},async t=>{
  const root=await mkdtemp(path.join(tmpdir(),'ned-model-suggestions-'));
  t.after(()=>rm(root,{recursive:true,force:true}));
  const profile=path.join(root,'profile');
  let calls=0;
  const installed=await modelCatalog();
  const models=createModelSetup({
    home:root,env:{HERMES_HOME:profile},
    hermesAdapter:{available:async()=>true,catalog:async()=>installed},
    fetch:async url=>{
      calls++;
      assert.equal(url,'https://api.openai.com/v1/models');
      return Response.json({});
    },
  });
  const chat=await browserChat(t,{modelSetup:models});await chat.ready();
  const provider=chat.page.getByLabel('Provider',{exact:true});
  const picker=chat.page.getByLabel('Model',{exact:true});
  const expected=[
    ['anthropic','claude-sonnet-5-6'],
    ['gemini','gemini-4-hydrogen'],
    ['openrouter','anthropic/claude-sonnet-5.6'],
    ['openai','gpt-6.2-sol'],
  ];
  for(const [id,first] of expected){
    await provider.selectOption(id);
    await expect(picker).toHaveValue(first);
    await expect(picker.locator('option[value="'+installed[id][0]+'"]')).toHaveCount(1);
  }
  assert.equal(calls,0);
  await chat.page.getByLabel('API key',{exact:true}).fill('synthetic-starter-catalog-key');
  await chat.page.getByRole('button',{name:'Connect provider',exact:true}).click();
  await expect(chat.page.locator('#current-model')).toHaveText('gpt-6.2-sol');
  assert.equal(calls,1);
});
