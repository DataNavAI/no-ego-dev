export function mountActivity({document}){
  const panel=document.getElementById('chat-activity');
  const content=document.getElementById('chat-activity-content');
  const project=document.getElementById('project');
  const dismiss=document.getElementById('chat-activity-dismiss');
  if(!panel||!content||!project)return;
  let snapshots=[];let signature='';
  const labels={planned:'Planned',ready:'Ready',working:'In progress',claimed:'Claimed',blocked:'Blocked',done:'Done'};
  function render(){
    if(!project.value){content.replaceChildren();panel.hidden=true;return;}
    try{
      const owner=snapshots.find(owner=>owner.id===project.value);
      if(!owner)return clear();
      if(!Array.isArray(owner.activity)||owner.activity.length>2)throw new Error();
      const updates=owner.activity.map(update=>{
        if(!['goal','task'].includes(update.kind)||typeof update.title!=='string'||update.title.length>1000||!labels[update.status]||!Number.isFinite(Date.parse(update.time)))throw new Error();
        return {kind:update.kind,title:update.title,status:update.status,time:update.time};
      });
      const next=JSON.stringify([project.value,updates]);if(next===signature)return;
      signature=next;
      const rows=updates.map(update=>{
        const row=document.createElement('p');row.className='activity-row';row.dataset.status=update.status;
        const status=document.createElement('span');status.className='activity-status';status.textContent=`${update.kind==='goal'?'Goal':'Task'} · ${labels[update.status]}`;
        const title=document.createElement('span');title.className='activity-title';title.textContent=update.title;
        const time=document.createElement('time');time.className='sr-only';time.dateTime=update.time;time.textContent=new Date(update.time).toLocaleString();
        row.append(status,title,time);return row;
      });
      content.replaceChildren(...rows);panel.hidden=!rows.length;
    }catch{unavailable();}
  }
  function clear(){signature='';content.replaceChildren();panel.hidden=true;}
  function unavailable(){if(!project.value)return clear();const next=project.value+':unavailable';if(signature===next)return;signature=next;content.textContent='Updates unavailable.';panel.hidden=false;}
  const select=()=>{clear();render();};
  const hide=()=>{panel.hidden=true;};
  dismiss?.addEventListener('click',hide);
  project.addEventListener('change',select);
  clear();
  return {
    update(projects){snapshots=projects;render();},
    message(){snapshots=[];unavailable();},
    dispose(){project.removeEventListener('change',select);dismiss?.removeEventListener('click',hide);},
  };
}
