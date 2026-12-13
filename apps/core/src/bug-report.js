import {randomUUID} from 'node:crypto';
import {constants} from 'node:fs';
import {open} from 'node:fs/promises';
import {isAbsolute} from 'node:path';
import sharp from 'sharp';
import {nedVersion} from '../../../src/version.js';

const repository='/repos/DataNavAI/no-ego-dev';
const api='https://api.github.com'+repository;
const downloadPrefix='https://github.com/DataNavAI/no-ego-dev/releases/download/';
const imageLimit=1048576;
const bodyLimit=imageLimit+16384;
const unavailable=status=>[401,403,404].includes(status);

async function credential(env){
  const path=env.NED_BUG_REPORT_TOKEN_FILE;
  if(!path||!isAbsolute(path)||!/^\d{1,16}$/.test(env.NED_BUG_REPORT_RELEASE_ID??''))return null;
  let file;
  try{
    file=await open(path,constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);
    const info=await file.stat();
    if(!info.isFile()||info.mode&0o077||info.size>512)return null;
    const buffer=Buffer.alloc(513);
    const {bytesRead}=await file.read(buffer,0,buffer.length,0);
    const token=buffer.toString('utf8',0,bytesRead).trim();
    return bytesRead<=512&&/^[a-zA-Z0-9_]{20,512}$/.test(token)?token:null;
  }catch{return null;}
  finally{await file?.close();}
}

async function readReport(req){
  const contentType=req.headers['content-type'];
  if(typeof contentType!=='string'||!contentType.startsWith('multipart/form-data;'))return null;
  const chunks=[];
  let bytes=0;
  for await(const part of req.iterator({destroyOnReturn:false})){
    bytes+=part.length;
    if(bytes>bodyLimit){
      req.resume();
      return null;
    }
    chunks.push(part);
  }
  const form=await new Response(Buffer.concat(chunks),{headers:{'Content-Type':contentType}}).formData();
  const title=form.get('title'),details=form.get('details')??'',image=form.get('screenshot');
  if(new Set(form.keys()).size!==[...form.keys()].length||[...form.keys()].some(key=>!['title','details','screenshot'].includes(key)))return null;
  if(typeof title!=='string'||!title.trim()||title.length>120||/[\r\n]/.test(title)||
      typeof details!=='string'||details.length>4000)return null;
  if(image===null)return {title,details};
  if(typeof image==='string'||image.type!=='image/png'||!image.size||image.size>imageLimit)return null;
  const source=sharp(Buffer.from(await image.arrayBuffer()),{limitInputPixels:2560000,failOn:'warning'});
  if((await source.metadata()).format!=='png')return null;
  const screenshot=await source.png().toBuffer();
  if(screenshot.length>imageLimit)return null;
  return {title,details,screenshot};
}

