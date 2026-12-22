import {hubRegistration} from "./hub-registration.js";
import {existsSync} from 'node:fs';
import {readActiveAgentSessions} from './active-agent-sessions.js';
import {createHermesGateway} from './hermes.js';
import {createManagedMaintenance,MaintenanceError} from './maintenance.js';
import {randomUUID} from 'node:crypto';
import {createPreviewDelivery} from './preview-delivery.js';
import {createDashboardHandler} from './dashboards.js';
import {createPreviewHandler} from './preview.js';
import {nedApiPath} from './api-paths.js';
import {resolveDatabasePath} from '../../../src/database.js';
import {createBugReport} from './bug-report.js';
import {createBrowserApi} from './browser-api.js';
import {createCoreService} from './runtime-service.js';
import {createCoreHandler} from './http.js';
import {authenticated,loadApiCredential,loadApiInstanceId} from './auth.js';
import {requestDiagnostic,requestPhase} from './protocol/request-diagnostic.js';

export function createNedApiHandler({boundOrigin,operatorService,operatorCredential,browserEnabled=true,legacyInvalidStatus=400,...options}={}){
  options.databasePath=operatorService?.database?.filename??options.database?.filename??options.databasePath??resolveDatabasePath(options);
  let operatorPending,operatorHandler,ownedService,closing=false,closePromise;
  const ownMaintenance=!options.maintenance;
  const maintenance=options.maintenance??createManagedMaintenance({database:operatorService?.database??options.database,databasePath:options.databasePath,env:options.env,home:options.home,gateway:options.chatGateway});
  options.maintenance=maintenance;
  const agentGateway=createHermesGateway({home:options.home,env:options.env,...options.chatGateway});
  const credential=()=>operatorCredential??loadApiCredential(options);
  const apiAuthenticated=req=>authenticated(req.headers.authorization,credential(),options.basicCredentials);
  const dashboards=createDashboardHandler({...options,browserEnabled,boundOrigin,isControlAuthorization:header=>authenticated(header,credential(),options.basicCredentials)});
  const preview=createPreviewHandler(options);
  const previewDelivery=(options.previewDelivery??browserEnabled)?createPreviewDelivery({service:preview.service,boundOrigin,localAppOrigin:options.localAppOrigin,isControlAuthorization:header=>authenticated(header,credential(),options.basicCredentials)}):null;
  const deliveryOwner=randomUUID();let deliveryTimer,remotePreview=false;
  const touchDelivery=()=>{if(previewDelivery&&existsSync(options.databasePath))try{preview.service.delivery(deliveryOwner,remotePreview);}catch{/* failed health expires closed */}};
  const startPreview=()=>{if(!deliveryTimer&&previewDelivery){touchDelivery();deliveryTimer=setInterval(touchDelivery,2000);deliveryTimer.unref();}};
  const browser=browserEnabled?createBrowserApi({...options,apiAuthenticated,onChatSettled:stopped=>{
    const service=operatorService??ownedService;
    if(stopped)service?.store?.sql.prepare("UPDATE ned_core_reviews SET stop_requested=1, state=CASE WHEN state='pending' THEN 'paused' ELSE state END WHERE turn_id=? AND state IN ('pending','sending','running')").run(stopped);
    service?.runtime?.wakeDispatch?.();
  }}):null;
  const bugReport=browserEnabled?createBugReport({env:options.env,request:options.bugReportRequest}):null;
  options.chatTurn=()=>browser?.pendingTurn?.();
  options.chatBusy=()=>browser?.chatBusy?.()===true;
  const operator=()=>operatorPending??=(async()=>{
    const service=operatorService??await createCoreService(options);
    if(!operatorService)ownedService=service;
    operatorHandler=createCoreHandler({service,credential,boundOrigin});
    return operatorHandler;
  })().catch(error=>{operatorPending=null;throw error;});
  if(!operatorService&&Number((options.env??process.env).NED_TASK_DISPATCH_INTERVAL_SECONDS)>0)void operator().catch(()=>{});
  const handler=async(req,res)=>{
    const route=nedApiPath(req.url,req.method);
    if(!route.api)return false;
    const send=(status,payload,extra={},type='application/json')=>{
      const body=type==='application/json'?JSON.stringify(payload):payload;
      res.writeHead(status,{'content-type':`${type}; charset=utf-8`,'cache-control':'no-store','x-content-type-options':'nosniff','content-security-policy':"default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",...extra});res.end(req.method==='HEAD'?undefined:body);
    };
    const error=(status,code,message)=>send(status,{error:{code,message}});
    if(closing)return error(503,'api_unavailable','API is stopping.'),true;
    const origin=typeof boundOrigin==='function'?boundOrigin():boundOrigin;
    if(!origin||req.headers.host!==new URL(origin).host||(req.headers.origin!==undefined&&req.headers.origin!==origin))return error(403,'forbidden','Access forbidden.'),true;
    let token;
    try{token=credential();if(!authenticated(req.headers.authorization,token,options.basicCredentials)){send(401,{error:{code:'unauthorized',message:'NED API authentication required.'}},{'www-authenticate':'Bearer realm="NED"'});return true;}}
    catch{return error(503,'api_unavailable','API authentication unavailable.'),true;}
    if(!route.valid){const status=req.url.startsWith('/api/v1')?400:legacyInvalidStatus;error(status,status===404?'not_found':'invalid_request',status===404?'Not found.':'Invalid request path.');return true;}
    let release;
    try {
      if(route.pathname==='/api/v1/activity/interaction'&&req.method==='POST'){
        if(req.headers['content-type']!=='application/json')return error(400,'invalid_request','JSON required.'),true;
        let text='';for await(const part of req){text+=part;if(Buffer.byteLength(text)>128)return error(413,'request_too_large','Request too large.'),true;}
        let input;try{input=JSON.parse(text);}catch{return error(400,'invalid_request','Invalid interaction.'),true;}
        if(!apiAuthenticated(req))return error(401,'unauthorized','NED API authentication required.'),true;
        send(200,maintenance.interaction(input));return true;
      }
    if(route.kind==='unknown')return error(404,'not_found','Not found.'),true;
    if(route.handler==='activeAgents'){
      if(req.method!=='GET')return error(405,'method_not_allowed','Method not allowed.'),true;
      try{send(200,await readActiveAgentSessions(agentGateway,options.databasePath,()=>browser?.activeSessions()??[]));}
      catch{error(503,'activity_unavailable','Agent activity is unavailable.');}
      return true;
    }
    if(!['GET','HEAD','OPTIONS'].includes(req.method))release=maintenance.enter('request');
    if(route.handler==='bugReport'){
      if(!bugReport)return error(404,'not_found','Not found.'),true;
      await bugReport(req,send,origin,()=>!closing&&!res.destroyed&&apiAuthenticated(req));return true;
    }
    if(route.handler==='dashboards'){await dashboards(req,res,send,origin,()=>!closing&&apiAuthenticated(req));return true;}
    if(route.handler==='preview'&&previewDelivery){startPreview();touchDelivery();}
    if(route.handler==='preview'&&req.url==='/api/v1/preview/access'){
      if(!previewDelivery)return error(503,'preview_delivery_unavailable','Private preview unavailable.'),true;
      if(req.method!=='POST')return error(405,'method_not_allowed','Method not allowed.'),true;
      if(req.headers.origin!==origin)return error(403,'forbidden','Access forbidden.'),true;
      if(!/^application\/json(?:;.*)?$/.test(req.headers['content-type']??''))return error(400,'invalid_request','JSON required.'),true;
      let input;
      try{let text='';for await(const chunk of req){text+=chunk;if(Buffer.byteLength(text)>4096)return error(413,'request_too_large','Request too large.'),true;}input=JSON.parse(text);if(!input||Object.keys(input).join(',')!=='mode'||!['frame','tab'].includes(input.mode))throw new Error();}catch{return error(400,'invalid_request','Invalid preview access request.'),true;}
      try{const result=await previewDelivery.access(input.mode,()=>!closing&&apiAuthenticated(req));if(!res.destroyed)send(200,result);}catch{if(!res.destroyed)error(503,'preview_delivery_unavailable','Private preview unavailable.');}return true;
    }
    if(route.handler==='preview'){await preview(req,res,send,origin,()=>!res.destroyed&&apiAuthenticated(req));return true;}
    if(route.handler==='authentication'){
      if(req.url!=='/api/v1/auth/context')return error(404,'not_found','Not found.'),true;
      if(!['GET','HEAD'].includes(req.method))return error(405,'method_not_allowed','Method not allowed.'),true;
      try{send(200,{instanceId:loadApiInstanceId(options)});}catch{error(503,'api_unavailable','Instance identity unavailable.');}return true;
    }
    if(route.handler==='coordination'){
      try{
        const original=req.url,authorization=req.headers.authorization;req.url=route.target;req.headers.authorization=`Bearer ${token}`;
        try{await(await operator())(req,res);}finally{req.url=original;if(authorization===undefined)delete req.headers.authorization;else req.headers.authorization=authorization;}
      }catch{if(!res.headersSent)error(503,'core_unavailable','Core service unavailable.');else res.destroy();}
      return true;
    }
    if(!browser)return error(404,'not_found','Not found.'),true;
    if(route.kind==='discovery'){
      if(!['GET','HEAD'].includes(req.method))return error(405,'method_not_allowed','Method not allowed.'),true;
      send(200,{name:'NED API',version:1,basePath:'/api/v1',authenticationRequired:true,legacyAliases:true});return true;
    }
    const phase=requestPhase(req.url),started=Date.now();
    if(phase){let recorded=false;const record=()=>{if(recorded)return;recorded=true;options.logger?.event('chat_request',requestDiagnostic(phase,{status:res.headersSent?res.statusCode:0,durationMs:Date.now()-started}));};res.once('finish',record);res.once('close',record);}
    const original=req.url;req.url=route.target;
    try{
      await browser(req,res,(status,payload,extra,type)=>{
        if(!route.legacy&&route.family==='health'&&status===200)payload={status:'ok',service:'ned-api',version:1};
        if(!route.legacy&&route.family==='capabilities'&&status===200)payload={...payload,service:'ned-api',version:1};
        send(status,payload,extra,type);
      },origin);
    }catch{if(!res.headersSent)error(500,'internal_error','Unable to process API request.');else res.destroy();}
    finally{req.url=original;}
    return true;
    }catch(failure){if(failure instanceof MaintenanceError){if(!res.headersSent)error(failure.status,failure.code,'NED is updating. Retry shortly.');else res.destroy();return true;}throw failure;}
    finally{release?.();}
  };
  handler.dashboards=dashboards;
  handler.maintenance=maintenance;
  handler.startPreview=startPreview;
  handler.privateApp=async(req,res,head)=>{if(options.localAppOrigin&&previewDelivery?.matches(req)){await previewDelivery.handle(req,res,head);return true;}return dashboards.privateApp(req,res,head);};
  handler.preview={remote:value=>{remotePreview=value===true;touchDelivery();},snapshot:()=>preview.service.snapshot(),relay:(...args)=>previewDelivery?.relay(...args)};
  handler.setHubRegistration=input=>{
    if(!browser)return;
    bugReport.register(hubRegistration(input));
    return browser.setHubRegistration(input);
  };
  handler.credential=credential;
  handler.authenticated=req=>authenticated(req.headers.authorization,credential(),options.basicCredentials);
  handler.close=()=>closePromise??=(async()=>{closing=true;await agentGateway.close();clearInterval(deliveryTimer);if(previewDelivery&&existsSync(options.databasePath))try{preview.service.delivery(deliveryOwner,false,true);}catch{/* expiry also revokes */}await dashboards.close();await previewDelivery?.close();preview.close();await browser?.close();operatorHandler?.close();await operatorPending?.catch(()=>{});operatorHandler?.close();await ownedService?.close();})().finally(()=>{if(ownMaintenance)maintenance.close();});
  return handler;
}
