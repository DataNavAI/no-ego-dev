import {hydrateOutput,outputBlob} from './api-client.js';

// Project work includes a synthesized execution response for some tasks.
// Only explicitly published deliverables belong in the conversation.
export function goalOutputs(goal,children,root){
  const outputs=[];
  function collect(item){
    for(const output of item.delivery?.outputs??[]){
      if(output.id==='attempt-result'||!['image','document'].includes(output.kind))continue;
      outputs.push({root,projectId:goal.projectId,projectName:goal.projectName,itemId:item.sourceId,
        id:output.id,title:output.title,kind:output.kind,revision:item.delivery.revision});
    }
    for(const child of children.get(item.id)??[])if(child.status==='done')collect(child);
  }
  collect(goal);
  return outputs;
}

function resource(file){
  return '/api/v1/projects/'+encodeURIComponent(file.projectId)+'/tasks/'+encodeURIComponent(file.itemId)+'/outputs/'+encodeURIComponent(file.id)+'?revision='+file.revision;
}

export function mountArtifacts(document){
  const panel=document.getElementById('artifacts-panel');
  if(!panel)return;
  const status=document.getElementById('artifacts-status');
  let viewer,url,selected;
  function clear(){
    viewer?.remove();
    viewer=null;selected=null;
    if(url)URL.revokeObjectURL(url);
    url=null;
    status.hidden=false;
  }
  document.addEventListener('ned-auth-lost',clear);
  document.addEventListener('ned-goal-outcomes',({detail})=>{
    if(selected&&!detail.some(goal=>goal.outputs?.some(file=>resource(file)===resource(selected)&&file.revision===selected.revision)))clear();
  });
  document.addEventListener('ned-context-layout',()=>{if(panel.hidden)clear();});
  async function open(file){
    clear();
    document.getElementById('artifacts-shortcut').click();
    status.hidden=true;
    const article=document.createElement('article');
    article.className='artifact-view';
    viewer=article;selected=file;
    const owner=document.createElement('small');
    owner.textContent=file.projectName;
    const title=document.createElement('h3');
    title.textContent=file.title;
    const state=document.createElement('p');
    state.setAttribute('role','status');
    state.textContent='Opening output…';
    article.append(owner,title,state);
    panel.append(article);
    panel.scrollTop=0;
    panel.focus({preventScroll:true});
    try{
      const blob=await outputBlob(resource(file));
      const image=file.kind==='image';
      if(blob.type.split(';')[0]!== (image?'image/png':'text/plain'))throw new Error();
      const content=document.createElement(image?'img':'pre');
      if(!image)content.textContent=await blob.text();
      if(viewer!==article)return;
      url=URL.createObjectURL(blob);
      if(image){content.alt=file.title;content.src=url;}
      const download=document.createElement('a');
      download.href=url;download.textContent='Download';
      download.download=image?file.id+'.png':/^[\w.-]+\.(?:html|md|txt|csv|json|patch|diff)$/i.test(file.title)?file.title:file.id+'.txt';
      state.replaceWith(download,content);
    }catch{
      if(viewer!==article)return;
      state.textContent='Output unavailable.';
      const retry=document.createElement('button');
      retry.type='button';retry.textContent='Try again';
      retry.addEventListener('click',()=>void open(file));
      article.append(retry);
    }
  }
  document.addEventListener('ned-open-artifact',event=>void open(event.detail));
}

function action(document,file){
  const button=document.createElement('button');
  button.type='button';
  button.dataset.itemId=resource(file);
  button.addEventListener('click',()=>document.dispatchEvent(new CustomEvent('ned-open-artifact',{detail:file})));
  return button;
}

export function appendOutputs(document,article,files){
  if(!files?.length)return;
  const group=document.createElement('div');
  group.className='goal-outputs';
  const images=document.createElement('div');
  images.className='goal-gallery';
  for(const file of files){
    const button=action(document,file);
    if(file.kind==='image'){
      button.className='goal-image';
      const image=document.createElement('img');
      image.alt='';image.loading='lazy';
      hydrateOutput(image,resource(file));
      button.append(image);
    }else button.className='goal-document';
    const caption=document.createElement('span');
    caption.textContent=file.title;
    button.append(caption);
    (file.kind==='image'?images:group).append(button);
  }
  if(images.childElementCount)group.prepend(images);
  article.append(group);
}

// Only link a previously published, unambiguous filename. Never request a path
// from assistant prose. Leave commands, external links and user input intact.
export function linkOutputs(document,transcript,files){
  const paths=new Map();
  for(const file of files){
    if(!/^[\w.-]+\.[\w]+$/.test(file.title))continue;
    if(!file.root)continue;
    const key=file.root+'/'+file.title;
    paths.set(key,paths.has(key)?null:file);
  }
  for(const old of transcript.querySelectorAll('.artifact-reference')){
    const file=paths.get(old.dataset.path);
    if(!file||resource(file)!==old.dataset.itemId||String(file.revision)!==old.dataset.revision)old.replaceWith(old.dataset.path);
  }
  if(!paths.size)return;
  for(const prose of transcript.querySelectorAll('.assistant-message .markdown-content')){
    if(!prose.textContent.includes('/'))continue;
    const walker=document.createTreeWalker(prose,4);
    const nodes=[];
    while(walker.nextNode())if(!walker.currentNode.parentElement.closest('pre,a,button'))nodes.push(walker.currentNode);
    for(const node of nodes){
      const text=node.data;
      const parts=[];
      let offset=0;
      for(const match of text.matchAll(/(?<![\w/.:-])\/(?:[\w.+-]+\/)+[\w.-]+?\.[a-zA-Z0-9]+(?![\w/-]|\.\w)/g)){
        const file=paths.get(match[0]);
        if(!file)continue;
        const button=action(document,file);
        button.className='artifact-reference';button.dataset.path=match[0];button.dataset.revision=String(file.revision);button.textContent=file.title;
        parts.push(text.slice(offset,match.index),button);
        offset=match.index+match[0].length;
      }
      if(parts.length)node.replaceWith(...parts,text.slice(offset));
    }
  }
}
