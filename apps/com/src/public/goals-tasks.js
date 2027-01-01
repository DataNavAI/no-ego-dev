import {taskState,claimLabel,blockedToggle,passiveBlock,appendChoices} from './activity-ui.js';
import {hydrateOutput,openOutput} from './api-client.js';
import {compareWorkPriority} from './work-plan.js';
const inactiveExecution={unbound:'No session linked',queued:'Waiting for a worker',inactive:'Session ended',unverified:'Session status unavailable'};
const closed=item=>['done','cancelled'].includes(item.status);
const states={cancelled:'Cancelled',cancelling:'Cancelling',working:'Working',claimed:'Claimed',ready:'Ready',blocked:'Blocked',done:'Done',planned:'Planned'};
export const duration=seconds=>seconds===null||seconds===undefined?'Not recorded':seconds<60?'<1m':seconds<3600?`${Math.floor(seconds/60)}m`:`${Math.floor(seconds/3600)}h ${Math.floor(seconds%3600/60)}m`;
export function goalGroups(items){
  const byId=new Map(items.map(item=>[item.id,item]));const groups=new Map();
  for(const item of items){
    if(!['task','issue'].includes(item.type))continue;
    let parent=byId.get(item.parentId),goal=null;const seen=new Set([item.id]);
    while(parent){if(seen.has(parent.id))throw new Error('Invalid hierarchy');seen.add(parent.id);if(parent.type==='goal')goal=parent;parent=byId.get(parent.parentId);}
    const key=goal?.id||'';if(!groups.has(key))groups.set(key,{goal,tasks:[]});groups.get(key).tasks.push(item);
  }
  for(const item of items)if(item.type==='goal'&&!groups.has(item.id)&&item.status!=='done')groups.set(item.id,{goal:item,tasks:[]});
  const rank=group=>group.tasks.some(item=>item.status==='working')?0:group.tasks.some(item=>!closed(item))?1:2;
  return [...groups.values()].sort((a,b)=>rank(a)-rank(b));
}

