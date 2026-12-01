import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../../../../',import.meta.url));
test('TC-010: npm local image build help requires no Docker daemon or credentials',()=>{
  const result=spawnSync(process.platform==='win32'?'npm.cmd':'npm',['run','build:docker','--','--help'],{cwd:root,encoding:'utf8',timeout:10000});
  assert.equal(result.status,0,result.stderr);
  assert.match(result.stdout,/build:docker/);
  assert.match(result.stdout,/--dry-run/);
});

import {mkdtemp,mkdir,writeFile,readFile,copyFile,rm,access,symlink,readdir,rename} from 'node:fs/promises';
import {tmpdir,devNull} from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {buildLocalImage} from '../../../../scripts/build-docker.mjs';
import {nedVersion} from '../../../../src/version.js';
const environment=Object.fromEntries(Object.entries(process.env).filter(([key])=>!key.startsWith('GIT_')));
environment.GIT_CONFIG_GLOBAL=devNull;environment.GIT_CONFIG_NOSYSTEM='1';
const git=(cwd,...args)=>execFileSync('git',['-C',cwd,'-c','commit.gpgsign=false','-c',`core.hooksPath=${path.join(cwd,'.hooks')}`,'-c',`init.templateDir=${path.join(cwd,'.hooks')}`,...args],{env:environment,encoding:'utf8',stdio:'pipe',timeout:10000}).trim();
async function fixture(t){
  const home=await mkdtemp(path.join(tmpdir(),'ned-local-image-fixture-'));t.after(()=>rm(home,{recursive:true,force:true}));
  const source=path.join(home,'source'),temporaryRoot=path.join(home,'builds');await mkdir(path.join(source,'src'),{recursive:true});await mkdir(temporaryRoot);await mkdir(path.join(source,'.hooks'));
  await writeFile(path.join(source,'package.json'),JSON.stringify({version:'0.3.0',type:'module'}));
  await copyFile(path.join(root,'src/version.js'),path.join(source,'src/version.js'));
  await writeFile(path.join(source,'Dockerfile'),'FROM scratch\n');
  await writeFile(path.join(source,'.gitignore'),'.env\nauth.json\nnode_modules/\nbuild-info.json\n');
  await writeFile(path.join(source,'sentinel.txt'),'committed');
  await writeFile(path.join(source,'deleted.txt'),'remove me');
  git(source,'init');git(source,'add','.');git(source,'-c','user.name=Fixture','-c','user.email=fixture@example.invalid','commit','-m','fixture');
  const revision=git(source,'rev-parse','HEAD');
  const settings={root:source,temporaryRoot,now:()=>new Date('2026-11-30T12:34:56Z')};
  return {source,temporaryRoot,revision,settings};
}
test('TC-010: clean commit gets the exact shared version, identity arguments and private snapshot',async t=>{
  const f=await fixture(t);await writeFile(path.join(f.source,'.env'),'SYNTHETIC_IGNORED_SECRET');
  const initial=git(f.source,'status','--porcelain');let context;
  const result=await buildLocalImage(['--context','test-context','--platform','linux/arm64','--tag','localhost:5000/ned:dev','--no-cache'],{...f.settings,docker:async args=>{
    context=args.at(-1);
    assert.deepEqual(args.slice(0,3),['--context','test-context','build']);
    for(const value of ['NED_BUILD_REVISION='+f.revision,'NED_BUILD_TIMESTAMP=20261130123456','NED_BUILD_DIRTY=0','org.opencontainers.image.version=0.3.0+20261130123456.'+f.revision.slice(0,7)])assert.ok(args.includes(value),value);
    assert.ok(args.includes('--no-cache'));assert.ok(args.includes('linux/arm64'));
    assert.equal(await readFile(path.join(context,'sentinel.txt'),'utf8'),'committed');
    await assert.rejects(access(path.join(context,'.git')));await assert.rejects(access(path.join(context,'.env')));
    assert.equal(nedVersion(context),'0.3.0+20261130123456.'+f.revision.slice(0,7));
  }});
  assert.equal(result.dirty,false);assert.deepEqual(result.tags,['localhost:5000/ned:dev','localhost:5000/ned:0.3.0-20261130123456.'+f.revision.slice(0,7)]);
  await assert.rejects(access(context));assert.equal(git(f.source,'status','--porcelain'),initial);
  await assert.rejects(access(path.join(f.source,'build-info.json')));
  const worktree=path.join(f.source,'..','worktree');git(f.source,'worktree','add','--detach',worktree,'HEAD');
  const replay=await buildLocalImage(['--dry-run'],{...f.settings,root:worktree});
  assert.equal(replay.revision,f.revision);assert.equal(replay.dirty,false);
});
test('TC-010: working changes/new files/deletions are captured and marked dirty, while ignored state is absent',async t=>{
  const f=await fixture(t);await writeFile(path.join(f.source,'sentinel.txt'),'edited');await writeFile(path.join(f.source,'new.txt'),'new');await rm(path.join(f.source,'deleted.txt'));
  await writeFile(path.join(f.source,'auth.json'),'SYNTHETIC_IGNORED_AUTH');await mkdir(path.join(f.source,'node_modules'));await writeFile(path.join(f.source,'node_modules/private'),'SYNTHETIC_CACHE');
  const initial=git(f.source,'status','--porcelain');let context;
  const result=await buildLocalImage([],{...f.settings,docker:async args=>{
    context=args.at(-1);assert.ok(args.includes('NED_BUILD_DIRTY=1'));
    assert.equal(await readFile(path.join(context,'sentinel.txt'),'utf8'),'edited');assert.equal(await readFile(path.join(context,'new.txt'),'utf8'),'new');
    for(const name of ['deleted.txt','.git','auth.json','node_modules'])await assert.rejects(access(path.join(context,name)));
    assert.equal(nedVersion(context),'0.3.0+20261130123456.'+f.revision.slice(0,7)+'.dirty');
  }});
  assert.equal(result.dirty,true);assert.equal(result.tags[0],'ned-standalone:local');assert.ok(result.tags[1].endsWith('.dirty'));
  await assert.rejects(access(context));assert.equal(git(f.source,'status','--porcelain'),initial);
});
test('TC-010: dry-run and rejection paths never invoke Docker or leave snapshots',async t=>{
  const f=await fixture(t);let calls=0;const settings={...f.settings,docker:async()=>{calls++;}};
  assert.equal((await buildLocalImage(['--dry-run'],settings)).dryRun,true);assert.equal(calls,0);assert.deepEqual(await readdir(f.temporaryRoot),[]);
  for(const args of [['--push'],['constructor','value'],['toString','value'],['--tag'],['--tag','bad tag'],['--context','../foreign'],['--platform','darwin/arm64'],['--dry-run','--dry-run']])await assert.rejects(buildLocalImage(args,settings));
  const nested=path.join(f.source,'nested');await mkdir(nested);
  await assert.rejects(buildLocalImage([],{...settings,root:nested}),/Git checkout/);
  const unborn=path.join(f.temporaryRoot,'unborn');await mkdir(unborn);git(unborn,'init');await assert.rejects(buildLocalImage([],{...settings,root:unborn}));await rm(unborn,{recursive:true});
  const error=Object.assign(new Error('Synthetic Docker failure'),{exitCode:17});
  await assert.rejects(buildLocalImage([],{...f.settings,docker:async()=>{throw error;}}),actual=>actual===error);
  assert.deepEqual(await readdir(f.temporaryRoot),[]);assert.equal(calls,0);
  const controller=new AbortController();
  await assert.rejects(buildLocalImage([],{...f.settings,signal:controller.signal,onPlan:()=>controller.abort(),docker:settings.docker}));
  assert.deepEqual(await readdir(f.temporaryRoot),[]);assert.equal(calls,0);
  await assert.rejects(buildLocalImage([],{...settings,temporaryRoot:f.source}),/outside the source/);
  assert.ok(!(await readdir(f.source)).some(name=>name.startsWith('ned-docker-build-')));
});
test('TC-010: concurrent snapshots are separate; symlink and submodule sources fail closed',async t=>{
  const f=await fixture(t),contexts=[];let release;const barrier=new Promise(resolve=>{release=resolve;});
  const docker=async args=>{contexts.push(args.at(-1));if(contexts.length===2)release();await barrier;};
  await Promise.all([buildLocalImage([],{...f.settings,docker}),buildLocalImage([],{...f.settings,docker})]);
  assert.equal(new Set(contexts).size,2);assert.deepEqual(await readdir(f.temporaryRoot),[]);
  await symlink(path.join(f.source,'sentinel.txt'),path.join(f.source,'link'));
  await assert.rejects(buildLocalImage([],{...f.settings,docker:async()=>assert.fail('Docker must not see a symlink')}),/symlinks/);
  await rm(path.join(f.source,'link'));
  const foreign=path.join(f.source,'..','foreign');await mkdir(foreign);await writeFile(path.join(foreign,'version.js'),'SYNTHETIC_PRIVATE_SOURCE');
  await rename(path.join(f.source,'src'),path.join(f.source,'saved-src'));
  await symlink(foreign,path.join(f.source,'src'),'dir');
  await assert.rejects(buildLocalImage([],{...f.settings,docker:async()=>assert.fail('Docker must not see an escaping ancestor')}),/symlinks/);
  await rm(path.join(f.source,'src'));await rename(path.join(f.source,'saved-src'),path.join(f.source,'src'));
  git(f.source,'update-index','--add','--cacheinfo','160000,'+f.revision+',module');git(f.source,'-c','user.name=Fixture','-c','user.email=fixture@example.invalid','commit','-m','synthetic gitlink');
  await assert.rejects(buildLocalImage([],{...f.settings,docker:async()=>assert.fail('Docker must not see a submodule')}),/submodules/);
  assert.deepEqual(await readdir(f.temporaryRoot),[]);
});

