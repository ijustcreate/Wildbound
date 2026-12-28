import {test} from 'node:test';
import assert from 'node:assert/strict';
import {arcadeAttractFrame,arcadeAttractProjected} from '../src/felix-arcade-attract-art.mjs';
import {FELIX_ARCADE_CABINETS,FELIX_ARCADE_FURNITURE} from '../src/felix-arcade-layout.mjs';
import {CABINET_SPRITE_SIZE as SPRITE} from '../src/felix-arcade-cabinet-pixels.mjs';
const fixtures=[...FELIX_ARCADE_CABINETS,FELIX_ARCADE_FURNITURE.find(o=>o.kind==='cocktail')];if(!fixtures.some(o=>o.id==='legendary-frontier'))fixtures.push({kind:'cabinet',id:'legendary-frontier',dir:0});
test('every visible screen uses a distinct miniature and visibly animates in its actual orientation',()=>{
 const designs=new Set();
 for(const o of fixtures){
  const signatures=new Set();
  for(let i=0;i<16;i++){
   const frame=arcadeAttractFrame(o.id,i);
   assert.equal(frame.pixels.length,frame.width*frame.height,o.id);
   const p=arcadeAttractProjected(o,frame);
   assert.ok(p.length>=30,o.id);
   assert.ok(p.every(q=>q.x+SPRITE.x>=0&&q.x+SPRITE.x<SPRITE.w&&q.y+SPRITE.y>=0&&q.y+SPRITE.y<SPRITE.h),o.id);
   signatures.add(JSON.stringify(p));
   if(i===0)designs.add(JSON.stringify(frame.pixels));
  }
  assert.ok(signatures.size>=3,o.id);
 }
 assert.equal(designs.size,fixtures.length);
});
test('all visual phases repeat deterministically and physical games remain untouched',()=>{
 for(const o of fixtures)assert.equal(arcadeAttractFrame(o.id,1),arcadeAttractFrame(o.id,17));
 for(const kind of ['skee-ball','pinball','air-hockey'])assert.deepEqual(arcadeAttractProjected({kind},arcadeAttractFrame('star-runner')),[]);
});
