import {createCoreService as createDomainService} from './service.js';
import {createCoreRuntime} from './coordinator.js';

export async function createCoreService(options={}){
  const service=await createDomainService(options);
  try{
    const interval=options.dispatchIntervalSeconds??Number((options.env??process.env).NED_TASK_DISPATCH_INTERVAL_SECONDS??0);
    if(!Number.isSafeInteger(interval)||interval<0||interval>86400)throw new Error('Invalid task dispatch interval.');
    const runtime=await createCoreRuntime({...options,dispatchIntervalSeconds:interval,store:service.store,maintenance:service.maintenance});
    const close=service.close.bind(service);
    service.runtime=runtime;
    const taskCommand=service.taskCommand;
    service.taskCommand=async(input,key)=>{
      const result=await taskCommand(input,key);
      if(input.operation==='queueTask')runtime.wakeDispatch();
      return result;
    };
    service.capabilities=()=>({version:1,operatorOnly:true,dispatchAutomatic:interval>0,owner:runtime.status(),capacity:service.store.capacity()});
    let closePromise;
    service.close=()=>closePromise??=(async()=>{await runtime.close();await close();})();
    return service;
  }catch(error){await service.close();throw error;}
}
