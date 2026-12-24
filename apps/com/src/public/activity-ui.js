export function claimLabel(phase){
  return ({reviewing:'Reviewing',attention:'Needs attention',awaiting_verification:'Verifying',failed:'Needs attention',unknown:'Needs review',queued:'Queued',preparing:'Starting',dispatching:'Starting',succeeded:'Verified'})[phase]||'Claimed';
}

const labels={planned:'Planned',ready:'Ready',working:'In progress',claimed:'Claimed',blocked:'Blocked',done:'Done'};
const validText=value=>typeof value==='string'&&value.trim()&&value.length<=1000;

// Admit only recent events, but let readers finish an update without a timer.
export function mountActivity({project,changed}){
  let snapshots=[],selected,admitted=new Set();
  function render(){
    if(selected!==project.value){selected=project.value;admitted.clear();}
    const owner=selected&&snapshots.find(row=>row.id===selected);
    const entries=new Map(),now=Date.now();
    if(owner&&validText(owner.name)&&Array.isArray(owner.activity)&&owner.activity.length<=64){
      const parents=new Map((owner.items??[]).map(item=>[item.id,item.parentId]));
      for(const update of owner.activity){
        const {itemId,kind,status,phase,title,time,sequence}=update??{};
        const age=now-Date.parse(time);
        if(!['goal','task'].includes(kind)||!validText(itemId)||!validText(title)||!Object.hasOwn(labels,status)||
           !Number.isSafeInteger(sequence)||sequence<1||!Number.isFinite(age)){
          entries.clear();break;
        }
        if(age<0||age>=90000&&!admitted.has(itemId)||entries.has(itemId))continue;
        const state=status==='claimed'?claimLabel(phase):labels[status];
        entries.set(itemId,{itemId,parentId:parents.get(itemId),kind,title,time,sequence,phase,projectId:selected,projectName:owner.name,
          label:(kind==='goal'?'Goal':'Task')+' · '+state});
      }
    }
    const cards=[...entries.values()].sort((a,b)=>Date.parse(a.time)-Date.parse(b.time)||a.sequence-b.sequence).slice(-20);
    admitted=new Set(cards.map(card=>card.itemId));
    changed(cards);
  }
  project.addEventListener('change',render);
  return {
    update(projects){snapshots=projects;render();},
    message(){snapshots=[];render();},
  };
}

// Only group updates between the same two chat messages.
export function groupUpdates(items){
  const goals=new Map(items.filter(item=>item.kind==='goal').map(item=>[item.itemId,{...item,children:[]}]));
  const cards=new Set();
  for(const item of items){
    const parent=item.kind==='task'&&goals.get(item.parentId);
    if(parent)parent.children.push(item);
    const card=parent||(item.kind==='goal'?goals.get(item.itemId):item);
    cards.delete(card);
    cards.add(card);
  }
  return cards;
}

export function workCard(document,item){
  const article=document.createElement('article');
  const completed=Boolean(item.tasks);
  article.className='chat-message assistant-message '+(completed?'goal-outcome':'work-update');
  article.dataset.workCard=JSON.stringify([item.projectId,item.itemId]);
  if(completed)article.dataset.goalOutcome=String(item.sequence);
  const author=document.createElement('strong');
  author.textContent='NED · '+item.projectName;
  function link(text,itemId){
    const button=document.createElement('button');
    button.dataset.itemId=itemId;button.type='button';button.className='work-link';button.textContent=text;
    button.addEventListener('click',()=>document.dispatchEvent(new CustomEvent('ned-open-work',{detail:{projectId:item.projectId,itemId}})));
    return button;
  }
  const heading=document.createElement('p');
  heading.append(link((completed?'Goal completed':item.label)+' — '+item.title,item.itemId));
  article.append(author,heading);
  const tasks=item.tasks??item.children;
  if(tasks?.length){
    const list=document.createElement('ul');
    for(const task of tasks){
      const entry=document.createElement('li');entry.append(link(completed?task.title:task.label+' — '+task.title,task.itemId));list.append(entry);
    }
    if(completed&&item.count>item.tasks.length){
      const more=document.createElement('li');more.textContent='And '+(item.count-item.tasks.length)+' more';list.append(more);
    }
    article.append(list);
  }
  const follow=document.createElement('button');
  follow.type='button';follow.className='work-follow';
  follow.textContent=item.kind==='task'?'Ask about this task':'Ask about this goal';
  const {projectId,itemId,title,projectName}=item;
  follow.addEventListener('click',()=>document.dispatchEvent(new CustomEvent('ned-reference-work',{detail:{projectId,itemId,title,projectName}})));
  article.append(follow);
  return article;
}
