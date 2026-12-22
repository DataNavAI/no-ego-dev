import test from 'node:test';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {browserChat,expect} from './browser-chat-fixture.js';

const reply = [
  '# A weekend reading plan',
  'Set aside **twenty minutes** for the first session. Choose a quiet place and keep a notebook nearby to record a question worth revisiting.',
  '## What to do first',
  '1. Read the introduction.\n2. Mark a useful passage.\n   - Note one example.',
  '> Keep the first session short enough to repeat.',
  '### Track your progress',
  'Open the [reading notes](https://example.com/notes) and record each session in `reading-log.md`.',
  '```text\n2026-12-22  introduction  completed  next: a deliberately long single-line entry that should scroll inside its code block\n```',
  '| Session | Reading goal | Status |\n| --- | --- | --- |\n| First session | Review the introduction and choose a passage for discussion | Complete |',
].join('\n\n');

test('TC-074: structured chat replies are readable and contained at both widths',{timeout:45000},async t=>{
  for (const width of [1440,320]) await t.test(String(width),async t=>{
    const {page,ready}=await browserChat(t,{existing:true,viewport:{width,height:1040},rows:[
      {id:'type-user',role:'user',content:'Please make a **reading plan**.'},
      {id:'type-assistant',role:'assistant',content:reply},
    ]});
    await ready();
    const message=page.locator('.assistant-message .markdown-content');
    await expect(message.getByRole('heading',{name:'A weekend reading plan'})).toBeVisible();
    if(process.env.NED_UI_EVIDENCE_DIR){
      await message.screenshot({path:join(process.env.NED_UI_EVIDENCE_DIR, `markdown-${width}.png`)});
    }
    const metrics=await message.evaluate(node=>{
      const style=selector=>globalThis.getComputedStyle(node.querySelector(selector));
      return {
        headingSizes:['h1','h2','h3'].map(selector=>parseFloat(style(selector).fontSize)),
        body:parseFloat(style('p').fontSize),
        lineHeight:parseFloat(style('p').lineHeight),
        documentWidth:globalThis.document.documentElement.scrollWidth,
        codeWidth:node.querySelector('.markdown-scroll').clientWidth,
        codeScrollWidth:node.querySelector('.markdown-scroll').scrollWidth,
      };
    });
    assert.ok(metrics.headingSizes[0]>metrics.headingSizes[1]&&metrics.headingSizes[1]>metrics.headingSizes[2]);
    assert.ok(metrics.lineHeight/metrics.body>=1.6);
    assert.equal(metrics.documentWidth,width);
    assert.ok(metrics.codeScrollWidth>metrics.codeWidth);
    await expect(message.getByRole('link',{name:'reading notes'})).toHaveAttribute('href','https://example.com/notes');
    await expect(message.getByRole('columnheader',{name:'Reading goal'})).toBeVisible();
    await expect(message.locator('blockquote')).toContainText('Keep the first session short enough');
    await expect(message.locator('ol li ul li')).toHaveText('Note one example.');
    await expect(page.locator('.user-message')).toContainText('**reading plan**');
    const code=message.getByRole('region',{name:'Code block'});
    await code.focus();
    await expect(code).toBeFocused();
    await code.press('ArrowRight');
    await expect.poll(()=>code.evaluate(node=>node.scrollLeft)).toBeGreaterThan(0);
    const table=message.getByRole('region',{name:'Table'});
    await table.focus();
    await expect(table).toBeFocused();
    assert.ok(await table.evaluate(node=>node.scrollWidth<=node.clientWidth));
    await expect(message.getByRole('columnheader',{name:'Session'})).toHaveCSS('overflow-wrap','normal');
  });
});
