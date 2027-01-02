import {initialState,beginLoad,settleLoad,selectProject,followTaskProject} from './state.js';
import {apiFetch as fetch,ApiEventSource as EventSource} from './api-client.js';
let state = initialState();

const project = document.getElementById('project');
function render() {
  const name=state.projects.find(row=>row.id===state.projectId)?.name||'';
  project.dataset.name=name;
  document.getElementById('preview-identity').textContent=name;
}
async function json(resource) {
  const response=await fetch(resource);const data=await response.json();if(!response.ok)throw Object.assign(new Error('Unavailable'),{code:data.error?.code});return data;
}
async function load() {
  const generation = state.requestGeneration;
  try {
    const capabilities=await json('/api/v1/capabilities');
    const inventory=capabilities.capabilities?.projects ? await json('/api/v1/projects') : {projects:[]};
    state=settleLoad(state,generation,{...capabilities,...inventory});
  } catch(error) {state=settleLoad(state,generation,null,error.code ?? 'inventory');}
  render();
  if(desktopContextPreference===null){
    desktopContextOpen=state.projects.length>0;
    if(!mobileViewport?.matches)syncNavigation();
  }
  if(!state.error)startWorkspace();
}
project.addEventListener('change',()=>{
  state=selectProject(state,project.value);
  render();
});
const chat=document.getElementById('chat');
const preview=document.getElementById('preview');
const leftPane=document.getElementById('left-pane');
const mobileNavigation=document.getElementById('mobile-navigation');
const navigationToggle=document.getElementById('navigation-toggle');
let navigationHadFocus=false,mobileProjectHadFocus=false,bottomHadFocus=false;
document.addEventListener('focusin',event=>{
  navigationHadFocus=mobileNavigation.contains(event.target);mobileProjectHadFocus=event.target?.id==='mobile-project-toggle';bottomHadFocus=Boolean(document.getElementById('mobile-bottom-nav')?.contains(event.target));
});
document.addEventListener('click',event=>{
  if(mobileNavigation.contains(event.target))return;
  navigationHadFocus=false;
  if(mobileViewport?.matches&&mobileNavigation.open)mobileNavigation.open=false;
});
mobileNavigation.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&mobileViewport?.matches&&mobileNavigation.open){
    event.stopPropagation();mobileNavigation.open=false;navigationToggle.focus();
  }
});
const leftToggle=document.getElementById('left-toggle');
const previewToggle=document.getElementById('preview-toggle');
const mobileViewport=typeof matchMedia==='function'?matchMedia('(max-width: 767px)'):null;
let workspace='left';
const desktopContextKey='ned.desktop-workspace.open';
function readDesktopContextPreference(){
  try {
    const saved=globalThis.localStorage.getItem(desktopContextKey);
    return saved==='true'?true:saved==='false'?false:null;
  } catch {return null;}
}
let desktopContextPreference=readDesktopContextPreference();
let desktopContextOpen=desktopContextPreference??false;
function setDesktopContextOpen(open){
  if(mobileViewport?.matches||desktopContextPreference===open)return;
  desktopContextPreference=desktopContextOpen=open;
  try {globalThis.localStorage.setItem(desktopContextKey,String(open));} catch { /* Keep the choice for this page when storage is unavailable. */ }
}
const shell=document.getElementById('app-shell');
const contextToggle=document.getElementById('context-toggle');
const contextClose=document.getElementById('context-close');
const mobileProjectToggle=document.getElementById('mobile-project-toggle');
const mobileBottom=document.getElementById('mobile-bottom-nav');
const navigationHome=mobileNavigation.parentElement;

