import {apiFetch} from './api-client.js';

const names = {github: 'GitHub', aws: 'AWS', godaddy: 'GoDaddy'};
const fields = {
  godaddy: [['domain', 'Managed domain'], ['token', 'GoDaddy personal access token', 'password']],
};

function summary(identity) {
  return identity.login || identity.domain || `${identity.account} · ${identity.role} · ${identity.region}`;
}

export function mountProviderIdentity({document, fetch: request = apiFetch} = {}) {
  const settings = document.getElementById('provider-manager');
  const panel = document.getElementById('provider-connections');
  const managerNote=document.getElementById('provider-manager-note');
  const list = document.getElementById('provider-list');
  const chatRequests = document.getElementById('chat-provider-requests');
  const announcement = document.getElementById('provider-status');
  if (!panel) return;
  let generation = 0;
  let disabled = false;
  let chatGeneration = 0;
  let chatActionsKey = '[]';
  let authGeneration = 0;
  let modalGeneration = 0;
  let modalTrigger,modalReturnCard,modalRequestId,modalProvider,expiryTimer;
  let awsConnection,githubConnection, modalState;
  let awsCountdownTick, awsRenewalTimer;
  const quickConnect=document.getElementById('chat-connect-aws');
  const quickGithub=document.getElementById('chat-connect-github');
  const cardStates=new WeakMap();
  const providerExpired=new Set();
  const requestDeadlines=new Map();
  const hasExpired=(id, fallback)=>providerExpired.has(id)||(requestDeadlines.get(id)??Date.parse(fallback))<=Date.now();
  quickConnect?.addEventListener('click',async()=>{
    if(quickConnect.disabled||quickConnect.hidden)return;
    quickConnect.disabled=true;const epoch=authGeneration;
    try{
      const connection=awsConnection?.request?awsConnection:await api('/aws/request','POST');
      if(epoch!==authGeneration)return;
      if(connection.provider!=='aws'||!connection.request?.id)throw new Error('Unavailable');
      await openModal({provider:'aws',request_id:connection.request.id},quickConnect);
    }catch{
      if(epoch!==authGeneration)return;
      modalGeneration++;modalTrigger=quickConnect;modalProvider='aws';modalState='unavailable';
      modal.classList.add('aws-provider-dialog');
      title.textContent='Connect AWS';modalStatus.textContent='AWS connection is unavailable. Try again.';modalBody.replaceChildren();if(!modal.open)modal.showModal();
    }finally{quickConnect.disabled=false;void refreshChatRequests();}
  });
  quickGithub?.addEventListener('click',async()=>{
    if(quickGithub.disabled||quickGithub.hidden)return;
    quickGithub.disabled=true;const epoch=authGeneration;
    try{
      const connection=githubConnection?.request?githubConnection:await api('/github/request','POST');
      if(epoch!==authGeneration)return;
      if(connection.provider!=='github'||!connection.request?.id)throw new Error('Unavailable');
      await openModal({provider:'github',request_id:connection.request.id},quickGithub);
    }catch{
      if(epoch!==authGeneration)return;
      modalGeneration++;modalTrigger=quickGithub;modalReturnCard=undefined;modalProvider='github';modalRequestId=undefined;modalState='unavailable';
      title.textContent='Connect GitHub';modalStatus.textContent='GitHub connection is unavailable. Try again.';modalBody.replaceChildren();close.textContent='Close';if(!modal.open)modal.showModal();
    }finally{quickGithub.disabled=false;void refreshChatRequests();}
  });
  let cardRefreshScheduled=false;
  document.addEventListener('ned-provider-card-mounted',()=>{if(cardRefreshScheduled)return;cardRefreshScheduled=true;queueMicrotask(()=>{cardRefreshScheduled=false;void refreshChatRequests();});});
  const modal = document.createElement('dialog');
  modal.className = 'provider-auth-modal';
  modal.setAttribute('aria-labelledby','provider-auth-title');
  const title = document.createElement('h2');
  title.id = 'provider-auth-title';
  const modalStatus = document.createElement('p');
  modalStatus.setAttribute('role','status');
  const modalBody = document.createElement('div');
  const close = button('Close',()=>modal.close());
  const footer = node('div');
  footer.className = 'provider-modal-footer';
  footer.append(close);
  modal.append(title,modalStatus,modalBody,footer);
  document.body.append(modal);
  modal.addEventListener('close',()=>{
    modalGeneration++;
    modal.classList.remove('aws-provider-dialog');
    modalStatus.classList.remove('provider-aws-error');
    modalBody.replaceChildren();
    const destination=(modalTrigger?.isConnected?modalTrigger:modalReturnCard?.isConnected?modalReturnCard.querySelector('button,a'):null)||document.getElementById('chat-message');
    const active=document.activeElement;
    if(active===document.body||active===modal||modal.contains(active)||active===modalTrigger)destination?.focus();modalReturnCard=undefined;
    modalTrigger = undefined;modalRequestId=undefined;modalProvider=undefined;modalState=undefined;
  });
  document.addEventListener('ned-provider-auth-card',event=>{
    void openModal(event.detail.receipt,event.detail.trigger);
  });

  function node(tag, value) {
    const element = document.createElement(tag);
    if (value) element.textContent = value;
    return element;
  }

  async function api(path, method = 'GET', body, id, timeout = 14_000) {
    const response = await request('/api/v1/identity' + path, {
      method, headers: {'X-NED-Identity': '1', ...(id && {'X-NED-Identity-Id': id}), ...(body && {'Content-Type': 'application/json'})},
      ...(body && {body: JSON.stringify(body)}), signal: AbortSignal.timeout(timeout),
    });
    const result = await response.json();
    if (!response.ok) {
      if (result.error?.code === 'identity_disabled') disabled = true;
      throw Object.assign(new Error(result.error?.message || 'Provider connections are unavailable.'),{code:result.error?.code});
    }
    return result;
  }

  function paintAwsCountdown(timer, now) {
    const seconds = Math.max(0, Math.ceil((Number(timer.dataset.awsDeadline) - now) / 1000));
    const minutes = Math.floor(seconds / 60);
    timer.textContent = `Expires in ${minutes}:${String(seconds % 60).padStart(2, '0')}`;
    return seconds > 0;
  }

  function refreshAwsCountdowns() {
    clearTimeout(awsCountdownTick);
    awsCountdownTick = undefined;
    const now = Date.now();
    let ticking = false;
    for (const timer of document.querySelectorAll('[data-aws-deadline]')) {
      if (paintAwsCountdown(timer, now)) ticking = true;
    }
    if (ticking) awsCountdownTick = setTimeout(refreshAwsCountdowns, 1000);
  }

  function restartButton(provider, feedback, fromModal=false) {
    return button('Start new sign-in',()=>{
      const accepted=!document.dispatchEvent(new CustomEvent('ned-restart-provider-sign-in',{cancelable:true,detail:{provider}}));
      if(accepted&&fromModal)modal.close();
      if(!accepted)feedback.textContent='Wait until chat is ready, then try again.';
    });
  }

  function showRecoveryDialog(provider, message, expired = false) {
    modalGeneration++;
    modalState = expired ? 'expired' : 'ended';
    title.textContent = expired ? names[provider] + ' sign-in expired' : 'Connect ' + names[provider];
    const awsError = provider === 'aws' && !expired;
    modalStatus.classList.toggle('provider-aws-error', awsError);
    modalStatus.textContent = message;
    const restart = restartButton(provider, modalStatus, true);
    if (provider === 'aws') restart.classList.add('provider-primary');
    modalBody.replaceChildren(restart);
    close.textContent = 'Back to chat';
    restart.focus();
  }

  function showExpiredDialog(provider) {
    showRecoveryDialog(provider, 'Start a new sign-in to request fresh authorization.', true);
  }

  async function refreshChatRequests() {
    if (!chatRequests || disabled) return;
    const epoch = ++chatGeneration;
    let data;
    try { data = await api(''); }
    catch { /* A disabled or unavailable endpoint provides no actionable request. */ }
    if (epoch !== chatGeneration) return;
    const connections=Array.isArray(data?.connections)?data.connections:null;
    clearTimeout(expiryTimer);
    for(const {request:pending} of connections??[])if(pending)requestDeadlines.set(pending.id,pending.expiresAt);
    if(!connections&&modal.open&&!['ended','expired','connected'].includes(modalState)){modalGeneration++;modalState='unavailable';close.textContent='Close';modalBody.replaceChildren();modalStatus.textContent='Authorization status is unavailable. Close this dialog and check the connection card again.';}
    const deadlines=(connections??[]).map(item=>item.request?.expiresAt).filter(value=>Number.isFinite(value)&&value>Date.now());
    if(deadlines.length){
      const deadline=Math.min(...deadlines);
      const expiring=new Set(connections.filter(item=>item.request?.expiresAt===deadline).map(item=>item.request.id));
      expiryTimer=setTimeout(()=>{
        if(epoch!==chatGeneration)return;
        for(const card of document.querySelectorAll('.provider-auth-card[data-auth-provider]'))if(expiring.has(card.getAttribute('data-request-id'))){cardStates.delete(card);card.replaceChildren(node('strong','Provider connection'),node('p','Checking expired authorization request…'));}
        if(modal.open&&expiring.has(modalRequestId)){modalGeneration++;modalState='checking';modalBody.replaceChildren();modalStatus.textContent='Checking authorization status…';}
        chatActionsKey='';chatRequests.replaceChildren();chatRequests.hidden=true;
        void refreshChatRequests();
      },Math.min(2147483647,Math.max(1,deadline-Date.now()+250)));
    }
    if(connections&&modal.open&&modalProvider&&!['ended','expired','connected'].includes(modalState)){
      const current=connections.find(item=>item.provider===modalProvider);
      const trigger=modalReturnCard;
      if(current&&current.request?.id!==modalRequestId
        && hasExpired(modalRequestId,trigger?.getAttribute('data-expires-at')))showExpiredDialog(modalProvider);
      else if(current?.request?.id===modalRequestId&&modalState==='checking')showRequestDialog(current);
    }
    githubConnection=connections?.find(item=>item.provider==='github');
    if(quickGithub){quickGithub.hidden=!data?.githubChatShortcut||!githubConnection||githubConnection.status==='connected';if(quickGithub.hidden&&document.activeElement===quickGithub)document.getElementById('chat-message')?.focus();}
    awsConnection=connections?.find(item=>item.provider==='aws');
    clearTimeout(awsRenewalTimer);
    if (awsConnection?.renewable && Number.isFinite(awsConnection.expiresAt)) {
      const next = awsConnection.expiresAt - (awsConnection.renewalDue ? 0 : 7*86400_000);
      if (next>Date.now()) awsRenewalTimer=setTimeout(refreshChatRequests,Math.min(2147483647,next-Date.now()+250));
    }
    if(quickConnect)quickConnect.hidden=!data?.awsChatShortcut||!awsConnection||awsConnection.status==='connected';
    const cards=[...document.querySelectorAll('.provider-auth-card[data-auth-provider]')];
    for(const card of cards){
      const provider=card.getAttribute('data-auth-provider');
      const connection=connections?.find(item=>item.provider===provider);
      const requestId=card.getAttribute('data-request-id');
      const expired=hasExpired(requestId,card.getAttribute('data-expires-at'));
      const key=JSON.stringify([connection??null,expired]);
      if(cardStates.get(card)===key)continue;
      cardStates.set(card,key);
      const feedback=node('p');feedback.className='provider-feedback';feedback.setAttribute('role','status');feedback.setAttribute('aria-live','polite');
      if(!connection){
        card.replaceChildren(node('strong','Connect '+names[provider]),node('p','Could not check this connection. Try again.'),button('Check again',()=>{cardStates.delete(card);void refreshChatRequests();}));
      }else if(connection.request?.id===requestId){
        card.replaceChildren(render(connection,{compact:true,current:()=>authGeneration,statusNode:feedback}),feedback);
      }else if(connection.status==='connected'&&connection.identity){
        card.replaceChildren(node('strong',names[provider]+' connected'),node('p','Connected as '+summary(connection.identity)));
        accessControls(connection,card);
      }else{
        card.replaceChildren(node('strong', names[provider]),
          node('p', expired ? 'Request expired' : 'This request has ended.'),
          restartButton(provider, feedback), feedback);
      }
    }
    const controls=(connections??[]).filter(({provider,request})=>names[provider]&&request&&!cards.some(card=>card.getAttribute('data-auth-provider')===provider&&card.getAttribute('data-request-id')===request.id));
    const renewal=awsConnection?.renewable && !awsConnection.request &&
      (awsConnection.renewalDue || awsConnection.status==='expired') ? awsConnection : null;
    const actionsKey=JSON.stringify([controls,renewal]);
    if(actionsKey===chatActionsKey)return;
    chatActionsKey=actionsKey;
    chatRequests.replaceChildren(...controls.map(connection=>{
      const article=node('article');article.className='chat-message assistant-message';
      const card=node('section');card.className='provider-auth-card';
      const feedback=node('p');feedback.className='provider-feedback';feedback.setAttribute('role','status');
      card.append(render(connection,{compact:true,current:()=>authGeneration,statusNode:feedback}),feedback);
      article.append(node('strong','NED'),card);return article;
    }));
    if (renewal) {
      const notice=node('section');
      notice.className='provider-auth-card';
      notice.setAttribute('role','status');
      const renew=button('Renew AWS sign-in',async()=>{
        renew.disabled=true;
        try {
          const connection=await api('/aws/request','POST');
          await openModal({provider:'aws',request_id:connection.request.id},renew);
        } catch {note.textContent='Could not start renewal. Try again in Connections.';}
        finally {renew.disabled=false;}
      });
      const note=node('p',renewal.status==='expired' ? 'AWS access expired. Renew your sign-in to reconnect.'
        : `AWS sign-in expires ${new Date(renewal.expiresAt).toLocaleString()}. Renew to keep access.`);
      notice.append(note,renew);
      chatRequests.append(notice);
    }
    chatRequests.hidden=controls.length===0&&!renewal;
    document.dispatchEvent(new Event('ned-provider-chat-changed'));
  }

  function button(label, action) {
    const control = node('button', label);
    control.type = 'button';
    control.addEventListener('click', action);
    return control;
  }

  function link(url, label) {
    const control = node('a', label);
    control.href = url;
    control.target = '_blank';
    control.rel = 'noopener noreferrer';
    return control;
  }

  function showRequestDialog(connection) {
    modalState='active';
    if(connection.status==='connected' && ['github','aws'].includes(connection.provider))title.textContent='Reconnect '+names[connection.provider];
    modalStatus.textContent='';
    modalBody.replaceChildren(render(connection,{current:()=>modalGeneration,statusNode:modalStatus,prefix:'modal-provider',done:()=>modal.close(),startGitHub:true}));
    modalBody.querySelector('button, a, input:not([type=password])')?.focus();
  }

  async function openModal(receipt, trigger) {
    if (modal.open) return;
    const epoch = ++modalGeneration;
    modalRequestId=receipt.request_id;modalProvider=receipt.provider;close.textContent='Close';modalTrigger = trigger;modalReturnCard=trigger.closest?.('.provider-auth-card');
    modal.classList.toggle('aws-provider-dialog', receipt.provider === 'aws');
    title.textContent = 'Connect ' + names[receipt.provider];
    modalStatus.textContent = 'Checking authorization request…';
    modal.showModal();
    try {
      const {connections} = await api('');
      if (epoch !== modalGeneration || !modal.open) return;
      const connection = connections.find(item => item.provider === receipt.provider);
      if (connection?.request?.id !== receipt.request_id) {
        if(hasExpired(receipt.request_id,modalReturnCard?.getAttribute('data-expires-at')))showExpiredDialog(receipt.provider);
        else showRecoveryDialog(receipt.provider, 'This request has ended.');
        return;
      }
      requestDeadlines.set(receipt.request_id,connection.request.expiresAt);
      showRequestDialog(connection);
    } catch {
      if (epoch === modalGeneration && modal.open) modalStatus.textContent = 'Authorization is unavailable. Try again.';
    }
  }

  function accessControls(connection,container){
    const {provider,connectionId,identity}=connection;
    if(!connectionId||!['github','aws'].includes(provider))return;
    const github=provider==='github';
    const result=node('p');
    result.setAttribute('role','status');
    const check=button(github?'Check workflow access':'Check service access',async()=>{
      check.disabled=true;
      result.textContent='Checking access…';
      try{
        const {access}=await api('/'+provider+'/check','POST',undefined,connectionId);
        if(access==='available') result.textContent=github
          ? 'Workflow permission granted. Repository rules still apply.'
          : 'NED can list App Runner services in '+identity.region+'. Deployment permissions are separate.';
        else if(access==='missing'){
          void refreshChatRequests();
          result.textContent=github
            ? connection.workflowOption?(connection.request?'Workflow permission missing. Review the request below.':'Workflow permission missing. Open Reconnect GitHub in chat to review access.'):
           'Ask the GitHub App owner to review workflow permissions.'
            : 'NED cannot list App Runner services in '+identity.region+'. Review apprunner:ListServices with your administrator or open Reconnect AWS in chat to use another role.';
          if(!github&&connection.ongoing){
            const link=node('a','Review role in AWS');
            link.href='https://console.aws.amazon.com/iam/home#/roles/details/'+encodeURIComponent(identity.role);
            link.target='_blank';link.rel='noopener noreferrer';
            result.append(' ',link);
          }
        }else result.textContent='Access could not be verified. Check again later.';
      }catch{result.textContent='Refresh the connection and try again.';}
      finally{check.disabled=false;}
    });
    container.append(check,result);
  }

  function render(connection, context = {}) {
    const {current = ()=>generation,statusNode=announcement,prefix='provider',done,compact=false} = context;
    const {provider, status, identity, request: pending} = connection;
    const section = node('section');
    section.className = 'provider-connection';
    if(!compact)section.dataset.provider = provider;
    const heading = node('h4', names[provider]);
    heading.tabIndex = -1;
    if(done)heading.className='sr-only';
    const guidance = node('p', pending ? pending.state==='sign_in'?'Waiting for approval':pending.state==='confirm'?'Approval received. Confirm this connection.':pending.state==='choose'?'Choose an AWS account and role':pending.state==='console_code'?'Finish sign-in on AWS':provider==='aws'?'Use your existing AWS sign-in.':'Connection details required' : identity ? `${status === 'expired' ? 'Expired' : 'Connected'} as ${summary(identity)}` : 'Disconnected');
    section.append(heading, guidance);
    const localGeneration = current();
    let busy = false,pollButton;
    let pollTimer;
    const isCurrent = () => section.isConnected && localGeneration === current();
    function scheduleApprovalPoll() {
      clearTimeout(pollTimer);
      pollTimer = setTimeout(async () => {
        if (!isCurrent()) return;
        await action('poll', undefined, {automatic:true});
        if (isCurrent()) scheduleApprovalPoll();
      }, 2000);
    }
    async function action(name, body, {automatic=false, providerTab} = {}) {
      if (busy) return;
      if (!automatic) busy = true;
      if (!automatic) section.setAttribute('aria-busy', 'true');
      const controls = automatic ? [] : [...section.querySelectorAll('input, button')];
      controls.forEach(control => {control.disabled = true;});
      if (!automatic) statusNode.textContent = provider === 'aws' && name === 'complete'
        ? 'Verifying your AWS sign-in…'
        : pending?.renewable && name === 'confirm' ? 'Setting up ongoing AWS access…' : '';
      let refreshCards = true;
      try {
        const result = await api(`/${provider}/${name}`, 'POST', body, name === 'disconnect' ? connection.connectionId : pending?.id,
          pending?.renewable && name === 'confirm' ? 90_000 : undefined);
        if (!isCurrent() || automatic && busy) return;
        if (providerTab && result.request?.url && !providerTab.closed) {
          try { providerTab.location.replace(result.request.url); providerTab = undefined; } catch { /* The sign-in link remains available. */ }
        }
        if (JSON.stringify(result) === JSON.stringify(connection)) {
          if (automatic) refreshCards = false;
          else statusNode.textContent = 'Still waiting for provider approval.';
          return;
        }
        const completed = pending && ['complete','confirm','poll','select'].includes(name)
          && result.provider === provider && result.status === 'connected' && !result.request
          && result.connectionId && result.connectionId !== connection.connectionId;
        const resumed = completed && !document.dispatchEvent(new CustomEvent('ned-provider-verified', {
          cancelable: true, detail: {provider, requestId: pending.id},
        }));
        if (resumed && done) {
          done();
          return;
        }
        if (done && !result.request) {
          if ((provider === 'aws' && name !== 'confirm' || automatic) && result.status === 'connected') {
            modalGeneration++;
            modalState = 'connected';
            title.textContent = names[provider] + ' connected';
            modalStatus.textContent = 'Connected as ' + summary(result.identity) + '.';
            modalBody.replaceChildren();
            close.focus();
            return;
          }
          done();
          return;
        }
        const focusWasInside = section.contains(document.activeElement);
        const replacement = render(result,{...context,startGitHub:provider==='github'&&name==='request'});
        section.replaceWith(replacement);
        if (!automatic || document.hasFocus() && focusWasInside) replacement.querySelector('h4').focus();
        statusNode.textContent = '';
        if (name === 'confirm') statusNode.textContent = 'Connection saved.';
        if (name === 'disconnect') statusNode.textContent = 'Disconnected from NED. To revoke the grant, use the provider’s security settings.';
      } catch (error) {
        if (!isCurrent() || automatic && busy) return;
        if(error.code==='expired'&&pending){
          providerExpired.add(pending.id);
          if(done)showExpiredDialog(provider);
          else if(compact)section.replaceChildren(node('h4',names[provider]),node('p','Request expired'),restartButton(provider,statusNode));
          else section.replaceChildren(node('h4',names[provider]),node('p','Request expired'));
          return;
        }
        if (error.code === 'invalid_input') { statusNode.textContent = error.message; return; }
        if (done && provider === 'aws' && name === 'complete'
          && typeof error.code === 'string' && error.code.startsWith('aws_console_')) {
          showRecoveryDialog(provider, error.message);
          return;
        }
        try {
          const {connections} = await api('');
          if (!isCurrent() || automatic && busy) return;
          const latest = connections.find(item => item.provider === provider);
          if (done && latest?.request?.id !== pending?.id) {
            if(pending?.expiresAt<=Date.now())showExpiredDialog(provider);
            else showRecoveryDialog(provider, error.message);
            return;
          }
          if (automatic && JSON.stringify(latest) === JSON.stringify(connection)) {
            statusNode.textContent = 'Could not check provider approval. Retrying…';
            refreshCards = false;
            return;
          }
          const replacement = render(latest,{...context,startGitHub:false});
          section.replaceWith(replacement);
          replacement.querySelector('h4').focus();
        } catch { /* Keep the current controls available when readback fails. */ }
        if (localGeneration === current()) statusNode.textContent = error.message;
      } finally {
        providerTab?.close();
        if (!automatic) {
          busy = false;
          section.removeAttribute('aria-busy');
        }
        controls.forEach(control => {control.disabled = false;});
        if (refreshCards && !(automatic && busy)) void refreshChatRequests();
      }
    }
    if (!pending) {
      if (connection.renewable) section.append(node('p', connection.expiresAt===null
        ? 'AWS did not provide a session renewal deadline.'
        : `AWS sign-in renewal deadline: ${new Date(connection.expiresAt).toLocaleString()}.`));
      section.append(button(identity ? 'Change connection' : 'Connect', () => action('request')));
      if (identity) {
        if(status==='connected')accessControls(connection,section);
        const confirmation = node('div');
        confirmation.hidden = true;
        const remove = button('Disconnect', () => {confirmation.hidden = false; confirm.focus();});
        const confirm = button('Disconnect from NED', () => action('disconnect'));
        confirmation.append(node('p', `Disconnect ${names[provider]}?`), confirm,
          button('Keep connection', () => {confirmation.hidden = true; remove.focus();}));
        section.append(remove, confirmation);
      }
    } else if (compact&&(provider==='github'||!['sign_in','confirm'].includes(pending.state))) {
      const reconnect=status==='connected' && identity && ['github','aws'].includes(provider);
      if(reconnect && pending.state==='requested'){
        guidance.textContent=provider==='aws'
          ? 'Using '+identity.role+' in '+identity.region+'. Choose a role with access or ask your administrator to update this role.'
          : 'Signed in as '+identity.login+'. '+(connection.workflowOption
            ? 'For workflow changes, choose Request workflow access. Standard sign-in keeps your current scope.'
            : 'Choose an account with access or ask the GitHub App owner to review permissions.');
      }
      const review=button(reconnect?'Reconnect '+names[provider]:'Connect',()=>void openModal({provider,request_id:pending.id},review));
      review.className = 'provider-primary';
      section.append(review);
    } else if (provider === 'github' && pending.state === 'requested') {
      section.append(button(connection.workflowOption?'Standard sign-in':'Get sign-in code', () => action('start', {})));
      if(connection.workflowOption){
        if(status==='connected')accessControls(connection,section);
        guidance.textContent='Keep standard access or let NED edit GitHub Actions workflows across repositories this account can write to. Only choose expanded access if needed.';
        section.append(button('Request workflow access',()=>action('start',{workflow:'request',login:identity.login})));
      }else if (context.startGitHub && status!=='connected') queueMicrotask(() => {
        if (isCurrent()) void action('start', {});
      });
    } else if (provider === 'aws' && pending.state === 'requested') {
      function launch(values) {
        const providerTab = globalThis.open?.('about:blank','_blank');
        if (providerTab) providerTab.opener = null;
        void action('start',values,{providerTab});
      }
      const connect = button('Continue to AWS', () => launch({mode:'console'}));
      if (!connection.ongoingAvailable) connect.className = 'provider-primary';
      guidance.textContent = 'Sign in with an AWS Console IAM user or assumed role. Root accounts can’t connect.';
      guidance.id = `${prefix}-console-help`;
      connect.setAttribute('aria-describedby', guidance.id);
      const setup = node('details');
      setup.className = 'provider-access-key';
      setup.append(node('summary','Use an access key for unattended access'));
      const instructions = node('p','Use a dedicated IAM user key with only the permissions NED needs. NED stores it privately until you disconnect or rotate it.');
      const form = node('form');
      form.autocomplete = 'off';
      for (const [name, text, length] of [['accessKeyId','Access key ID',20],['secretAccessKey','Secret access key',40]]) {
        const field = node('input');
        field.type = 'password';
        field.name = name;
        field.id = `${prefix}-aws-${name}`;
        field.required = true;
        field.maxLength = length;
        field.autocomplete = 'off';
        const label = node('label',text);
        label.htmlFor = field.id;
        form.append(label,field);
      }
      const verify = node('button','Verify AWS access key');
      verify.type = 'submit';
      form.append(verify);
      form.addEventListener('submit', event => {
        event.preventDefault();
        const values = Object.fromEntries(new FormData(form));
        form.reset();
        void action('start',{mode:'access_key',...values});
      });
      setup.append(instructions,form);
      if (connection.ongoingAvailable) {
        const ongoing = button(connection.renewable ? 'Renew AWS sign-in' : 'Set up ongoing AWS access', () => launch({mode:connection.renewable?'renew':'ongoing'}));
        ongoing.className = 'provider-primary';
        ongoing.setAttribute('aria-describedby', guidance.id);
        connect.textContent = 'Sign in for temporary access';
        section.append(ongoing);
        if (connection.renewable) section.append(button('Connect a different AWS identity',()=>launch({mode:'ongoing'})));
      }
      section.append(connect,setup);
    } else if (provider === 'aws' && pending.state === 'console_code') {
      if (done) guidance.textContent = 'Finish signing in on AWS, then paste the authorization code here.';
      section.append(link(pending.url, 'Open AWS sign-in'));
      const form = node('form');
      const input = node('input');
      input.type = 'password';
      input.autocomplete = 'one-time-code';
      input.id = `${prefix}-aws-code`;
      input.required = true;
      const label = node('label','Authorization code from AWS');
      label.htmlFor = input.id;
      const submit = node('button','Connect AWS');
      submit.className = 'provider-primary';
      submit.type = 'submit';
      form.append(label,input,submit);
      form.addEventListener('submit', event => {
        event.preventDefault();
        const code = input.value.trim();
        input.value = '';
        void action('complete',{code});
      });
      const recovery = node('details');
      recovery.className = 'provider-access-key';
      recovery.append(node('summary','AWS showed an error or no code'),
        node('p','If AWS shows “400 Bad Request” or “Unable to complete your request”, copy the sign-in link and open it in a new private browser window. Sign in there, then paste the authorization code into this dialog before the timer expires.'),
        button('Copy AWS sign-in link', async () => {
          try {
            await globalThis.navigator.clipboard.writeText(pending.url);
            statusNode.textContent = 'AWS sign-in link copied. Paste it into the private window.';
          } catch {
            statusNode.textContent = 'Copy the address from the Open AWS sign-in link using its context menu.';
          }
        }));
      section.append(form,recovery);
    } else if (provider === 'aws' && pending.state === 'choose') {
      for (const {account,label,role} of pending.choices) {
        section.append(button(`${label} · ${account} · ${role}`, () => action('select',{account,role})));
      }
    } else if (pending.state === 'requested') {
      const form = node('form');
      form.autocomplete = 'off';
      for (const [name, label, type = 'text'] of fields[provider]) {
        const input = node('input');
        input.id = `${prefix}-${provider}-${name}`;
        input.name = name;
        input.type = type;
        input.required = true;
        input.maxLength = type === 'password' ? 8192 : 253;
        if (type === 'password') input.autocomplete = 'new-password';
        const field = node('label', label);
        field.htmlFor = input.id;
        form.append(field, input);
      }
      if (provider === 'godaddy') {
        section.append(link('https://developer.godaddy.com/en/docs/api-users/auth', 'Create a scoped GoDaddy token'));
      }
      const submit = node('button', provider === 'godaddy' ? 'Verify domain access' : 'Get sign-in code');
      submit.className = 'provider-primary';
      submit.type = 'submit';
      form.append(submit);
      form.addEventListener('submit', event => {
        event.preventDefault();
        const values = Object.fromEntries(new FormData(form));
        const password = form.querySelector('input[type=password]');
        if (password) password.value = '';
        void action('start', values);
      });
      section.append(form);
    } else if (pending.state === 'sign_in') {
      section.append(node('p', provider === 'github' ? 'Copy the code, open GitHub, and approve the connection there.' : 'Sign in and approve this request on the provider’s website.'));
      if(typeof pending.code==='string'&&pending.code){
        const code=node('div');code.className='provider-code';
        const copy=button('Copy code',async()=>{try{await globalThis.navigator.clipboard.writeText(pending.code);statusNode.textContent='Code copied.';}catch{statusNode.textContent='Could not copy. Select the code and copy it manually.';}});
        code.append(node('code',pending.code),copy);section.append(code);
      }
      const approval=link(pending.url, `Open ${names[provider]}`);approval.setAttribute('aria-label',`Open ${names[provider]} sign-in`);approval.className='provider-sign-in';
      section.append(approval);
      if (provider === 'github' || pending.autoPoll) {
        scheduleApprovalPoll();
      } else {
        pollButton=button('Check approval',()=>action('poll'));section.append(pollButton);
      }
    } else {
      const confirm = button(pending.renewable ? 'Approve ongoing access' : 'Confirm connection', () => action('confirm'));
      confirm.className = 'provider-primary';
      if (pending.renewable) {
        section.append(node('p', `Signed in as ${summary(pending.identity)}.`),
          node('p','NED will use this AWS identity and renew its temporary credentials until AWS requires a new sign-in.'));
        section.append(node('p',pending.sessionExpiresAt===null
          ? 'AWS did not provide a session renewal deadline.'
          : `AWS sign-in renewal deadline: ${new Date(pending.sessionExpiresAt).toLocaleString()}.`));
      } else section.append(node('p', `Verified ${summary(pending.identity)}. Use this identity for NED?`));
      section.append(confirm);
    }
    let timer;
    if (provider === 'aws' && Number.isFinite(pending?.expiresAt)) {
      timer = node('p');
      timer.className = 'provider-countdown';
      timer.setAttribute('role', 'timer');
      timer.dataset.awsDeadline = pending.expiresAt;
      if (paintAwsCountdown(timer, Date.now()) && awsCountdownTick === undefined) {
        awsCountdownTick = setTimeout(refreshAwsCountdowns, 1000);
      }
    }
    if (pending) {
      const cancel = button(status==='connected' && ['github','aws'].includes(provider)?'Keep current connection':'Cancel connection', () => action('cancel'));
      if ((compact || done) && pollButton) {
        if (timer) section.append(timer);
        const actions = node('div');
        actions.className = 'provider-secondary-actions';
        actions.append(pollButton, cancel);
        section.append(actions);
      } else if (timer && (compact || done)) {
        const meta = node('div');
        meta.className = 'provider-request-meta';
        meta.append(timer, cancel);
        section.append(meta);
      } else {
        if (timer) section.append(timer);
        section.append(cancel);
      }
    }
    return section;
  }

  async function refresh() {
    const epoch = ++generation;
    list.replaceChildren();
    panel.hidden = true;
    if (settings.hidden || document.visibilityState === 'hidden') return;
    managerNote.hidden=!disabled;managerNote.textContent=disabled?'Provider connections are unavailable on this instance.':'';
    if(disabled)return;
    panel.hidden = false;
    announcement.textContent = 'Loading provider connections…';
    try {
      const data = await api('');
      if (epoch !== generation) return;
      list.replaceChildren(...data.connections.map(render));
      announcement.textContent = '';
    } catch {
      if (epoch !== generation) return;
      panel.hidden = disabled;
      managerNote.hidden=!disabled;managerNote.textContent=disabled?'Provider connections are unavailable on this instance.':'';
      announcement.textContent = 'Provider connections are unavailable.';
      if (!disabled) list.append(button('Retry', refresh));
    }
  }

  document.getElementById('provider-refresh').addEventListener('click', refresh);
  new MutationObserver(refresh).observe(settings, {attributes: true, attributeFilter: ['hidden']});
  document.addEventListener('visibilitychange', () => {
    if(document.visibilityState==='visible'){refreshAwsCountdowns();void refreshChatRequests();}
    if (document.visibilityState === 'hidden') {
      for (const input of [...list.querySelectorAll('input[type=password]'), ...modalBody.querySelectorAll('input[type=password]')]) input.value = '';
    }
  });
  globalThis.addEventListener?.('ned-chat-settled', refreshChatRequests);
  globalThis.addEventListener?.('pagehide', () => {
    clearTimeout(expiryTimer);
    clearTimeout(awsCountdownTick);
    clearTimeout(awsRenewalTimer);
    awsCountdownTick = undefined;
    generation++; chatGeneration++; authGeneration++;
    list.replaceChildren();
  });
  document.addEventListener('ned-auth-lost', () => {
    providerExpired.clear();requestDeadlines.clear();
    clearTimeout(awsRenewalTimer);
    clearTimeout(expiryTimer);
    clearTimeout(awsCountdownTick);
    awsCountdownTick = undefined;
    modalGeneration++;
    if (modal.open) modal.close();
    generation++; chatGeneration++; authGeneration++;
    list.replaceChildren(); panel.hidden = true;
    chatActionsKey = '[]';awsConnection=undefined;githubConnection=undefined;if(quickConnect)quickConnect.hidden=true;if(quickGithub)quickGithub.hidden=true;
    for(const card of document.querySelectorAll('.provider-auth-card[data-auth-provider]')){cardStates.delete(card);card.replaceChildren(node('strong','Provider connection'),node('p','Reconnect to check this request.'));}
    chatRequests?.replaceChildren();
    if (chatRequests) chatRequests.hidden = true;
  });
  document.addEventListener('ned-auth-entered', () => {void refreshChatRequests();void refresh();});
}

if (typeof document !== 'undefined') mountProviderIdentity({document});
