import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import path from 'node:path';
import {browserChat,expect} from '../../communicator/tests/browser-chat-fixture.js';
import {createCommunicatorServer} from '../../../../apps/com/src/server.js';
import {createTaskService} from '../../../../src/tasks.js';
import {ownedApp} from './helpers.js';

test('TC-003: registering a dashboard leaves Projects free of private frames and dashboard requests',async t=>{
  let projectId,application,com;
  const f=await browserChat(t,{startApp:async options=>{
    const project=path.join(options.home,'product');await mkdir(project);
    const work=await createTaskService({project,databaseUrl:options.databasePath,actor:'agent:dashboard-browser'});
    projectId=(await work.initialize()).projectId;work.close();
    application=await ownedApp(t,project);
    com=createCommunicatorServer(options);await com.listen();return com;
  }});
  await f.ready();const {page}=f;
  const registered=await fetch(com.url+'/api/v1/dashboards/'+projectId,{method:'PUT',headers:{authorization:'Bearer '+com.apiCredential,origin:com.url,'content-type':'application/json'},body:JSON.stringify({port:application.port,name:'Product analytics',expectedRevision:0})});
  assert.equal(registered.status,200);
  await f.draft.fill('Keep my draft');
  await page.locator('#project').evaluate((node,id)=>{node.value=id;node.dispatchEvent(new Event('change'));},projectId);
  await page.locator('#projects-tab').click();
  await expect(page.locator('#projects-panel')).toContainText('product');
  await expect(page.locator('#dashboard,#preview-panel,iframe')).toHaveCount(0);
  assert.ok(!f.network.some(url=>/api\/v1\/(dashboards|preview)/.test(url)));
  await expect(f.draft).toHaveValue('Keep my draft');
  assert.deepEqual(f.errors,[]);
});

// Exercise the private API as a standalone client, independent of workspace navigation.
async function openFrame(page,com,headers,path,title){
  const response=await fetch(com.url+path+'/access',{method:'POST',headers,body:JSON.stringify({mode:'frame'})});
  assert.equal(response.status,200);
  await page.evaluate(({ticket,title})=>{
    const frame=globalThis.document.createElement('iframe');frame.title=frame.name=title;
    const form=globalThis.document.createElement('form');
    form.method='POST';form.action=ticket.origin+ticket.bootstrapPath;form.target=frame.name;
    const input=globalThis.document.createElement('input');input.type='hidden';input.name='grant';input.value=ticket.grant;
    form.append(input);globalThis.document.body.append(frame,form);form.submit();form.remove();
  },{ticket:await response.json(),title});
}

