export function claimLabel(phase){
  return ({reviewing:'Reviewing',attention:'Needs attention',awaiting_verification:'Verifying',failed:'Needs attention',unknown:'Needs review',queued:'Queued',preparing:'Starting',dispatching:'Starting',succeeded:'Verified'})[phase]||'Claimed';
}

export function mountActivity({document,onOpen=()=>{}}){
  const panel=document.getElementById('chat-activity');
  const content=document.getElementById('chat-activity-content');
  const project=document.getElementById('project');
  const dismiss=document.getElementById('chat-activity-dismiss');
  if(!panel||!content||!project)return;
  const window=document.defaultView;
  const recentMs=90000;
  let snapshots=[],signature='',timer,currentKeys=[];
  const dismissed=new Map();
  const cancel=()=>window?.clearTimeout?.(timer);
  const labels={planned:'Planned',ready:'Ready',working:'In progress',claimed:'Claimed',blocked:'Blocked',done:'Done'};
  function render(){
    if(!project.value)return clear();
    try{
      const owner=snapshots.find(owner=>owner.id===project.value);
      if(!owner)return clear();
      if(!Array.isArray(owner.activity)||owner.activity.length>64)throw new Error();
      const now=Date.now();
      for(const [key,expires] of dismissed)if(expires<=now)dismissed.delete(key);
      const updates=owner.activity.map(update=>{
        if(!['goal','task'].includes(update.kind)||typeof update.title!=='string'||update.title.length>1000||!Object.hasOwn(labels,update.status)||!Number.isFinite(Date.parse(update.time)))throw new Error();
        if(typeof update.itemId!=='string'||!update.itemId||update.itemId.length>1000)throw new Error();
        return {kind:update.kind,itemId:update.itemId,title:update.title,status:update.status,time:update.time,sequence:update.sequence,phase:update.phase};
      }).filter(update=>{const age=now-Date.parse(update.time);return age>=0&&age<recentMs;});
      const ownerId=project.value;
      const pending=updates.map(update=>({update,key:JSON.stringify([ownerId,update]),expires:Date.parse(update.time)+recentMs}))
        .filter(entry=>!dismissed.has(entry.key));
      if(pending.length>2)pending.sort((a,b)=>Date.parse(b.update.time)-Date.parse(a.update.time)||b.update.sequence-a.update.sequence);
      const entries=pending.slice(0,2);
      const next=JSON.stringify([ownerId,pending.length>2,entries.map(entry=>entry.key)]);
      if(next===signature)return;
      cancel();
      currentKeys=entries;
      if(entries.length)timer=window?.setTimeout?.(()=>{
        if(pending.length>2)for(const entry of entries)dismissed.set(entry.key,entry.expires);
        render();
      },Math.min(pending.length>2?5000:recentMs,...entries.map(entry=>entry.expires-now)));
      signature=next;
      const active=document.activeElement;
      const focused=active&&content.contains(active)?active.dataset.noticeKey:null;
      const rows=entries.map(({update,key})=>{
        const row=document.createElement('button');row.type='button';row.dataset.noticeKey=key;row.addEventListener('click',()=>onOpen(ownerId,update.itemId));row.className='activity-row';row.dataset.status=update.status;
        const status=document.createElement('span');status.className='activity-status';status.textContent=`${update.kind==='goal'?'Goal':'Task'} · ${update.status==='claimed'?claimLabel(update.phase):labels[update.status]}`;
        const title=document.createElement('span');title.className='activity-title';title.textContent=update.title;
        const time=document.createElement('time');time.className='sr-only';time.dateTime=update.time;time.textContent=new Date(update.time).toLocaleString();
        row.append(status,title,time);return row;
      });
      content.replaceChildren(...rows);panel.hidden=!rows.length;
      if(focused||active&&active===dismiss&&panel.hidden)
        (rows.find(row=>row.dataset.noticeKey===focused)??rows[0]??document.getElementById('chat-heading'))?.focus({preventScroll:true});
    }catch{unavailable();}
  }
  function clear(){cancel();currentKeys=[];signature='';content.replaceChildren();panel.hidden=true;}
  function unavailable(){cancel();currentKeys=[];if(!project.value)return clear();const next=project.value+':unavailable';if(signature===next)return;signature=next;content.textContent='Updates unavailable.';panel.hidden=false;}
  const select=()=>{clear();render();};
  const hide=()=>{
    for(const {key,expires} of currentKeys)dismissed.set(key,expires);
    if(currentKeys.length)render();
    else{
      panel.hidden=true;
      if(document.activeElement===dismiss)document.getElementById('chat-heading')?.focus({preventScroll:true});
    }
  };
  dismiss?.addEventListener('click',hide);
  project.addEventListener('change',select);
  clear();
  return {
    update(projects){snapshots=projects;render();},
    message(){snapshots=[];unavailable();},
    dispose(){cancel();project.removeEventListener('change',select);dismiss?.removeEventListener('click',hide);},
  };
}
