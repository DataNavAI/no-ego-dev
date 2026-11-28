import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createManagedMaintenance} from '../../../../apps/core/src/maintenance.js';
import http from 'node:http';
import {createCommunicatorServer} from '../../../../apps/com/src/server.js';
import {configuredModelSetup} from '../../communicator/tests/model-fixture.js';
import {streamEvents,streamFrame} from '../../communicator/tests/stream-fixtures.js';
import {expect} from 'playwright/test';

const instanceId='11111111-1111-4111-8111-111111111111';
const intent={instanceId,generation:1,requestId:'22222222-2222-4222-8222-222222222222',targetImage:'registry.example/ned@sha256:'+'a'.repeat(64)};
function root(t){const dir=mkdtempSync(path.join(tmpdir(),'ned-maintenance-api-'));const cleanup=[];t.after(async()=>{for(const close of cleanup.reverse())await close();rmSync(dir,{recursive:true,force:true});});return {dir,cleanup};}

test('TC-008: active sessions API and maintenance follow live gateway chat work',{timeout:10000},async t=>{
 const {dir,cleanup}=root(t);let started,apiRuns=0,malformed=false;
 const startedPromise=new Promise(resolve=>{started=resolve;});
 const gateway=http.createServer((req,res)=>{
  assert.equal(req.headers.authorization,'Bearer synthetic');
  if(req.url==='/health/detailed'){
   res.end(JSON.stringify(malformed?{}:{
    active_agents:0,gateway_state:'running',gateway_busy:false,api_server:{active_runs:apiRuns},
    readiness:{checks:{background_queues:{active_delegations:0}}},
   }));
   return;
  }
  assert.equal(req.url,'/api/sessions/nedcom-main/chat/stream');
  apiRuns=1;
  started(res);
 });
 await new Promise(resolve=>gateway.listen(0,'127.0.0.1',resolve));
 cleanup.push(()=>{gateway.closeAllConnections();return new Promise(resolve=>gateway.close(resolve));});
 const databasePath=path.join(dir,'ned.sqlite');
 const env={NED_MANAGED_INSTANCE_ID:instanceId,NED_MANAGED_GENERATION:'1'};
 const options={url:`http://127.0.0.1:${gateway.address().port}`,key:'synthetic'};
 const maintenance=createManagedMaintenance({databasePath,env,gateway:options});
 cleanup.push(()=>maintenance.close());
 const app=createCommunicatorServer({home:dir,env,databasePath,maintenance,modelSetup:configuredModelSetup(),gateway:options});
 await app.listen();
 cleanup.push(()=>app.close());
 const headers={Authorization:'Bearer '+app.apiCredential,Origin:app.url,'Content-Type':'application/json'};
 const pathToSessions=app.url+'/api/v1/agents/active';
 const active=async()=>{
  const response=await fetch(pathToSessions,{headers});
  assert.equal(response.status,200);
  return response.json();
 };
 const unauthorized=await fetch(pathToSessions);
 assert.equal(unauthorized.status,401);
 await unauthorized.body.cancel();
 assert.deepEqual(await active(),{sessions:[],activity:{gatewayAgents:0,apiRuns:0,activeDelegations:0,busy:false},hasUnidentifiedActivity:false});
 const response=await fetch(app.url+'/api/v1/chat/sessions/nedcom-main/chat',{method:'POST',headers,body:JSON.stringify({input:'Synthetic fixture only.'})});
 assert.equal(response.status,202);
 const data=await response.json(),provider=await startedPromise;
 assert.equal((await active()).hasUnidentifiedActivity,true);
 assert.equal((await maintenance.prepare(intent)).reason,'active_agents');
 const [first,...rest]=streamEvents('nedcom-main','Synthetic complete.');
 provider.setHeader('Content-Type','text/event-stream');
 provider.write(streamFrame(first));
 await expect.poll(async()=>(await active()).sessions.map(session=>session.sessionId)).toEqual(['nedcom-main']);
 const working=await active();
 assert.equal(working.sessions[0].state,'running');
 assert.equal(working.sessions[0].source,'chat');
 assert.equal(working.hasUnidentifiedActivity,false);
 apiRuns=0;
 provider.end(rest.map(streamFrame).join(''));
 const completed=await fetch(app.url+`/api/v1/chat/sessions/nedcom-main/turns/${data.turn.id}?wait=1`,{headers,signal:AbortSignal.timeout(5000)});
 assert.equal(completed.status,200);
 await completed.body.cancel();
 assert.equal((await maintenance.prepare(intent)).ready,true);
 malformed=true;
 const unavailable=await fetch(pathToSessions,{headers});
 assert.equal(unavailable.status,503);
 assert.equal((await unavailable.json()).error.code,'activity_unavailable');
 assert.equal((await maintenance.commit(intent)).reason,'unknown_activity');
});
