import {deliveryBytes} from '../../core/src/delivery-limits.js';
import {createHash,randomUUID} from 'node:crypto';
import path from 'node:path';
import os from 'node:os';
import {resolveRuntimeHome} from '../../../src/runtime-home.js';
import {resolveDatabasePath} from '../../../src/database.js';
import {createCoreServer} from '../../core/src/index.js';
import {loadOperatorCredential} from '../../core/src/auth.js';

const hash=value=>createHash('sha256').update(value).digest('hex');
const failure=(code,message)=>Object.assign(new Error(message),{code});
const messages={preview_changed:'Preview changed. Read status and reconcile before retrying.',preview_replace_required:'A preview is already active. Use --replace only when you intend to show a different app.',preview_not_running:'The app is not responding. Start it and verify HTTP before registering.',not_initialized:'Run ned task init for this project first.',not_found:'Work item or project not found.',not_owner:'Task belongs to another actor.',not_ready:'Task is not ready to start.',verification_required:'Managed attempt must be verified before completing this task.',idempotency_conflict:'Request ID already used for a different command. Read back state before continuing.',invalid_actor:'Actor must be agent:<id> or human:<id>.'};
const methods=['initialize','focusProject','createItem','queueTask','getItems','getItem','getChildren','getDependencies','getReadyTasks','getTree','getGoalProgress','getStatus','getActivity','startTask','completeTask','blockTask','unblockTask','getDelivery','setDelivery','getTaskAttempts'];

function apiOrigin(value){
  try{
    const url=new URL(value);
    if(url.protocol!=='http:'||!['127.0.0.1','localhost','[::1]'].includes(url.hostname)||url.username||url.password||url.search||url.hash||url.pathname!=='/')throw new Error();
    return url.origin;
  }catch{throw failure('invalid_api','Use a loopback HTTP NED API URL without a path, credentials, query or fragment.');}
}

export async function createTaskApiClient({project=process.cwd(),actor=`human:${os.userInfo().username}`,home,databaseUrl,env=process.env,api,requestId}={}){
  if(requestId!==undefined&&(typeof requestId!=='string'||!/^[\x21-\x7e]{1,128}$/.test(requestId)))throw failure('invalid_idempotency_key','Request ID must be 1–128 visible ASCII characters.');
  const configured=api??env.NED_API_URL??env.NED_CORE_URL;
  let origin=configured===undefined?null:apiOrigin(configured);
  const runtime=resolveRuntimeHome({home,env});
  const database=resolveDatabasePath({home,env,databaseUrl});
  const credential=loadOperatorCredential({home,env});
  let server;
  async function request(route,input,{method=input===undefined?'GET':'POST',envelope=true,appField='preview'}={}){
    const key=requestId??randomUUID();
    let response,payload;
    try{
      const body=input===undefined?undefined:JSON.stringify(input);
      const limit=route==='task-management'&&input?.operation==='setDelivery'?deliveryBytes:65536;
      if(body&&Buffer.byteLength(body)>limit)throw failure('request_too_large','Task request exceeds '+limit/1024+' KiB.');
      response=await fetch(`${origin}/api/v1/${route}`,{method,headers:{authorization:`Bearer ${credential}`,...(body?{'content-type':'application/json','idempotency-key':key,origin}:{})},body,redirect:'error',signal:AbortSignal.timeout(15000)});
      payload=await response.json();
    }catch(error){
      if(error.code==='request_too_large')throw error;
      throw failure('core_unavailable',envelope?`NED API request could not be confirmed (request ID ${key}). Check the selected server and read back state; retry a mutation only with identical input and --request-id ${key}.`:`${appField==='dashboard'?'Dashboard':'Preview'} request could not be confirmed. Check the selected API and run ned ${appField} status --json before retrying with the observed revision.`);
    }
    if(!response.ok){const reported=payload?.error?.code;const code=typeof reported==='string'&&/^[a-z_]{1,64}$/.test(reported)?reported:'core_unavailable';throw failure(code,messages[code]||`Core rejected the operation (${code}). Read back state before retrying.`);}
    if(!envelope){if(!payload||!Number.isSafeInteger(payload.revision)||!Object.hasOwn(payload,appField))throw failure('core_unavailable','NED API returned invalid preview state.');return payload;}
    if(!payload||!Object.hasOwn(payload,'data'))throw failure('core_unavailable',`Core returned an invalid response (request ID ${key}). Read back state before retrying.`);
    return payload.data;
  }
  try{
    if(!origin){server=await createCoreServer({home,env,databasePath:database,backendOnly:true,operatorCredential:credential});origin=await server.listen();}
    const context=await request('context');
    if(context?.runtime!==hash(runtime)||context?.database!==hash(database))throw failure('core_context_mismatch','NED API runtime or database does not match this CLI context. Select the same NED_AGENT_HOME and database; no command was sent.');
    const client={dashboardRequest:(id,method,input)=>request('dashboards/'+encodeURIComponent(id),input,{method,envelope:false,appField:'dashboard'}),previewRequest:(method,input)=>request('preview',input,{method,envelope:false}),close:async()=>{await server?.close();}};
    for(const operation of methods)client[operation]=(...args)=>{
      if(operation==='blockTask')args=[args[0],Object.fromEntries(['on','reason','service','choices'].filter(key=>args[1]?.[key]!==undefined).map(key=>[key,args[1][key]]))];
      return request('task-management',{project:path.resolve(project),actor,operation,args});
    };
    return client;
  }catch(error){await server?.close();throw error;}
}
