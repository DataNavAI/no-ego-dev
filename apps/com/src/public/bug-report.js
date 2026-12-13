import {apiFetch} from './api-client.js';

const endpoint='/api/v1/bug-report';
const github='https://github.com/DataNavAI/no-ego-dev/issues';
const privateContent=[
  '#current-model','#chat-message','#chat-activity','#chat-queue','#chat-task-references','#chat-attachments',
  '#chat-link-editor','#transcript','#goals-panel','#artifacts-panel','#preview-panel',
  '#dashboard','#debug-pane','#agent-session','#project-frame-actions',
].join(',');
const excluded='iframe,video,canvas,img,object,embed,dialog';

async function capture(document){
  const {default:render}=await import('/vendor/html2canvas.js');
  const shell=document.getElementById('app-shell');
  const {width,height,x,y}=shell.getBoundingClientRect();
  const canvas=await render(shell,{
    width:Math.min(width,innerWidth),height:Math.min(height,innerHeight),
    x:Math.max(0,-x),y:Math.max(0,-y),scale:Math.min(1,1600/Math.max(width,height)),
    logging:false,imageTimeout:2000,ignoreElements:element=>element.matches(excluded),
    onclone:clone=>{
      for(const element of clone.querySelectorAll(privateContent))element.style.visibility='hidden';
      if(width<768)clone.querySelector('#mobile-navigation .navigation-choices')?.style.setProperty('visibility','hidden');
    },
  });
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
  if(!blob||blob.size>1048576)throw new Error('Screenshot unavailable');
  return blob;
}

export function mountBugReport(document){
  const get=id=>document.getElementById('bug-report'+id);
  const open=get('-open'),dialog=get(''),form=get('-form'),close=get('-close'),title=get('-summary'),details=get('-details');
  const attachment=get('-attachment'),include=get('-include'),image=get('-preview'),captureStatus=get('-capture'),status=get('-status');
  const submit=get('-send'),link=get('-link'),download=get('-download');
  let url,blob,generation=0,configured=false,capturing=false,sending=false,settled=false;
  function update(){
    submit.hidden=settled||(!configured&&!link.hidden);
    submit.disabled=capturing||sending||settled||!title.value.trim();
    image.hidden=!url||!include.checked;
    download.hidden=!url;
  }
  function manual(){
    const query=new URLSearchParams({title:title.value.trim(),body:details.value.trim()});
    link.href=github+'/new?'+query;
    link.textContent='Open issue form on GitHub';
    link.hidden=false;
  }
  include.addEventListener('change',update);
  form.addEventListener('input',()=>{if(!capturing&&(!configured||link.href.startsWith(github+'/new?')))manual();update();});
  open.addEventListener('click',async()=>{
    const current=++generation;
    open.closest('details').open=false;
    form.reset();include.disabled=false;attachment.hidden=true;link.hidden=true;configured=false;settled=false;capturing=true;
    captureStatus.textContent='Capturing screenshot…';status.textContent='';update();
    const screenshot=capture(document);
    const configuration=apiFetch(endpoint,{signal:AbortSignal.timeout(8000)})
      .then(response=>response.ok?response.json():null).catch(()=>null);
    dialog.showModal();get('-title').focus();
    try{
      const result=await screenshot;
      if(current!==generation)return;
      blob=result;url=URL.createObjectURL(blob);image.src=url;download.href=url;attachment.hidden=false;
      captureStatus.textContent='Conversation and private workspace content are hidden in the screenshot.';
    }catch{if(current===generation)captureStatus.textContent='Screenshot unavailable. You can still report the issue.';}
    const result=await configuration;
    if(current!==generation)return;
    capturing=false;configured=result?.configured===true;
    if(configured&&result.screenshots===false&&blob){
      include.checked=false;include.disabled=true;
      captureStatus.textContent='Hub can file this report without a screenshot. You can download the captured image separately.';
    }
    if(!configured){status.textContent='Automatic filing is unavailable. Use the GitHub form to send your report.';manual();}
    update();
  });
  close.addEventListener('click',()=>dialog.close());
  dialog.addEventListener('cancel',event=>{if(sending)event.preventDefault();});
  dialog.addEventListener('close',()=>{
    generation++;
    if(url)URL.revokeObjectURL(url);
    url=undefined;blob=undefined;image.removeAttribute('src');download.removeAttribute('href');
    form.reset();status.textContent='';captureStatus.textContent='';link.hidden=true;
  });
  document.addEventListener('ned-auth-lost',()=>{if(dialog.open)dialog.close();});
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if(submit.disabled||!configured)return;
    const current=generation;
    sending=true;close.disabled=true;status.textContent='Posting to GitHub…';update();
    try{
      const body=new FormData();
      body.set('title',title.value.trim());body.set('details',details.value.trim());
      if(blob&&include.checked)body.set('screenshot',blob,'ned.png');
      const response=await apiFetch(endpoint,{method:'POST',body,signal:AbortSignal.timeout(45000)});
      const result=await response.json();
      if(current!==generation)return;
      if(response.status===503){configured=false;status.textContent='GitHub filing is unavailable. Use the issue form to send your report.';manual();return;}
      if(!response.ok){
        if(response.status===502)throw new Error();
        status.textContent=result.error?.message??'GitHub did not accept the report. Try again.';
        if(response.status===422)manual();
        return;
      }
      if(!Number.isSafeInteger(result.number)||result.number<1)throw new Error();
      settled=true;
      status.textContent='Report posted.';
      link.href=github+'/'+result.number;link.textContent='View GitHub issue';link.hidden=false;
    }catch{
      if(current!==generation)return;
      settled=true;
      status.textContent='Could not confirm the report. Check GitHub for your title before submitting again.';
      link.href=github;link.textContent='Check GitHub issues';link.hidden=false;
    }finally{sending=false;close.disabled=false;update();}
  });
}
