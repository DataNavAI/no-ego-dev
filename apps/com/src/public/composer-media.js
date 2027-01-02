const mimeTypes={png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp',txt:'text/plain',md:'text/markdown',csv:'text/csv',json:'application/json',pdf:'application/pdf',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'};
export function insertLink(text,start,end,url,label=''){
  let parsed;try{parsed=new URL(url);}catch{throw new Error('Enter a valid HTTP or HTTPS URL.');}
  if(!['http:','https:'].includes(parsed.protocol)||parsed.username||parsed.password)throw new Error('Enter a valid HTTP or HTTPS URL without credentials.');
  const address=parsed.href.replaceAll('(','%28').replaceAll(')','%29');
  const title=(label.trim()||url).replace(/[\\[\]]/g,'\\$&').replace(/[\r\n]/g,' ');
  const link=`[${title}](${address})`;
  if(text.length-(end-start)+link.length>8000)throw new Error('Message exceeds 8000 characters.');
  return {text:text.slice(0,start)+link+text.slice(end),caret:start+link.length};
}
export function mountComposerMedia({document,draft,getSession,changed,request=fetch}){
  const element=id=>document.getElementById(id);
  const picker=element('chat-files');
  if(!picker)return {pending:()=>false,ready:()=>false,take:()=>[],restore(){},clear(){},render(){}};
  let files=[];let locked=true;let selection=[0,0];
  let uploads=0,mediaEpoch=0;
  const fileHelp=element('chat-file-help'),supportedFiles=element('chat-supported-files');
  const tools=element('chat-tools'),toggle=element('chat-tools-toggle');
  function showTools(open){
    if(!tools||!toggle)return;
    tools.hidden=!open;
    toggle.setAttribute('aria-expanded',String(open));
    if(!open&&supportedFiles&&!supportedFiles.hidden)showFileHelp(false);
  }
  toggle?.addEventListener('click',()=>showTools(tools.hidden));
  element('chat-form')?.addEventListener('keydown',event=>{
    if(event.defaultPrevented||event.key!=='Escape'||!tools||tools.hidden)return;
    event.preventDefault();showTools(false);toggle.focus({preventScroll:true});
  });
  element('chat-form')?.addEventListener('submit',()=>showTools(false));

  const showFileHelp=show=>{supportedFiles.hidden=!show;fileHelp.setAttribute('aria-expanded',String(show));};
  fileHelp?.addEventListener('click',()=>showFileHelp(supportedFiles.hidden));
  const dismissFileHelp=event=>{
    if(event.key==='Escape'&&supportedFiles&&!supportedFiles.hidden){event.preventDefault();showFileHelp(false);fileHelp.focus({preventScroll:true});}
  };
  fileHelp?.addEventListener('keydown',dismissFileHelp);
  supportedFiles?.parentElement.addEventListener('keydown',dismissFileHelp);
  function render(disabled=locked){
    locked=disabled;
    for(const id of ['chat-attach','chat-add-link','chat-link-insert','chat-link-cancel','chat-link-url','chat-link-label'])element(id).disabled=disabled;
    picker.disabled=disabled;
    element('chat-attachments').replaceChildren(...files.map(file=>{
      const chip=document.createElement('li');const label=document.createElement('span');label.textContent=`${file.name} · ${file.warning || (file.id?'Ready':'Uploading…')}`;
      const remove=document.createElement('button');remove.type='button';remove.textContent='Remove';remove.setAttribute('aria-label',`Remove ${file.name}`);remove.disabled=disabled;
      remove.addEventListener('click',()=>{files=files.filter(row=>row!==file);render();changed();});
      chip.append(label,remove);return chip;
    }));
  }
  const message=text=>{element('chat-attachment-status').textContent=text;};
  element('chat-attach').addEventListener('click',()=>picker.click());
  picker.addEventListener('change',async()=>{
    const chosen=Array.from(picker.files);picker.value='';message('');
    const session=getSession(),epoch=mediaEpoch;
    if(!session||!chosen.length)return;
    const current=()=>session===getSession()&&epoch===mediaEpoch;
    uploads++;
    try{
      for(const file of chosen){
        if(locked||!current())break;
        const extension=file.name.split('.').at(-1).toLowerCase();
        if(!mimeTypes[extension]){message('Unsupported file type. Choose PNG, JPEG, WebP, TXT, MD, CSV, JSON, PDF or DOCX.');continue;}
        if(!file.size||file.size>4194304){message('Files must be nonempty and at most 4 MB.');continue;}
        if(mimeTypes[extension].startsWith('image/')&&(file.size>2097152||files.filter(row=>row.image).reduce((sum,row)=>sum+row.size,0)+file.size>2097152)){message('All images in one message must total at most 2 MB.');continue;}
        if(files.length>=4||files.reduce((sum,row)=>sum+row.size,0)+file.size>16777216){message('Choose up to four files, at most 16 MB together.');continue;}
        const row={name:file.name,size:file.size,image:mimeTypes[extension].startsWith('image/')};files.push(row);render();changed();
        let failure='Attachment could not be uploaded. Try again.';
        try{
          const body=await file.arrayBuffer();
          if(!current())break;
          const response=await request(`/api/v1/chat/sessions/${encodeURIComponent(session)}/attachments`,{method:'POST',headers:{'Content-Type':mimeTypes[extension],'X-NED-Filename':encodeURIComponent(file.name)},body,signal:AbortSignal.timeout(20000)});
          const data=await response.json();
          if(!response.ok){
            if(typeof data?.error?.message==='string'&&data.error.message.trim())failure=data.error.message;
            throw new Error(failure);
          }
          if(typeof data?.attachment?.id!=='string'||!data.attachment.id)throw new Error(failure);
          row.id=data.attachment.id;
        }catch{if(current()){files=files.filter(file=>file!==row);message(failure);}}
        finally{render();changed();}
      }
    }finally{uploads--;changed();}

  });
  element('chat-add-link').addEventListener('click',()=>{
    selection=[draft.selectionStart ?? draft.value.length,draft.selectionEnd ?? draft.value.length];
    element('chat-link-editor').hidden=false;element('chat-link-error').textContent='';element('chat-link-url').focus();
  });
  const close=()=>{element('chat-link-editor').hidden=true;draft.focus({preventScroll:true});};
  element('chat-link-cancel').addEventListener('click',close);
  element('chat-link-editor').addEventListener('keydown',event=>{
    if(event.key!=='Escape')return;
    event.preventDefault();close();
  });
  element('chat-link-insert').addEventListener('click',()=>{
    try{
      const result=insertLink(draft.value,...selection,element('chat-link-url').value,element('chat-link-label').value);
      draft.value=result.text;changed();close();draft.setSelectionRange(result.caret,result.caret);element('chat-link-url').value='';element('chat-link-label').value='';
    }catch(error){element('chat-link-error').textContent=error.message;}
  });
  function clear(){mediaEpoch++;files=[];message('');render();}
  return {pending:()=>uploads>0,blocked:()=>files.some(file=>file.warning),ready:()=>files.some(file=>file.id),take(){const snapshot=files;clear();return snapshot;},restore(snapshot){files=snapshot;render();},clear,render};
}