let canvasView='Goals';
const canvasTabs=[document.getElementById('goals-pane-tab'),document.getElementById('artifacts-pane-tab'),document.getElementById('projects-tab'),document.getElementById('connections-tab'),document.getElementById('debug-tab')].filter(Boolean);
function selectCanvas(tab,focus=false){
  canvasView=tab.textContent;setDesktopContextOpen(true);workspace='preview';
  for(const item of canvasTabs){const active=item===tab;item.setAttribute('aria-selected',String(active));item.tabIndex=active?0:-1;document.getElementById(item.getAttribute('aria-controls')).hidden=!active;}
  syncNavigation();if(focus){if(mobileViewport?.matches)canvasHeading().focus();else tab.focus();}if(!mobileViewport?.matches)tab.scrollIntoView?.({block:'nearest',inline:'nearest'});
}
for(const tab of canvasTabs){
  tab.addEventListener('click',()=>selectCanvas(tab));
  tab.addEventListener('keydown',event=>{
    let next;if(['ArrowRight','ArrowLeft','ArrowUp','ArrowDown'].includes(event.key)){const direction=['ArrowRight','ArrowDown'].includes(event.key)?1:-1;next=canvasTabs[(canvasTabs.indexOf(tab)+direction+canvasTabs.length)%canvasTabs.length];}else if(event.key==='Home')next=canvasTabs[0];else if(event.key==='End')next=canvasTabs.at(-1);else return;
    event.preventDefault();selectCanvas(next,true);
  });
}
const canvasHeading=()=>canvasView==='Goals'&&document.getElementById('goals-pane-heading')||
  document.getElementById(canvasTabs.find(tab=>tab.textContent===canvasView).getAttribute('aria-controls'));
