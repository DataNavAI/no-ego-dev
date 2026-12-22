import test from 'node:test';
import assert from 'node:assert/strict';
import {runtimeFixture} from './runtime-fixture.js';

async function setup(t){
  let time=0,busy=true,active=false;
  const f=await runtimeFixture(t,{dispatchClock:()=>time,chatBusy:()=>busy,
    wrapGateway:g=>({...g,activity:async()=>({busy:active})})});
  const {core,projectId:p}=f;
  async function start(name){
    const goal=await core.createGoal(p,{title:name},'goal-'+name);
    const task=await core.createTask(p,{title:name+' work',parentId:goal.id},'task-'+name);
    await core.enroll(p,task.id,{enabled:true},'enroll-'+name);
    return core.createAttempt(p,task.id,{instructions:'Scoped work',supervise:true},'reserve-'+name);
  }
  async function step(seconds=0){time+=seconds*1000;await f.runtime.maintenance();}
  const state=a=>core.store.sql.prepare('SELECT state FROM ned_core_reviews WHERE attempt_id=?').get(a.id).state;
  return {f,p,core,start,step,state,leave(){busy=false;},activity(value){active=value;}};
}

test('TC-010: idle recovery survives restart, does not echo or accept private output',async t=>{
  const {f,p,core,start,step,leave,activity,state}=await setup(t);
  const a=await start('First');
  await step();
  assert.equal(f.runs.size,1);
  Object.assign(f.runs.get('run_1'),{status:'completed',output:'PRIVATE RESULT'});
  await step();await step(3600);
  assert.equal(f.runs.size,1);
  leave();activity(true);await step();await step(30);
  assert.equal(f.runs.size,1);
  activity(false);await f.reopen();await step();await step(14);
  assert.equal(f.runs.size,1);
  await step(1);
  assert.equal(state(a),'running');
  const input=f.requests.filter(r=>r.url==='/v1/runs').at(-1).body.input;
  assert.ok(input.includes(a.id)&&!input.includes('PRIVATE RESULT'));
  await f.reopen();await step(3600);
  assert.equal(f.runs.size,2);
  Object.assign(f.runs.get('run_2'),{status:'completed',output:'Done'});
  await step();
  assert.equal(state(a),'attention');
  assert.equal(core.getAttempt(p,a.id).state,'awaiting_verification');
  assert.equal(core.events(p).data.at(-1).eventType,'review.attention');
});
test('TC-010: uncertain review is never replayed and another goal can progress',async t=>{
  const {f,p,core,start,step,leave,state}=await setup(t);
  const a=await start('First'),b=await start('Second');
  await step();f.runs.get('run_1').status='failed';await step();
  assert.equal(f.runs.size,2);
  await core.enroll(p,b.taskId,{enabled:false},'disable');
  f.runs.get('run_2').status='completed';leave();await step();
  f.behavior.loseAdmission=true;await step(20);await f.reopen();await step(600);
  assert.equal(state(a),'attention');assert.equal(state(b),'settled');
  assert.equal(f.runs.size,3);
});
test('TC-010: supervised retries require revised scope and stop after two corrections',async t=>{
  const {f,p,core,start,step}=await setup(t);
  let a=await start('Repair');
  for(let i=1;i<=3;i++){
    await step();f.runs.get('run_'+i).status='failed';await step();
    const retry=instructions=>core.retry(p,a.id,{instructions},'retry-'+i);
    await assert.rejects(retry('Scoped work'),{code:'review_required'});
    if(i<3)a=await retry('Correction '+i);
    else await assert.rejects(retry('Third correction'),{code:'review_required'});
  }
});

test('TC-010: recover the gap after verified child completion but never after a stop',async t=>{
  const {f,p,core,start,step,leave,state}=await setup(t);
  const a=await start('Close');
  await step();f.runs.get('run_1').status='completed';await step();
  const evidence=[{kind:'test',reference:'independent check'}];
  core.verify(p,a.id,{accepted:true,evidence},'verify');
  await core.complete(p,a.taskId,{evidence},'finish');
  const b=await start('Stopped');
  core.stop(p,b.id,{},'stop');
  leave();await step();await step(20);
  assert.equal(state(a),'running');
  assert.equal(state(b),'paused');
  assert.equal(f.runs.size,2);
});

test('TC-010: stop while the review admission is in flight cancels only the acknowledged planner',async t=>{
  const {f,p,core,start,step,leave,state}=await setup(t);
  const a=await start('Stop-late');
  await step();f.runs.get('run_1').status='completed';leave();await step();
  f.behavior.admissionDelay=60;
  const sent=new Promise(resolve=>{
    f.events.on('request',()=>{if(f.requests.at(-1).url==='/v1/runs')resolve();});
  });
  const pending=step(20);await sent;
  core.stop(p,a.id,{},'stop-review');
  await pending;
  assert.equal(f.runs.get('run_2').stopRequested,true);
  assert.equal(f.runs.get('run_1').stopRequested,undefined);
  f.runs.get('run_2').status='cancelled';await step();
  assert.equal(state(a),'paused');
});

test('TC-010: older manual attempt cannot bypass supervised stop',async t=>{
  const {core,p,step,f}=await setup(t);
  const goal=await core.createGoal(p,{title:'Mixed'},'goal');
  const task=await core.createTask(p,{title:'First task',parentId:goal.id},'task');
  await core.enroll(p,task.id,{enabled:true},'enable');
  const old=await core.createAttempt(p,task.id,{instructions:'Manual'},'old');
  await f.tick();f.runs.get('run_1').status='failed';await step();
  const current=await core.createAttempt(p,task.id,{instructions:'Managed',supervise:true},'new');
  core.stop(p,current.id,{},'stop');
  await assert.rejects(core.createAttempt(p,task.id,{instructions:'Bypass'},'bypass'),{code:'review_required'});
  await assert.rejects(core.retry(p,old.id,{instructions:'Manual again'},'stale'),{code:'review_required'});
  const replacement=await core.createAttempt(p,task.id,{instructions:'Explicitly authorized',operatorRestart:true},'authorized');
  assert.equal(replacement.state,'queued');
});