export function createBugReport({env=process.env,request=globalThis.fetch}={}){
  let active=false,lastPosted=0,hub;
  const handler=async function report(req,send,origin,stillAuthorized){
    const error=(status,code,message)=>send(status,{error:{code,message}});
    if(!['GET','POST'].includes(req.method))return error(405,'method_not_allowed','Method not allowed.');
    if(req.method==='POST'&&req.headers.origin!==origin)return error(403,'forbidden','Access forbidden.');
    const registration=hub;
    if(registration){
      const input=req.method==='POST'?await readReport(req).catch(()=>null):null;
      if(req.method==='POST'&&!input)return error(400,'invalid_report','Enter a title and use a valid PNG under 1 MB if attaching a screenshot.');
      if(!stillAuthorized()||registration!==hub)return error(401,'unauthorized','Access changed. Reconnect to NED.');
      try{
        const response=await request(new URL('/api/bug-reports/instances/'+registration.id,registration.origin),{
          method:req.method,redirect:'error',signal:AbortSignal.timeout(input?40000:6000),
          headers:{Authorization:'Bearer '+registration.token,...(input&&{'Content-Type':'application/json'})},
          body:input?JSON.stringify({title:input.title,details:input.details,...(input.screenshot&&{screenshot:input.screenshot.toString('base64')})}):undefined,
        });
        const result=await response.json();
        if(req.method==='GET')return send(200,{configured:response.ok&&result.configured===true,screenshots:response.ok&&result.screenshots===true});
        if(response.status===201&&Number.isSafeInteger(result.number)&&result.number>0)return send(201,{number:result.number});
        if(response.status===429)return error(429,'report_busy','Hub is limiting reports. Try again later.');
        if(result.error==='report_unconfirmed'||response.status===201)return error(502,'report_unconfirmed','Could not confirm the GitHub issue.');
        if(response.status===401||response.status===503)return error(503,'bug_reporting_unavailable','Hub filing is unavailable.');
        if(response.status>=400&&response.status<500||['github_unavailable','github_rejected_report','screenshot_upload_failed'].includes(result.error))
          return error(422,'issue_rejected','Hub could not file the report. You can use the GitHub form.');
        return error(502,'report_unconfirmed','Could not confirm the GitHub issue.');
      }catch{
        if(!input)return send(200,{configured:false,screenshots:false});
        return error(502,'report_unconfirmed','Could not confirm the GitHub issue.');
      }
    }
    const token=await credential(env);
    if(req.method==='GET')return send(200,{configured:Boolean(token)});
    const unavailableError=()=>error(503,'bug_reporting_unavailable','Automatic filing is unavailable.');
    if(!token)return unavailableError();
    if(active||Date.now()-lastPosted<10000)return error(429,'report_busy','Wait a moment before posting another report.');
    active=true;
    const github=(url,{method='POST',type='application/json',body}={})=>request(url,{
      method,body,redirect:'error',signal:AbortSignal.timeout(12000),
      headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','Content-Type':type},
    });
    let assetId,issueAttempted=false;
    const discard=async()=>{
      if(!assetId)return;
      try{const response=await github(api+'/releases/assets/'+assetId,{method:'DELETE'});await response.body?.cancel();}
      catch{/* The published release may retain the approved screenshot. */}
    };
    try{
      const input=await readReport(req).catch(()=>null);
      if(!input)return error(400,'invalid_report','Enter a title and use a valid PNG under 1 MB if attaching a screenshot.');
      if(!stillAuthorized())return error(401,'unauthorized','Access changed. Reconnect to NED.');
      let attachment='';
      if(input.screenshot){
        const name=randomUUID()+'.png';
        const upload=await github('https://uploads.github.com'+repository+'/releases/'+env.NED_BUG_REPORT_RELEASE_ID+'/assets?name='+name,{type:'image/png',body:input.screenshot});
        if(!upload.ok){
          await upload.body?.cancel();
          if(unavailable(upload.status))return unavailableError();
          return error(422,'image_upload_failed','GitHub could not attach the screenshot. Try again or remove it.');
        }
        const asset=await upload.json();
        assetId=Number.isSafeInteger(asset.id)&&asset.id>0?asset.id:null;
        const url=asset.browser_download_url;
        if(!assetId||typeof url!=='string'||!url.startsWith(downloadPrefix)||!url.endsWith('/'+name)||/[\s<>()]/.test(url)){
          await discard();
          return error(422,'image_upload_failed','GitHub returned an invalid screenshot link.');
        }
        attachment='\n\n![NED screenshot](<'+url+'>)';
      }
      if(!stillAuthorized()){
        await discard();
        return error(401,'unauthorized','Access changed. Reconnect to NED.');
      }
      issueAttempted=true;
      const response=await github(api+'/issues',{body:JSON.stringify({
        title:input.title.trim(),body:(input.details.trim()?input.details.trim()+'\n\n':'')+'NED version: '+nedVersion()+attachment,
      })});
      if(!response.ok){
        await response.body?.cancel();
        if(response.status>=500)return error(502,'report_unconfirmed','Could not confirm the GitHub issue.');
        await discard();
        if(unavailable(response.status))return unavailableError();
        return error(422,'issue_rejected','GitHub did not accept the report.');
      }
      lastPosted=Date.now();
      const issue=await response.json();
      if(!Number.isSafeInteger(issue.number)||issue.number<1)throw new Error();
      return send(201,{number:issue.number});
    }catch{
      if(!issueAttempted)await discard();
      return error(502,'report_unconfirmed','Could not confirm the GitHub report.');
    }finally{active=false;}
  };
  handler.register=value=>{hub=value;};
  return handler;
}