test('TC-010: CLI cancellation terminates owned Docker descendants and removes the source snapshot',async t=>{
  const f=await fixture(t);await mkdir(path.join(f.source,'scripts'));
  await copyFile(path.join(root,'scripts/build-docker.mjs'),path.join(f.source,'scripts/build-docker.mjs'));
  const fakeBin=path.join(f.source,'..','bin');await mkdir(fakeBin);
  await writeFile(path.join(fakeBin,'docker'),'#!/usr/bin/env node\nconst {spawn}=require("node:child_process");spawn(process.execPath,["-e",\'process.on("SIGTERM",()=>{});console.log("DOCKER_WORKER_READY:"+process.pid+":"+process.ppid);setInterval(()=>{},1000);\'],{stdio:"inherit"});setInterval(()=>{},1000);\n',{mode:0o755});
  const {spawn}=await import('node:child_process');
  const child=spawn(process.execPath,[path.join(f.source,'scripts/build-docker.mjs')],{env:{...environment,HOME:path.join(f.source,'..','home'),PATH:fakeBin+path.delimiter+process.env.PATH,TMPDIR:f.temporaryRoot},stdio:['ignore','pipe','pipe']});
  let output='',errors='',group;
  child.stderr.on('data',chunk=>{errors+=chunk;});
  const closed=new Promise(resolve=>child.once('close',code=>resolve(code)));
  const ready=new Promise(resolve=>child.stdout.on('data',chunk=>{output+=chunk;const match=output.match(/DOCKER_WORKER_READY:(\d+):(\d+)/);if(match){group=Number(match[2]);resolve();}}));
  t.after(()=>{child.kill('SIGKILL');if(group)try{process.kill(-group,'SIGKILL');}catch(error){if(error.code!=='ESRCH')throw error;}});
  async function bounded(promise,message){let timer;try{return await Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error(message)),5000);})]);}finally{clearTimeout(timer);}}
  try{await bounded(ready,'Synthetic Docker worker did not become ready');}catch(error){throw new Error(error.message+'; '+output+'; '+errors,{cause:error});}
  child.kill('SIGTERM');
  assert.equal(await bounded(closed,'Cancelled build left owned Docker descendants running'),130);
  assert.deepEqual(await readdir(f.temporaryRoot),[]);
});
