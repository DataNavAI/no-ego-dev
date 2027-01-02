import {mountProjectList} from './project-list.js';
import {goalOutputs,mountArtifacts} from './goal-artifacts.js';
import {executionPlan} from './work-plan.js';
import {dashboardModel} from './dashboard-model.js';
import {mountGoalTasks} from './goals-tasks.js';
import {mountActivity} from './activity-ui.js';
const labels={cancelled:'Cancelled',cancelling:'Cancelling',planned:'Planned',ready:'Ready',working:'In progress',claimed:'Claimed',blocked:'Blocked',done:'Done'};
export function renderProjectWork(document,container,data,{showCompleted=false,onReference=()=>{},onFilter=()=>{},filterId='goals-show-completed',progressById,counts}={}){
  if(!Array.isArray(data.items)||data.items.length>50000)throw new Error('Invalid work');
  const plan=executionPlan(data.items,showCompleted);
  const children=new Map();const ids=new Set();
  for(const item of plan.items){
    if(typeof item.id!=='string'||ids.has(item.id)||typeof item.title!=='string'||!['goal','subgoal','task','issue'].includes(item.type)||!labels[item.status])throw new Error('Invalid work');
    ids.add(item.id);const key=item.parentId??null;const list=children.get(key)||[];list.push(item);children.set(key,list);
  }
  const root=document.createElement('ul');root.className='work-tree';
  const byId=new Map(plan.items.map(item=>[item.id,item]));
  function rowFor(item){
    const row=document.createElement('li'),title=document.createElement('button');title.type='button';title.textContent=item.title;title.className='work-title';title.dataset.status=item.status;title.dataset.kind=item.type;
    title.setAttribute('aria-label',`Reference ${item.type==='goal'||item.type==='subgoal'?'goal':'task'}: ${item.title}, ${labels[item.status]}`);title.addEventListener('click',()=>onReference({...item,projectId:item.projectId??data.projectId}));
    const meta=document.createElement('small');meta.textContent=item.projectName?`${item.projectName} · ${labels[item.status]}`:labels[item.status];if(progressById&&['goal','subgoal'].includes(item.type)){const count=progressById.get(item.id);meta.textContent+=` · ${count.completed} / ${count.total} tasks`;}row.append(title,meta);return row;
  }
  let path=[];let lists=[root];
  for(const item of plan.items){
    if(children.has(item.id))continue;
    const ancestors=[];let parent=item.parentId;
    while(parent){ancestors.unshift(byId.get(parent));parent=byId.get(parent).parentId;}
    let common=0;while(common<path.length&&common<ancestors.length&&path[common]===ancestors[common].id)common++;
    path=path.slice(0,common);lists=lists.slice(0,common+1);
    for(const ancestor of ancestors.slice(common)){
      const row=rowFor(ancestor),nested=document.createElement('ul');row.append(nested);lists.at(-1).append(row);path.push(ancestor.id);lists.push(nested);
    }
    lists.at(-1).append(rowFor(item));
  }
  const totals=counts||plan;
  const toolbar=document.createElement('div');toolbar.className='work-toolbar';
  const countLabel=document.createElement('span');countLabel.textContent=`${totals.active} in progress · ${totals.total-totals.completed} remaining`;
  const label=document.createElement('label');const filter=document.createElement('input');filter.id=filterId;filter.type='checkbox';filter.checked=showCompleted;filter.addEventListener('change',()=>onFilter(filter.checked));
  const caption=document.createElement('span');caption.textContent=`Show completed (${totals.completed})`;label.append(filter,caption);toolbar.append(countLabel,label);
  if(!plan.items.length){const empty=document.createElement('p');empty.className='work-empty';empty.textContent=plan.total?'All tasks completed.':'No goals or tasks yet.';container.replaceChildren(toolbar,empty);}else container.replaceChildren(toolbar,root);
}
export function mountProjectWork({document,fetch}){
  mountArtifacts(document);
  const projects=mountProjectList(document,()=>void load());
  const delivery=mountGoalTasks({document,fetch});
  document.addEventListener('ned-open-work',({detail})=>{
    document.getElementById('goals-shortcut')?.click();
    delivery.reveal(detail.projectId+':'+detail.itemId);
  });
  const project=document.getElementById('project');
  const workers=document.getElementById('chat-workers');
  function showWorkers(items){
    if(!workers)return;
    const sessions=new Set();
    for(const item of items)if(item.status==='working'){
      for(const session of item.sessions??[])if(session.sessionId)sessions.add(session.sessionId);
    }
    const count=sessions.size;
    const text=count?count+' subagent'+(count===1?'':'s')+' running':'';
    if(workers.textContent!==text)workers.textContent=text;
    workers.hidden=!count;
  }
  let latestOutcomes=[],updates=[];
  const activity=mountActivity({changed:cards=>{updates=cards;publishOutcomes();}});
  function publishOutcomes(){
    if(!document.defaultView?.CustomEvent)return;
    // A completed goal replaces its live card and the tasks named in its summary.
    const summarized=new Set();
    for(const goal of latestOutcomes){
      summarized.add(goal.projectId+':'+goal.itemId);
      for(const task of goal.tasks??[])summarized.add(goal.projectId+':'+task.itemId);
    }
    const detail=updates.filter(item=>!summarized.has(item.projectId+':'+item.itemId))
      .concat(latestOutcomes).sort((a,b)=>Date.parse(a.time)-Date.parse(b.time)||a.sequence-b.sequence);
    document.dispatchEvent(new document.defaultView.CustomEvent('ned-goal-outcomes',{detail}));
  }
  document.addEventListener('ned-request-outcomes',publishOutcomes);
  let snapshot;let pending=false;let refreshQueued=false;
  const draw=()=>{
    if(!snapshot)return;
    delivery.update(snapshot);
  };
  const message=(text,retry=false)=>{
    delivery.message(text,retry?()=>void load():null);

  };
  async function load(){
    if(pending){refreshQueued=true;return;}
    pending=true;
    const previous=snapshot;
    if(!previous){
      message('Loading progress…');
    }
    try{
      const response=await fetch('/api/v1/projects/work');const data=await response.json();
      if(!response.ok||!Array.isArray(data.projects))throw new Error();
      const roots=new Map(data.projects.map(owner=>[owner.id,owner.outputRoot??owner.displayPath]));
      const items=data.projects.flatMap(owner=>{
        const key=id=>id===null?null:`${owner.id}:${id}`;
        return owner.items.map(item=>({...item,sourceId:item.id,id:key(item.id),parentId:key(item.parentId),
          dependsOn:item.dependsOn.map(key),projectId:owner.id,projectName:owner.name}));
      });
      const model=dashboardModel(items);
      const goalStates=new Map(model.items.filter(item=>item.type==='goal'||item.type==='subgoal')
        .map(item=>[item.id,item.status]));
      projects.update(data.projects,goalStates);
      showWorkers(items);
      const descendants=new Map();
      for(const item of items){
        if(!descendants.has(item.parentId))descendants.set(item.parentId,[]);
        descendants.get(item.parentId).push(item);
      }
      latestOutcomes=items.filter(item=>item.completion&&item.type==='goal'&&item.status==='done')
        .sort((a,b)=>b.completion.sequence-a.completion.sequence).slice(0,20).reverse()
        .map(goal=>{
          const children=(descendants.get(goal.id)??[]).filter(item=>item.status==='done');
          return {projectId:goal.projectId,itemId:goal.sourceId,projectName:goal.projectName,title:goal.title,
            ...goal.completion,outputs:goalOutputs(goal,descendants,roots.get(goal.projectId)),count:children.length,tasks:children.slice(0,3).map(item=>({itemId:item.sourceId,title:item.title}))};
        });
      // Completion belongs to the task event, not the worker run or last delivery edit.
      // A completed parent already carries its descendants' outputs.
      const byId=new Map(items.map(item=>[item.id,item]));
      const results=items.filter(item=>{
        if(item.type!=='task'||item.status!=='done'||!item.completion)return false;
        const delivery=item.delivery;
        if(!delivery?.impact?.trim()&&!delivery?.outputs?.some(file=>file.id!=='attempt-result'))return false;
        for(let parent=byId.get(item.parentId);parent;parent=byId.get(parent.parentId)){
          if(parent.type==='goal'&&parent.status==='done')return false;
        }
        return true;
      }).sort((a,b)=>b.completion.sequence-a.completion.sequence).slice(0,20);
      for(const item of results){
        latestOutcomes.push({kind:'task',status:'done',label:'Task · Done',taskResult:true,
          itemId:item.sourceId,title:item.title,projectId:item.projectId,projectName:item.projectName,
          ...item.completion,impact:item.delivery.impact?.trim(),
          outputs:goalOutputs(item,new Map(),roots.get(item.projectId))});
      }
      activity.update(data.projects,goalStates,data.activityTime);
      const next={projectId:'all-projects',items};
      if(previous&&JSON.stringify(previous)===JSON.stringify(next))return;
      snapshot=next;draw();
    }catch{
      projects.error();
      activity.message();
      showWorkers([]);
      snapshot=undefined;message('Progress could not be loaded.',true);
    }finally{
      pending=false;
      if(refreshQueued){refreshQueued=false;void load();}
    }
  }
  project.addEventListener('ned-work-refresh',load);
  document.addEventListener('ned-auth-restored',load);
  const refreshVisible=()=>{
    const visible=id=>{const pane=document.getElementById(id);return pane&&!pane.hidden&&!pane.closest('[hidden]');};
    if(!document.hidden&&(visible('projects-panel')||visible('goals-panel')||visible('left-pane')))void load();
  };
  document.addEventListener('ned-context-layout',refreshVisible);
  document.addEventListener('visibilitychange',refreshVisible);
  document.defaultView?.addEventListener?.('focus',refreshVisible);
  document.defaultView?.setInterval?.(refreshVisible,5000);
  void load();
}
