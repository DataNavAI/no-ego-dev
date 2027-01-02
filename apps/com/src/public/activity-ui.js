import {appendOutputs} from './goal-artifacts.js';
export function claimLabel(phase){
  return ({reviewing:'Reviewing',attention:'Needs attention',awaiting_verification:'Verifying',failed:'Needs attention',unknown:'Needs review',queued:'Queued',preparing:'Starting',dispatching:'Starting',succeeded:'Verified'})[phase]||'Claimed';
}

export function taskState(item,fallback){
  if(item?.status==='working'&&item.executionState==='waiting_for_approval')return 'Waiting for approval';
  if(item?.status==='claimed'){
    const phase=item.attemptPhase;
    if(phase?.state==='cancelled' && Date.parse(item.delivery?.updatedAt)>Date.parse(phase.time))return 'Result ready for review';
    return claimLabel(phase?.state);
  }
  return fallback;
}

const labels={cancelled:'Cancelled',cancelling:'Cancelling',planned:'Planned',ready:'Ready',working:'In progress',claimed:'Claimed',blocked:'Blocked',done:'Done'};
const validText=value=>typeof value==='string'&&value.trim()&&value.length<=1000;

const workKey=(projectId,itemId)=>JSON.stringify([projectId,itemId]);

// Chat follows the whole workspace. Preview focus must not filter active work.
export function mountActivity({changed}){
  let admitted=new Set(),lastSnapshot=Infinity;
  function update(projects,goalStates=new Map(),activityTime){
    const now=Number.isFinite(activityTime)?activityTime:Date.now(),all=[];
    for(const owner of projects){
      if(!validText(owner.id)||!validText(owner.name)||!Array.isArray(owner.activity)||owner.activity.length>64)continue;
      const entries=new Map();
      const items=new Map((owner.items??[]).map(item=>[item.id,item]));
      function goalLabel(id,status){
        const derived=goalStates.get(owner.id+':'+id);
        // All children finishing does not by itself close the goal.
        return labels[derived&&derived!=='done'?derived:status];
      }
      for(const event of owner.activity){
        const {itemId,kind,time,sequence}=event??{};
        // Events place the card in the conversation. The current work snapshot owns its content.
        const current=items.get(itemId);
        const status=current?.status??event?.status,title=current?.title??event?.title;
        const phase=current?current.attemptPhase?.state:event?.phase;
        const timestamp=Date.parse(time);
        if(!['goal','task'].includes(kind)||!validText(itemId)||!validText(title)||!Object.hasOwn(labels,status)||
           !Number.isSafeInteger(sequence)||sequence<1||!Number.isFinite(timestamp)){
          entries.clear();break;
        }
        if(timestamp>now||entries.has(itemId))continue;
        if(now-timestamp>=90000&&timestamp<lastSnapshot&&status!=='working'&&!admitted.has(workKey(owner.id,itemId)))continue;
        const state=kind==='goal'?goalLabel(itemId,status):taskState(current,status==='claimed'?claimLabel(phase):labels[status]);
        entries.set(itemId,{itemId,status,blocker:current?.blocker,requiresUserAction:current?.blocker?.requiresUserAction,parentId:items.get(itemId)?.parentId,kind,title,time,sequence,phase,projectId:owner.id,projectName:owner.name,
          waitingApproval:state==='Waiting for approval',label:(kind==='goal'?'Goal':'Task')+' · '+state});
      }
      // A child can be the only recent event for a goal. Carry its clock
      // and reset boundary into the heading, without replaying old siblings.
      for(const child of [...entries.values()]){
        const parent=items.get(child.parentId);
        if(!parent||!['goal','subgoal'].includes(parent.type)||parent.status==='done')continue;
        const prior=entries.get(parent.id);
        if(prior&&Date.parse(prior.time)>=Date.parse(child.time))continue;
        entries.set(parent.id,{itemId:parent.id,parentId:parent.parentId,kind:'goal',title:parent.title,
          time:child.time,sequence:child.sequence,phase:child.phase,projectId:owner.id,projectName:owner.name,
          label:'Goal · '+goalLabel(parent.id,parent.status)});
      }
      all.push(...entries.values());
    }
    lastSnapshot=now;
    const cards=all.sort((a,b)=>Date.parse(a.time)-Date.parse(b.time)||a.sequence-b.sequence).slice(-20);
    admitted=new Set(cards.map(card=>workKey(card.projectId,card.itemId)));
    changed(cards);
  }
  return {update,message(){changed([]);}};
}

// Only group updates between the same two chat messages.
export function groupUpdates(items){
  const goals=new Map(items.filter(item=>item.kind==='goal').map(item=>[workKey(item.projectId,item.itemId),{...item,children:[]}]));
  const cards=new Set();
  for(const item of items){
    const parent=item.kind==='task'&&goals.get(workKey(item.projectId,item.parentId));
    if(parent)parent.children.push(item);
    const card=parent||(item.kind==='goal'?goals.get(workKey(item.projectId,item.itemId)):item);
    cards.delete(card);
    cards.add(card);
  }
  return cards;
}

