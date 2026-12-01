import {execFileSync,spawn} from 'node:child_process';
import {copyFile,lstat,mkdir,mkdtemp,rm,writeFile,chmod,realpath} from 'node:fs/promises';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {buildTimestamp,nedVersion} from '../src/version.js';

const ROOT=fileURLToPath(new URL('../',import.meta.url));
const HELP=`Usage: npm run build:docker -- [--tag IMAGE] [--context NAME]\n  [--platform linux/amd64|linux/arm64] [--no-cache] [--dry-run]\n\nBuilds local source with its Git SHA and UTC timestamp; uncommitted source adds .dirty.\nDefault tag: ned-standalone:local, plus a version tag. No push or service startup.\n`;
function options(args){
  const result={};
  const flags={'--tag':'tag','--context':'context','--platform':'platform','--no-cache':'noCache','--dry-run':'dryRun','--help':'help'};
  for(let i=0;i<args.length;i++){
    const name=args[i];
    const key=Object.hasOwn(flags,name)?flags[name]:undefined;
    if(!key||Object.hasOwn(result,key))throw new Error('Unknown or duplicate build option; use --help');
    if(['noCache','dryRun','help'].includes(key))result[key]=true;
    else{
      const value=args[++i];
      if(!value||value.startsWith('-')||/\s/.test(value)||[...value].some(char=>char.codePointAt(0)<32||char.codePointAt(0)===127))throw new Error('Build option requires a valid value');
      result[key]=value;
    }
  }
  if(result.context&&!/^[A-Za-z0-9][A-Za-z0-9_.-]{0,127}$/.test(result.context))throw new Error('Invalid Docker context name');
  if(result.platform&&!['linux/amd64','linux/arm64'].includes(result.platform))throw new Error('Platform must be linux/amd64 or linux/arm64');
  if(result.tag&&(result.tag.includes('@')||result.tag.length>256||!/^\w[\w./:-]*$/.test(result.tag)))throw new Error('Invalid Docker image tag');
  return result;
}
function git(root,args,{binary=false}={}){
  const env=Object.fromEntries(Object.entries(process.env).filter(([key])=>!key.startsWith('GIT_')));
  return execFileSync('git',['-C',root,...args],{env,encoding:binary?undefined:'utf8',stdio:['ignore','pipe','pipe'],timeout:30000,maxBuffer:32*1024*1024});
}
async function runDocker(args,{signal}){
  signal?.throwIfAborted();
  await new Promise((resolve,reject)=>{
    const grouped=process.platform!=='win32';
    const child=spawn('docker',args,{stdio:'inherit',detached:grouped});
    let forced,timer,interrupted=false;
    const kill=name=>{if(child.pid)try{if(grouped)process.kill(-child.pid,name);else child.kill(name);}catch(error){if(error.code!=='ESRCH')reject(error);}};
    const terminate=()=>{kill('SIGTERM');forced??=setTimeout(()=>kill('SIGKILL'),5000);};
    const abort=()=>{interrupted=true;terminate();};
    const finish=error=>{if(interrupted)kill('SIGKILL');clearTimeout(timer);clearTimeout(forced);signal?.removeEventListener('abort',abort);if(error)reject(error);else resolve();};
    child.once('error',finish);
    child.once('close',(code,name)=>finish(code===0&&!interrupted?null:Object.assign(new Error(`Docker build failed (${interrupted?'interrupted':code??name})`),{exitCode:interrupted?130:code||1})));
    signal?.addEventListener('abort',abort,{once:true});
    if(signal?.aborted)abort();
    timer=setTimeout(()=>{interrupted=true;terminate();},30*60*1000);
  });
}