function syncNavigation(){
  const mobile=Boolean(mobileViewport?.matches);
  if(mobileBottom){const parent=mobile?mobileBottom:navigationHome;if(mobileNavigation.parentElement!==parent)parent.append(mobileNavigation);}
  leftPane.hidden=mobile&&workspace!=='left';leftPane.inert=leftPane.hidden;
  chat.inert=leftPane.hidden;
  preview.hidden=mobile?workspace!=='preview':!desktopContextOpen;preview.inert=preview.hidden;
  shell.dataset.contextOpen=String(!preview.hidden);
  mobileProjectToggle?.setAttribute('aria-expanded',String(!preview.hidden));
  contextClose.setAttribute('aria-label',mobile?'Back to chat':'Close project panel');
  mobileNavigation.open=!mobile;
  contextToggle.setAttribute('aria-expanded',String(!preview.hidden));
  contextToggle.setAttribute('aria-label',preview.hidden?'Show project panel':'Hide project panel');
  contextToggle.setAttribute('title',preview.hidden?'Show project panel':'Hide project panel');
  previewToggle.setAttribute('aria-expanded',String(!preview.hidden));
  document.dispatchEvent(new Event('ned-context-layout'));
  if(mobile&&!preview.hidden)canvasTabs.find(tab=>tab.getAttribute('aria-selected')==='true')?.scrollIntoView?.({block:'nearest',inline:'nearest'});
  document.getElementById('debug-pane').hidden=canvasView!=='Debug'||preview.hidden;
  leftToggle.setAttribute('aria-pressed',String(workspace==='left'));
  previewToggle.setAttribute('aria-pressed',String(workspace==='preview'));
  const selected=workspace==='left'?'chat':canvasView.toLowerCase();
  document.getElementById('connections-shortcut')?.setAttribute('aria-pressed',String(selected==='connections'));
  for(const name of ['chat','goals','projects','connections']){const button=document.getElementById(`mobile-${name}-nav`);if(button){if(name===selected)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');}}
  if(mobile&&!['chat','goals','projects','connections'].includes(selected))navigationToggle.setAttribute('aria-current','page');else navigationToggle.removeAttribute('aria-current');
}
const focusContextControl=()=> (mobileViewport?.matches?(mobileProjectToggle||navigationToggle):contextToggle).focus();
mobileProjectToggle?.addEventListener('click',()=>{workspace='preview';setDesktopContextOpen(true);mobileNavigation.open=false;syncNavigation();canvasHeading().focus();});
function closeContext(){setDesktopContextOpen(false);workspace='left';syncNavigation();focusContextControl();}
contextClose.addEventListener('click',closeContext);
contextToggle.addEventListener('click',()=>{
  if(!preview.hidden)closeContext();
  else{setDesktopContextOpen(true);workspace='preview';syncNavigation();}
});
for(const [id,target] of [['goals-shortcut','goals-pane-tab'],['projects-shortcut','projects-tab'],['artifacts-shortcut','artifacts-pane-tab'],['connections-shortcut','connections-tab'],['connections-toggle','connections-tab']]){
  document.getElementById(id)?.addEventListener('click',()=>{selectCanvas(document.getElementById(target),true);});
}
for(const [name,target] of [['goals','goals-pane-tab'],['projects','projects-tab'],['connections','connections-tab']]){document.getElementById(`mobile-${name}-nav`)?.addEventListener('click',()=>selectCanvas(document.getElementById(target),true));}
document.getElementById('mobile-chat-nav')?.addEventListener('click',()=>leftToggle.click());
leftToggle.addEventListener('click',()=>{workspace='left';mobileNavigation.open=false;syncNavigation();chat.focus();});
document.getElementById('workspace-skip')?.addEventListener('click',()=>{workspace='preview';setDesktopContextOpen(true);syncNavigation();preview.focus();});
previewToggle.addEventListener('click',()=>{workspace='preview';setDesktopContextOpen(true);mobileNavigation.open=false;syncNavigation();canvasHeading().focus();});
mobileViewport?.addEventListener?.('change',()=>{
  const active=document.activeElement;
  const focusInBottom=Boolean(mobileBottom?.contains(active))||active===document.body&&bottomHadFocus;
  const focusInLeft=leftPane.contains(active),focusInPreview=preview.contains(active);
  // The disappearing menu can lose focus before the media-query event is delivered.
  const focusInMenu=mobileNavigation.contains(active)||active===document.body&&navigationHadFocus;
  const focusFromProject=active===mobileProjectToggle||active===document.body&&mobileProjectHadFocus;
  mobileNavigation.open=false;
  navigationHadFocus=false;mobileProjectHadFocus=false;
  if(mobileViewport.matches)workspace='left';
  syncNavigation();
  if(focusInBottom&&!mobileViewport.matches){(workspace==='left'?chat:canvasHeading()).focus();}
  else if(focusFromProject&&!mobileViewport.matches){chat.focus();}
  else if(focusInMenu&&!mobileViewport.matches&&active===document.body){
    const destination=workspace==='left'?chat:canvasHeading();
    destination.focus();
  }else if(leftPane.hidden&&focusInLeft||preview.hidden&&focusInPreview)focusContextControl();
});
if(typeof ResizeObserver!=='undefined'){const tabsResize=new ResizeObserver(()=>{if(!preview.hidden)canvasTabs.find(tab=>tab.getAttribute('aria-selected')==='true')?.scrollIntoView?.({block:'nearest',inline:'nearest'});});tabsResize.observe(canvasTabs[0].parentElement);for(const tab of canvasTabs)tabsResize.observe(tab);}
syncNavigation();render();void load();
document.addEventListener('ned-auth-restored',()=>{workspaceStream?.close();workspaceStream=null;state=beginLoad(state);render();void load();});

let workspaceStream;
let taskSequence=0;
function startWorkspace(){
  if(workspaceStream||typeof EventSource!=='function')return;
  workspaceStream=new EventSource('/api/v1/workspace/events');
  workspaceStream.onmessage=event=>{
    let snapshot;
    try{snapshot=JSON.parse(event.data);if(snapshot.error||!Array.isArray(snapshot.projects)||snapshot.projects.some(row=>typeof row.id!=='string'||typeof row.name!=='string'))return;}catch{return;}
    const next=followTaskProject(state.projectId,taskSequence,snapshot);taskSequence=next.sequence;
    const changed=next.projectId!==state.projectId;
    state={...state,projects:snapshot.projects};
    project.dataset.name=snapshot.projects.find(row=>row.id===next.projectId)?.name||'';
    if(changed){project.value=next.projectId||'';project.dispatchEvent(new Event('change'));}
    else render();
    project.dispatchEvent(new Event('ned-work-refresh'));
  };
}