export const passiveBlock=item=>item.status==='blocked'&&!item.requiresUserAction&&!item.blocker?.requiresUserAction;

export function blockedToggle(document,key,expanded,targets,other){
  const toggle=document.createElement('button');
  toggle.type='button';
  toggle.className='blocked-toggle';
  toggle.textContent=targets.length+(other?' other':'')+' blocked '+(targets.length===1?'task':'tasks');
  function show(open){
    toggle.setAttribute('aria-expanded',String(open));
    for(const target of targets)target.hidden=!open;
  }
  toggle.addEventListener('click',()=>{
    if(expanded.has(key))expanded.delete(key);else expanded.add(key);
    show(expanded.has(key));
  });
  show(expanded.has(key));
  return toggle;
}

export function appendChoices(document,parent,work,fromGoals=false){
  const approval=work.waitingApproval||work.executionState==='waiting_for_approval';
  if(!approval&&(work.status!=='blocked'||!work.blocker?.requiresUserAction))return;
  const group=document.createElement('span');
  group.className='task-choices';
  group.setAttribute('role','group');
  group.setAttribute('aria-label','Reply about '+work.title);
  if(!fromGoals&&!approval){
    const question=document.createElement('span');
    question.textContent=work.blocker.reason.length>200?work.blocker.reason.slice(0,199)+'…':work.blocker.reason;
    group.append(question);
  }
  for(const choice of approval?['Explain this approval','Find a safe alternative']:work.blocker.choices??['What do you recommend?','Keep this on hold']){
    const button=document.createElement('button');
    button.type='button';
    button.textContent=choice;
    button.addEventListener('click',()=>{
      const {projectId,itemId,title,projectName}=work;
      document.dispatchEvent(new CustomEvent('ned-reference-work',{detail:{projectId,itemId,title,projectName,reply:true,choice}}));
    });
    group.append(button);
  }
  parent.append(group);
}

export function workCard(document,item,expanded){
  const article=document.createElement('article');
  const completed=Boolean(item.tasks);
  article.className='chat-message assistant-message '+(completed?'goal-outcome':item.taskResult?'task-outcome':'work-update');
  article.dataset.workCard=JSON.stringify([item.projectId,item.itemId]);
  if(completed)article.dataset.goalOutcome=String(item.sequence);
  const author=document.createElement('strong');
  author.textContent='NED · '+item.projectName;
  function link(work,isTask){
    const {itemId,title}=work;
    const button=document.createElement('button');
    button.dataset.itemId=itemId;button.type='button';
    button.className=isTask?'work-link task-card':'work-link goal-link';
    if(isTask)button.dataset.status=completed?'done':work.status;
    const status=document.createElement('span');
    status.className='work-status';
    status.textContent=completed?(isTask?'Task · Done':'Goal completed'):
      work.status==='blocked'&&work.requiresUserAction?'Needs your input':work.label;
    const name=document.createElement('span');
    name.className='work-card-title';name.textContent=title;
    button.append(status,' ',name);
    button.addEventListener('click',()=>document.dispatchEvent(new CustomEvent('ned-open-work',{detail:{projectId:item.projectId,itemId}})));
    return button;
  }
  const heading=document.createElement('p');
  heading.append(link(item,item.kind==='task'));
  if(item.kind==='task')appendChoices(document,heading,item);
  article.append(author);
  const waiting=[];
  if(item.kind==='task'&&passiveBlock(item))waiting.push(heading);
  else article.append(heading);
  const tasks=item.tasks??item.children;
  if(tasks?.length){
    const list=document.createElement('ul');
    for(const task of tasks){
      const entry=document.createElement('li');entry.append(link(task,true));
      if(!completed)appendChoices(document,entry,task);
      if(passiveBlock(task))waiting.push(entry);
      else list.append(entry);
    }
    if(completed&&item.count>item.tasks.length){
      const more=document.createElement('li');more.textContent='And '+(item.count-item.tasks.length)+' more';list.append(more);
    }
    if(list.childElementCount)article.append(list);
  }
  if(waiting.length){
    const toggle=blockedToggle(document,article.dataset.workCard,expanded,waiting,
      tasks?.some(task=>task.status==='blocked'&&task.requiresUserAction));
    article.append(toggle);
    if(tasks){
      const list=document.createElement('ul');
      list.append(...waiting);
      article.append(list);
    }else article.append(heading);
  }
  if(item.taskResult&&item.impact){
    const result=document.createElement('p');
    result.textContent=item.impact;
    article.append(result);
  }
  appendOutputs(document,article,item.outputs);
  const follow=document.createElement('button');
  follow.type='button';follow.className='work-follow chat-reply';
  follow.setAttribute('aria-label','Reply');follow.title='Reply';
  const {projectId,itemId,title,projectName}=item;
  follow.addEventListener('click',()=>document.dispatchEvent(new CustomEvent('ned-reference-work',{detail:{projectId,itemId,title,projectName,reply:true}})));
  article.append(follow);
  return article;
}
