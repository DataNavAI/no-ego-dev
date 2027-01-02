import {modelChoices, renderModelPicker} from './model-picker.js';

export function mountModelSetup({document,request=globalThis.fetch,changed=()=>{}}={}){
  const card=document.getElementById('model-setup'),toggle=document.getElementById('model-setup-toggle');
  if(!card||!toggle)return {ready:()=>true,refresh:async()=>{}};
  const element=id=>document.getElementById(id),status=element('model-setup-status'),form=element('model-setup-form'),provider=element('model-provider'),model=element('model-name'),key=element('model-key'),check=element('model-check');
  let state,ready=false,busy=false,opened=false,nonce,closed=false,version=0,login,pollTimer,verificationFailed=false;
  let liveModels,refreshingModels=false,catalogMessage='';
  const refreshList=element('model-refresh-list');
  let authenticated=!document.getElementById('app-shell')?.hidden;
  const closeButton=element('model-setup-close'),title=element('model-setup-title');
  function dismiss(){if(!ready)return;opened=false;render();toggle.focus();}
  card.addEventListener('cancel',event=>{event.preventDefault();dismiss();});
  closeButton.addEventListener('click',dismiss);
  document.addEventListener('keydown',event=>{
    if(event.key!=='Tab'||!card.open)return;
    const controls=[...card.querySelectorAll('a[href],button,input,select,textarea')].filter(e=>!e.disabled&&e.getClientRects().length);
    const first=controls[0],last=controls.at(-1),active=document.activeElement;
    if(!first){event.preventDefault();element('model-setup-title').focus();}
    else if(event.shiftKey&&(active===first||!controls.includes(active))){event.preventDefault();last.focus();}
    else if(!event.shiftKey&&(active===last||!controls.includes(active))){event.preventDefault();first.focus();}
  });
  document.addEventListener('ned-auth-lost',()=>{authenticated=false;version++;ready=false;busy=false;opened=false;state=null;nonce=null;login=null;liveModels=undefined;catalogMessage='';refreshingModels=false;clearTimeout(pollTimer);key.value='';element('model-login-code').value='';render();});
  document.addEventListener('ned-auth-entered',()=>{const recheck=!authenticated;authenticated=true;if(recheck)void discover();else render();});
  const pending=()=>login&&['starting','waiting','authorizing'].includes(login.state);
  const subscriptions=['claude-subscription-directsdk-experimental','antigravity-subscription-directsdk'];
  const providers=['openai','openrouter','gemini','anthropic','openai-codex',...subscriptions];
  const loginCode=element('model-login-code');
  const choices=()=>liveModels??[...new Set([
    ...modelChoices(state?.suggestedModels,provider.value),
    ...modelChoices(state?.models,provider.value),
  ])];
  const canDiscover=()=>['openai','openrouter'].includes(provider.value);
  const validKey=()=>/^[\x21-\x7e]{16,4096}$/.test(key.value);
  function populate(selected){
    renderModelPicker(model,choices(),selected);
  }
  function render(){
    const currentModel=element('current-model');
    if(currentModel){
      const name=!closed&&authenticated?(busy?'Checking model…':verificationFailed?'Model unavailable':!ready&&!state?'Model unavailable':!ready?'No model configured':typeof state?.model==='string'&&state.model.trim()?state.model:'Model unavailable'):'';
      currentModel.textContent=name;currentModel.hidden=!name;currentModel.title=name;
      currentModel.setAttribute('aria-label','Current model: '+name);
    }
    const visible=!closed&&authenticated&&(!ready||opened);
    const heading=state?(ready?'Model provider':'Model access required'):busy?'Getting NED ready':'Model settings unavailable';
    if(title.textContent!==heading)title.textContent=heading;
    check.hidden=!state&&busy;
    check.textContent=state?.source==='hub'?'Use account default':'Check connection';
    card.classList.toggle('model-onboarding',!ready);
    card.classList.toggle('model-loading',!state&&busy);
    closeButton.hidden=!ready;
    card.hidden=!visible;
    if(visible&&!card.open){card.showModal();title.focus();}
    else if(!visible&&card.open){card.close();if(authenticated&&ready)element('chat-message').focus();}
    form.hidden=!state;
    element('model-connect').hidden=form.hidden;
    const listed=choices().includes(model.value);
    const catalogStatus=element('model-catalog-status');
    catalogStatus.hidden=form.hidden;
    catalogStatus.textContent=catalogMessage||(liveModels?'Models available from your provider.':choices().length?'Suggested models.':'Model list is unavailable.');
    refreshList.hidden=!canDiscover();
    refreshList.disabled=busy||refreshingModels||Boolean(pending())||!nonce||!validKey();
    const device=provider.value==='openai-codex'||subscriptions.includes(provider.value);
    key.closest('.model-key-field').hidden=device;key.required=!device;
    provider.querySelector('[value="openai-codex"]').disabled=!state?.deviceLogin;
    for(const id of subscriptions)provider.querySelector('[value="'+id+'"]').disabled=!state?.models?.[id]?.length;
    for(const input of [provider,model,key,element('model-connect')])input.disabled=busy||refreshingModels||Boolean(pending());
    element('model-connect').disabled=busy||refreshingModels||Boolean(pending())||!nonce||!listed;
    element('model-connect').textContent=device?provider.value==='openai-codex'?'Sign in with OpenAI':provider.value.startsWith('claude-')?'Sign in with Claude':'Sign in with Google':'Connect provider';
    element('model-login-cancel').hidden=!pending();element('model-login-cancel').disabled=busy||login?.state==='authorizing';
    const panel=element('model-device');panel.hidden=!pending()||!login.verificationUri;
    const link=element('model-device-link');link.removeAttribute('href');element('model-device-code').textContent='';
    if(!panel.hidden){link.href=login.verificationUri;element('model-device-code').textContent=login.userCode??'';}
    const manual=Boolean(pending()&&login.method==='manual_code');
    element('model-device-instructions').textContent=manual?'Open the verification page, sign in, then paste the authorization code below. Credentials stay in this instance.':'Open the verification page and enter this code. Credentials stay in this instance.';
    element('model-login-code-field').hidden=!manual||!login.acceptsCode;
    loginCode.disabled=busy||!login?.acceptsCode;
    element('model-login-submit').disabled=busy||!login?.acceptsCode||!/^[\x21-\x7e]{6,4096}$/.test(loginCode.value);
    check.disabled=busy||refreshingModels||Boolean(pending());
    element('model-disconnect').hidden=!state?.canDisconnect;element('model-disconnect').disabled=busy||Boolean(pending());
    toggle.setAttribute('aria-expanded',String(!card.hidden));
    changed();
  }
  async function read(){
    const response=await request('/api/v1/model-setup',{headers:{'X-NED-Models':'1'},signal:AbortSignal.timeout(15000)});
    if(!response.ok)throw new Error('Model settings are unavailable. Check configuration and try again.');
    const data=await response.json();
    if(typeof data.configured!=='boolean'||!['local','profile','hub'].includes(data.source))throw new Error('Model settings are unavailable. Check configuration and try again.');
    return data;
  }
  function connectionStatus(){
    if(ready)return 'Model provider is configured.';
    if(state?.source!=='hub')return 'Connect a provider to start chatting.';
    return 'Connect a provider for this instance or use your NED Hub account default.';
  }
  async function refresh(forceOpen=false,unconfiguredStatus){
    if(forceOpen)opened=true;
    const current=++version;busy=true;liveModels=undefined;catalogMessage='';refreshingModels=false;
    if(!state)status.textContent='Checking model configuration…';
    render();
    try{
      const data=await read();if(closed||current!==version)return;
      const first=!state,previousProvider=provider.value,previousModel=model.value;state=data;verificationFailed=false;nonce=data.nonce;ready=data.configured;key.value='';if(data.configured&&providers.includes(data.provider))provider.value=data.provider;else if(first||provider.value==='openai-codex'&&!data.deviceLogin)provider.value=data.deviceLogin?'openai-codex':'openai';populate(typeof data.model==='string'&&data.configured?data.model:previousProvider===provider.value&&choices().includes(previousModel)?previousModel:undefined);if(data.login){login=data.login;if(providers.includes(login.provider)){provider.value=login.provider;populate(login.model);}if(pending())opened=true;schedulePoll();}
      status.textContent=!ready&&unconfiguredStatus?unconfiguredStatus:connectionStatus();
    }catch{if(!closed&&current===version){ready=false;verificationFailed=true;status.textContent='Model settings are unavailable. Check configuration and try again.';}}
    finally{if(!closed&&current===version){busy=false;render();}}
  }
  async function write(body){
    if(busy||refreshingModels||closed)return;
    const current=++version;busy=true;key.value='';liveModels=undefined;catalogMessage='';loginCode.value='';render();
    try{
      const response=await request('/api/v1/model-setup',{method:'POST',headers:{'Content-Type':'application/json','X-NED-Models':'1'},body:JSON.stringify(body),signal:AbortSignal.timeout(20000)});
      if(closed||current!==version)return;
      if(body.action==='inherit'&&response.status===409){
        const failure=await response.json();
        if(failure.error?.code==='model_setup_required'){
          if(closed||current!==version)return;
          await refresh(false,'No account default is available. Connect a provider to start chatting.');
          return;
        }
      }
      if(!response.ok)throw new Error('Rejected');
      if(response.status===202){const data=await response.json();login=data.login;schedulePoll();status.textContent='Waiting for provider sign-in…';return;}
      const data=await read();if(closed||current!==version)return;
      state=data;verificationFailed=false;nonce=data.nonce;ready=data.configured;opened=!ready;
      status.textContent=connectionStatus();
    }catch{
      if(closed||current!==version)return;
      nonce=null;
      if(body.action==='inherit'){
        await refresh(false,'Could not use your NED Hub account default. Connect a provider or try again.');
        return;
      }
      ready=false;
      verificationFailed=true;
      status.textContent='Provider connection could not be saved. Check the credentials and try again.';
    }
    finally{if(!closed&&current===version){busy=false;render();}}
  }
  function schedulePoll(){clearTimeout(pollTimer);if(!closed&&pending())pollTimer=setTimeout(()=>void poll(),1500);}
  async function poll(){
    if(closed||!pending())return;
    const current=version;
    try{const response=await request('/api/v1/model-setup?login='+encodeURIComponent(login.id),{headers:{'X-NED-Models':'1'},signal:AbortSignal.timeout(15000)});if(!response.ok)throw Error();const data=await response.json();if(closed||current!==version)return;login=data.login;if(pending()){status.textContent=login.state==='authorizing'?'Saving provider connection…':'Waiting for provider sign-in…';render();schedulePoll();}else{const complete=login.state==='complete';login=null;opened=!complete;await refresh();if(!complete)status.textContent='Provider sign-in did not complete. Check connection and try again.';}}
    catch{if(!closed&&current===version){status.textContent='Sign-in status is unavailable. Check connection before trying again.';login=null;render();}}
  }
  element('model-disconnect').addEventListener('click',()=>{if(busy||pending()||!nonce)return;if(!globalThis.confirm('Disconnect this instance provider? Other instances and Hub account settings stay unchanged.'))return;void write({action:'disconnect',nonce,confirm:true});});
  element('model-login-cancel').addEventListener('click',async()=>{
    if(busy||!pending())return;const current=version;busy=true;render();
    try{const response=await request('/api/v1/model-setup',{method:'POST',headers:{'Content-Type':'application/json','X-NED-Models':'1'},body:JSON.stringify({action:'cancel-login',id:login.id}),signal:AbortSignal.timeout(15000)});if(closed||current!==version)return;if(!response.ok)throw Error();login=null;clearTimeout(pollTimer);await refresh(true);status.textContent='Provider sign-in cancelled.';}catch{status.textContent='Check connection before retrying sign-in.';}finally{busy=false;render();}
  });
  refreshList.addEventListener('click',async()=>{
    if(busy||refreshingModels||!nonce||!validKey()||!canDiscover())return;
    const current=version,selected=provider.value;
    refreshingModels=true;
    catalogMessage='Checking available models…';
    render();
    try{
      const response=await request('/api/v1/model-setup',{
        method:'POST',headers:{'Content-Type':'application/json','X-NED-Models':'1'},
        body:JSON.stringify({action:'discover',nonce,provider:selected,apiKey:key.value}),
        signal:AbortSignal.timeout(12000),
      });
      if(!response.ok)throw new Error('Discovery failed');
      const data=await response.json();
      if(closed||current!==version)return;
      if(data.provider!==selected||data.source!=='provider'||!Array.isArray(data.models))throw new Error('Invalid models');
      const previous=model.value;
      liveModels=data.models;
      populate(choices().includes(previous)?previous:undefined);
      catalogMessage=choices().length?'':'Your provider returned no models for chat.';
    }catch{
      if(!closed&&current===version)catalogMessage=liveModels?'Could not refresh. Showing the last available models.':'Could not refresh. Check your API key or try again.';
    }finally{
      if(!closed&&current===version){refreshingModels=false;render();}
    }
  });
  key.addEventListener('input',()=>{
    if(liveModels){liveModels=undefined;populate();}
    catalogMessage='';render();
  });
  form.addEventListener('submit',event=>{event.preventDefault();if(!nonce||busy||refreshingModels||!choices().includes(model.value))return;const body={nonce,provider:provider.value,model:model.value,replace:state?.source!=='local',...(provider.value==='openai-codex'||subscriptions.includes(provider.value)?{action:'login'}:{apiKey:key.value})};nonce=null;void write(body);});
  loginCode.addEventListener('input',render);
  element('model-login-submit').addEventListener('click',()=>{if(busy||!login?.acceptsCode||!/^[\x21-\x7e]{6,4096}$/.test(loginCode.value))return;void write({action:'submit-login-code',id:login.id,code:loginCode.value});});
  provider.addEventListener('change',()=>{key.value='';liveModels=undefined;catalogMessage='';populate();render();});
  model.addEventListener('change',render);
  check.addEventListener('click',()=>{if(busy)return;if(state?.source==='hub')void write({action:'inherit'});else void refresh();});
  toggle.addEventListener('click',()=>{opened=!opened;render();if(opened)void refresh();});
  async function discover(){
    const current=++version;busy=true;status.textContent='Checking model configuration…';render();
    try{
      const response=await request('/api/v1/capabilities',{signal:AbortSignal.timeout(15000)}),data=await response.json();
      if(closed||current!==version)return;
      if(data.capabilities?.modelSetup===false){busy=false;ready=true;opened=false;toggle.hidden=true;render();return;}
    }catch{/* The model status request remains authoritative when discovery fails. */}
    if(!closed&&current===version)await refresh();
  }
  queueMicrotask(()=>{if(authenticated)void discover();});
  return {ready:()=>ready,refresh,close(){closed=true;version++;clearTimeout(pollTimer);key.value='';loginCode.value='';element('model-device-code').textContent='';render();}};
}
