import {spawn} from 'node:child_process';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {renewedAwsCredentials} from './identity-store.js';
import {awsCli,awsEnvironment} from './aws-console-auth.js';

// Only fixed read operations. Never forward account data, headers, CLI output or errors.
export async function checkReleaseAccess(provider, record, {adapters,store,env,clock,request=fetch,launch=spawn}) {
  const signal=AbortSignal.timeout(10000);
  try {
    if(provider==='github'){
      const response=await request('https://api.github.com/user',{
        headers:{Authorization:'Bearer '+record.token},redirect:'error',signal,
      });
      await response.body?.cancel();
      const scopes=response.headers.get('x-oauth-scopes');
      if(!response.ok || scopes===null)return 'unknown';
      return scopes.split(',').some(scope=>scope.trim()==='workflow')?'available':'missing';
    }
    if(provider!=='aws')return 'unknown';
    const credentials=record.method==='console_login' ? renewedAwsCredentials(store,record,{env,clock})
      : await adapters.awsCredentials(record);
    const home=await mkdtemp(join(tmpdir(),'ned-check-'));
    try{
      await awsCli(['apprunner','list-services','--no-paginate','--query','length(ServiceSummaryList)','--output','json'],
        {...awsEnvironment(home,record.identity.region,env),...credentials},{signal,launch,timeout:8000});
      return 'available';
    }finally{await rm(home,{recursive:true,force:true});}
  }catch(error){
    return ['AccessDenied','AccessDeniedException'].includes(error.awsCode)?'missing':'unknown';
  }
}
