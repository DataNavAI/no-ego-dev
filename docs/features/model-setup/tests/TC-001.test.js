import {modelCatalog} from './catalog-fixture.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,readFile,stat,rm,symlink} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {parse} from 'yaml';
import {createModelSetup} from '../../../../apps/core/src/model-setup.js';
import {createCommunicatorServer} from '../../../../apps/com/src/server.js';
import {exposeNedApiPath} from '../../../../apps/core/src/api-paths.js';
async function fixture(t,{config='',env={},fetch:request=async()=>new Response('{}'),enabled=true}={}){
  const root=await mkdtemp(path.join(tmpdir(),'ned-model-setup-')),profile=path.join(root,'profile');await mkdir(profile,{mode:0o700});if(config)await writeFile(path.join(profile,'config.yaml'),config,{mode:0o600});
  const models=createModelSetup({modelCatalog,home:root,env:{HERMES_HOME:profile,...env},fetch:request,enabled});
  t.after(async()=>{await models.close();await rm(root,{recursive:true,force:true});});return {root,profile,models,file:path.join(profile,'config.yaml')};
}
test('TC-001: private local setup validates provider, preserves YAML and consumes opaque writes once',async t=>{
  let calls=0;
  const f=await fixture(t,{config:'agent:\n  max_turns: 7\n',fetch:async(url,options)=>{calls++;assert.equal(url,'https://api.openai.com/v1/models');assert.equal(options.headers.Authorization,'Bearer synthetic-provider-key');assert.equal(options.redirect,'error');return new Response('{}');}});
  const status=await f.models.status();assert.equal(status.configured,false);assert.match(status.nonce,/^[A-Za-z0-9_-]{43}$/);
  const input={nonce:status.nonce,provider:'openai',model:'gpt-4.1',apiKey:'synthetic-provider-key'};
  assert.deepEqual(await f.models.configure(input),{configured:true,source:'profile',model:'gpt-4.1'});
  const saved=parse(await readFile(f.file,'utf8'));assert.equal(saved.agent.max_turns,7);assert.equal(saved.model.default,'gpt-4.1');assert.equal(saved.providers['ned-model'].api_key,input.apiKey);assert.equal((await stat(f.file)).mode&0o777,0o600);
  assert.equal((await f.models.status()).configured,true);assert(!(JSON.stringify(await f.models.status())).includes(input.apiKey));
  await assert.rejects(f.models.configure(input),error=>error.status===400);assert.equal(calls,1);
  await f.models.configure({...input,nonce:(await f.models.status()).nonce,model:'gpt-4.1-mini',replace:true});assert.equal((await f.models.prepare()).model,'gpt-4.1-mini');assert.equal(calls,2);assert.equal(parse(await readFile(f.file,'utf8')).agent.max_turns,7);
});
test('TC-001: invalid credentials, stale profile and unsafe files never overwrite state',async t=>{
  const f=await fixture(t,{config:'agent: {max_turns: 8}\n',fetch:async()=>new Response('private provider detail',{status:401})});
  const before=await readFile(f.file,'utf8'),input={nonce:(await f.models.status()).nonce,provider:'openrouter',model:'openai/gpt-4.1',apiKey:'synthetic-provider-key'};
  await assert.rejects(f.models.configure(input),error=>error.status===422&&!error.message.includes('private provider detail'));assert.equal(await readFile(f.file,'utf8'),before);
  const next=(await f.models.status()).nonce;await writeFile(f.file,'agent: {max_turns: 9}\n');await assert.rejects(f.models.configure({...input,nonce:next}),error=>error.status===409);
  await writeFile(path.join(f.profile,'.env'),'OPENAI_API_KEY=synthetic-provider-key\n',{mode:0o644});await assert.rejects(f.models.status());
  await rm(path.join(f.profile,'.env'));await rm(f.file);await symlink(path.join(f.root,'outside'),f.file);await assert.rejects(f.models.status());
});
test('TC-001: account inheritance stores scoped capability, preserves valid override and blocks revoked/default mismatch',async t=>{
  const id=randomUUID(),connection={id:randomUUID(),version:randomUUID(),provider:'openai',model:'gpt-4.1'},token='ned_'+ 'a'.repeat(43),origin='https://staging.ned.datanav.app';let configured=true;
  const f=await fixture(t,{config:'agent: {max_turns: 4}\n',fetch:async(url,options)=>{assert.equal(url,origin+'/api/models/instances/'+id+'?verify=1');assert.equal(options.headers.Authorization,'Bearer '+token);return Response.json({configured,connection:configured?connection:null,baseUrl:origin+'/api/models/instances/'+id+'/v1'});}});
  await f.models.register({origin,id,token,kind:'hosted'});assert.equal((await f.models.status()).configured,true);assert.deepEqual(await f.models.prepare(),{provider:'custom:ned-hub',model:'gpt-4.1'});
  const raw=await readFile(f.file,'utf8'),saved=parse(raw);assert.equal(saved.providers['ned-hub'].api_key,token);assert(!raw.includes('synthetic-provider-key'));assert.equal(saved.agent.max_turns,4);
  connection.version=randomUUID();connection.model='gpt-4.1-mini';assert.equal((await f.models.status()).configured,false);assert.equal((await f.models.prepare()).model,'gpt-4.1-mini');
  configured=false;await assert.rejects(f.models.prepare(),error=>error.code==='model_setup_required');assert.equal((await f.models.status()).configured,false);assert.equal((await stat(f.file)).mode&0o777,0o600);
  await f.models.register({origin,id:randomUUID(),token,kind:'hosted'});assert.equal((await f.models.status()).configured,false);await assert.rejects(f.models.prepare(),error=>error.code==='model_setup_required');
  const override=await fixture(t,{config:'model: {provider: openai, default: my-local-model}\n',env:{OPENAI_API_KEY:'existing-profile-key'},fetch:async()=>{throw Error('Existing provider must bypass Hub');}});
  await override.models.register({origin,id,token,kind:'hosted'});assert.equal((await override.models.status()).source,'profile');assert.equal((await override.models.prepare()).model,'my-local-model');assert(!(await readFile(override.file,'utf8')).includes('ned-hub'));
});
test('TC-001: Core-owned model setup rejects missing Origin/header, unauthenticated exposure and chat before configuration',async t=>{
  const f=await fixture(t);const app=createCommunicatorServer({home:f.root,env:{HERMES_HOME:f.profile,NED_HERMES_URL:'http://127.0.0.1:9',NED_HERMES_API_KEY:'synthetic-gateway-key'},databasePath:path.join(f.root,'ned.sqlite'),initializeDatabase:true,modelSetup:f.models});await app.listen();t.after(()=>app.close());
  const call=(method='GET',body,headers={})=>fetch(app.url+'/api/v1/model-setup',{method,headers:{Authorization:'Bearer '+app.apiCredential,'X-NED-Models':'1','Content-Type':'application/json',...headers},...(body?{body:JSON.stringify(body)}:{})});
  assert.equal((await fetch(app.url+'/api/v1/model-setup',{headers:{'X-NED-Models':'1'}})).status,401);
  assert.equal((await call()).status,200);assert.equal((await call('POST',{})).status,403);assert.equal((await call('GET',null,{'X-NED-Models':''})).status,403);assert.equal((await call('POST',{}, {Origin:app.url})).status,400);
  const chat=await fetch(app.url+'/api/v1/chat/sessions/fixture/chat',{method:'POST',headers:{Authorization:'Bearer '+app.apiCredential,Origin:app.url,'Content-Type':'application/json'},body:JSON.stringify({input:'Blocked before provider setup'})});assert.equal(chat.status,409);assert.equal((await chat.json()).error.code,'model_setup_required');
  for(const route of ['/api/v1/model-setup','/api/model-setup']){assert.equal(exposeNedApiPath(route),true);assert.equal(exposeNedApiPath(route,{publicTunnel:true}),true);}
  const denied=createCommunicatorServer({home:f.root,env:{HERMES_HOME:f.profile},databasePath:path.join(f.root,'ned.sqlite'),secretsEnabled:false});await denied.listen();t.after(()=>denied.close());assert.equal((await fetch(denied.url+'/api/v1/model-setup',{headers:{Authorization:'Bearer '+denied.apiCredential,'X-NED-Models':'1'}})).status,403);
});