export function mountGoalTasks({document,fetch}){
  const panel=document.getElementById('goals-panel');if(!panel)return {update(){},message(){},reveal(){}};
  let projectId='',generation=0,snapshot=null,requestedId;const expandedBlocks=new Set(),opened=new Set(),collapsed=new Set(),requests=new WeakMap();
  const node=(tag,text,className)=>{const element=document.createElement(tag);if(text!==undefined)element.textContent=text;if(className)element.className=className;return element;};
  const button=(text,action)=>{const element=node('button',text);element.type='button';element.addEventListener('click',action);return element;};
  const base=item=>`/api/v1/projects/${encodeURIComponent(item.projectId??projectId)}/tasks/${encodeURIComponent(item.sourceId??item.id)}`;
  async function request(url,current,owner){const response=await fetch(url);const data=await response.json();if(current!==generation)return null;if(!response.ok||data.projectId!==owner)throw new Error();return data;}
  async function taskDetails(item,container,offset=0,requestedFocus=null){
    const token=(requests.get(container)||0)+1;requests.set(container,token);
    const expanded=new Set([...container.querySelectorAll('[data-attempt]')].filter(element=>element.open).map(element=>element.dataset.attempt));
    const sessionGroups=new Map([...container.querySelectorAll('.task-session-group')].map(element=>[element.dataset.sessionKey,element]));
    const focusKey=container.contains(document.activeElement)?document.activeElement.dataset.deliveryFocus:requestedFocus;
    const restoreFocus=()=>{if(focusKey)[...container.querySelectorAll('[data-delivery-focus]')].find(element=>element.dataset.deliveryFocus===focusKey)?.focus();};
    const current=generation,root=base(item),owner=item.projectId??projectId;container.replaceChildren(node('p','Loading details…','delivery-muted'));
    try{
      const data=await request(`${root}?offset=${offset}`,current,owner);if(!data||requests.get(container)!==token)return;
      container.replaceChildren();
      if(data.impact||data.description)container.append(node('p',data.impact||data.description,'task-impact'));
      const outputs=node('div',undefined,'task-outputs');
      for(const output of data.outputs||[]){
        const resource=`${root}/outputs/${encodeURIComponent(output.id)}`;
        const preview=node('details');preview.append(node('summary',output.title));
        const link=node('a','Open output','delivery-output');link.href=resource;link.target='_blank';link.rel='noopener noreferrer';
        link.setAttribute('aria-label',`Open ${output.title} in a new tab`);
        link.addEventListener('click',event=>void openOutput(event,resource));
        preview.append(link);
        if(output.kind==='document'&&/^[\w-][\w.-]*\.(patch|diff)$/i.test(output.title)&&typeof output.text==='string'){
          const download=node('button','Download '+output.title,'delivery-output');
          download.type='button';
          download.addEventListener('click',()=>{
            const file=node('a');
            const url=URL.createObjectURL(new Blob([output.text],{type:'text/plain;charset=utf-8'}));
            file.href=url;file.download=output.title;file.click();
            setTimeout(()=>URL.revokeObjectURL(url),60000);
          });
          preview.append(download);
        }
        if(output.kind==='image'){const image=node('img');image.alt=output.title;image.loading='lazy';preview.append(image);hydrateOutput(image,resource);}
        else if(output.kind==='document')preview.append(node('pre',output.text||''));
        outputs.append(preview);
      }
      if(outputs.childElementCount)container.append(outputs);
      if(data.attempts?.length)container.append(node('h4','Execution'));
      for(const attempt of data.attempts||[]){
        const detail=node('details');detail.dataset.attempt=attempt.id;const summary=node('summary',`Attempt ${attempt.number} · ${attempt.state.replaceAll('_',' ')}`);summary.dataset.deliveryFocus=`attempt:${attempt.id}`;detail.append(summary);
        const body=node('div');detail.append(body);let loaded=false;
        detail.addEventListener('toggle',async()=>{
          if(!detail.open||loaded)return;loaded=true;body.textContent='Loading attempt…';
          try{
            const response=await request(`${root}/attempts/${encodeURIComponent(attempt.id)}`,current,owner);if(!response||requests.get(container)!==token)return;
            body.replaceChildren(node('pre',response.attempt.resultText||'No response recorded.'));
            if(response.attempt.resultTruncated)body.append(node('p','Response truncated.','delivery-muted'));
            if(!response.attempt.sessions.length)body.append(node('p','No session bound.','delivery-muted'));
            for(const session of response.attempt.sessions){
              const sessionKey=`${attempt.id}:${session.sessionId}`,retained=sessionGroups.get(sessionKey);
              if(retained){body.append(retained);continue;}
              const group=node('div',undefined,'task-session-group');group.dataset.sessionKey=sessionKey;
              const sessionView=node('div',undefined,'task-session');let logOffset=0;
              const read=async()=>{
                const from=logOffset;log.disabled=true;
                try{
                  const result=await request(`${root}/attempts/${encodeURIComponent(attempt.id)}/sessions/${encodeURIComponent(session.sessionId)}/messages?offset=${from}`,current,owner);if(!result)return;
                  if(from===0)sessionView.replaceChildren();
                  const entries=result.data.map(row=>{const entry=node('details');entry.append(node('summary',`${row.role} · ${row.id}`),node('pre',typeof row.content==='string'?row.content:JSON.stringify(row.content,null,2)));return entry;});
                  sessionView.prepend(...entries);
                  if(!result.data.length&&from===0)sessionView.append(node('p','No session messages.','delivery-muted'));
                  logOffset+=result.data.length;log.textContent=result.data.length===50?'Older session messages':'Session log loaded';log.disabled=result.data.length<50;
                }catch{log.textContent='Retry session log';log.disabled=false;}
              };
              const log=button(`Session log · ${session.role} ${session.workerIndex}`,read);log.dataset.deliveryFocus=`session:${sessionKey}`;group.append(log,sessionView);body.append(group);
            }
            restoreFocus();
          }catch{loaded=false;body.replaceChildren(node('p','Attempt unavailable. Close and reopen to retry.','delivery-muted'));}
        });
        container.append(detail);
        if(expanded.has(attempt.id))detail.open=true;
      }
      if(!container.childElementCount&&!item.sessions?.length)container.append(node('p','No other details yet.','delivery-muted'));
      if(offset>0)container.append(button('Newer attempts',()=>void taskDetails(item,container,Math.max(0,offset-20))));
      if(data.nextOffset!==null)container.append(button('Older attempts',()=>void taskDetails(item,container,data.nextOffset)));
      restoreFocus();
    }catch{if(current===generation&&requests.get(container)===token)container.replaceChildren(node('p','Details could not be loaded.'),button('Retry',()=>void taskDetails(item,container,offset)));}
  }
  function sessionDetails(item,card){
    if(item.status!=='working')return;
    if(!item.sessions?.length){card.append(node('p','No agent session recorded.','delivery-muted'));return;}
    const list=node('ul',undefined,'delivery-sessions');
    for(const session of item.sessions){
      const row=node('li'),link=node('a',session.sessionId);
      link.href='#chat';
      link.dataset.deliveryFocus=`session-link:${item.id}:${session.sessionId}`;
      const resource=`${base(item)}/attempts/${encodeURIComponent(session.attemptId)}/sessions/${encodeURIComponent(session.sessionId)}/messages`;
      link.addEventListener('click',event=>{
        if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
        event.preventDefault();
        document.dispatchEvent(new CustomEvent('ned-open-agent-session',{detail:{
          resource,projectId:item.projectId??projectId,sessionId:session.sessionId,agent:item.assignee||session.role,
        }}));
      });
      row.append(link);
      const started=Date.parse(session.startedAt);
      if(Number.isFinite(started)){
        const clock=node('time',new Date(started).toLocaleString());
        clock.dateTime=new Date(started).toISOString();
        const elapsed=node('span');elapsed.dataset.sessionStarted=String(started);
        row.append(node('span','Started '),clock,elapsed);
      }else row.append(node('span','Start time not recorded','delivery-muted'));
      list.append(row);
    }
    card.append(list);
  }
  function updateElapsed(){
    for(const element of panel.querySelectorAll('[data-session-started]')){
      element.textContent=` · ${duration(Math.max(0,(Date.now()-Number(element.dataset.sessionStarted))/1000))} elapsed`;
    }
  }
  document.defaultView?.setInterval(()=>{if(!panel.hidden)updateElapsed();},15000);

  const cancelling=new Set(),expandedReasons=new Set();
  function cancelControl(item,context){
    if(closed(item)||item.status==='cancelling')return;
    const actions=node('div',undefined,'task-cancel');
    const error=node('p');error.setAttribute('role','status');
    const cancel=button('Cancel task',()=>{
      const keep=button('Keep task',()=>{actions.replaceChildren(cancel);cancel.focus();});
      const confirm=button('Confirm cancellation',async()=>{
        if(cancelling.has(item.id))return;
        cancelling.add(item.id);
        confirm.disabled=keep.disabled=true;
        try{
          const response=await fetch(base(item)+'/cancel',{method:'POST',headers:{'Content-Type':'application/json','Idempotency-Key':crypto.randomUUID()},body:'{}'});
          if(response.status===409){
            actions.replaceChildren(node('p','Task changed or worker status is unknown. Ask NED to check before cancelling.'));
            document.getElementById('project').dispatchEvent(new Event('ned-work-refresh'));
            return;
          }
          if(!response.ok)throw new Error();
          actions.replaceChildren(node('span','Cancellation requested'));
          document.getElementById('project').dispatchEvent(new Event('ned-work-refresh'));
        }catch{
          error.textContent='Could not confirm cancellation. Check the task and try again.';
          confirm.disabled=keep.disabled=false;
        }finally{cancelling.delete(item.id);}
      });
      confirm.className='cancel-confirm';
      actions.replaceChildren(node('p','Stop this task? Work already done will stay.'),keep,confirm,error);
      keep.focus();
    });
    cancel.disabled=cancelling.has(item.id);
    actions.append(cancel);context.append(actions);
  }
  function draw(){
    const active=document.activeElement,focusKey=active?.dataset?.deliveryFocus;
    const completedOpen=new Set([...panel.querySelectorAll('.delivery-completed[open]')].map(element=>element.dataset.goalKey));
    const retained=new Map([...panel.querySelectorAll('.delivery-details')].map(element=>[element.dataset.taskId,element]));
    const heading=node('h2','Goals');heading.id='goals-pane-heading';heading.tabIndex=-1;
    panel.replaceChildren(heading);
    if(!snapshot?.items.length){panel.append(node('p','No goals or tasks yet.','delivery-muted'));return;}
    const groups=goalGroups(snapshot.items).filter(({goal,tasks})=>(goal&&goal.status!=='done')||tasks.some(item=>!closed(item)||item.id===requestedId));
    const targeted=snapshot.items.find(item=>item.id===requestedId);
    if(targeted&&['goal','subgoal'].includes(targeted.type)&&!groups.some(group=>group.goal?.id===requestedId))
      groups.unshift({goal:targeted,tasks:[]});
    if(!groups.length){panel.append(node('p','No unfinished goals or tasks.','delivery-muted'));return;}
    const tasks=new Map(groups.flatMap(group=>group.tasks.map(item=>[item.id,item])));
    const activeCount=[...tasks.values()].filter(item=>item.status==='working').length;
    const activity=node('p',activeCount
      ? `NED is working on ${activeCount} ${activeCount===1?'task':'tasks'}`
      : 'No tasks running','goals-current-work');
    activity.dataset.active=String(activeCount>0);
    panel.append(activity);
    const workItems=new Map(snapshot.items.map(item=>[item.id,item]));
    const owners=new Map(groups.flatMap(group=>group.tasks.map(task=>[task.id,group])));
    const blockers=new Map(),prerequisites=new Map();
    for(const item of tasks.values()){
      if(item.status!=='blocked')continue;
      const waiting=(item.dependsOn??[]).map(id=>workItems.get(id)).filter(parent=>parent&&parent.status!=='done'&&parent.id!==item.id&&parent.projectId===item.projectId);
      prerequisites.set(item.id,waiting);
      if(!passiveBlock(item))continue;
      const blocker=waiting.find(parent=>owners.get(parent.id)===owners.get(item.id)&&!closed(parent));
      if(!blocker)continue;
      let cursor=blocker.id;
      while(cursor&&cursor!==item.id)cursor=blockers.get(cursor);
      if(!cursor)blockers.set(item.id,blocker.id);
    }
    const cards=new Map(),nested=new Map();
    function place(item,card,root){
      cards.set(item.id,card);
      if(!blockers.has(item.id)){root.append(card);return;}
      const parent=blockers.get(item.id);
      if(!nested.has(parent))nested.set(parent,[]);
      nested.get(parent).push(item);
    }
    for(const group of groups){
      const section=node('section',undefined,'delivery-goal');
      const key=group.goal?.id||'';
      if(key)section.dataset.workItem=key;
      const title=group.goal?.title||'Tasks without a goal';
      const heading=node('h3');heading.tabIndex=-1;if(key)heading.dataset.deliveryFocus=`work:${key}`;
      const taskList=node('div',undefined,'delivery-goal-tasks');
      taskList.id=`goal-tasks-${encodeURIComponent(key)}`;
      if(group.tasks.some(item=>!blockers.has(item.id))){
        const toggle=button(title,()=>{
          if(collapsed.has(key))collapsed.delete(key);
          else collapsed.add(key);
          renderDisclosure();
        });
        function renderDisclosure(){
          const closed=collapsed.has(key);
          taskList.hidden=closed;
          toggle.setAttribute('aria-expanded',String(!closed));
        }
        toggle.className='delivery-goal-toggle';
        toggle.dataset.deliveryFocus=`goal:${key}`;
        toggle.setAttribute('aria-controls',taskList.id);
        heading.append(toggle);
        renderDisclosure();
      }else heading.textContent=title;
      section.append(heading);
      const finish=group.goal?.delivery?.estimatedFinish;
      const complete=group.tasks.filter(closed);
      const cancelled=complete.filter(item=>item.status==='cancelled').length;
      const remaining=group.tasks.filter(item=>!closed(item)).sort(compareWorkPriority);
      const working=remaining.filter(item=>item.status==='working').length;
      const progress=working?`${working} working · ${remaining.length} left`:`${remaining.length} left`;
      const estimate=finish ? `Est. finish ${new Date(finish).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'})}` : '';
      const meta=node('div',undefined,'goal-progress');
      const meter=node('progress');meter.max=remaining.length+complete.length-cancelled||1;
      meter.value=complete.length-cancelled;meter.setAttribute('aria-label','Tasks completed');
      if(group.goal?.projectName)meta.append(node('span',group.goal.projectName));
      if(estimate)meta.title=estimate;
      meta.append(meter,node('span',progress));section.append(meta);
      const completed=node('details',undefined,'delivery-completed');completed.dataset.goalKey=key;completed.open=completedOpen.has(key);completed.append(node('summary',[`${complete.length-cancelled} completed`,cancelled?`${cancelled} cancelled`:''].filter(text=>text&&text!=='0 completed').join(' · ')));
      for(const item of [...remaining,...complete]){
        const card=node('article',undefined,'delivery-task');card.dataset.status=item.status;card.dataset.workItem=item.id;
        const title=node('h4'),reference=button(item.title,()=>document.dispatchEvent(new CustomEvent('ned-reference-work',{detail:{projectId:item.projectId??projectId,itemId:item.sourceId??item.id,title:item.title,projectName:item.projectName}})));reference.className='delivery-task-title';reference.setAttribute('aria-label',`Reference task: ${item.title}`);title.tabIndex=-1;title.dataset.deliveryFocus=`work:${item.id}`;title.setAttribute('aria-label',item.title);title.append(reference);const status=node('span',taskState(item,states[item.status]||item.status),'delivery-status');
        card.append(title,status);
        if(item.executionState==='waiting_for_approval')
          appendChoices(document,card,{...item,projectId:item.projectId??projectId,itemId:item.sourceId??item.id},true);
        if(item.status==='blocked'){
          const guidance=node('div',undefined,'delivery-unblock');
          const waiting=prerequisites.get(item.id);
          if(item.blocker||waiting.length){
            guidance.append(node('strong',item.blocker?.requiresUserAction?'Your action needed':'To unblock'));
            if(item.blocker){
              const reason=item.blocker.reason;
              const text=node('p',reason);
              if(reason.length>100){
                const preview=reason.slice(0,97).replace(/\s+\S*$/,'')+'…';
                if(!expandedReasons.has(item.id))text.textContent=preview;
                const more=button(expandedReasons.has(item.id)?'Show less':'Show more',()=>{
                  const expand=more.getAttribute('aria-expanded')!=='true';
                  if(expand)expandedReasons.add(item.id);else expandedReasons.delete(item.id);
                  text.textContent=expand?reason:preview;
                  more.textContent=expand?'Show less':'Show more';
                  more.setAttribute('aria-expanded',String(expand));
                });
                more.setAttribute('aria-expanded',String(expandedReasons.has(item.id)));
                guidance.append(text,more);
              }else guidance.append(text);
              appendChoices(document,guidance,{...item,projectId:item.projectId??projectId,itemId:item.sourceId??item.id},true);
            }
            if(waiting.length){
              const list=node('ul');
              for(const task of waiting)list.append(node('li',task.status==='cancelled'?`Replace cancelled prerequisite “${task.title}”`:`Finish “${task.title}”`));
              guidance.append(list);
            }
          }else guidance.append(node('p','No next step has been recorded.'));
          card.append(guidance);
        }
        if(!group.goal&&item.projectName) card.append(node('p',item.projectName,'delivery-muted'));
        const delivery=item.delivery||{};
        const context=node('div',undefined,'delivery-task-context');
        const timing=[delivery.trackedSeconds!=null&&`${duration(delivery.trackedSeconds)} tracked`,delivery.remainingSeconds!=null&&`~${duration(delivery.remainingSeconds)} left`].filter(Boolean);
        if(timing.length)context.append(node('p',timing.join(' · '),'delivery-muted'));
        if(item.status==='claimed'&&item.attemptPhase?.state==='attention')context.append(node('p','Ask NED to check this attempt before continuing.','delivery-muted'));
        if(item.status==='claimed'&&claimLabel(item.attemptPhase?.state)==='Claimed'&&inactiveExecution[item.executionState])context.append(node('p',inactiveExecution[item.executionState],'delivery-muted'));
        const previous=retained.get(item.id);
        const controls=previous?.querySelector('.task-cancel');
        if(controls?.querySelector('button')&&!closed(item)&&item.status!=='cancelling')context.append(controls);
        else cancelControl(item,context);
        sessionDetails(item,context);
        const signature=JSON.stringify([delivery.revision,delivery.updatedAt,delivery.executionRevision]);
        if(previous){
          previous.children[1].replaceWith(context);
          if(previous.dataset.signature!==signature){previous.dataset.signature=signature;if(previous.open)void taskDetails(item,previous.lastElementChild,0,focusKey);else previous.lastElementChild.replaceChildren();}
          card.append(previous);place(item,card,closed(item)?completed:taskList);continue;
        }
        const detail=node('details',undefined,'delivery-details');detail.dataset.taskId=item.id;detail.dataset.signature=signature;
        const summary=node('summary');summary.setAttribute('aria-label','Details');summary.title='Details';summary.dataset.deliveryFocus=item.id;
        const body=node('div');detail.append(summary,context,body);
        detail.addEventListener('toggle',()=>{if(detail.open){opened.add(item.id);if(!body.childElementCount)void taskDetails(item,body);}else opened.delete(item.id);});
        if(opened.has(item.id))detail.open=true;
        card.append(detail);place(item,card,closed(item)?completed:taskList);
      }
      const waiting=remaining.filter(passiveBlock);
      if(waiting.length){
        const toggle=blockedToggle(document,key,expandedBlocks,waiting.map(task=>cards.get(task.id)),
          remaining.some(task=>task.status==='blocked'&&task.blocker?.requiresUserAction));
        toggle.dataset.deliveryFocus='blocked:'+key;
        // Dependencies can be nested inside a visible card. Keep their control above that tree.
        if(waiting.some(task=>blockers.has(task.id)))taskList.prepend(toggle);
        else taskList.append(toggle,...waiting.map(task=>cards.get(task.id)));
      }
      if(complete.length)taskList.append(completed);
      if(taskList.childElementCount)section.append(taskList);
      panel.append(section);
    }
    for(const [id,children] of nested){
      const branch=node('div',undefined,'delivery-blocked');
      branch.append(...children.sort(compareWorkPriority).map(item=>cards.get(item.id)));
      cards.get(id).append(branch);
    }
    updateElapsed();
    if(focusKey)[...panel.querySelectorAll('[data-delivery-focus]')].find(element=>element.dataset.deliveryFocus===focusKey)?.focus();
  }
  return {
    reveal(id){
      if(!snapshot?.items.some(item=>item.id===id))return;
      requestedId=id;
      const find=()=>[...panel.querySelectorAll('[data-work-item]')].find(element=>element.dataset.workItem===id);
      if(!find())draw();
      const target=find();
      if(!target)return;
      const group=target.closest('.delivery-goal');
      const list=group.querySelector('.delivery-goal-tasks');
      if(list?.hidden)group.querySelector('.delivery-goal-toggle')?.click();
      if(target.hidden)list.querySelector('.blocked-toggle')?.click();
      const completed=target.closest('.delivery-completed');
      if(completed)completed.open=true;
      const title=target.querySelector(':scope > h3, :scope > h4');
      title?.focus({preventScroll:true});
      title?.scrollIntoView({block:'nearest'});
    },
    update(data){const changed=projectId!==data.projectId;projectId=data.projectId;snapshot=data;if(changed){generation++;expandedBlocks.clear();opened.clear();collapsed.clear();requestedId=undefined;panel.replaceChildren();}draw();},
    message(text,retry){generation++;snapshot=null;opened.clear();panel.replaceChildren(node('p',text,'delivery-muted'));if(retry)panel.append(button('Retry',retry));},
  };
}
