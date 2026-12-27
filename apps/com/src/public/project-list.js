import {claimLabel} from './activity-ui.js';

const labels={planned:'Planned',ready:'Ready',working:'In progress',blocked:'Blocked',done:'Completed',cancelling:'Cancelling',cancelled:'Cancelled'};

function projectSummary(project,goalStates){
  const byId=new Map(project.items.map(item=>[item.id,item]));
  let latest=null;
  function consider(item,time,sequence=0,delivery=false){
    const at=Date.parse(time);
    if(!item||!Number.isFinite(at)||latest&&(at<latest.at||at===latest.at&&sequence<=latest.sequence))return;
    latest={item,at,sequence,delivery};
  }
  for(const event of project.activity??[])consider(byId.get(event.itemId),event.time,event.sequence);
  for(const item of project.items){
    consider(item,item.createdAt);
    consider(item,item.attemptPhase?.time,item.attemptPhase?.sequence);
    consider(item,item.delivery?.updatedAt,0,true);
  }
  const {id,name}=project;
  if(!latest)return {id,name,at:0};
  const {item,at,delivery}=latest;
  const derived=goalStates.get(id+':'+item.id);
  const status=derived&&derived!=='done'?derived:item.status;
  const kind=['goal','subgoal'].includes(item.type)?'Goal':'Task';
  const label=status==='claimed'?claimLabel(item.attemptPhase?.state):labels[status];
  const detail=status==='blocked'?item.blocker?.reason:delivery||status==='done'?item.delivery?.impact:'';
  return {id,name,at,itemId:item.id,status,label:kind+' · '+label,title:item.title,detail:detail?.trim()};
}

export function mountProjectList(document,retry){
  const panel=document.getElementById('projects-panel');
  let previous;
  function node(tag,text,className){
    const element=document.createElement(tag);
    element.textContent=text;
    if(className)element.className=className;
    return element;
  }
  function update(projects,goalStates){
    if(!panel)return;
    const summaries=projects.map(project=>projectSummary(project,goalStates))
      .sort((a,b)=>b.at-a.at||a.name.localeCompare(b.name));
    const signature=JSON.stringify(summaries);
    if(signature===previous)return;
    const focused=panel.contains(document.activeElement)?document.activeElement.dataset.projectKey:null;
    const retryFocused=document.activeElement===panel.querySelector('button.retry-projects');
    const list=node('ul','','project-list');
    let nextFocus;
    for(const summary of summaries){
      const row=node('li','');
      const head=node('div','','project-heading');
      head.append(node('h3',summary.name));
      row.append(head);
      if(summary.itemId){
        const date=new Date(summary.at);
        const time=node('time',date.toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'})+' · '+date.toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'}));
        time.dateTime=date.toISOString();
        head.append(time);
        const link=node('button','','project-update');
        link.type='button';
        link.dataset.projectKey=summary.id;
        link.dataset.status=summary.status;
        link.append(node('span',summary.label,'project-state'),node('span',summary.title,'project-title'));
        if(summary.detail)link.append(node('span',summary.detail,'project-note'));
        link.addEventListener('click',()=>document.dispatchEvent(new CustomEvent('ned-open-work',{detail:{projectId:summary.id,itemId:summary.itemId}})));
        row.append(link);
        if(focused===summary.id)nextFocus=link;
      }else row.append(node('p','No updates yet.','delivery-muted'));
      list.append(row);
    }
    panel.replaceChildren(summaries.length?list:node('p','No projects yet.','delivery-muted'));
    previous=signature;
    if(retryFocused)panel.focus({preventScroll:true});
    else nextFocus?.focus({preventScroll:true});
  }
  function error(){
    if(!panel)return;
    previous=undefined;
    const button=node('button','Retry','retry-projects');
    button.type='button';
    button.addEventListener('click',retry);
    panel.replaceChildren(node('p','Could not load projects.','delivery-muted'),button);
  }
  return {update,error};
}