test('TC-001: live discovery is read-only and binds new choices to the requesting setup key',async t=>{
  const apiKey='synthetic-catalog-provider-key', model='fixture-new-chat';
  let calls=0;
  const f=await fixture(t,{fetch:async(url,options)=>{
    calls++;
    assert.equal(url,'https://api.openai.com/v1/models');
    assert.equal(options.redirect,'error');
    assert.equal(options.headers.Authorization,'Bearer '+apiKey);
    return Response.json({data:[{id:model},{id:'text-embedding-fixture'},{id:model}]});
  }});
  const app=createCommunicatorServer({home:f.root,env:{HERMES_HOME:f.profile},databasePath:path.join(f.root,'ned.sqlite'),initializeDatabase:true,modelSetup:f.models});
  await app.listen();t.after(()=>app.close());
  const url=app.url+'/api/v1/model-setup';
  const headers={Authorization:'Bearer '+app.apiCredential,'X-NED-Models':'1','Content-Type':'application/json',Origin:app.url};
  const read=async()=>(await (await fetch(url,{headers})).json()).nonce;
  const post=(body,overrides={})=>fetch(url,{method:'POST',headers:{...headers,...overrides},body:JSON.stringify(body)});
  const nonce=await read(),input={nonce,provider:'openai',apiKey};
  assert.equal((await post({action:'discover',...input},{Authorization:''})).status,401);
  assert.equal((await post({action:'discover',...input},{Origin:'https://foreign.invalid'})).status,403);
  assert.equal(calls,0);
  const response=await post({action:'discover',...input});
  assert.equal(response.status,200);
  assert.deepEqual(await response.json(),{provider:'openai',models:[model],source:'provider'});
  await assert.rejects(readFile(f.file),error=>error.code==='ENOENT');
  assert.equal((await post({...input,model,apiKey:'synthetic-different-provider-key'})).status,400);
  assert.equal(calls,1);
  input.nonce=await read();
  assert.equal((await post({action:'discover',...input})).status,200);
  assert.equal((await post({...input,model})).status,200);
  assert.equal(parse(await readFile(f.file,'utf8')).model.default,model);
});

