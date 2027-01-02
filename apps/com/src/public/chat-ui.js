import {linkOutputs} from './goal-artifacts.js';
import {groupUpdates,workCard} from './activity-ui.js';
import {renderReaction} from './message-reaction.js';
import {apiClient,apiFetch as fetch} from './api-client.js';
import {mountModelSetup} from './model-setup.js';
import {mountTaskReferences} from './task-references.js';
import {validateMessagePage} from './history.js';
import {renderMessageContent,messageParts} from './message-content.js';
import {mountComposerMedia} from './composer-media.js';
import {consumeTurnStream} from './turn-stream.js';
import {recordChatDiagnostic,recordRequestDiagnostic} from './debug-pane.js';
import {classifyFailureBody,readFailureBody} from './request-diagnostic.js';
const assistantName = 'NED';
const invalidContextCodes=new Set(['invalid_attachment','invalid_reference']);
const chatConflictCodes=new Set(['steer_unavailable','turn_pending','chat_busy','chat_session_changed','chat_reset_pending']);
const validSession=session=>session&&/^(?:nedcom-main|nedcom-main-[a-f0-9-]{36})$/.test(session.id)&&session.title===(session.id==='nedcom-main'?'NED Chat':`NED Chat · ${session.id.slice('nedcom-main-'.length)}`)&&session.source==='api_server';

export function mergePage(current, page, direction, newerCount = page.length) {
  validateMessagePage(page);
  const changed=()=>Object.assign(new Error('History changed.'),{code:'history_changed'});
  const retained=new Set(current.map(row=>String(row.id)));
  if(direction==='older' && page.some(row=>retained.has(String(row.id))))throw changed();
  if(direction!=='older'){
    if(!Number.isInteger(newerCount)||newerCount<0||newerCount>page.length)throw changed();
    const overlap=page.length-newerCount;
    if(overlap>current.length || overlap && page.slice(0,overlap).some((row,index)=>String(row.id)!==String(current[current.length-overlap+index].id)))throw changed();
    if(page.slice(overlap).some(row=>retained.has(String(row.id))))throw changed();
  }
  return direction === 'older' ? [...page,...current].slice(0,200) : [...current,...page.slice(page.length-newerCount)].slice(-200);
}