test('TC-003: container-facing listener serves private API clients on its published port',{timeout:45000},async t=>{
  const {startContainerCom}=await import('../../../../scripts/container/com.mjs');
  const {default:http}=await import('node:http');
  const {relayRequest}=await import('./helpers.js');
  let com,projectId,application;
  const f=await browserChat(t,{startApp:async options=>{
    const project=path.join(options.home,'container-product');await mkdir(project);
    const work=await createTaskService({project,databaseUrl:options.databasePath,actor:'agent:container-dashboard'});projectId=(await work.initialize()).projectId;work.close();
    application=await ownedApp(t,project);
    const reservation=http.createServer();await new Promise(resolve=>reservation.listen(0,'127.0.0.1',resolve));const port=reservation.address().port;await new Promise(resolve=>reservation.close(resolve));
    const origin='http://127.0.0.1:'+port;
    com={...await startContainerCom({...options,host:'127.0.0.1',port,origin}),url:origin};
    return com;
  }});
  let dashboardTicket;
  await f.ready();const {page}=f,headers={authorization:'Bearer '+com.apiCredential,origin:com.url,'content-type':'application/json'};
  for(const route of ['/api/v1/preview','/api/v1/dashboards/'+projectId]){
    const body={port:application.port,expectedRevision:0,...(route.endsWith('preview')?{project:path.join(f.home,'container-product')}:{})};
    const rejected=await fetch(com.url+route,{method:'PUT',headers,body:JSON.stringify({...body,port:Number(new URL(com.url).port)})});
    assert.equal(rejected.status,400,'Container control port must fail before publication');
    const unchanged=await(await fetch(com.url+route,{headers})).json();assert.equal(unchanged.revision,0);
    const published=await fetch(com.url+route,{method:'PUT',headers,body:JSON.stringify(body)});assert.equal(published.status,200);
    const response=await fetch(com.url+route+'/access',{method:'POST',headers,body:JSON.stringify({mode:'frame'})});assert.equal(response.status,200);
    const ticket=await response.json();if(route.includes('/dashboards/'))dashboardTicket=ticket;assert.equal(new URL(ticket.origin).port,new URL(com.url).port,'Private app must use the Docker-published port');
    assert.equal((await relayRequest(ticket.origin)).status,401);
  }
  await openFrame(page,com,headers,'/api/v1/dashboards/'+projectId,'Product dashboard');
  await expect(page.frameLocator('iframe[title="Product dashboard"]').getByRole('heading',{name:'Fixture daily users'})).toBeVisible();
  const appFrame=page.frameLocator('iframe[title="Product dashboard"]');
  assert.deepEqual(await appFrame.locator('body').evaluate(async()=>await(await fetch('/inspect')).json()),{controlAuth:false,controlCookie:false});
  assert.equal(await appFrame.locator('body').evaluate(()=>new Promise((resolve,reject)=>{
    const socket=new WebSocket('ws://'+globalThis.location.host+'/socket'),timer=setTimeout(()=>{socket.close();reject(Error('WebSocket deadline'));},5000);
    socket.onopen=()=>socket.send('container-stream');socket.onmessage=event=>{clearTimeout(timer);socket.close();resolve(event.data);};socket.onerror=()=>{clearTimeout(timer);reject(Error('WebSocket failed'));};
  })),'container-stream');
  await openFrame(page,com,headers,'/api/v1/preview','Working app');
  await expect(page.frameLocator('iframe[title="Working app"]').getByRole('heading',{name:'Fixture daily users'})).toBeVisible();
  const bootstrap=origin=>relayRequest(dashboardTicket.origin,{path:dashboardTicket.bootstrapPath,method:'POST',headers:{origin,'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant:dashboardTicket.grant}).toString()});
  assert.equal((await bootstrap('https://foreign.invalid')).status,403);
  const admitted=await bootstrap(com.url);assert.equal(admitted.status,303);const cookie=admitted.headers['set-cookie'][0].split(';')[0];
  assert.equal((await relayRequest(dashboardTicket.origin,{headers:{cookie}})).status,200);
  assert.equal((await relayRequest(dashboardTicket.origin,{path:'/socket',headers:{cookie,origin:'https://foreign.invalid',connection:'Upgrade',upgrade:'websocket','sec-websocket-key':'dGhlIHNhbXBsZSBub25jZQ==','sec-websocket-version':'13'}})).status,403);
  assert.equal((await fetch(com.url+'/api/v1/dashboards/'+projectId,{method:'DELETE',headers,body:JSON.stringify({expectedRevision:1})})).status,200);
  assert.notEqual((await relayRequest(dashboardTicket.origin,{headers:{cookie}})).status,200);
  await expect(page.frameLocator('iframe[title="Working app"]').getByRole('heading',{name:'Fixture daily users'})).toBeVisible();
  const unknown='http://pv-'+'f'.repeat(32)+'.localhost:'+new URL(com.url).port;
  assert.equal((await relayRequest(unknown)).status,403);
  assert.equal((await fetch(com.url+'/inspect')).status,404,'Control origin never serves app content');
  assert.deepEqual(f.errors,[]);
  const working=page.frameLocator('iframe[title="Working app"]').locator('body');
  await working.evaluate(()=>new Promise((resolve,reject)=>{
    const socket=new WebSocket('ws://'+globalThis.location.host+'/held');globalThis.dashboardShutdownSocket=socket;
    socket.onopen=()=>resolve(true);socket.onerror=()=>reject(Error('Retained WebSocket failed'));
  }));
  const closing=com.close();let deadline;
  const outcome=await Promise.race([closing.then(()=>true),new Promise(resolve=>{deadline=setTimeout(()=>resolve(false),2000);})]);
  clearTimeout(deadline);
  if(!outcome)await working.evaluate(()=>globalThis.dashboardShutdownSocket.close());
  await closing;
  assert.equal(outcome,true,'Container close must settle while an app WebSocket remains open');
});
