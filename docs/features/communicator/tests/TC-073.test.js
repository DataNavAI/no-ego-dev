import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,writeFile} from 'node:fs/promises';
import http from 'node:http';
import {tmpdir} from 'node:os';
import {setTimeout as delay} from 'node:timers/promises';
import {join} from 'node:path';
import sharp from 'sharp';
import {browserChat,expect} from './browser-chat-fixture.js';
import {startContainerCom} from '../../../../scripts/container/com.mjs';
import {createCommunicatorServer} from '../../ned-api/tests/auth-client.js';

test('TC-073: uncertain delivery explains disabled Send and reload preserves the unsent draft',{timeout:30000},async t=>{
  let reject=true;
  const fixture=await browserChat(t,{viewport:{width:390,height:700},preparePage:async page=>{
    await page.route('**/api/v1/chat/sessions/*/chat',route=>{
      if(reject&&route.request().method()==='POST')return route.abort();
      return route.continue();
    });
  }});
  const {page,draft,turns}=fixture;
  await fixture.ready();
  await draft.fill('Keep this question');
  const send=page.getByRole('button',{name:'Send message',exact:true});
  await send.click();
  await expect(page.locator('#chat-send-status')).toContainText('Reload chat to check the last message');
  await expect(draft).toHaveValue('Keep this question');
  await expect(send).toBeDisabled();
  reject=false;
  await page.getByRole('button',{name:'Reload',exact:true}).click();
  await expect(send).toBeEnabled();
  await expect(draft).toHaveValue('Keep this question');
  assert.equal(turns.length,0);
});