test('TC-001: API credential revocation during provider validation prevents profile mutation',async t=>{
  let f;
  f=await fixture(t,{config:'agent: {max_turns: 5}\n',fetch:async()=>{await writeFile(path.join(f.root,'.ned/core/operator-token'),'b'.repeat(64)+'\n',{mode:0o600});return new Response('{}');}});
  const app=createCommunicatorServer({home:f.root,env:{HERMES_HOME:f.profile},databasePath:path.join(f.root,'ned.sqlite'),initializeDatabase:true,modelSetup:f.models});await app.listen();t.after(()=>app.close());
  const credential=app.apiCredential,original=await readFile(f.file,'utf8');
  const status=await fetch(app.url+'/api/v1/model-setup',{headers:{Authorization:'Bearer '+credential,'X-NED-Models':'1'}});assert.equal(status.status,200);const {nonce}=await status.json();
  const saved=await fetch(app.url+'/api/v1/model-setup',{method:'POST',headers:{Authorization:'Bearer '+credential,Origin:app.url,'X-NED-Models':'1','Content-Type':'application/json'},body:JSON.stringify({nonce,provider:'openai',model:'gpt-4.1',apiKey:'synthetic-provider-key'})});
  assert.equal(saved.status,401);assert.equal((await saved.json()).error.code,'model_setup_unauthorized');assert.equal(await readFile(f.file,'utf8'),original);
  assert.equal((await fetch(app.url+'/api/v1/model-setup',{headers:{Authorization:'Bearer '+app.apiCredential,'X-NED-Models':'1'}})).status,200);
});


test('TC-001: model choices are provider-bound and rechecked before any credential validation/write',async t=>{
 const f=await fixture(t);let calls=0,rows={openai:['listed-model'],openrouter:['other-provider/model']};
 const models=createModelSetup({home:f.root,env:{HERMES_HOME:f.profile},modelCatalog:async()=>rows,fetch:async()=>{calls++;return Response.json({});}});t.after(()=>models.close());
 for(const model of ['unknown-model','other-provider/model']){await assert.rejects(models.configure({nonce:(await models.status()).nonce,provider:'openai',model,apiKey:'synthetic-provider-key'}),e=>e.status===400);}
 const selected=await models.status();rows={openai:[]};await assert.rejects(models.configure({nonce:selected.nonce,provider:'openai',model:'listed-model',apiKey:'synthetic-provider-key'}),e=>e.status===400);assert.equal(calls,0);
 await assert.rejects(readFile(f.file),e=>e.code==='ENOENT');
});

test('TC-001: interactive selection stays local to main Chat and preserves profile authority',async t=>{
  const base={provider:'openai-codex',model:'gpt-6-sol'};
  const selected=(effort,model=base.model)=>({...base,model,model_options:{reasoning:{enabled:true,effort}}});
  for(const [agent,chat,expected] of [
    ['medium','{}',selected('low')],
    ['high','{}',base],
    ['false','{}',base],
    ['medium, reasoning_overrides: {gpt-6-sol: high}','{}',base],
    ['medium','{reasoning_effort: inherit}',base],
    ['medium','{reasoning_effort: ultra}',base],
    ['medium','{model: other/private}',base],
    ['medium','{model: gpt-6.1-sol, reasoning_effort: high}',selected('high','gpt-6.1-sol')],
  ]){
    const config='model: {provider: openai-codex, default: gpt-6-sol, api_key: synthetic}\nagent: {reasoning_effort: '+agent+'}\nned_chat: '+chat+'\n';
    const f=await fixture(t,{config});
    assert.deepEqual(await f.models.prepare(undefined,{mainChat:true}),expected);
    assert.deepEqual(await f.models.prepare(),base);
    assert.equal((await f.models.status()).model,expected.model);
    assert.equal(await readFile(f.file,'utf8'),config);
  }
  const other=await fixture(t,{config:'model: {provider: openrouter, default: gpt-6-sol, api_key: synthetic}\nned_chat: {model: gpt-6.1-sol}\n'});
  assert.deepEqual(await other.models.prepare(undefined,{mainChat:true}),{provider:'openrouter',model:'gpt-6-sol'});
});
