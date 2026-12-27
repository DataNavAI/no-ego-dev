import {randomUUID} from 'node:crypto';
import {createManagedMaintenance} from './maintenance.js';
import {realpathSync,statSync} from 'node:fs';
import {createTaskService} from '../../../src/tasks.js';
import {createCoreStore,decode,hash,fail} from './store.js';
import {createVerifiedWorkReader} from './work-execution.js';
import {deliveryNamespace,validateDelivery} from './delivery.js';
import {resolveRuntimeHome} from '../../../src/runtime-home.js';
import {createTaskCommand,scheduledInstructions} from './task-management.js';

const activeStates=['queued','preparing','dispatching','running','stopping','unknown','awaiting_verification'];
const evidence=input=>{if(!Array.isArray(input)||input.length<1||input.length>20||input.some(item=>!item||Object.keys(item).some(key=>!['kind','reference'].includes(key))||!['test','review','manual'].includes(item.kind)||typeof item.reference!=='string'||!item.reference.trim()||item.reference.length>2048))fail('invalid_evidence',400);return input;};
const instructions=value=>{if(typeof value!=='string'||!value.trim()||Buffer.byteLength(value)>16384)fail('invalid_instructions',400);return value;};
const canonical=value=>Array.isArray(value)?value.map(canonical):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(key=>[key,canonical(value[key])])):value;
export async function createCoreService(options={}) {
  const store=createCoreStore(options),{sql,db,now}=store,services=new Map();
  const maintenance=options.maintenance??createManagedMaintenance({database:db,env:options.env,clock:options.clock,home:options.home,gateway:options.gateway});
  function availableProject(projectId){const row=sql.prepare('SELECT path FROM ned_projects WHERE id=?').get(projectId);if(!row)return false;try{const canonicalPath=realpathSync(row.path);return statSync(canonicalPath).isDirectory()&&hash(canonicalPath)===projectId;}catch{return false;}}
  async function tasks(projectId){store.project(projectId);if(!availableProject(projectId))fail('project_unavailable',503);if(!services.has(projectId)){const row=sql.prepare('SELECT path FROM ned_projects WHERE id=?').get(projectId);try{const service=await createTaskService({project:row.path,database:db,actor:'agent:ned-core'});if(service.project.id!==projectId)fail('project_unavailable',503);services.set(projectId,service);}catch(error){if(error.code==='invalid_project')fail('project_unavailable',503);throw error;}}return services.get(projectId);}
  function mutate(scope,key,input,operation){if(typeof key!=='string'||!/^[\x21-\x7e]{1,128}$/.test(key))fail('invalid_idempotency_key',400);const release=maintenance.enter('task');try{return store.transaction(()=>{const requestHash=hash(canonical(input)),old=sql.prepare('SELECT * FROM ned_core_idempotency WHERE scope=? AND key=?').get(scope,key);if(old){if(old.request_hash!==requestHash)fail('idempotency_conflict',409);return JSON.parse(old.response_json);}const result=operation();if(result?.then)fail('invalid_transaction',503);sql.prepare('INSERT INTO ned_core_idempotency(scope,key,request_hash,status,response_json) VALUES(?,?,?,?,?)').run(scope,key,requestHash,200,JSON.stringify(result));return result;});}finally{release();}}
  function enrollment(projectId,taskId){return sql.prepare('SELECT * FROM ned_core_enrollments WHERE project_id=? AND task_id=?').get(projectId,taskId);}
  function runtimeEligibility(attempt){try{if(!availableProject(attempt.projectId))return {eligible:false,reason:'project_unavailable'};const item=services.get(attempt.projectId)?.sync.getItem(attempt.taskId);if(!item)return {eligible:false,reason:'readiness_changed'};if(!enrollment(attempt.projectId,attempt.taskId)?.enabled)return {eligible:false,reason:'enrollment_disabled'};const automation=sql.prepare('SELECT a.enabled FROM ned_core_occurrences o JOIN ned_core_automations a ON a.id=o.automation_id WHERE o.attempt_id=?').get(attempt.id);if(automation&&!automation.enabled)return {eligible:false,reason:'automation_disabled'};if(!['ready','working'].includes(item.status)||item.assignee&&item.assignee!=='agent:ned-core')return {eligible:false,reason:'readiness_changed'};return {eligible:true};}catch{return {eligible:false,reason:'readiness_changed'};}}
  function reserve(projectId,taskId,input){const service=services.get(projectId);instructions(input.instructions);if(input.role!==undefined&&input.role!=='worker')fail('invalid_role',400);const item=service.sync.getItem(taskId);if(!enrollment(projectId,taskId)?.enabled)fail('not_enrolled',409);if(sql.prepare(`SELECT 1 FROM ned_core_attempts WHERE project_id=? AND task_id=? AND state IN (${activeStates.map(()=>'?').join(',')})`).get(projectId,taskId,...activeStates))fail('attempt_active',409);store.requireCapacity();service.sync.startTask(taskId);const id=randomUUID(),number=sql.prepare('SELECT COALESCE(MAX(number),0)+1 AS n FROM ned_core_attempts WHERE project_id=? AND task_id=?').get(projectId,taskId).n,request={input:input.instructions,session_id:`ned_${id}`},timestamp=now();sql.prepare("INSERT INTO ned_core_attempts(id,project_id,task_id,number,role,state,dispatch_key,request_json,request_hash,session_id,created_at,updated_at) VALUES(?,?,?,?,?,'queued',?,?,?,?,?,?)").run(id,projectId,taskId,number,'worker',`ned-${id}`,JSON.stringify(request),hash(request),request.session_id,timestamp,timestamp);sql.prepare("INSERT INTO ned_core_outbox(id,attempt_id,kind,state,payload_hash) VALUES(?,?,'dispatch','pending',?)").run(randomUUID(),id,hash(request));if(input.supervise!==undefined&&typeof input.supervise!=='boolean')fail('invalid_supervision',400);
    if(input.supervise){
      if(!item.parentId||item.type!=='task')fail('invalid_supervision',400);
      sql.prepare('INSERT INTO ned_core_reviews(attempt_id,turn_id) VALUES(?,?)').run(id,options.chatTurn?.()??null);
    }
    store.event(projectId,'attempt',id,'attempt.created',{state:'queued',taskId:item.id,number});return store.getAttempt(projectId,id);}
  function page(projectId,kind,rows,query={}){store.project(projectId);const limit=query.limit===undefined?50:Number(query.limit);if(!Number.isInteger(limit)||limit<1||limit>100)fail('invalid_page',400);let offset=0;if(query.cursor){try{const token=JSON.parse(Buffer.from(query.cursor,'base64url').toString());if(token.v!==1||token.projectId!==projectId||token.kind!==kind||!Number.isInteger(token.offset)||token.offset<0||token.offset>rows.length)throw new Error();offset=token.offset;}catch{fail('invalid_cursor',400);}}const data=rows.slice(offset,offset+limit);return {data,nextCursor:offset+limit<rows.length?Buffer.from(JSON.stringify({v:1,projectId,kind,offset:offset+limit})).toString('base64url'):null};}
  function automation(projectId,id){store.project(projectId);const row=decode(sql.prepare('SELECT * FROM ned_core_automations WHERE project_id=? AND id=?').get(projectId,id));if(!row)fail('not_found',404);row.enabled=Boolean(row.enabled);return row;}
  function validateAutomation(projectId,input){if(!['manual','interval'].includes(input.kind)||input.overlapPolicy!=='skip'||input.enabled!==undefined&&typeof input.enabled!=='boolean')fail('invalid_automation',400);if(input.kind==='interval'&&(!Number.isInteger(input.intervalSeconds)||input.intervalSeconds<60))fail('invalid_schedule',400);if(input.kind==='manual'&&input.intervalSeconds!=null)fail('invalid_schedule',400);const target=input.target;if(!target||Object.keys(target).length!==1)fail('invalid_target',400);if(target.taskId){services.get(projectId).sync.getItem(target.taskId);if(!enrollment(projectId,target.taskId)?.enabled)fail('not_enrolled',409);}else if(target.template){const item=target.template;if(Object.keys(item).some(key=>!['title','description','priority'].includes(key))||typeof item.title!=='string'||!item.title.trim()||item.title.length>500||item.description!==undefined&&typeof item.description!=='string'||item.priority!==undefined&&(!Number.isInteger(item.priority)||item.priority<0||item.priority>4))fail('invalid_template',400);instructions(`${item.title.trim()}\n\n${item.description||''}`);}else fail('invalid_target',400);}
  function occurrence(projectId,definition,scheduledAt){const existing=decode(sql.prepare('SELECT * FROM ned_core_occurrences WHERE automation_id=? AND scheduled_at=?').get(definition.id,scheduledAt));if(existing)return existing;store.requireCapacity();const target=structuredClone(definition.target);let inputText=null,snapshotError=null;
    if(!availableProject(projectId)||!services.has(projectId))snapshotError='project_unavailable';
    else {try{const item=target.taskId?services.get(projectId).sync.getItem(target.taskId):target.template;inputText=`${item.title.trim()}\n\n${item.description||''}`;if(Buffer.byteLength(inputText)>16384){inputText=null;snapshotError='input_too_large';}}catch{snapshotError='invalid_target';}}
    const id=randomUUID();sql.prepare("INSERT INTO ned_core_occurrences(id,automation_id,scheduled_at,state,target_json,input_text,definition_revision,snapshot_error) VALUES(?,?,?,'pending',?,?,?,?)").run(id,definition.id,scheduledAt,JSON.stringify(target),inputText,definition.revision,snapshotError);store.event(projectId,'automation',definition.id,'occurrence.created',{});return decode(sql.prepare('SELECT * FROM ned_core_occurrences WHERE id=?').get(id));}
  function materializeDue(){return store.transaction(()=>{const timestamp=now();for(const definition of sql.prepare("SELECT * FROM ned_core_automations WHERE enabled=1 AND kind='interval' AND next_due_at<=? ORDER BY next_due_at,id LIMIT 100").all(timestamp).map(decode)){store.requireCapacity();const interval=definition.intervalSeconds*1000,due=new Date(definition.nextDueAt).getTime(),current=new Date(timestamp).getTime(),latest=due+Math.floor((current-due)/interval)*interval;occurrence(definition.projectId,definition,new Date(latest).toISOString());sql.prepare('UPDATE ned_core_automations SET next_due_at=? WHERE id=?').run(new Date(latest+interval).toISOString(),definition.id);}
    const output=[];for(const row of sql.prepare("SELECT o.*,a.project_id FROM ned_core_occurrences o JOIN ned_core_automations a ON a.id=o.automation_id WHERE o.state='pending' AND a.enabled=1 ORDER BY o.scheduled_at,o.id LIMIT 32").all()){const projectId=row.project_id,target=row.target_json?JSON.parse(row.target_json):{};let reason=null,attempt=null,taskId=target.taskId;
      if(sql.prepare(`SELECT 1 FROM ned_core_occurrences o JOIN ned_core_attempts a ON a.id=o.attempt_id WHERE o.automation_id=? AND a.state IN (${activeStates.map(()=>'?').join(',')})`).get(row.automation_id,...activeStates))reason='overlap';
      else if(!availableProject(projectId)||!services.has(projectId))reason='project_unavailable';
      else if(row.snapshot_error)reason=row.snapshot_error;
      else if(typeof row.input_text!=='string'||!row.definition_revision)reason='snapshot_unavailable';
      else {try{store.requireCapacity({effect:true});if(Buffer.byteLength(row.input_text)>16384)reason='input_too_large';else {attempt=store.transaction(()=>{sql.prepare("UPDATE ned_core_occurrences SET state='materializing' WHERE id=?").run(row.id);if(!taskId){const item=services.get(projectId).sync.createItem('task',target.template);taskId=item.id;sql.prepare('INSERT INTO ned_core_enrollments VALUES(?,?,1,?,?)').run(projectId,taskId,now(),now());}return reserve(projectId,taskId,{instructions:row.input_text,role:'worker'});});}}catch(error){if(['capacity_exhausted','storage_unavailable'].includes(error.code))throw error;reason=['not_ready','not_owner','not_enrolled','attempt_active'].includes(error.code)?'readiness_changed':'invalid_target';}}
      sql.prepare('UPDATE ned_core_occurrences SET state=?,attempt_id=?,task_id=?,reason=? WHERE id=?').run(attempt?'materialized':'skipped',attempt?.id||null,taskId||null,reason,row.id);store.event(projectId,'automation',row.automation_id,attempt?'occurrence.materialized':'occurrence.skipped',{attemptId:attempt?.id,reason});output.push({id:row.id,attemptId:attempt?.id,reason});}return output;});}
  const dispatchCandidates=sql.prepare(`SELECT q.project_id,q.task_id FROM ned_core_task_queue q
    JOIN ned_work_items w ON q.project_id=w.project_id AND q.task_id=w.id
    WHERE w.state='open' AND NOT EXISTS (SELECT 1 FROM ned_core_attempts a WHERE a.project_id=q.project_id AND a.task_id=q.task_id)
    AND NOT EXISTS (SELECT 1 FROM ned_core_enrollments e WHERE e.project_id=q.project_id AND e.task_id=q.task_id AND e.enabled=0)
    ORDER BY w.priority,w.created_at,q.project_id,q.task_id`);
  async function dispatchReadyTask(){
    const readyByProject=new Map();
    for(const {project_id:projectId,task_id:taskId} of dispatchCandidates.all()){
      if(options.chatBusy?.()||!store.capacity({effect:true}).available)return null;
      if(!availableProject(projectId))continue;
      const task=await tasks(projectId);
      if(!readyByProject.has(projectId))readyByProject.set(projectId,new Set(task.sync.getReadyTasks().map(item=>item.id)));
      if(!readyByProject.get(projectId).has(taskId))continue;
      const release=maintenance.enter('task');
      try{
        const attempt=store.transaction(()=>{
          if(options.chatBusy?.()||!store.capacity({effect:true}).available)return null;
          const item=task.sync.getItem(taskId);
          if(item.status!=='ready'||item.assignee||enrollment(projectId,taskId)?.enabled===0||
            sql.prepare('SELECT 1 FROM ned_core_attempts WHERE project_id=? AND task_id=?').get(projectId,taskId))return null;
          sql.prepare('INSERT OR IGNORE INTO ned_core_enrollments VALUES(?,?,1,?,?)').run(projectId,taskId,now(),now());
          return reserve(projectId,taskId,{instructions:scheduledInstructions(task.project.path,item),role:'worker'});
        });
        if(attempt)return attempt;
      }finally{release();}
    }
    return null;
  }
  function saveDelivery(projectId,taskId,value){const result={...value,updatedAt:now()};sql.prepare('INSERT INTO ned_feature_data(namespace,key,value) VALUES(?,?,?) ON CONFLICT(namespace,key) DO UPDATE SET value=excluded.value').run(deliveryNamespace(projectId),taskId,JSON.stringify(result));store.event(projectId,'task',taskId,'delivery.updated',{});return {updatedAt:result.updatedAt};}
  const workReader=createVerifiedWorkReader({databasePath:db.filename,home:options.home,env:options.env,gateway:options.chatGateway??options.gateway});
  async function changeHold(projectId,id,input,key,operation){
    const task=await tasks(projectId);
    return mutate(projectId+'/'+id+'/'+operation,key,input,()=>{
      const row=store.getAttempt(projectId,id);
      const latest=sql.prepare('SELECT id FROM ned_core_attempts WHERE project_id=? AND task_id=? ORDER BY number DESC LIMIT 1').get(projectId,row.taskId);
      if(row.state!=='failed'||latest.id!==id)fail('invalid_transition',409);
      return operation==='block'?task.sync.blockTask(row.taskId,input):task.sync.unblockTask(row.taskId);
    });
  }
  function stopAttempt(projectId,id){
    const row=store.getAttempt(projectId,id);
    sql.prepare("UPDATE ned_core_reviews SET stop_requested=1, state=CASE WHEN state='pending' THEN 'paused' ELSE state END WHERE attempt_id=? AND state IN ('pending','sending','running')").run(id);
    if(['queued','preparing'].includes(row.state)&&!row.admissionSentAt){
      sql.prepare("UPDATE ned_core_outbox SET state='cancelled' WHERE attempt_id=?").run(id);
      return store.updateAttempt(projectId,id,{state:'cancelled',stopRequested:true,errorCode:'stopped_before_admission'});
    }
    if(['running','dispatching','stopping'].includes(row.state))return store.updateAttempt(projectId,id,{state:'stopping',stopRequested:true});
    return row;
  }
  const service={store,database:db,mutate,maintenance,
    context(){return {runtime:hash(resolveRuntimeHome(options)),database:hash(db.filename)};},
    taskCommand:createTaskCommand({store,mutate,saveDelivery,workReader}),
    listProjects(query={}){const rows=sql.prepare('SELECT id,path,initialized_at AS initializedAt FROM ned_projects ORDER BY id').all();const limit=query.limit===undefined?50:Number(query.limit);if(!Number.isInteger(limit)||limit<1||limit>100)fail('invalid_page',400);let offset=0;if(query.cursor){try{const cursor=JSON.parse(Buffer.from(query.cursor,'base64url').toString());if(cursor.v!==1||cursor.kind!=='projects'||!Number.isInteger(cursor.offset)||cursor.offset<0||cursor.offset>rows.length)throw new Error();offset=cursor.offset;}catch{fail('invalid_cursor',400);}}return {data:rows.slice(offset,offset+limit),nextCursor:offset+limit<rows.length?Buffer.from(JSON.stringify({v:1,kind:'projects',offset:offset+limit})).toString('base64url'):null};},
    async work(projectId){store.project(projectId);return (await workReader.read([{id:projectId}]))[0];},
    async setDelivery(projectId,taskId,input,key){const task=await tasks(projectId);task.sync.getItem(taskId);const value=await validateDelivery(input);return mutate(`${projectId}/${taskId}/delivery`,key,input,()=>{task.sync.getItem(taskId);return saveDelivery(projectId,taskId,value);});},
    async createGoal(projectId,input,key){const task=await tasks(projectId);return mutate(`${projectId}/goals`,key,input,()=>task.sync.createItem('goal',input));},
    async createTask(projectId,input,key){const task=await tasks(projectId);return mutate(`${projectId}/tasks`,key,input,()=>task.sync.createItem('task',input));},
    async enroll(projectId,taskId,input,key){const task=await tasks(projectId);return mutate(`${projectId}/${taskId}/enrollment`,key,input,()=>{const item=task.sync.getItem(taskId);if(!['task','issue'].includes(item.type)||typeof input.enabled!=='boolean')fail('invalid_enrollment',400);sql.prepare('INSERT INTO ned_core_enrollments VALUES(?,?,?,?,?) ON CONFLICT(project_id,task_id) DO UPDATE SET enabled=excluded.enabled,updated_at=excluded.updated_at').run(projectId,taskId,Number(input.enabled),now(),now());store.event(projectId,'task',taskId,'enrollment.updated',{enabled:input.enabled});return {projectId,taskId,enabled:input.enabled};});},
    async createAttempt(projectId,taskId,input,key){await tasks(projectId);return mutate(`${projectId}/${taskId}/attempts`,key,input,()=>{
      const prior=sql.prepare('SELECT 1 FROM ned_core_reviews r JOIN ned_core_attempts a ON a.id=r.attempt_id WHERE a.project_id=? AND a.task_id=?').get(projectId,taskId);
      if(prior&&input.operatorRestart!==true)fail('review_required',409);
      return reserve(projectId,taskId,input);
    });},
    getAttempt:store.getAttempt,
    listAttempts(projectId,query={}){const rows=store.listAttempts({projectId,limit:1001});return page(projectId,`attempts:${query.state||''}`,query.state?rows.filter(row=>row.state===query.state):rows,query);},
    result(projectId,id){const row=store.getAttempt(projectId,id);return {id,text:row.resultText,complete:Boolean(row.resultComplete),truncated:Boolean(row.resultTruncated),evidence:row.evidence||[]};},
    stop(projectId,id,input,key){return mutate(`${projectId}/${id}/stop`,key,input,()=>stopAttempt(projectId,id));},
    async cancelTask(projectId,taskId,input,key){
      const task=await tasks(projectId);
      return mutate(`${projectId}/${taskId}/cancel`,key,input,()=>{
        const item=task.sync.getItem(taskId);
        if(!['task','issue'].includes(item.type)||item.status==='done')fail('invalid_transition',409);
        const attempt=sql.prepare('SELECT id,state FROM ned_core_attempts WHERE project_id=? AND task_id=? ORDER BY number DESC LIMIT 1').get(projectId,taskId);
        if(attempt?.state==='unknown')fail('unconfirmed_run',409);
        if(attempt&&item.status!=='cancelled'){
          stopAttempt(projectId,attempt.id);
          if(attempt.state==='awaiting_verification')store.updateAttempt(projectId,attempt.id,{state:'cancelled',stopRequested:true},'attempt.cancelled');
        }
        sql.prepare('UPDATE ned_core_enrollments SET enabled=0,updated_at=? WHERE project_id=? AND task_id=?').run(now(),projectId,taskId);
        sql.prepare('DELETE FROM ned_core_task_queue WHERE project_id=? AND task_id=?').run(projectId,taskId);
        return task.sync.cancelTask(taskId);
      });
    },
    verify(projectId,id,input,key){return mutate(`${projectId}/${id}/verify`,key,input,()=>{const row=store.getAttempt(projectId,id);if(row.state!=='awaiting_verification')fail('invalid_transition',409);if(typeof input.accepted!=='boolean')fail('invalid_verification',400);return store.updateAttempt(projectId,id,{state:input.accepted?'succeeded':'failed',evidence:evidence(input.evidence)},'attempt.verified');});},
    resolve(projectId,id,input,key){return mutate(`${projectId}/${id}/resolve`,key,input,()=>{const row=store.getAttempt(projectId,id);if(row.state!=='unknown')fail('invalid_transition',409);if(input.acknowledgeUncertainSideEffects!==true||!['failed','cancelled','awaiting_verification'].includes(input.outcome))fail('invalid_resolution',400);return store.updateAttempt(projectId,id,{state:input.outcome,evidence:evidence(input.evidence)},'attempt.resolved');});},
    block:(projectId,id,input,key)=>changeHold(projectId,id,input,key,'block'),
    unblock:(projectId,id,input,key)=>changeHold(projectId,id,input,key,'unblock'),
    async retry(projectId,id,input,key){await tasks(projectId);return mutate(`${projectId}/${id}/retry`,key,input,()=>{const row=store.getAttempt(projectId,id);if(!['failed','cancelled'].includes(row.state))fail('invalid_transition',409);const latest=sql.prepare('SELECT id FROM ned_core_attempts WHERE project_id=? AND task_id=? ORDER BY number DESC LIMIT 1').get(projectId,row.taskId);
      if(latest.id!==id)fail('review_required',409);
      const supervised=sql.prepare('SELECT stop_requested FROM ned_core_reviews WHERE attempt_id=?').get(id);
      if(supervised){
        const history=sql.prepare('SELECT id, request_json FROM ned_core_attempts WHERE project_id=? AND task_id=? ORDER BY number DESC').all(projectId,row.taskId);
        if(row.stopRequested||row.state!=='failed'||supervised.stop_requested||history.length>=3||history.some(entry=>JSON.parse(entry.request_json).input.trim()===instructions(input.instructions).trim()))fail('review_required',409);
      }
      return reserve(projectId,row.taskId,{instructions:input.instructions,role:'worker',supervise:!!supervised});});},
    async complete(projectId,taskId,input,key){const task=await tasks(projectId);return mutate(`${projectId}/${taskId}/complete`,key,input,()=>task.sync.completeTask(taskId,JSON.stringify(evidence(input.evidence))));},
    async createAutomation(projectId,input,key){await tasks(projectId);return mutate(`${projectId}/automations`,key,input,()=>{validateAutomation(projectId,input);if(input.enabled===true)fail('disabled_required',400);store.requireCapacity({definition:true});const id=randomUUID();sql.prepare('INSERT INTO ned_core_automations(id,project_id,kind,enabled,interval_seconds,next_due_at,target_json,overlap_policy,revision,created_at,updated_at) VALUES(?,?,?,0,?,NULL,?,?,1,?,?)').run(id,projectId,input.kind,input.intervalSeconds||null,JSON.stringify(input.target),input.overlapPolicy,now(),now());store.event(projectId,'automation',id,'automation.created',{enabled:false,revision:1});return automation(projectId,id);});},
    listAutomations(projectId,query={}){store.project(projectId);return page(projectId,'automations',sql.prepare('SELECT id FROM ned_core_automations WHERE project_id=? ORDER BY id').all(projectId).map(row=>automation(projectId,row.id)),query);},getAutomation:automation,
    async updateAutomation(projectId,id,input,key){await tasks(projectId);return mutate(`${projectId}/${id}/automation`,key,input,()=>{const old=automation(projectId,id);if(input.revision!==old.revision)fail('revision_conflict',409);const next={...old,...input};validateAutomation(projectId,next);const due=next.enabled&&next.kind==='interval'?(old.enabled&&old.intervalSeconds===next.intervalSeconds?old.nextDueAt:new Date(new Date(now()).getTime()+next.intervalSeconds*1000).toISOString()):null;sql.prepare('UPDATE ned_core_automations SET kind=?,enabled=?,interval_seconds=?,next_due_at=?,target_json=?,revision=revision+1,updated_at=? WHERE id=?').run(next.kind,Number(next.enabled),next.intervalSeconds||null,due,JSON.stringify(next.target),now(),id);store.event(projectId,'automation',id,'automation.updated',{enabled:next.enabled,revision:old.revision+1});return automation(projectId,id);});},
    trigger(projectId,id,input,key){return mutate(`${projectId}/${id}/trigger`,key,input,()=>{const row=automation(projectId,id);if(!row.enabled)fail('automation_disabled',409);if(row.kind!=='manual')fail('invalid_schedule',400);return occurrence(projectId,row,`manual:${randomUUID()}`);});},
    listOccurrences(projectId,id,query={}){automation(projectId,id);return page(projectId,`occurrences:${id}`,sql.prepare('SELECT * FROM ned_core_occurrences WHERE automation_id=? ORDER BY scheduled_at,id').all(id).map(decode),query);},
    events(projectId,query={}){store.project(projectId);let after=0;if(query.after){try{const value=JSON.parse(Buffer.from(query.after,'base64url').toString());if(value.v!==1||value.projectId!==projectId||value.kind!=='events'||!Number.isInteger(value.sequence)||value.sequence<0)throw new Error();after=value.sequence;}catch{fail('invalid_cursor',400);}}const limit=query.limit===undefined?50:Number(query.limit);if(!Number.isInteger(limit)||limit<1||limit>100)fail('invalid_page',400);const rows=sql.prepare('SELECT * FROM ned_core_events WHERE project_id=? AND sequence>? ORDER BY sequence LIMIT ?').all(projectId,after,limit).map(decode);const cursor=sequence=>Buffer.from(JSON.stringify({v:1,projectId,kind:'events',sequence})).toString('base64url');return {data:rows.map(row=>({...row,cursor:cursor(row.sequence)})),nextCursor:rows.length?cursor(rows.at(-1).sequence):query.after||null};},
    metrics(projectId){store.project(projectId);return {attempts:sql.prepare('SELECT state,COUNT(*) AS count FROM ned_core_attempts WHERE project_id=? GROUP BY state').all(projectId),dispatchLatencyMs:sql.prepare('SELECT COUNT(*) AS count,ROUND(AVG(MAX(0,(julianday(admission_sent_at)-julianday(created_at))*86400000))) AS average,ROUND(MAX(MAX(0,(julianday(admission_sent_at)-julianday(created_at))*86400000))) AS maximum FROM ned_core_attempts WHERE project_id=? AND admission_sent_at IS NOT NULL').get(projectId),skippedOccurrences:sql.prepare("SELECT COUNT(*) AS count FROM ned_core_occurrences o JOIN ned_core_automations a ON a.id=o.automation_id WHERE a.project_id=? AND o.state='skipped'").get(projectId).count,capacity:store.capacity()};},
    requestReconcile(input,key){return mutate('coordinator/reconcile',key,input,()=>store.createTick(key));},getTick:store.getTick,
    async close(){await workReader.close();if(!options.maintenance)maintenance.close();store.close();}
  };
  // A planner can disappear between completing the final child and closing its goal.
  store.needsClosure=attempt=>{
    if(attempt.state!=='succeeded'||!availableProject(attempt.projectId)||!enrollment(attempt.projectId,attempt.taskId)?.enabled)return false;
    return !!sql.prepare(`SELECT 1 FROM ned_work_items child
      JOIN ned_work_items goal ON goal.project_id=child.project_id AND goal.id=child.parent_id
      WHERE child.project_id=? AND child.id=? AND child.state='done' AND goal.state!='done'
      AND goal.blocker IS NULL AND goal.assignee IS NULL AND NOT EXISTS (
        SELECT 1 FROM ned_work_items other WHERE other.project_id=goal.project_id
        AND other.parent_id=goal.id AND other.state!='done')
      AND ?=(SELECT a.id FROM ned_core_attempts a JOIN ned_work_items w
        ON w.project_id=a.project_id AND w.id=a.task_id
        WHERE w.project_id=goal.project_id AND w.parent_id=goal.id
        ORDER BY a.updated_at DESC,a.id DESC LIMIT 1)`).get(attempt.projectId,attempt.taskId,attempt.id);
  };
  store.scheduledAttempts=()=>sql.prepare(`SELECT a.project_id,a.id FROM ned_core_attempts a
    JOIN ned_core_task_queue q ON q.project_id=a.project_id AND q.task_id=a.task_id
    WHERE a.state IN ('queued','preparing') ORDER BY a.created_at,a.id LIMIT 10`).all()
    .map(row=>store.getAttempt(row.project_id,row.id));
  store.dispatchReadyTask=dispatchReadyTask;store.runtimeEligibility=runtimeEligibility;store.materializeDue=materializeDue;
  try{for(const project of sql.prepare('SELECT id FROM ned_projects').all()){try{await tasks(project.id);}catch(error){if(error.code!=='project_unavailable')throw error;}}}catch(error){if(!options.maintenance)maintenance.close();store.close();throw error;}
  return service;
}
