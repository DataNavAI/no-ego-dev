import assert from 'node:assert/strict';
import test from 'node:test';
import {createTaskService} from '../../../../src/tasks.js';
import {domainFixture} from './domain-fixture.js';
import {runtimeFixture} from './runtime-fixture.js';

test('TC-009: scheduled reservation claims only durable, ready queue entries once',async t=>{
  let maintenanceEntries=0;
  const maintenance={enter(){maintenanceEntries++;return ()=>{};}};
  const {core,project,databasePath,projectId}=await domainFixture(t,{maintenance});
  const actor='agent:ned-chat';
  const operator=await createTaskService({project,databaseUrl:databasePath,actor});
  t.after(()=>operator.close());
  const queue=(title)=>core.taskCommand({project,actor,operation:'queueTask',args:['task',{title}]},title);
  const ready=await queue('Ready');
  assert.equal((await queue('Ready')).id,ready.id);
  const blocked=await queue('Blocked');
  const working=await queue('Working');
  const finished=await queue('Completed');
  await operator.blockTask(blocked.id,{reason:'Waiting for approval'});
  await operator.startTask(working.id);
  await operator.startTask(finished.id);
  await operator.completeTask(finished.id,'Checked');
  const manual=await operator.createItem('task',{title:'Manual ready'});
  const reservations=await Promise.all([core.store.dispatchReadyTask(),core.store.dispatchReadyTask()]);
  assert.deepEqual(reservations.filter(Boolean).map(attempt=>attempt.taskId),[ready.id]);
  assert.deepEqual(core.listAttempts(projectId).data.map(attempt=>attempt.taskId),[ready.id]);
  assert.equal((await operator.getItem(ready.id)).assignee,'agent:ned-core');
  assert.equal((await operator.getItem(manual.id)).status,'ready');
  const beforeIdleScan=maintenanceEntries;
  assert.equal(await core.store.dispatchReadyTask(),null);
  assert.equal(maintenanceEntries,beforeIdleScan);
  await operator.unblockTask(blocked.id);
  assert.equal((await core.store.dispatchReadyTask()).taskId,blocked.id);
});

test('TC-009: a Chat wake launches a distinct worker before the fallback interval',async t=>{
  let now=0,chatBusy=true;
  const fixture=await runtimeFixture(t,{dispatchIntervalSeconds:60,dispatchClock:()=>now,chatBusy:()=>chatBusy});
  const {core,project,projectId,requests,runtime}=fixture;
  const queued=await core.taskCommand({
    project,actor:'agent:ned-chat',operation:'queueTask',args:['task',{title:'Update Beacon help'}],
  },'chat-task');
  await runtime.maintenance();
  now=1000;
  runtime.wakeDispatch();
  await runtime.maintenance();
  assert.equal(core.listAttempts(projectId).data.length,0);
  assert.equal(requests.length,0);

  chatBusy=false;
  runtime.wakeDispatch();
  await runtime.maintenance();
  const [attempt]=core.listAttempts(projectId).data;
  assert.equal(attempt.taskId,queued.id);
  assert.equal(attempt.role,'worker');
  assert.equal(attempt.state,'running');
  assert.match(attempt.sessionId,/^ned_/);
  assert.match(attempt.request.input,/Update Beacon help/);
  now=61000;
  await runtime.maintenance();
  assert.equal(requests.filter(request=>request.method==='POST'&&request.url==='/v1/runs').length,1);
});
