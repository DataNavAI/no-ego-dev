import {randomUUID} from 'node:crypto';
import {createHermesGateway} from './hermes.js';
import {existsSync} from 'node:fs';
import {openNedDatabase} from '../../../src/database.js';

const namespace='managed-maintenance.v1',prepareMs=60000;
const uuid=value=>typeof value==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(value);
const target=value=>typeof value==='string'&&value.length<=512&&/^[a-z0-9][a-z0-9./:_-]+@sha256:[a-f0-9]{64}$/.test(value);
export class MaintenanceError extends Error {
  constructor(code='instance_updating',status=503){super('NED maintenance is unavailable. Retry shortly.');this.code=code;this.status=status;this.isTaskError=true;}
}
const invalid=()=>{throw new MaintenanceError('maintenance_invalid',400);};
export function createManagedMaintenance({database, databasePath, env=process.env, clock=Date.now,home,gateway,agentActivity}={}){
  const id=env.NED_MANAGED_INSTANCE_ID,generation=Number(env.NED_MANAGED_GENERATION);
  const supported=uuid(id)&&Number.isSafeInteger(generation)&&generation>0;
  const adapter=supported&&!agentActivity?createHermesGateway({home,env,...gateway}):null;
  agentActivity??=adapter?.activity;
  let db=database,owned=false,closed=false;const active=new Set();
  function connection(){if(closed)throw new MaintenanceError();if(!db){if(!supported&&(!databasePath||databasePath===':memory:'||!existsSync(databasePath)))return null;db=openNedDatabase({databaseUrl:databasePath,env,timeout:1000});owned=true;}return db;}
  const save=state=>db.setFeatureValue(namespace,'state',state);
  function read(){
    const state=db.getFeatureValue(namespace,'state');if(!state)return null;
    if(state.version!==1||!uuid(state.instanceId)||!Number.isSafeInteger(state.generation)||state.generation<1||!Number.isSafeInteger(state.lastActivityAt)||state.lastActivityAt<0||state.lease&&(!uuid(state.lease.requestId)||!target(state.lease.targetImage)||!['prepared','committed'].includes(state.lease.state)||!Number.isSafeInteger(state.lease.expiresAt)))throw new MaintenanceError();
    if(supported&&(state.instanceId!==id||state.generation!==generation))throw new MaintenanceError('maintenance_identity_changed',409);
    if(state.lease?.state==='prepared'&&state.lease.expiresAt<=clock()){state.lease=null;state.lastActivityAt=clock();save(state);}return state;
  }
  try{if(supported){connection().write(()=>{
    const old=db.getFeatureValue(namespace,'state');
    if(old&&(old.version!==1||old.instanceId!==id||!Number.isSafeInteger(old.generation)||old.generation>generation))throw new MaintenanceError('maintenance_identity_changed',409);
    if(!old||old.generation<generation){db.connection.prepare('DELETE FROM ned_feature_data WHERE namespace=?').run(namespace);save({version:1,instanceId:id,generation,lastActivityAt:clock(),lease:null});}
    else read();
  });}}catch(error){if(owned)db?.close();throw error;}
  function validate(input){
    if(!supported)throw new MaintenanceError('maintenance_unsupported',409);
    if(!input||Object.keys(input).sort().join(',')!=='generation,instanceId,requestId,targetImage'||!uuid(input.requestId)||!target(input.targetImage)||input.instanceId!==id||input.generation!==generation)invalid();
  }
  const matches=(lease,input)=>lease?.requestId===input.requestId&&lease.targetImage===input.targetImage;
  function idle(state,activity){
    if(state.lease?.state==='committed')return {idle:false,reason:'maintenance'};
    if(activity?.busy===true)return {idle:false,reason:'active_agents'};
    if(activity?.busy!==false)return {idle:false,reason:'unknown_activity'};
    if(db.connection.prepare("SELECT 1 FROM ned_feature_data WHERE namespace=? AND key LIKE 'work:%' LIMIT 1").get(namespace))return {idle:false,reason:'active_work'};
    return {idle:true,reason:'idle'};
  }
  async function operation(action,input,authorized=()=>true){
    validate(input);
    let activity;
    if(action!=='release')try{activity=await agentActivity();}catch{/* Activity must be confirmed before replacement. */}
    if(!authorized())throw new MaintenanceError();
    return connection().write(()=>{
      const state=read();if(!state)throw new MaintenanceError();
      if(action==='release'){if(state.lease&&!matches(state.lease,input))throw new MaintenanceError('maintenance_conflict',409);state.lease=null;save(state);return {supported:true,released:true,requestId:input.requestId,instanceId:id,generation};}
      const readiness=idle(state,activity);
      const reply=(ready=false)=>({supported:true,instanceId:id,generation,...(state.lease?.state==='committed'?{idle:false,reason:'maintenance'}:readiness),requestId:input.requestId,ready,state:matches(state.lease,input)?state.lease.state:'none',expiresAt:state.lease?.state==='prepared'?state.lease.expiresAt:null});
      if(action==='status')return reply();
      if(state.lease&&!matches(state.lease,input))throw new MaintenanceError('maintenance_conflict',409);
      if(state.lease?.state==='committed')return reply(true);
      if(!readiness.idle)return reply();
      if(action==='prepare'){state.lease??={requestId:input.requestId,targetImage:input.targetImage,state:'prepared',expiresAt:clock()+prepareMs};save(state);return reply(true);}
      if(action==='commit'){if(!matches(state.lease,input))throw new MaintenanceError('maintenance_missing',409);state.lease.state='committed';save(state);return reply(true);}
      invalid();
    });
  }
  function enter(kind='request'){
    if(!['request','chat','task','command','document','model_auth'].includes(kind))invalid();
    if(active.size>=64)throw new MaintenanceError('maintenance_busy');const current=connection();if(!current)return ()=>{};
    const key='work:'+randomUUID();let identity;
    current.write(()=>{const state=read();if(!state)return;if(state.lease?.state==='committed')throw new MaintenanceError();state.lease=null;state.lastActivityAt=clock();save(state);identity={instanceId:state.instanceId,generation:state.generation};current.setFeatureValue(namespace,key,{...identity,kind});});
    if(!identity)return ()=>{};active.add(key);let finished=false;
    return ()=>{if(finished)return;finished=true;active.delete(key);if(closed)return;current.write(()=>{current.connection.prepare('DELETE FROM ned_feature_data WHERE namespace=? AND key=?').run(namespace,key);const state=read();if(state&&state.instanceId===identity.instanceId&&state.generation===identity.generation){state.lastActivityAt=clock();save(state);}});};
  }
  function interaction(input){
    if(!input||!['interaction','draft'].includes(input.kind)||!uuid(input.clientId)||typeof input.hasDraft!=='boolean'||Object.keys(input).sort().join(',')!=='clientId,hasDraft,kind')invalid();
    const current=connection();if(!current)return {accepted:false};
    return current.write(()=>{const state=read();if(!state)return {accepted:false};if(state.lease?.state==='committed')throw new MaintenanceError();
      const key='draft:'+input.clientId;if(input.hasDraft){if(!current.getFeatureValue(namespace,key)&&current.connection.prepare("SELECT COUNT(*) AS n FROM ned_feature_data WHERE namespace=? AND key LIKE 'draft:%'").get(namespace).n>=64)throw new MaintenanceError('maintenance_busy');current.setFeatureValue(namespace,key,{pending:true});}else current.connection.prepare('DELETE FROM ned_feature_data WHERE namespace=? AND key=?').run(namespace,key);
      return {accepted:true};
    });
  }
  return {supported,enter,interaction,touch(){const release=enter();release();return {accepted:supported};},
    async status(input,authorized){if(!supported)return {supported:false,idle:false,reason:'unsupported'};try{return await operation('status',input,authorized);}catch(error){if(error instanceof MaintenanceError&&error.status===400)throw error;return {supported:true,idle:false,ready:false,reason:'unknown_activity'};}},
    prepare:(input,authorized)=>operation('prepare',input,authorized),commit:(input,authorized)=>operation('commit',input,authorized),release:(input,authorized)=>operation('release',input,authorized),
    close(){closed=true;void adapter?.close();if(owned)db?.close();}
  };
}
