export function mountTaskReferences({document,draft,changed}){
  const container=document.getElementById('chat-task-references');
  if(!container)return {ready:()=>false,hasWork:()=>false,prefix:()=>'',render(){},clear(){},take:()=>[],restore(){}};
  const status=document.getElementById('chat-reference-status');
  let references=[],locked=true;
  function render(disabled=locked){
    locked=disabled;
    container.replaceChildren(...references.map(ref=>{
      const pill=document.createElement('li');pill.className=ref.reply?'task-reference reply-preview':'task-reference';
      const label=document.createElement('span');label.textContent=ref.title;label.title=ref.projectName;
      const project=document.createElement('small');project.textContent=ref.projectName;
      const remove=document.createElement('button');remove.type='button';remove.textContent='×';remove.disabled=locked;remove.setAttribute('aria-label',ref.reply?'Cancel reply':`Remove reference: ${ref.title}`);
      remove.addEventListener('click',()=>{if(locked)return;references=references.filter(item=>item!==ref);render();changed();draft.focus({preventScroll:true});});
      if(ref.reply){
        project.textContent='Replying to '+ref.projectName;
        pill.append(project,label,remove);
      }else pill.append(label,project,remove);
      return pill;
    }));
  }
  function selectReply(ref){
    if(locked)return;
    references=[ref,...references.filter(item=>!item.reply)];
    status.textContent='Replying to '+ref.projectName;
    render();changed();draft.focus({preventScroll:true});
  }
  function quote(author,text){
    const chars=Array.from(text.replace(/\s+/gu,' ').trim().slice(0,484));
    if(!chars.length)return;
    const title=chars.length>240?chars.slice(0,239).join('')+'…':chars.join('');
    selectReply({reply:true,quote:`> ${author}: ${title}\n\n`,title,projectName:author==='User'?'You':author});
  }
  document.addEventListener('ned-reference-work',event=>{
    if(locked)return;
    const ref=event.detail;
    if(!ref||!['projectId','itemId','title','projectName'].every(key=>typeof ref[key]==='string'&&ref[key].length>0&&ref[key].length<=1000))return;
    const same=item=>item.projectId===ref.projectId&&item.itemId===ref.itemId;
    if(ref.reply){
      const other=references.filter(item=>!item.reply&&!same(item));
      if(other.length>=8){status.textContent='Use up to 8 task references.';return;}
      references=other;
      selectReply({...ref});
      return;
    }
    if(!references.some(same)){
      if(references.filter(item=>!item.quote).length>=8){status.textContent='Use up to 8 task references.';return;}
      references.push({...ref});
    }
    status.textContent='';render();changed();document.getElementById('left-toggle').click();draft.focus({preventScroll:true});
  });
  function clear(){references=[];status.textContent='';render();}
  return {quote,prefix:()=>references.find(ref=>ref.quote)?.quote??'',ready:()=>references.length>0,hasWork:()=>references.some(item=>!item.quote),render,clear,take(){const snapshot=references;clear();return snapshot;},restore(snapshot){references=snapshot;render();}};
}
