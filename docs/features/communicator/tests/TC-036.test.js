import test from 'node:test';
import assert from 'node:assert/strict';
import {mountActivity} from '../../../../apps/com/src/public/activity-ui.js';
import {clientHarness} from './client-harness.js';

test('TC-036: mobile shows Chat first and switches to the preserved workspace tab',async()=>{
  const {elements,setMobile,document}=await clientHarness();setMobile(true);
  assert.equal(elements.get('chat').inert,false);
  assert.equal(elements.get('preview').inert,true);
  elements.get('preview-toggle').dispatch('click');
  assert.equal(elements.get('chat').inert,true);
  assert.equal(elements.get('preview').hidden,false);
  elements.get('goals-pane-tab').dispatch('keydown',{key:'End',preventDefault(){}});
  assert.equal(document.activeElement,elements.get('debug-pane'));
  elements.get('left-toggle').dispatch('click');
  assert.equal(document.activeElement,elements.get('chat'));
  elements.get('preview-toggle').dispatch('click');
  assert.equal(elements.get('debug-tab')['aria-selected'],'true');
  setMobile(false);
  assert.equal(elements.get('left-pane').hidden,false);
  assert.equal(elements.get('preview').hidden,false);
});
test('TC-036: inline updates coalesce by item, retain admitted work and cap bursts',()=>{
  const project=new EventTarget();project.value='alpha';
  let cards;
  const activity=mountActivity({project,changed:rows=>{cards=rows;}});
  const send=updates=>activity.update([{id:'alpha',name:'Alpha',activity:updates}]);
  const now=Date.now();
  const update={itemId:'task',kind:'task',title:'<script>literal</script>',status:'blocked',time:new Date(now).toISOString(),sequence:1};
  send([update]);assert.equal(cards[0].title,update.title);
  send([{...update,status:'done'}]);assert.equal(cards.length,1);assert.equal(cards[0].label,'Task · Done');
  send(Array.from({length:25},(_,i)=>({...update,itemId:String(i),sequence:i+1})));
  assert.equal(cards.length,20);assert.ok(cards.some(row=>row.itemId==='24'));
  send([{...update,itemId:'old',time:new Date(now-91000).toISOString()},{...update,time:new Date(now+60000).toISOString()}]);
  assert.deepEqual(cards,[]);
});
