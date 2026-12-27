import {secretRequestRow,renderSecretRequest} from './secret-request.js';
import {secretShareRow,renderSecretCard} from './secret-share.js';
import {providerAuthRow} from './secret-events.js';
const LIMIT=4*1024*1024;
const toolEnvelope=value=>/^\s*[[{]\s*\{?\s*"(?:tool_calls?|tool_use|tool_result|function_call)"\s*:/.test(value)||/^\s*[[{]\s*\{?\s*"type"\s*:\s*"(?:tool_|function)/.test(value);
function literalLinks(text,document){
  const paragraph=document.createElement('p');
  const pattern=/\[((?:\\.|[^\]\\\n]){1,1000})\]\((https?:\/\/[^\s)]+)\)|https?:\/\/[^\s<>]+/g;
  let offset=0;
  for(const match of text.matchAll(pattern)){
    const plain=document.createElement('span');plain.textContent=text.slice(offset,match.index);paragraph.append(plain);
    let url;try{url=new URL(match[2] ?? match[0]);}catch{url=null;}
    const link=document.createElement(url&&!url.username&&!url.password?'a':'span');link.textContent=match[1]?.replace(/\\([\\[\]])/g,'$1') ?? match[0];
    if(url&&!url.username&&!url.password){link.setAttribute('href',url.href);link.setAttribute('rel','noopener noreferrer');}
    paragraph.append(link);offset=match.index+match[0].length;
  }
  const tail=document.createElement('span');tail.textContent=text.slice(offset);paragraph.append(tail);return paragraph;
}
export function approvalLinkName(value){
  try{const url=new URL(value);if(url.protocol!=='https:'||url.username||url.password||url.port)return null;
    const aws=/(^|\.)signin\.aws$/.test(url.hostname)||/^device\.sso\.[a-z0-9-]+\.amazonaws\.com$/.test(url.hostname);
    return aws?'Open AWS sign-in':url.href==='https://github.com/login/device'?'Open GitHub sign-in':null;
  }catch{return null;}
}
function readableApprovalLinks(fragment,document){
  const decorate=(link,label)=>{link.textContent=label;link.className='approval-link';link.setAttribute('title',label);link.setAttribute('target','_blank');link.setAttribute('rel','noopener noreferrer');};
  for(const link of fragment.querySelectorAll('a')){const href=link.getAttribute('href');const label=approvalLinkName(href);if(label)decorate(link,label);}
  for(const code of fragment.querySelectorAll('code')){if(code.closest?.('pre'))continue;const href=code.textContent.trim(),label=approvalLinkName(href);if(!label)continue;const link=document.createElement('a');link.setAttribute('href',href);decorate(link,label);code.replaceWith(link);}
}
const stringify=value=>typeof value==='string'?value:JSON.stringify(value,null,2) ?? '';
export function messageParts(row){
  const provider=providerAuthRow(row);if(provider)return [{kind:provider.success?'provider-auth':'provider-auth-unavailable',provider}];
  const request=secretRequestRow(row);if(request)return [{kind:'secret-request',request}];
  const share=secretShareRow(row);if(share)return [{kind:'secret-share',share}];
  if(!['user','assistant'].includes(row.role))return [];
  let value=row.content;
  if(typeof value==='string'&&/^\s*[[{]/.test(value)){
    if(value.length>LIMIT)return row.role==='user'||!toolEnvelope(value)?[{kind:'text',text:value}]:[];
    try{value=JSON.parse(value);}catch{return row.role==='assistant'&&toolEnvelope(value)?[]:[{kind:'text',text:value}];}
  }
  if(row.role==='user'&&!Array.isArray(value))return [{kind:'text',text:stringify(row.content)}];
  const parts=[];
  let visited=0;
  function visit(value,depth=0){
    if(depth>32||++visited>1000)return;
    if(typeof value==='string'){if(value.trim())parts.push({kind:'text',text:value});return;}
    if(Array.isArray(value)){for(const block of value)visit(block,depth+1);return;}
    if(value && typeof value==='object'){
      if(['text','input_text','output_text'].includes(value.type)&&typeof value.text==='string'&&value.text.trim())parts.push({kind:'text',text:value.text});
    }
  }
  if(row.role==='user'&&Array.isArray(value)&&!value.some(block=>block&&typeof block==='object'&&['text','input_text','output_text','tool_use','tool_result','tool_call'].includes(block.type)))return [{kind:'text',text:stringify(row.content)}];
  visit(value);
  return parts;
}
export function renderMessageContent(row,document,libraries,onReply){
  const root=document.createElement('div');root.className='message-content';
  const author=row.role==='user'?'User':'Assistant';
  root.setAttribute?.('role','group');root.setAttribute?.('aria-label',`${author} message`);
  const parts=messageParts(row);
  for(const part of parts){
    if(part.kind==='provider-auth-unavailable'){
      const provider=part.provider.provider,name={aws:'AWS',github:'GitHub',godaddy:'GoDaddy'}[provider];
      const card=document.createElement('section');card.className='provider-auth-card provider-auth-unavailable';
      const heading=document.createElement('strong');heading.textContent=name+' connection could not start';
      const message=document.createElement('p');message.textContent='Ask NED to check '+name+' connection support on this instance.';
      const feedback=document.createElement('p');feedback.setAttribute('role','status');
      const retry=document.createElement('button');retry.type='button';retry.textContent='Try '+name+' again';
      retry.addEventListener('click',()=>{
        const accepted=!document.dispatchEvent(new CustomEvent('ned-restart-provider-sign-in',{cancelable:true,detail:{provider}}));
        if(!accepted)feedback.textContent='Wait until chat is ready, then try again.';
      });
      card.append(heading,message,retry,feedback);root.append(card);continue;
    }
    if(part.kind==='provider-auth'){
      const receipt=part.provider;
      const name={aws:'AWS',github:'GitHub',godaddy:'GoDaddy'}[receipt.provider];
      const card=document.createElement('section');card.className='provider-auth-card';
      card.setAttribute('data-auth-provider',receipt.provider);card.setAttribute('data-request-id',receipt.request_id);card.setAttribute('data-expires-at',receipt.expires_at);
      const heading=document.createElement('strong');heading.textContent='Connect '+name;
      const text=document.createElement('p');text.textContent='Authorize NED to use your '+name+' account.';
      const open=document.createElement('button');open.type='button';open.textContent='Connect';
      open.addEventListener('click',()=>document.dispatchEvent(new CustomEvent('ned-provider-auth-card',{detail:{receipt,trigger:open}})));
      card.append(heading,text,open);root.append(card);
      if(document.defaultView)queueMicrotask(()=>document.dispatchEvent(new Event('ned-provider-card-mounted')));continue;
    }
    if(part.kind==='secret-request'){root.append(renderSecretRequest(part.request,document));continue;}
    if(part.kind==='secret-share'){root.append(renderSecretCard(part.share,document));continue;}
    if(part.kind==='text'&&row.role==='user'){
      const match=/^> (NED|User): ([^\r\n]{1,240})\n\n/u.exec(part.text);
      if(match){
        const quote=document.createElement('blockquote');quote.className='reply-quote';
        quote.textContent=(match[1]==='User'?'You':'NED')+': '+match[2];
        root.append(quote);
        part.text=part.text.slice(match[0].length);
      }
    }
    if(part.kind==='text'&&row.role!=='user'&&libraries){
      const section=document.createElement('div');section.className='markdown-content';
      try{
      const html=libraries.marked.parse(part.text,{async:false,gfm:true});
      const fragment=libraries.DOMPurify.sanitize(html,{
        ALLOWED_TAGS:['p','br','hr','strong','em','del','blockquote','h1','h2','h3','h4','h5','h6','ul','ol','li','pre','code','a','table','thead','tbody','tr','th','td'],
        ALLOWED_ATTR:['href','title','start'],RETURN_DOM_FRAGMENT:true,ALLOW_DATA_ATTR:false,ALLOW_ARIA_ATTR:false,
      });
      for(const link of fragment.querySelectorAll('a')){
        const href=link.getAttribute('href') ?? '';
        if(!/^https?:\/\//i.test(href))link.removeAttribute('href');
        else link.setAttribute('rel','noopener noreferrer');
      }
      readableApprovalLinks(fragment,document);section.append(fragment);root.append(section);
      }catch{const text=document.createElement('p');text.textContent=part.text;root.append(text);}
    }else if(part.kind==='text'&&row.role==='user'&&document.createElement('span').setAttribute)root.append(literalLinks(part.text,document));
    else {const text=document.createElement('p');text.textContent=part.text;root.append(text);}
  }
  const prose=parts.filter(part=>part.kind==='text').map(part=>part.text).join('\n\n');
  if(prose){
    const actions=document.createElement('div');actions.className='message-actions';
    const feedback=document.createElement('span');feedback.className='message-copy-status';feedback.setAttribute?.('role','status');feedback.setAttribute?.('aria-live','polite');
    const copy=document.createElement('button');copy.type='button';copy.className='message-copy';
    copy.setAttribute?.('aria-label','Copy message');copy.setAttribute?.('title','Copy message');
    copy.addEventListener('click',async()=>{
      try{
        if(!globalThis.navigator?.clipboard?.writeText)throw new Error('Clipboard unavailable');
        await globalThis.navigator.clipboard.writeText(prose);
        copy.dataset.state='copied';copy.setAttribute?.('aria-label','Message copied');feedback.textContent='Copied';
      }catch{
        copy.dataset.state='failed';copy.setAttribute?.('aria-label','Copy failed. Try again');feedback.textContent='Copy failed. Try again.';
      }
    });
    actions.append(feedback,copy);
    if(onReply){
      const reply=document.createElement('button');reply.type='button';reply.className='chat-reply';reply.setAttribute('aria-label','Reply');reply.title='Reply';
      reply.addEventListener('click',()=>{
        const text=Array.from(root.children).filter(node=>node!==actions&&node.className!=='reply-quote')
          .map(node=>node.innerText).join(' ');
        onReply(row.role==='user'?'User':'NED',text);
      });
      actions.append(reply);
    }
    root.append(actions);
  }
  return root;
}
