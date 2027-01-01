import {setTimeout as wait} from 'node:timers/promises';

// One explicitly requested worker. The planner retains all acceptance decisions.
export async function supervise({client, origin, credential, method, id, project, scope=''}) {
  const {projectId} = await client.getStatus();
  const base = '/projects/' + projectId;
  async function request(route, verb='GET', input, key) {
    const response = await fetch(origin.origin + '/api/core/v1' + route, {
      method:verb, redirect:'error', signal:AbortSignal.timeout(10000),
      headers:{Authorization:'Bearer '+credential, ...(key ? {
        'Content-Type':'application/json', Origin:origin.origin, 'Idempotency-Key':key,
      } : {})},
      body:JSON.stringify(input),
    });
    const payload = await response.json();
    if (!response.ok || !payload.data) throw new Error('Check task attempts before continuing. Core returned '+(payload.error?.code ?? response.status));
    return payload.data;
  }
  let goalId;
  if(method==='PLAN'||method==='LAUNCH'){
    const {goal,title,description}=JSON.parse(scope);
    if(![goal,title,description].every(value=>typeof value==='string'&&value.trim())||id.length>90)
      throw new Error('Provide a stable request ID and nonempty goal, title and description.');
    const parent=await request(base+'/goals','POST',{title:goal,description},'plan-goal-'+id);
    const task=await request(base+'/tasks','POST',{title,description,parentId:parent.id},'plan-task-'+id);
    if(method==='PLAN')return {projectId,goalId:parent.id,taskId:task.id};
    goalId=parent.id;
    id=task.id;
    scope='';
  }
  let attemptId=id;
  if (method==='START'||method==='LAUNCH') {
    const task=await client.getItem(id);
    if (task.status!=='ready'||task.assignee||!task.parentId||task.type!=='task')
      throw new Error('Use an unclaimed ready task under a goal. Inspect its existing state.');
    if ((await client.getTaskAttempts(id)).data.length)
      throw new Error('Inspect the existing attempt before retrying.');
    const instructions=[
      'You are the assigned NED worker. Execute this task directly. Do not delegate, queue, create tracking or close work.',
      'Project: '+JSON.stringify(project), 'Task: '+id+' '+task.title, task.description, scope,
      'Never WATCH or wait for this task or attempt.',
      'Verify acceptance and return evidence or a precise blocker privately to the planner.',
      'For requested deliverables, publish only this task’s outputs under '+id+'. Read back that delivery and name each delivered file exactly in your private result. Leave sibling tasks untouched.',
    ].join('\n');
    if(Buffer.byteLength(instructions)>16384)throw new Error('Shorten the task scope before dispatch.');
    const path=base+'/tasks/'+id;
    await request(path+'/enrollment','PUT',{enabled:true},'chat-enroll-'+id);
    const attempt=await request(path+'/attempts','POST',{instructions,role:'worker',supervise:true},'chat-start-'+id);
    attemptId=attempt.id;
    await request('/coordinator/reconcile','POST',{},'chat-admit-'+attemptId);
  }
  const deadline=Date.now()+(method==='WATCH'?25000:3000);
  for (;;) {
    const row=await request(base+'/attempts/'+attemptId);
    if(method==='WATCH' && row.sessionId && row.sessionId===process.env.HERMES_SESSION_ID)
      throw new Error('You are the assigned worker. Stop polling your own attempt. Execute the requested work now and return evidence to the planner.');
    if(Date.now()>=deadline||!['queued','preparing','dispatching',...(method==='WATCH'?['running']:[])].includes(row.state)||row.errorCode){
      const {taskId,state,sessionId,runId,errorCode}=row;
      const result=state==='awaiting_verification'?await request(base+'/attempts/'+attemptId+'/result'):undefined;
      return {projectId,goalId,taskId,attemptId,state,sessionId,runId,errorCode,result};
    }
    await wait(1000);
  }
}