export function mountChat(libraries) {
  const element = id => document.getElementById(id);
  const transcript = element('transcript');
  const status = element('chat-status');
  const resetChat = element('debug-reset-chat');
  const viewingAgent=()=>element('agent-session')?.hidden===false;
  const providerRequests = element('chat-provider-requests');
  const messageNodes = () => Array.from(transcript.children).filter(node=>node!==providerRequests&&!node.dataset.workCard);
  // Keep an existing action before a subsequent turn, so the reply remains the live tail.
  let providerAfter;
  function providerIndex(nodes){
    return providerAfter===undefined?nodes.length:nodes.findIndex(node=>node.dataset.messageId===providerAfter)+1;
  }
  function keepProviderBeforeReply(messages){
    if(providerRequests&&providerAfter===undefined)providerAfter=messages.at(-1)?.dataset.messageId??null;
  }
  function replaceMessages(nodes){
    if(providerRequests)nodes.splice(providerIndex(nodes),0,providerRequests);
    transcript.replaceChildren(...nodes);
    insertOutcomes();
  }
  const expandedBlocks=new Set();
  let outcomes=[],goalBoundary=Infinity,phaseBoundary=Infinity;
  // The server clock can differ from the browser. Only events already present
  // when the user sent this turn belong above its optimistic message.
  let beforeSend=new Set();
  const eventKey=item=>JSON.stringify([item.projectId,item.itemId,item.sequence,item.time,item.phase]);
  function insertOutcomes(){
    if(!sessionId)return;
    if(!outcomes.length){
      if(transcript.querySelector?.('.artifact-reference'))linkOutputs(document,transcript,[]);
      return;
    }
    const messages=messageNodes();
    const earliest=older?(rows.find(row=>row.timestamp)?.timestamp??0)*1000:0;
    const latestLoaded=offset?(rows.findLast(row=>row.timestamp)?.timestamp??0)*1000:Infinity;
    const files=[];
    const groups=new Map();
    for(const item of outcomes){
      const time=Date.parse(item.time);
      const boundary=item.phase?phaseBoundary:goalBoundary;
      if(item.sequence<=boundary||!Number.isFinite(time)||time<earliest||time>latestLoaded)continue;
      if(item.outputs)files.push(...item.outputs);
      const next=messages.find(node=>node===pendingUser?beforeSend.has(eventKey(item)):node===liveArticle||Number(node.dataset.time)>time);
      if(!groups.has(next))groups.set(next,[]);
      groups.get(next).push(item);
    }
    linkOutputs(document,transcript,files);
    for(const [next,items] of groups){
      for(const item of groupUpdates(items))transcript.insertBefore(workCard(document,item,expandedBlocks),next??null);
    }
  }
  const activityLabels={
    reconnecting:'Reconnecting to the reply…',working:'NED is working…',thinking:'NED is thinking…',
    searching:'NED is searching the web…',browsing:'NED is browsing the web…',
    searching_files:'NED is searching files…',reading:'NED is reading files…',updating_files:'NED is updating files…',
    running:'NED is running a command…',writing:'NED is writing a reply…',
  };
  function showActivity(activity){
    if(!activeTurn)return;
    if(activity)activeTurn.activity=activity;
    const label=activeTurn.stopRequested?'Stopping response…':activityLabels[activeTurn.activity];
    if(!label)return;
    const following=followingLatest();
    ensureLiveArticle();
    if(progress.textContent!==label)progress.textContent=label;
    if(following)bottom();
  }
  const empty = element('chat-empty');
  document.addEventListener('ned-goal-outcomes',event=>{
    if(JSON.stringify(outcomes)===JSON.stringify(event.detail))return;
    outcomes=event.detail;
    if(!historyReady||!sessionId)return;
    const follow=followingLatest();
    const focused=document.activeElement?.closest?.('[data-work-card]');
    const action=document.activeElement?.dataset?.itemId;
    const toggling=document.activeElement?.classList?.contains('blocked-toggle');
    const top=transcript.getBoundingClientRect().top;
    const anchor=!follow&&messageNodes().find(node=>node.getBoundingClientRect().bottom>top);
    const before=anchor&&anchor.getBoundingClientRect().top;
    for(const node of transcript.querySelectorAll('[data-work-card]'))node.remove();
    insertOutcomes();
    if(focused){
      const card=[...transcript.querySelectorAll('[data-work-card]')].find(node=>node.dataset.workCard===focused.dataset.workCard);
      const target=toggling?card?.querySelector('.blocked-toggle'):
        card&&[...card.querySelectorAll('button:not(.blocked-toggle)')].find(button=>button.dataset.itemId===action);
      (target??transcript).focus({preventScroll:true});
    }
    if(follow)bottom();
    else if(anchor){
      transcript.scrollTop+=anchor.getBoundingClientRect().top-before;
      observedTop=transcript.scrollTop;
    }
    render();
  });
  const draft = element('chat-message');
  let busy = false;
  let reconnectNeeded=false,authLost=false,reconnectQueued=false,authReconnecting=false;
  let returning=Boolean(document.wasDiscarded),wasHidden=document.hidden;
  const resumeDelays=[250,750,1500,3000,5000];
  let uncertain = false;
  let sessionId = '';
  let rows = [];
  let offset = 0;
  let older = false;
  let refreshNeeded = false;
  let historyHead = null;
  let historyRevision = 0;
  let historyReady = false;
  let loadingOlder=false,olderFailed=false,olderNotice='',activeTurn=null,pendingUser=null,lastStopped=false;
  let steering=false,delivering=false;
  const queued=[];
  const providerContinuations = new Map();
  const resumedProviderRequests = new Set();
  const queueLimit=5;
  let queuePaused=false,accessEpoch=0;
  const queueFull=()=>queued.length+Number(Boolean(activeTurn?.fromQueue&&!activeTurn.id))>=queueLimit;
  let renderedQueue=[];
  // Only waiting entries belong to the tab. Never persist an in-flight admission.
  const queueKey='ned.pending-chat.v1';
  let queueSaved=true;
  function saveQueue(){
    try{
      const storage=document.defaultView.sessionStorage;
      storage.removeItem(queueKey);
      if(queued.length){
        const entries=queued.map(({input,taskRefs,files,invalidFiles})=>({
          input,taskRefs,files:files.map(({id,name})=>({id,name})),invalidFiles:!!invalidFiles
        }));
        storage.setItem(queueKey,JSON.stringify({instance:apiClient.instanceId,session:sessionId,entries}));
      }
      queueSaved=true;
    }catch{queueSaved=false;}
  }
  function restoreQueue(){
    try{
      const view=document.defaultView;
      const storage=view.sessionStorage;
      const raw=storage.getItem(queueKey);
      if(!raw)return;
      storage.removeItem(queueKey);
      // A new tab may inherit a copy of the opener's session storage.
      if(!document.wasDiscarded&&view.performance.getEntriesByType('navigation')[0]?.type!=='reload')return;
      const {instance,session,entries}=JSON.parse(raw);
      if(!instance||instance!==apiClient.instanceId||session!==sessionId||
        !Array.isArray(entries)||!entries.length||entries.length>queueLimit)return;
      const valid=({input,files,taskRefs})=>typeof input==='string'&&input.length<=8000&&
        Array.isArray(files)&&files.length<=4&&files.every(f=>typeof f.id==='string'&&typeof f.name==='string')&&
        Array.isArray(taskRefs)&&taskRefs.length<=9&&taskRefs.every(ref=>typeof ref.quote==='string'||
          (typeof ref.projectId==='string'&&typeof ref.itemId==='string'));
      if(!entries.every(valid))return;
      for(const {input,files,taskRefs,invalidFiles} of entries){
        queued.push({input,files,taskRefs,invalidFiles,session,accessEpoch,fromComposer:true});
      }
      queuePaused=true;
      saveQueue();
    }catch{/* Missing or malformed tab storage must not block Chat. */}
  }
  let liveArticle,liveContent,progress;
  function fitDraft() {
    if(draft.clientWidth===0)return;
    draft.style.height='0px';
    draft.style.height=`${Math.max(34,draft.scrollHeight)}px`;
  }
  if(typeof ResizeObserver!=='undefined'){
    let width=0;
    new ResizeObserver(entries=>{
      const nextWidth=entries[0]?.contentRect.width;
      if(nextWidth!==undefined&&nextWidth!==width){width=nextWidth;if(nextWidth>0)fitDraft();}
    }).observe(draft);
  }
  if(typeof globalThis.addEventListener==='function')globalThis.addEventListener('resize',fitDraft);
  const media=mountComposerMedia({document,draft,getSession:()=>sessionId,changed:()=>{fitDraft();render();},request:fetch});
  const references=mountTaskReferences({document,draft,changed:()=>{fitDraft();render();}});
  const modelSetup=mountModelSetup({document,request:fetch,changed(){
    render();
    if (providerContinuations.size) queueMicrotask(startNext);
  }});
  const controls = ['older','newer','chat-send','chat-retry'];
  const atBottom = () => transcript.scrollHeight-transcript.clientHeight-transcript.scrollTop <= 4;
  let followLatest=true, observedTop=transcript.scrollTop;
  function followingLatest(){
    // A hidden mobile transcript reports zero scroll geometry. Keep the reader’s last intent.
    if(!transcript.clientHeight)return followLatest;
    // A layout change can move the tail without moving the reader's scroll position.
    if(transcript.scrollTop!==observedTop){
      observedTop=transcript.scrollTop;
      followLatest=atBottom();
    }
    return followLatest;
  }
  function bottom(){
    followLatest=true;
    if(!transcript.clientHeight)return;
    transcript.scrollTo({top:transcript.scrollHeight,behavior:'instant'});
    observedTop=transcript.scrollTop;
  }
  function renderLatest(){
    const latest=element('latest');
    const away=!followingLatest();
    latest.hidden=!historyReady||!sessionId||(!away&&(activeTurn||!refreshNeeded&&offset===0));
    latest.disabled=busy&&!activeTurn;
  }
  if(typeof ResizeObserver!=='undefined'){
    new ResizeObserver(()=>{
      if(historyReady&&followingLatest())bottom();
    }).observe(transcript);
  }
  function chatAvailable(){
    return !loadingOlder&&!uncertain&&!authLost&&!authReconnecting&&modelSetup.ready()&&Boolean(sessionId)&&historyReady;
  }
  const composerAvailable=()=>chatAvailable()&&!media.pending()&&!media.blocked?.();
  const ownsTurn=turn=>Boolean(turn)&&turn===activeTurn&&!authLost&&!authReconnecting&&turn.accessEpoch===accessEpoch&&turn.session===sessionId;
  const tooLong=()=>draft.value.length+references.prefix().length>8000;
  function renderSend(){
    libraries?.idleActivity?.changed({hasDraft:Boolean(draft.value.trim()||media.ready()||media.pending()||references.ready()||queued.length)});
    const send=element('chat-send'),sending=Boolean(activeTurn);
    const hasContent=draft.value.trim()||media.ready()||references.hasWork();
    send.disabled=delivering||(sending ? activeTurn.confirmed||activeTurn.stopRequested||!ownsTurn(activeTurn) : busy||queued.length>0||!composerAvailable()||!hasContent||tooLong());
    const blocked=element('chat-send-status');
    const reason=tooLong()?'Shorten your message or cancel the reply to stay within 8,000 characters.':!(busy&&returning)&&!sending&&hasContent&&send.disabled&&(
      authLost?'Reconnect to NED to send.':
      authReconnecting?'Reconnecting chat…':
      uncertain?'Reload chat to check the last message before sending again.':
      !historyReady||busy?'Loading chat…':
      !modelSetup.ready()?'Connect a model to send.':
      loadingOlder?'Loading earlier messages…':
      media.blocked?.()?'Remove flagged files and attach fresh copies before sending.':
      media.pending()?'Preparing attachments…':
      queued.length?(queuePaused?'Resume or clear the message queue to send.':'Sending queued messages…'):''
    );
    if(blocked&&blocked.textContent!==(reason||''))blocked.textContent=reason||'';
    send.dataset.state=sending?(activeTurn.stopRequested?'stopping':'stop'):'send';
    send.setAttribute('aria-label',sending?(activeTurn.stopRequested?'Stopping response':'Stop response'):'Send message');
    const queueSend=element('chat-queue-send');
    if(queueSend){
      queueSend.hidden=!sending||!hasContent;
      const label=steering?'Send now':'Queue message';
      queueSend.setAttribute('aria-label',label);queueSend.title=label;
      queueSend.disabled=!composerAvailable()||tooLong()||(steering?delivering||!activeTurn?.id||activeTurn.stopRequested||activeTurn.confirmed:queueFull());
    }
  }
  function renderQueue(){
    const panel=element('chat-queue');
    if(!panel)return;
    panel.hidden=queued.length===0;
    const message=element('chat-queue-status');
    const label=!queueSaved?'Keep this tab open. Refreshing will lose waiting messages.':queuePaused?'Queue paused':queueFull()?'Message queue is full':queued.length===1?'1 message queued':`${queued.length} messages queued`;
    if(message.textContent!==label)message.textContent=label;
    const queueList=element('chat-queue-list');
    if(renderedQueue.length!==queued.length||queued.some((entry,index)=>entry!==renderedQueue[index])){
      const focusedIndex=Array.from(queueList.children).findIndex(row=>row.contains(document.activeElement));
      const focusedEntry=renderedQueue[focusedIndex];
      renderedQueue=[...queued];
      queueList.replaceChildren(...queued.map((entry,index)=>{
        const row=document.createElement('li'),preview=document.createElement('span'),remove=document.createElement('button');
        const filenames=entry.files.map(file=>file.name).join(', ');
        preview.textContent=entry.invalidFiles
          ? [entry.input.trim(),'Remove this message and reattach '+filenames].filter(Boolean).join(' · ')
          : entry.input.trim()||filenames||entry.taskRefs.map(ref=>ref.title).join(', ');
        remove.type='button';remove.textContent='Remove';remove.setAttribute('aria-label',`Remove queued message ${index+1}`);
        remove.addEventListener('click',()=>{
          const position=queued.indexOf(entry);
          if(position<0)return;
          queued.splice(position,1);saveQueue();
          if(!queued.length)queuePaused=false;
          render();
          (queueList.querySelectorAll('button')[position]??queueList.querySelector('button')??draft).focus({preventScroll:true});
        });
        row.append(preview,remove);
        return row;
      }));
      const nextFocus=queued.indexOf(focusedEntry);
      if(nextFocus>=0)queueList.children[nextFocus].querySelector('button').focus({preventScroll:true});
    }
    const resume=element('chat-resume-queue');
    resume.hidden=!queuePaused;
    resume.disabled=busy||!chatAvailable()||Boolean(queued[0]?.invalidFiles);
  }
  globalThis.addEventListener?.('pageshow',()=>{fitDraft();renderSend();});
  empty?.addEventListener('click',event=>{
    const prompt=event.target.closest('button[data-starter]')?.dataset.starter;
    if(!prompt||draft.disabled||draft.value.trim())return;
    draft.value=prompt;
    draft.dispatchEvent(new Event('input',{bubbles:true}));
    draft.focus();
  });
  draft.addEventListener('input',()=>{fitDraft();renderSend();});
  function render() {
    for (const id of controls) if(element(id))element(id).disabled = busy;
    const sending=Boolean(activeTurn);
    if(resetChat)resetChat.disabled=viewingAgent()||busy||queued.length>0||loadingOlder||media.pending()||!historyReady||!sessionId;
    if(empty)empty.hidden=!sessionId||!historyReady||!modelSetup.ready()||busy||messageNodes().length>0||transcript.querySelector?.("[data-work-card]")!=null||providerRequests?.hidden===false;
    renderSend();
    renderQueue();
    media.render(delivering||busy&&!sending||uncertain||authLost||!sessionId||!historyReady);
    references.render(delivering||busy&&!sending||uncertain||authLost||!sessionId||!historyReady);
    element('older').hidden = true;
    element('newer').hidden = true;
    renderLatest();
    draft.disabled = !sessionId || !historyReady || busy&&!sending;
  }
  function clearTransientReferences(){
    liveArticle=undefined;liveContent=undefined;progress=undefined;pendingUser=null;
  }
  function markIncomplete(){
    if(!liveArticle||liveArticle.dataset.state==='completed')return;
    liveArticle.dataset.state='incomplete';
    progress.hidden=true;
    liveArticle.hidden=liveContent.hidden;
  }
  function draw(preserveReply = false) {
    if(!preserveReply)clearTransientReferences();
    const visible = [];
    const cards = [];
    for (const row of rows) {
      const parts = messageParts(row);
      if (!parts.length) continue;
      if (parts[0].kind === 'provider-auth') {cards.push(row); continue;}
      if (row.role === 'user') visible.push(...cards.splice(0));
      visible.push(row);
      if (row.role === 'assistant') visible.push(...cards.splice(0));
    }
    visible.push(...cards);
    const articles=visible.map(row => {
      const article = document.createElement('article');
      article.className = `chat-message ${row.role === 'user' ? 'user-message' : 'assistant-message'}`;
      article.dataset.messageId=String(row.id);
      if(Number.isFinite(row.timestamp))article.dataset.time=String(row.timestamp*1000);
      const author = document.createElement('strong'); author.textContent = row.role === 'user' ? 'You' : assistantName;
      const content = renderMessageContent(row,document,libraries,references.quote);
      article.append(author,content);
      if(row.role==='assistant'&&row.reaction_target){
        const actions=content.querySelector('.message-actions');
        const reaction=renderReaction(row,document,fetch,sessionId);
        if(actions)actions.prepend(reaction);else article.append(reaction);
      }
      return article;
    });
    if(preserveReply&&activeTurn?.followUps){
      // The gateway may not have persisted the active user rows yet.
      let last=visible.findLastIndex(row=>row.role==='assistant');
      for(const text of activeTurn.followUps){
        const saved=visible.findIndex((row,i)=>i>last&&row.role==='user'&&row.content===text);
        if(saved<0)articles.push(followUpBubble(text));
        else last=saved;
      }
    }
    if(preserveReply&&liveArticle){
      if(articles.length>=200)articles.shift();
      articles.push(liveArticle);
    }
    replaceMessages(articles);
  }
  function showPending(input){
    const following=followingLatest(),top=transcript.scrollTop;
    const children=messageNodes();
    keepProviderBeforeReply(children);
    const viewport=transcript.getBoundingClientRect().top;
    const anchor=children.find(child=>{const rect=child.getBoundingClientRect();return (rect.bottom ?? rect.top+100)>viewport;});
    const anchorTop=anchor?.getBoundingClientRect().top;
    pendingUser=document.createElement('article');pendingUser.className='chat-message user-message';pendingUser.dataset.state='pending';
    beforeSend=new Set(outcomes.map(eventKey));
    const author=document.createElement('strong');author.textContent='You';
    const text=input||[media.ready()?'Attachment':'',references.ready()?'Task reference':''].filter(Boolean).join(' · ');
    pendingUser.append(author,renderMessageContent({role:'user',content:text},document,libraries));
    if(children.length>=200)children.splice(anchor===children.at(-1)?0:199,1);
    replaceMessages([...children,pendingUser]);
    if(following)bottom();else{transcript.scrollTop=top+(anchorTop===undefined?0:anchor.getBoundingClientRect().top-anchorTop);observedTop=transcript.scrollTop;}
  }
  function ensureLiveArticle(){
    if(liveArticle)return;
    const following=followingLatest(),top=transcript.scrollTop;
    liveArticle=document.createElement('article');liveArticle.className='chat-message assistant-message';
    liveArticle.dataset.state='waiting';
    const author=document.createElement('strong');author.textContent=assistantName;
    progress=document.createElement('p');progress.className='reply-progress';progress.setAttribute('role','status');
    liveContent=document.createElement('p');liveContent.className='message-content';liveContent.hidden=true;
    liveContent.setAttribute('aria-label','Assistant message');
    liveArticle.append(author,liveContent,progress);
    const children=messageNodes();
    const viewport=transcript.getBoundingClientRect().top;
    const anchor=children.find(child=>{const rect=child.getBoundingClientRect();return (rect.bottom ?? rect.top+100)>viewport;});
    const anchorTop=anchor?.getBoundingClientRect().top;
    if(children.length>=200){const remove=children.findLastIndex(child=>child!==anchor&&child!==pendingUser);children.splice(remove,1);}
    replaceMessages([...children,liveArticle]);
    if(!following&&anchorTop!==undefined){transcript.scrollTop=top+anchor.getBoundingClientRect().top-anchorTop;observedTop=transcript.scrollTop;}
  }
  function showStream(text){
    if(!text)return;
    const following=followingLatest();
    ensureLiveArticle();
    liveArticle.dataset.state='streaming';
    liveContent.hidden=false;
    liveContent.textContent=text;
    if(following)bottom();
  }
  async function api(path, body) {
    const phase=path==='/fixed'?'fixed_session':path.includes('/messages?')?'history':'turn_stream';
    const repeatable=phase==='fixed_session'||phase==='history'&&!body;
    for(let attempt=0;;attempt++){
    const started=Date.now();let response,failureKind;
    try{
    response = await fetch('/api/v1/chat/sessions'+path,{...(body ? {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)} : {}),signal:AbortSignal.timeout(20000)});
    if (!response.ok) {
      const body=await readFailureBody(response);failureKind=classifyFailureBody(body);
      let failure;try{failure=JSON.parse(body);}catch{failure=null;}
      if(response.status===409&&chatConflictCodes.has(failure?.error?.code))throw Object.assign(new Error(failure.error.message),{code:failure.error.code});
      if(response.status===400&&invalidContextCodes.has(failure?.error?.code))throw Object.assign(new Error(failure.error.message),{code:failure.error.code});
      throw new Error('Unavailable');
    }
    const result=await response.json();recordRequestDiagnostic(phase,{status:response.status,durationMs:Date.now()-started});return result;
    }catch(error){
      recordRequestDiagnostic(phase,{status:response?.status,durationMs:Date.now()-started,error,failure:failureKind});
      const transient=!['AbortError','TimeoutError'].includes(error.name)&&([502,503,504].includes(response?.status)||!response&&error.name==='TypeError');
      const recovering=(returning||phase==='history'&&activeTurn?.confirmed)&&repeatable&&(transient||error.name==='TimeoutError'||response?.status===429);
      const delays=recovering?(returning?resumeDelays:[250,750,1500]):[250,750];
      if(authLost||!repeatable||(!transient&&!recovering)||attempt>=delays.length){
        if(repeatable&&(transient||recovering||error.name==='TimeoutError'))error.reconnectable=true;
        throw error;
      }
      if(recovering&&!activeTurn)status.textContent='Reconnecting to NED…';
      const epoch=accessEpoch;
      await new Promise(resolve=>setTimeout(resolve,delays[attempt]));
      if(authLost||epoch!==accessEpoch)throw error;
    }
    }
  }
  async function requestStop(turn){
    if(!ownsTurn(turn)||turn.confirmed)return;
    turn.stopRequested=true;render();showActivity();
    if(!turn.id)return;
    try{await api(`/${encodeURIComponent(turn.session)}/turns/${turn.id}/stop`,{});}
    catch{if(!ownsTurn(turn))return;turn.stopRequested=false;render();showActivity();status.textContent='Could not stop the response. Try Stop again.';}
  }
  function turnText(entry){
    const target=entry.taskRefs.find(ref=>ref.quote);
    return (target?.quote??'')+entry.input;
  }
  function turnPayload(entry){
    const {files,taskRefs}=entry;
    const input=turnText(entry);
    const attachments=files.map(file=>file.id);
    const references=taskRefs.filter(ref=>!ref.quote).map(({projectId,itemId})=>({projectId,itemId}));
    return {input,...(references.length?{references}:{}),...(attachments.length?{attachments}:{})};
  }
  async function sendTurn(entry) {
    const accepted=await api(`/${encodeURIComponent(entry.session)}/chat`,turnPayload(entry));
    if(!/^[a-f0-9-]{36}$/.test(accepted.turn?.id)||accepted.turn.status!=='pending')throw new Error('Unavailable');
    if(!ownsTurn(activeTurn))throw new Error('Chat access changed.');
    activeTurn.id=accepted.turn.id;pendingUser.dataset.state='sent';
    render();
    if(activeTurn.stopRequested)void requestStop(activeTurn);
    return followTurn(activeTurn);
  }
  async function followTurn(turn,{retryDelays=[0,250,750,1500]}={}) {
    const {id,session}=turn;
    const path=`/${encodeURIComponent(session)}`;
    recordChatDiagnostic('streaming');
    let result,displayedLength=0;
    for(let attempt=0;;attempt++){
      const connection=new AbortController();
      turn.connection=connection;
      try{
        let response;
        try{response=await fetch(`/api/v1/chat/sessions${path}/turns/${id}/events`,{headers:{Accept:'text/event-stream','X-NED-Activity-Version':'2'},signal:AbortSignal.any([connection.signal,AbortSignal.timeout(610000)])});}
        catch(error){
          if(error.name==='TypeError')error.code='stream_disconnected';
          throw error;
        }
        if(response.status===404&&turn.resumed){
          await response.body?.cancel();
          throw Object.assign(new Error('Turn expired.'),{code:'turn_expired'});
        }
        if([429,502,503,504].includes(response.status)){
          await response.body?.cancel();
          throw Object.assign(new Error('Reply connection interrupted.'),{code:'stream_disconnected'});
        }
        result=await consumeTurnStream(response,id,session,text=>{
          if(!ownsTurn(turn))return;
          // A fresh subscription starts at cursor zero. Keep the visible prefix while it catches up.
          if(text.length<=displayedLength)return;
          displayedLength=text.length;
          showStream(text);showActivity('writing');
        },activity=>{if(ownsTurn(turn))showActivity(activity);});
        break;
      }catch(error){
        if(!ownsTurn(turn))throw error;
        // A suspended socket can look open indefinitely. Replace only the event GET.
        if(connection.signal.aborted){attempt=-1;continue;}
        if(error.code!=='stream_disconnected'&&error.name!=='TimeoutError')throw error;
        const delays=returning?resumeDelays:retryDelays;
        if(attempt>=delays.length){
          error.reconnectable=true;
          throw error;
        }
        showActivity('reconnecting');
        if(delays[attempt])await new Promise(resolve=>setTimeout(resolve,delays[attempt]));
        if(!ownsTurn(turn))throw error;
      }finally{turn.connection=null;}
    }
    if(!ownsTurn(turn))throw new Error('Chat access changed.');
    turn.confirmed=true;renderSend();
    lastStopped=result.turn.status==='stopped';
    recordChatDiagnostic('completed');
        if(liveArticle){const following=followingLatest();const top=transcript.scrollTop;liveArticle.dataset.state='completed';liveArticle.hidden=!messageParts(result.message).length;liveArticle.replaceChildren(liveArticle.firstElementChild,renderMessageContent(result.message,document,libraries,references.quote));if(following)bottom();else{transcript.scrollTop=top;observedTop=transcript.scrollTop;}}
        return result;
  }
  async function action(work, mutation = false) {
    if (busy) return;
    busy = true;lastStopped=false;status.textContent = mutation ? '' : returning ? 'Reconnecting to NED…' : 'Loading chat…';render();
    recordChatDiagnostic(mutation?'sending':'loading');
    element('chat-retry').hidden=true;
    try {await work();if(!mutation)recordChatDiagnostic('ready');status.textContent = refreshNeeded || olderNotice || (lastStopped?'Response stopped.':sessionId ? '' : 'Start a new chat.');}
    catch(error) {
      // Only the old subscription is marked resumed. A fresh lookup cannot loop.
      if(error.code==='turn_expired'&&!authLost){
        reconnectQueued=reconnectNeeded=true;
        return;
      }
      if(error.reconnectable)reconnectNeeded=true;
      recordChatDiagnostic('failed');
      status.textContent = (invalidContextCodes.has(error.code)||chatConflictCodes.has(error.code))?error.message:
        mutation?'Delivery could not be confirmed. Reload the session before sending again.':
        error.code==='history_changed'?refreshNeeded:'Chat is unavailable. Please try again.';
      element('chat-retry').hidden=false;
      if(mutation&&!invalidContextCodes.has(error.code)){uncertain=true;markIncomplete();}
    }
    finally {
      returning=false;busy=false;render();
      if(reconnectQueued)reconnectChat();
      if(!mutation)startNext();
    }
  }
  async function reconcileReply(turn,preserveReader=false){
    if(historyReady&&!followingLatest()){
      refreshNeeded='New reply available. Jump to latest.';
      return;
    }
    try{
      if(await history('latest',{preserveReader})){
        await fillUnderfilled();
        if(followingLatest())bottom();
      }
    }catch(error){
      // The terminal frame already confirmed delivery. Keep its rendered reply.
      if(!ownsTurn(turn)||!turn.confirmed||!error.reconnectable)throw error;
      historyReady=true;
      reconnectNeeded=true;
      refreshNeeded='History is out of date. Jump to latest to refresh.';
    }
  }
  async function history(direction = 'latest', {reply=null,preserveReader=false}={}) {
    // Jump to latest can finish while an older page is checking its history head.
    const revision=++historyRevision;
    const next = direction === 'older' ? offset+rows.length : direction === 'newer' ? Math.max(0,offset-50) : 0;
    let data,updated;
    try {
      data=await api(`/${encodeURIComponent(sessionId)}/messages?offset=${next}`);
      if(revision!==historyRevision)return false;
    }catch(error){
      if(revision!==historyRevision)return false;
      throw error;
    }
    try {
      validateMessagePage(data.data);
      updated=direction==='latest' ? data.data : mergePage(rows,data.data,direction,direction==='newer' ? Math.min(data.data.length,offset-next) : data.data.length);
      if(direction!=='latest'){
        const latest=await api(`/${encodeURIComponent(sessionId)}/messages?offset=0`);
        if(revision!==historyRevision)return false;
        validateMessagePage(latest.data);
        if(String(latest.data.at(-1)?.id ?? '')!==historyHead)throw Object.assign(new Error('History changed.'),{code:'history_changed'});
      }
    }catch(error){if(revision!==historyRevision)return false;if(!reply)refreshNeeded='History changed. Jump to latest to reload.';throw error;}
    if(reply){
      // Canonical history can already contain the completed message while SSE is catching up.
      const {turn}=await api(`/${encodeURIComponent(reply.session)}/turns/${reply.id}`);
      if(revision!==historyRevision||!ownsTurn(reply)||turn?.id!==reply.id||turn.status!=='pending')return false;
    }
    const following=followingLatest();
    if(preserveReader&&!following){
      refreshNeeded='Jump to latest to refresh.';
      historyReady=true;
      return false;
    }
    const firstMessage=messageNodes()[0];
    const anchorId=firstMessage?.dataset.messageId;
    const anchor = firstMessage?.getBoundingClientRect().top;const top = transcript.scrollTop;
    if (direction === 'latest') {rows=updated;offset=0;older=data.data.length===50;refreshNeeded=false;olderFailed=false;olderNotice='';historyHead=String(data.data.at(-1)?.id ?? '');}
    else if (direction === 'older') {rows=updated;offset=next+data.data.length-rows.length;older=data.data.length===50;}
    else {rows=updated;offset=next;older=true;}
    draw(Boolean(reply));
    historyReady=true;
    render();
    if(reply&&following)bottom();
    else if (direction === 'older' && anchor !== undefined) transcript.scrollTop=top+(Array.from(transcript.children).find(child=>child.dataset.messageId===anchorId)?.getBoundingClientRect().top ?? anchor)-anchor;
    else transcript.scrollTop=top;
    observedTop=transcript.scrollTop;
    return true;
  }
  function historyFailure(error){olderFailed=true;olderNotice=error.code==='history_changed'?refreshNeeded:'Earlier messages could not be loaded.';status.textContent=olderNotice;element('chat-retry').hidden=false;}
  async function fillUnderfilled(limit=20){
    for(let pages=0;pages<limit&&older&&!refreshNeeded&&!olderFailed&&transcript.scrollHeight<=transcript.clientHeight;pages++){
      try{if(!await history('older'))break;}catch(error){historyFailure(error);break;}
    }
  }
  async function loadOlder(){
    if(loadingOlder||busy||!historyReady||!older||refreshNeeded||olderFailed)return;
    loadingOlder=true;
    try{if(await history('older')){await fillUnderfilled(19);if(!busy)status.textContent=olderNotice;}}
    catch(error){historyFailure(error);}
    finally{loadingOlder=false;render();if(reconnectQueued)reconnectChat();if(providerContinuations.size)startNext();}
  }
  async function initialize() {
    const epoch=accessEpoch;
    const readingSession=returning&&historyReady&&!uncertain?sessionId:null;
    recordChatDiagnostic('connecting');
    reconnectNeeded=false;historyReady=false;
    const data=await api('/fixed',{});
    if(epoch!==accessEpoch)return;
    steering=data.steering===true;
    if(!validSession(data.session))throw new Error('Unavailable');
    if(sessionId&&sessionId!==data.session.id){
      media.clear();references.clear();queued.length=0;saveQueue();queuePaused=false;clearProviderContinuations();
      goalBoundary=phaseBoundary=Infinity;rows=[];providerAfter=undefined;draw();
    }
    goalBoundary=data.goalBoundary??0;phaseBoundary=data.phaseBoundary??0;
    if(document.defaultView?.Event)document.dispatchEvent(new document.defaultView.Event('ned-request-outcomes'));
    if(sessionId!==data.session.id)expandedBlocks.clear();
    const firstConnection=!sessionId;
    sessionId=data.session.id;
    if(firstConnection)restoreQueue();
    const preserveReader=readingSession===sessionId;
    if(data.active_turn){
      const turn=data.active_turn;
      if(!/^[a-f0-9-]{36}$/.test(turn.id)||turn.status!=='pending')throw new Error('Unavailable');
      authReconnecting=false;
      uncertain=false;
      const reply={id:turn.id,followUps:turn.followUps,stopRequested:false,accessEpoch,session:sessionId};
      activeTurn=reply;
      if(liveArticle||pendingUser)replaceMessages(messageNodes().filter(node=>node!==liveArticle&&node!==pendingUser));
      clearTransientReferences();
      keepProviderBeforeReply(messageNodes());
      status.textContent='';
      showActivity('working');
      render();
      // A history outage must not delay subscribing to an already acknowledged reply.
      void history('latest',{reply,preserveReader}).catch(()=>{});
      try{
        await followTurn(activeTurn,{retryDelays:[250,750,1500]});
        await reconcileReply(activeTurn,preserveReader);
      }catch(error){
        if(!ownsTurn(activeTurn))return;
        uncertain=true;queuePaused=queued.length>0;
        markIncomplete();
        throw error;
      }finally{historyRevision++;activeTurn=null;}
    }else{
      const refreshed=await history('latest',{preserveReader});
      if(epoch!==accessEpoch)return;
      if(refreshed)await fillUnderfilled();
      if(epoch!==accessEpoch)return;
      authReconnecting=false;
      if(refreshed&&(!preserveReader||followingLatest()))bottom();
    }
    uncertain=false;
    recordChatDiagnostic('ready');
  }
  function reconnectChat(){
    if(!reconnectNeeded||authLost){reconnectQueued=false;return;}
    if(busy||loadingOlder){reconnectQueued=true;return;}
    reconnectQueued=false;
    returning=true;
    void action(initialize);
  }
  document.addEventListener('ned-auth-lost',()=>{authLost=true;accessEpoch++;historyRevision++;historyReady=false;reconnectNeeded=false;reconnectQueued=false;queued.length=0;saveQueue();queuePaused=false;clearProviderContinuations();render();});
  document.addEventListener('ned-auth-restored',()=>{
    authLost=false;authReconnecting=true;reconnectNeeded=true;
    render();reconnectChat();
  });
  globalThis.addEventListener?.('offline',()=>{if(sessionId)reconnectNeeded=true;});
  globalThis.addEventListener?.('online',reconnectChat);
  function resumeTab(){
    if(authLost||document.hidden)return;
    if(activeTurn?.connection){
      returning=true;
      activeTurn.resumed=true;
      activeTurn.connection.abort();
      return;
    }
    if(busy){
      // A pending read can fail after the visibility event. Extend its retry window.
      returning=true;
      return;
    }
    if(historyReady&&sessionId&&!uncertain&&!loadingOlder&&followingLatest())reconnectNeeded=true;
    reconnectChat();
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){wasHidden=true;return;}
    if(wasHidden)resumeTab();else reconnectChat();
    wasHidden=false;
  });
  globalThis.addEventListener?.('pageshow',event=>{if(event.persisted&&!wasHidden)resumeTab();});
  document.addEventListener('ned-agent-session-changed',render);
  resetChat?.addEventListener('click',async()=>{
    if(viewingAgent()||busy||queued.length>0||loadingOlder||media.pending()||!historyReady||!sessionId)return;
    if(!globalThis.confirm('Start a fresh chat? Your previous conversation will be kept. This clears your draft and anything attached to it.'))return;
    const notice=element('debug-reset-status');
    busy=true;render();
    notice.textContent='Starting a fresh chat…';
    let changed=false;
    try{
      const data=await api('/reset',{session_id:sessionId});
      if(!validSession(data.session)||data.session.id===sessionId)throw new Error();
      changed=true;
      expandedBlocks.clear();goalBoundary=phaseBoundary=Infinity;sessionId=data.session.id;historyReady=false;rows=[];providerAfter=undefined;clearProviderContinuations();
      clearTransientReferences();replaceMessages([]);media.clear();references.clear();
      draft.value='';fitDraft();
      await initialize();
      status.textContent='';
      notice.textContent='Fresh chat ready.';
      document.defaultView?.dispatchEvent(new Event('ned-chat-settled'));
    }catch(error){
      notice.textContent=error.code?error.message:changed?'Chat was reset. Reload chat to continue.':'Could not confirm the reset. Reload chat to check the current session.';
      if(changed||error.code==='chat_session_changed'||!error.code)element('chat-retry').hidden=false;
    }finally{busy=false;render();if(reconnectQueued)reconnectChat();}
  });
  element('older').addEventListener('click',()=>void loadOlder());
  element('newer').addEventListener('click',()=>void action(()=>history('newer')));
  element('latest').addEventListener('click',()=>{
    if(document.activeElement===element('latest'))transcript.focus({preventScroll:true});
    if(activeTurn){
      bottom();renderLatest();return;
    }
    if(uncertain){void action(initialize);return;}
    void action(async()=>{await history();await fillUnderfilled();bottom();});
  });
  document.addEventListener('ned-provider-chat-changed',()=>{
    if(!activeTurn){
      providerAfter=undefined;
      transcript.append(providerRequests);
    }
    if(historyReady&&followLatest)bottom();
    render();
  });
  element('chat-retry').addEventListener('click',()=>{if(!uncertain&&olderFailed&&!refreshNeeded){olderFailed=false;olderNotice='';element('chat-retry').hidden=true;void loadOlder();}else void action(initialize);});
  transcript.addEventListener('scroll',()=>{renderLatest();if(!followingLatest()&&transcript.scrollTop<=80)void loadOlder();});
  transcript.addEventListener('wheel',event=>{if(event.deltaY<0&&transcript.scrollTop<=80)void loadOlder();},{passive:true});
  transcript.addEventListener('keydown',event=>{if(['PageUp','Home','ArrowUp'].includes(event.key)&&transcript.scrollTop<=80)void loadOlder();});
  element('chat-send').addEventListener('click',event=>{if(activeTurn){event.preventDefault();void requestStop(activeTurn);}});
  function clearProviderContinuations() {
    providerContinuations.clear();
    resumedProviderRequests.clear();
  }
  function startNext(){
    if(busy||queuePaused)return;
    if(!chatAvailable()){
      if(queued.length){queuePaused=true;render();}
      return;
    }
    const entry=queued[0];
    if(entry){
      if(entry.invalidFiles||entry.session!==sessionId||entry.accessEpoch!==accessEpoch)return;
      queued.shift();saveQueue();
      runTurn(entry,true);
      return;
    }
    const next = providerContinuations.entries().next().value;
    if(!next)return;
    const [requestId, continuation] = next;
    providerContinuations.delete(requestId);
    if(continuation.session===sessionId && continuation.accessEpoch===accessEpoch)runTurn(continuation);
  }
  element('chat-resume-queue')?.addEventListener('click',()=>{
    if(busy||!chatAvailable()||queued[0]?.invalidFiles)return;
    draft.focus({preventScroll:true});
    queuePaused=false;
    startNext();
  });
  draft.addEventListener('keydown',event=>{
    if(event.key!=='Enter'||event.shiftKey||event.isComposing||event.keyCode===229||event.repeat)return;
    event.preventDefault();
    if(composerAvailable()&&(!busy||activeTurn)&&(draft.value.trim()||media.ready()||references.hasWork()))element('chat-form').requestSubmit();
  });
  function followUpBubble(text){
    const article=document.createElement('article');
    article.className='chat-message user-message';
    const author=document.createElement('strong');author.textContent='You';
    article.append(author,renderMessageContent({role:'user',content:text},document,libraries));
    return article;
  }
  async function sendNow(turn,entry){
    delivering=true;draft.readOnly=true;render();
    const input=turnText(entry);
    const text=input||entry.files.map(file=>file.name).join(', ')||'Task reference';
    try{
      const result=await api('/'+encodeURIComponent(entry.session)+'/chat',{...turnPayload(entry),steerTurn:turn.id});
      if(entry.accessEpoch!==accessEpoch||entry.session!==sessionId)return;
      if(result.accepted!==true)throw new Error('Unavailable');
      draft.value='';status.textContent='';
      if(ownsTurn(turn)&&!turn.confirmed){
        (turn.followUps??=[]).push(text);
        const article=followUpBubble(text);
        const children=messageNodes();
        const index=children.indexOf(liveArticle);
        children.splice(index<0?children.length:index,0,article);
        replaceMessages(children);bottom();
      }
    }catch(error){
      if(entry.accessEpoch!==accessEpoch||entry.session!==sessionId)return;
      media.restore(entry.files);references.restore(entry.taskRefs);
      status.textContent=error.code?error.message:'Could not confirm delivery. Check Chat before sending again.';
    }finally{
      delivering=false;draft.readOnly=false;fitDraft();render();
    }
  }
  function submitTurn(input, fromComposer) {
    const waiting=Boolean(activeTurn);
    if(!composerAvailable()||busy&&!waiting||waiting&&!fromComposer||
      (waiting?queueFull():queued.length>0))return false;
    if(delivering||fromComposer&&tooLong())return false;
    if(waiting&&steering&&(!activeTurn.id||activeTurn.stopRequested||activeTurn.confirmed))return false;
    if(fromComposer&&!input.trim()&&!media.ready()&&!references.hasWork())return false;
    const entry={session:sessionId,accessEpoch,input,fromComposer,files:fromComposer?media.take():[],taskRefs:fromComposer?references.take():[]};
    if(waiting&&steering){void sendNow(activeTurn,entry);return true;}
    if(fromComposer)draft.value='';
    fitDraft();
    if(waiting){
      queued.push(entry);saveQueue();
      render();
    }else runTurn(entry);
    if(fromComposer){bottom();renderLatest();}
    return true;
  }
  function runTurn(entry, fromQueue=false){
    const {input,fromComposer}=entry;
    clearTransientReferences();
    activeTurn={id:null,stopRequested:false,fromQueue,accessEpoch:entry.accessEpoch,session:entry.session};showPending(turnText(entry));showActivity('working');
    void action(async()=>{
      try{
        const data=await sendTurn(entry);
        if(data.session_id!==sessionId)throw new Error('Unavailable');
        await reconcileReply(activeTurn);
      }catch(error){
        if(!ownsTurn(activeTurn))return;
        if(error.code==='turn_expired')throw error;
        void modelSetup.refresh();
        const rejected=invalidContextCodes.has(error.code)||chatConflictCodes.has(error.code);
        const invalidFiles=error.code==='invalid_attachment';
        if(fromQueue&&rejected){queued.unshift({...entry,invalidFiles});saveQueue();}
        queuePaused=queued.length>0;
        let restoredDraft=false;
        if(fromComposer&&!fromQueue&&!draft.value&&!media.ready()&&!media.pending()&&!references.ready()){
          if(!activeTurn.id){
            draft.value=input;
            restoredDraft=true;
          }
          // A missing acknowledgement does not prove the server left the receipts unused.
          const warning=invalidFiles?'Reattach file':!rejected?'Check delivery before reattaching':'';
          media.restore(warning?entry.files.map(file=>({...file,id:null,warning})):entry.files);
          references.restore(entry.taskRefs);
        }
        if(rejected||restoredDraft){
          replaceMessages(messageNodes().filter(row=>row!==pendingUser&&row!==liveArticle));
          clearTransientReferences();
        }else if(pendingUser)pendingUser.dataset.state='incomplete';
        fitDraft();throw error;
      }
      finally{activeTurn=null;}
      fitDraft();
    },true).then(()=>{
      document.defaultView?.dispatchEvent(new Event('ned-chat-settled'));
      const active=document.activeElement;
      if(!draft.disabled&&(!active||active===document.body||active===draft||active===element('chat-send')||active===element('chat-queue-send')))draft.focus({preventScroll:true});
      startNext();
    });
  }
  element('chat-form').addEventListener('submit',event=>{
    event.preventDefault();
    submitTurn(draft.value,true);
  });
  document.addEventListener('ned-provider-verified', event => {
    const providers = {aws:'AWS', github:'GitHub', godaddy:'GoDaddy'};
    const {provider, requestId} = event.detail ?? {};
    if (!sessionId || authLost || authReconnecting || !Object.hasOwn(providers, provider)
      || !/^[a-f0-9-]{36}$/.test(requestId) || resumedProviderRequests.has(requestId)) return;
    const receipt = [...transcript.querySelectorAll('.provider-auth-card[data-request-id]')].some(card =>
      card.dataset.requestId === requestId && card.dataset.authProvider === provider);
    if (!receipt) return;
    resumedProviderRequests.add(requestId);
    providerContinuations.set(requestId, {
      session: sessionId, accessEpoch, files: [], taskRefs: [], fromComposer: false,
      input: `${providers[provider]} connection verified. Continue the task that requested this connection within the original request.`,
    });
    event.preventDefault();
    startNext();
  });
  document.addEventListener('ned-restart-provider-sign-in',event=>{
    const providers={aws:'AWS',github:'GitHub',godaddy:'GoDaddy'};
    const provider=event.detail?.provider;
    if(Object.hasOwn(providers,provider)
      && submitTurn(`Start a new ${providers[provider]} sign-in.`,false))event.preventDefault();
  });
  fitDraft();render();void action(initialize);
}
