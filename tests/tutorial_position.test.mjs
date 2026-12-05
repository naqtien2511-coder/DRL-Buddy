import test from 'node:test';
import assert from 'node:assert/strict';
import {tutorialPosition} from '../frontend/src/components/tutorialPosition.mjs';
const viewport={width:1440,height:900}, panel={width:370,height:320};
const box=(left,top,width,height)=>({left,top,right:left+width,bottom:top+height});
test('top-right login below, Google button right, left-menu right; edges flip',()=>{
 assert.equal(tutorialPosition(box(1100,16,280,66),panel,viewport,'bottom').side,'bottom');
 assert.equal(tutorialPosition(box(380,300,500,64),panel,viewport).side,'right');
 assert.equal(tutorialPosition(box(16,150,200,60),panel,viewport).side,'right');
 assert.equal(tutorialPosition(box(1200,700,200,50),panel,viewport).side,'left');
});
test('narrow/short viewports keep panel and spotlight nonoverlapping and clamped',()=>{
 for(const width of [320,390,768,1440])for(const height of [400,568,900]){
  const p=tutorialPosition(box(16,28,Math.min(width-32,500),64),panel,{width,height});
  assert.ok(p.panel.left>=12&&p.panel.top>=12);
  assert.ok(p.panel.left+p.panel.width<=width-12);
  assert.ok(p.panel.top+Math.min(panel.height,height-24)<=height-12);
  if(p.rect){const r=p.rect,c=p.panel;
   assert.ok(r.left+r.width+12<=c.left||c.left+c.width+12<=r.left||r.top+r.height+12<=c.top||c.top+Math.min(panel.height,height-24)+12<=r.top);
  }
 }
});