export async function buildLocalImage(args=[],{root=ROOT,now=()=>new Date(),docker=runDocker,temporaryRoot=tmpdir(),signal,onPlan=()=>{}}={}){
  const settings=options(args);
  if(settings.help)return {help:HELP};
  signal?.throwIfAborted();
  root=await realpath(root);
  // Require this checkout's own marker; Git must never borrow a surrounding repo.
  try{await lstat(path.join(root,'.git'));}catch{throw new Error('Local image builds require a Git checkout with a HEAD commit');}
  if(await realpath(git(root,['rev-parse','--show-toplevel']).trim())!==root)throw new Error('Build source must be its own Git checkout');
  const revision=git(root,['rev-parse','HEAD']).trim();
  if(!/^[a-f0-9]{40}$/.test(revision))throw new Error('Cannot identify source commit');
  if(git(root,['ls-files','--unmerged','-z']))throw new Error('Resolve source merge conflicts before building');
  const dirty=!!git(root,['status','--porcelain','--untracked-files=normal']);
  const builtAt=buildTimestamp(now());
  if(git(root,['ls-tree','-r','-z',revision]).split('\0').some(row=>/^(120000|160000) /.test(row)))throw new Error('Build source cannot contain symlinks or submodules');
  const temporary=await mkdtemp(path.join(temporaryRoot,'ned-docker-build-'));
  try{
    await chmod(temporary,0o700);
    const relative=path.relative(root,await realpath(temporary));
    if(!relative.startsWith('..'+path.sep)&&relative!=='..'&&!path.isAbsolute(relative))throw new Error('Build snapshots must be outside the source checkout');
    const context=path.join(temporary,'source');await mkdir(context,{mode:0o700});
    if(!dirty){
      const archive=path.join(temporary,'source.tar');
      git(root,['archive','--format=tar','--output='+archive,revision]);
      execFileSync('tar',['-xf',archive,'-C',context],{stdio:'pipe',timeout:30000});
    }else{
      const files=new Set(git(root,['ls-files','--cached','--others','--exclude-standard','-z']).split('\0').filter(Boolean));
      for(const name of files){
        signal?.throwIfAborted();
        const source=path.join(root,name);
        let info;try{info=await lstat(source);}catch(error){if(error.code==='ENOENT')continue;throw error;}
        if(!info.isFile()||await realpath(source)!==source)throw new Error('Build source cannot contain symlinks or submodules');
        const destination=path.join(context,name);
        await mkdir(path.dirname(destination),{recursive:true,mode:0o700});
        await copyFile(source,destination);await chmod(destination,info.mode&0o777);
      }
    }
    if(git(root,['rev-parse','HEAD']).trim()!==revision)throw new Error('Source HEAD changed while preparing the build; retry');
    // The same formatter used by CLI/COM produces the plan; Docker stamps these inputs.
    await writeFile(path.join(context,'build-info.json'),JSON.stringify({revision,builtAt,...(dirty?{dirty:true}:{})})+'\n',{mode:0o600});
    const version=nedVersion(context);
    const tag=settings.tag||'ned-standalone:local';
    const repository=tag.replace(/:[^/:]+$/,'');
    const tags=[...new Set([tag,repository+':'+version.replace('+','-')])];
    const dockerArgs=[...(settings.context?['--context',settings.context]:[]),'build',
      '--build-arg','NED_BUILD_REVISION='+revision,'--build-arg','NED_BUILD_TIMESTAMP='+builtAt,
      '--build-arg','NED_BUILD_DIRTY='+(dirty?'1':'0'),
      '--label','org.opencontainers.image.revision='+revision,'--label','org.opencontainers.image.version='+version,
      '--label','app.datanav.ned.source-dirty='+dirty,
      ...tags.flatMap(value=>['--tag',value]),...(settings.platform?['--platform',settings.platform]:[]),
      ...(settings.noCache?['--no-cache']:[]),context];
    const plan={version,revision,builtAt,dirty,tags,command:['docker',...dockerArgs],dryRun:!!settings.dryRun};
    onPlan(plan);signal?.throwIfAborted();
    if(!settings.dryRun)await docker(dockerArgs,{signal});
    return plan;
  }finally{await rm(temporary,{recursive:true,force:true});}
}

const invokedFile=process.argv[1]?await realpath(path.resolve(process.argv[1])).catch(()=>null):null;
if(invokedFile===fileURLToPath(import.meta.url)){
  const controller=new AbortController();
  const stop=()=>controller.abort(Object.assign(new Error('Image build interrupted'),{exitCode:130}));
  process.on('SIGINT',stop);process.on('SIGTERM',stop);
  try{
    const result=await buildLocalImage(process.argv.slice(2),{signal:controller.signal,onPlan:plan=>console.log(JSON.stringify(plan))});
    if(result.help)console.log(result.help);
  }catch(error){console.error(error.message);process.exitCode=error.exitCode||1;}
  finally{process.removeListener('SIGINT',stop);process.removeListener('SIGTERM',stop);}
}
