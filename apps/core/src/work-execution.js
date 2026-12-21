import {createHash} from 'node:crypto';
import {createHermesGateway} from './hermes.js';
import {readProjectWork,readWorkspaceRunBindings} from './work.js';
import {readActivity} from './activity.js';

const active=new Set(['running','stopping','waiting_for_approval']);
const maxConcurrent=4;
const validRun=value=>typeof value==='string'&&/^[A-Za-z0-9_-]{1,200}$/.test(value);

export function createVerifiedWorkReader({databasePath,home,env,gateway}={}){
  const adapter=createHermesGateway({home,env,...gateway});
  const pending=new Map(),streamPending=new Map();
  async function verify(binding,probes=pending){
    if(!binding)return 'unbound';
    if(!binding.identity||!validRun(binding.runId)||!validRun(binding.sessionId))return 'unverified';
    const key=JSON.stringify([binding.identity,binding.runId,binding.sessionId]);
    if(probes.has(key))return probes.get(key);
    if(probes.size>=maxConcurrent)return 'unverified';
    const result=adapter.getRun(binding.runId,binding.identity).then(run=>{
      if(run.session_id!==binding.sessionId)return 'unverified';
      if(active.has(run.status))return run.status;
      return run.status==='queued'?'queued':'inactive';
    },()=> 'unverified').finally(()=>probes.delete(key));
    probes.set(key,result);
    return result;
  }
  async function read(projects,{includeActivity=false}={}){
    const snapshots=projects.map(project=>readProjectWork(databasePath,project.id,{includeRunBindings:true}));
    await Promise.all(snapshots.flatMap(project=>project.items.filter(item=>item.status==='working').map(async item=>{
      const binding=item.runBinding;
      delete item.runBinding;
      const execution=await verify(binding);
      item.claimStatus='working';
      item.executionState=execution;
      if(!active.has(execution)){item.status='claimed';item.sessions=[];return;}
      item.sessions=item.sessions.filter(session=>session.attemptId===binding.attemptId);
    })));
    if(includeActivity)for(const project of snapshots){
      try{
        const items=new Map(project.items.map(item=>[item.id,item]));
        project.activity=readActivity(databasePath,project.projectId,32).updates.map(update=>{
          const item=items.get(update.itemId);
          if(!item)throw new Error('Activity item unavailable');
          return {...update,title:item.title,status:item.status};
        });
        // A retry or a long-running worker can finish well after its claim notice expired.
        for(const item of items.values()){
          const phase=item.attemptPhase;
          if(!phase)continue;
          const prior=project.activity.find(update=>update.itemId===item.id);
          if(prior&&Date.parse(prior.time)>Date.parse(phase.time))continue;
          const update={itemId:item.id,kind:'task',title:item.title,status:item.status,
            time:phase.time,sequence:phase.sequence,phase:phase.state};
          if(prior)Object.assign(prior,update);
          else project.activity.push(update);
        }
        project.activity.sort((a,b)=>Date.parse(b.time)-Date.parse(a.time));
        project.activity.length=Math.min(64,project.activity.length);
      }catch{project.activity=null;}
    }
    return snapshots;
  }
  async function executionRevision(projects){
    const bindings=readWorkspaceRunBindings(databasePath,projects);
    if(!bindings.length)return;
    const states=[];
    for(let index=0;index<bindings.length;index+=maxConcurrent){
      const batch=bindings.slice(index,index+maxConcurrent);
      states.push(...await Promise.all(batch.map(async binding=>[
        binding.projectId,binding.taskId,binding.attemptId,await verify(binding,streamPending),
      ])));
    }
    return createHash('sha256').update(JSON.stringify(states)).digest('hex');
  }
  return {read,executionRevision,close:()=>adapter.close()};
}
