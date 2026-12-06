import {marked, Renderer} from '/opt/ned/node_modules/marked/lib/marked.esm.js';
import {readFileSync, writeFileSync} from 'node:fs';

// The candidates are untrusted text. The layout probe renders markdown with no
// active content, remote assets, or raw HTML.
const renderer = new Renderer();
renderer.html = () => '';
renderer.image = ({text}) => renderer.text({text});
const drafts = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const samples = Object.values(drafts).map(text =>
  '<article class="chat-message assistant-message"><div>' +
  marked.parse(text, {renderer, gfm:true}) + '</div></article>').join('');
writeFileSync(process.argv[3], `<!doctype html><meta charset=utf-8>
<meta name=viewport content="width=device-width, initial-scale=1">
<meta http-equiv=Content-Security-Policy content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline' file:">
<link rel=stylesheet href="file:///opt/ned/apps/com/src/public/styles.css">
<link rel=stylesheet href="file:///opt/ned/apps/com/src/public/conversation.css">
<style>body {margin:0;width:390px;height:auto;font:16px/1.5 system-ui}
#samples {box-sizing:border-box;width:390px;padding:0 16px;overflow-wrap:anywhere}
#samples article {box-sizing:border-box;width:100%;max-width:100%}
#samples p:first-child {margin-top:0}</style>
<main id=samples class=chat-pane>${samples}</main>
<output id=measurement></output>
<script>window.addEventListener('load', () => {
  document.querySelector('#measurement').textContent = JSON.stringify(
    [...document.querySelectorAll('#samples article')].map(a => Math.ceil(a.getBoundingClientRect().height)));
});</script>`);