test('TC-073: mobile captures NED, previews a masked screenshot and posts it via the authenticated API',{timeout:40000},async t=>{
  const requests=[];
  const fixture=await browserChat(t,{viewport:{width:390,height:700},existing:true,rows:[{id:'private',role:'assistant',content:'Private chat content'}],
    startApp:async options=>{
      const tokenPath=join(options.home,'report-token');
      await writeFile(tokenPath,'synthetic_token_not_usable_in_github',{mode:0o600});
      const reservation=http.createServer();
      await new Promise(resolve=>reservation.listen(0,'127.0.0.1',resolve));
      const port=reservation.address().port;
      await new Promise(resolve=>reservation.close(resolve));
      const origin='http://127.0.0.1:'+port;
      const app=await startContainerCom({...options,origin,port,host:'127.0.0.1',env:{NED_TASK_DISPATCH_INTERVAL_SECONDS:'0',NED_BUG_REPORT_TOKEN_FILE:tokenPath,NED_BUG_REPORT_RELEASE_ID:'123'},
        createServer:options=>createCommunicatorServer({...options,bugReportRequest:async(url,init)=>{
          requests.push({url,...init});
          if(url.startsWith('https://uploads.github.com/')){
            await delay(5200); // Longer than the ordinary container API timeout.
            const name=new URL(url).searchParams.get('name');
            return Response.json({id:123,browser_download_url:'https://github.com/DataNavAI/no-ego-dev/releases/download/report-images/'+name},{status:201});
          }
          return Response.json({number:42},{status:201});
        }}),
      });
      return {...app,url:origin};
    },
  });
  const {page,draft}=fixture;
  await fixture.ready();
  await draft.fill('Private draft');
  await page.locator('#transcript').evaluate(node=>{node.style.backgroundColor='rgb(255, 0, 249)';});
  await page.locator('#navigation-toggle').click();
  await page.getByRole('button',{name:'Report a bug'}).click();
  await expect(page.getByRole('dialog',{name:'Report a bug'})).toBeVisible();
  await expect(page.locator('#bug-report-preview')).toBeVisible();
  assert.equal(requests.length,0);
  const rejected=await page.request.post(new URL('/api/v1/bug-report',page.url()).href);
  assert.equal(rejected.status(),401);
  const summary=page.getByLabel('Title',{exact:true}),details=page.getByLabel('What happened?');
  const titleRect=await summary.boundingBox(),detailsRect=await details.boundingBox();
  assert.ok(detailsRect.y>=titleRect.y+titleRect.height);
  assert.equal(detailsRect.width,titleRect.width);
  assert.ok(titleRect.height>=44&&detailsRect.height>=44);
  const publish=page.getByRole('button',{name:'Post GitHub issue'});
  await expect(publish).toBeDisabled();
  await summary.fill('Chat send issue');
  await expect(publish).toBeEnabled();
  if(process.env.NED_UI_EVIDENCE_DIR){
    await page.locator('#transcript').evaluate(node=>node.style.removeProperty('background-color'));
    await page.screenshot({path:join(process.env.NED_UI_EVIDENCE_DIR,'bug-report-mobile.png')});
  }
  await page.getByRole('button',{name:'Post GitHub issue'}).click();
  await expect(page.getByRole('link',{name:'View GitHub issue'})).toHaveAttribute('href','https://github.com/DataNavAI/no-ego-dev/issues/42',{timeout:12000});
  assert.equal(requests.length,2);
  assert.equal(requests[0].headers['Content-Type'],'image/png');
  const {data,info}=await sharp(requests[0].body).removeAlpha().raw().toBuffer({resolveWithObject:true});
  assert.equal(info.width,390);
  assert.ok(info.height>=600);
  let maskedColor=false,visibleColor=false;
  for(let i=0;i<data.length;i+=3){
    if(data[i]===255&&data[i+1]===0&&data[i+2]===249)maskedColor=true;
    if(data[i]<200&&data[i+1]<200&&data[i+2]<200)visibleColor=true;
  }
  assert.equal(maskedColor,false);
  assert.equal(visibleColor,true);
  const issue=JSON.parse(requests[1].body);
  assert.equal(issue.title,'Chat send issue');
  assert.match(issue.body,/^NED version:[\s\S]*report-images\//);
  assert.doesNotMatch(issue.body,/Private (chat|draft)/);
  assert.deepEqual(fixture.errors,[]);
});

test('TC-073: desktop offers a screenshot download and the GitHub form without credentials',{timeout:30000},async t=>{
  const fixture=await browserChat(t);
  await fixture.ready();
  const {page}=fixture;
  await page.getByRole('button',{name:'Report a bug'}).click();
  await expect(page.getByRole('link',{name:'Download screenshot'})).toBeVisible();
  await expect(page.getByRole('button',{name:'Post GitHub issue'})).toBeHidden();
  await page.getByLabel('Title',{exact:true}).fill('Desktop bug');
  const form=page.getByRole('link',{name:'Open issue form on GitHub'});
  await expect(form).toHaveAttribute('href',/\/issues\/new\?title=Desktop\+bug/);
  await page.getByLabel('Include screenshot').uncheck();
  await expect(page.locator('#bug-report-preview')).toBeHidden();
});

test('TC-073: definite GitHub rejection cleans up the screenshot and ambiguous issue creation preserves it',{timeout:10000},async t=>{
  const home=await mkdtemp(join(tmpdir(),'ned-report-api-'));
  const tokenPath=join(home,'token');
  await writeFile(tokenPath,'synthetic_test_token_not_usable',{mode:0o600});
  let issueStatus=403;
  const traffic=[];
  const app=createCommunicatorServer({home,env:{NED_BUG_REPORT_TOKEN_FILE:tokenPath,NED_BUG_REPORT_RELEASE_ID:'123'},
    bugReportRequest:async(url,init)=>{
      traffic.push(init.method+':'+new URL(url).pathname);
      if(url.startsWith('https://uploads.github.com/')){
        const name=new URL(url).searchParams.get('name');
        return Response.json({id:321,browser_download_url:'https://github.com/DataNavAI/no-ego-dev/releases/download/report-images/'+name},{status:201});
      }
      if(init.method==='DELETE')return new Response(null,{status:204});
      return Response.json({}, {status:issueStatus});
    },
  });
  t.after(async()=>{await app.close();await rm(home,{recursive:true,force:true});});
  const origin=await app.listen();
  const form=new FormData();
  const image=await sharp({create:{width:2,height:2,channels:3,background:'white'}}).png().toBuffer();
  form.set('title','Test report');
  form.set('details','The issue is reproducible.');
  form.set('screenshot',new Blob([image],{type:'image/png'}),'ned.png');
  const post=(source=origin,body=form)=>fetch(origin+'/api/v1/bug-report',{
    method:'POST',body,headers:{Authorization:'Bearer '+app.apiCredential,Origin:source},
  });
  assert.equal((await post('https://untrusted.example')).status,403);
  assert.equal(traffic.length,0);
  const invalid=new FormData();
  invalid.set('details','Missing title');
  assert.equal((await post(origin,invalid)).status,400);
  assert.equal(traffic.length,0);
  assert.equal((await post()).status,503);
  assert.match(traffic.pop(),/^DELETE:.*\/releases\/assets\/321$/);
  traffic.length=0;
  issueStatus=504;
  const unconfirmed=await post();
  assert.equal(unconfirmed.status,502);
  assert.equal(traffic.length,2);
  assert.ok(traffic.every(entry=>entry.startsWith('POST:')));
});

test('TC-073: registered COM sends approved reports only through its Hub',{timeout:10000},async t=>{
  const home=await mkdtemp(join(tmpdir(),'ned-hub-report-'));
  t.after(()=>rm(home,{recursive:true,force:true}));
  const calls=[];
  let failure=false;
  const app=createCommunicatorServer({home,bugReportRequest:async(url,request)=>{
    calls.push({url:String(url),...request});
    if(request.method==='GET')return Response.json({configured:true,screenshots:true});
    if(failure)return Response.json({error:'report_unconfirmed'},{status:502});
    return Response.json({number:34},{status:201});
  }});
  t.after(()=>app.close());
  const origin=await app.listen(),route=origin+'/api/v1/bug-report';
  const hub='https://hub.example.test',id='5ea0a7d1-1029-4326-914c-09264fbfb238';
  const token='ned_synthetic_registration_token';
  await app.setHubRegistration({origin:hub,id,kind:'cli',token});
  const headers={Authorization:'Bearer '+app.apiCredential,Origin:origin};
  assert.deepEqual(await (await fetch(route,{headers})).json(),{configured:true,screenshots:true});
  const form=new FormData();
  form.set('title','Synthetic report');
  const image=await sharp({create:{width:2,height:2,channels:3,background:'white'}}).png().toBuffer();
  form.set('screenshot',new Blob([image],{type:'image/png'}),'capture.png');
  const result=await fetch(route,{method:'POST',headers,body:form});
  assert.equal(result.status,201);
  assert.deepEqual(await result.json(),{number:34});
  assert.equal(calls.length,2);
  for(const call of calls){
    assert.equal(call.url,hub+'/api/bug-reports/instances/'+id);
    assert.equal(call.headers.Authorization,'Bearer '+token);
    assert.equal(call.redirect,'error');
  }
  const report=JSON.parse(calls[1].body);
  assert.equal(report.title,'Synthetic report');
  assert.equal((await sharp(Buffer.from(report.screenshot,'base64')).metadata()).width,2);
  failure=true;
  const uncertain=await fetch(route,{method:'POST',headers,body:form});
  assert.equal(uncertain.status,502);
  assert.equal((await uncertain.json()).error.code,'report_unconfirmed');
  assert.equal(calls.length,3);
});

test('TC-073: Hub text-only filing leaves the captured screenshot available for download',{timeout:20000},async t=>{
  const calls=[];
  const fixture=await browserChat(t,{startApp:async options=>{
    const app=createCommunicatorServer({...options,bugReportRequest:async(_url,request)=>{
      if(request.method==='GET')return Response.json({configured:true,screenshots:false});
      calls.push(JSON.parse(request.body));
      return Response.json({number:36},{status:201});
    }});
    await app.listen();
    await app.setHubRegistration({origin:'https://hub.example.test',id:'5ea0a7d1-1029-4326-914c-09264fbfb238',token:'ned_synthetic_registration_token',kind:'cli'});
    return app;
  }});
  await fixture.ready();
  const {page}=fixture;
  await page.getByRole('button',{name:'Report a bug'}).click();
  await expect(page.getByLabel('Include screenshot')).toBeDisabled();
  await expect(page.getByLabel('Include screenshot')).not.toBeChecked();
  await expect(page.getByRole('link',{name:'Download screenshot'})).toBeVisible();
  await page.getByLabel('Title',{exact:true}).fill('Hub text-only report');
  if(process.env.NED_UI_EVIDENCE_DIR)await page.screenshot({path:join(process.env.NED_UI_EVIDENCE_DIR,'hub-report-text-only.png')});
  await page.getByRole('button',{name:'Post GitHub issue'}).click();
  await expect(page.getByRole('link',{name:'View GitHub issue'})).toHaveAttribute('href','https://github.com/DataNavAI/no-ego-dev/issues/36');
  assert.deepEqual(calls,[{title:'Hub text-only report',details:''}]);
});
