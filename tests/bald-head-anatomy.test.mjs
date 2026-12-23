import test from 'node:test';
import assert from 'node:assert/strict';
import {baldSkull} from '../src/rendering/characters/explorer-bald-head.mjs';
const unit=n=>Math.round(n*16/9)/4;
function render(d,skin='#d1a173'){
 const cells=[],c={fillStyle:'',fillRect(x,y,w,h){cells.push({x,y,w,h,tone:this.fillStyle})}};
 baldSkull(c,{x:0,y:0},d,{base:skin});return cells;
}
const span=(cells,row)=>{const r=cells.find(c=>c.y===unit(row)&&c.tone==='#361e17');return [r.x,r.x+r.w]};
test('fuller head crest is two native cells higher; cheek and jaw stay on the old row lattice',()=>{
 for(let d=0;d<8;d++){
  const cells=render(d);assert.equal(Math.min(...cells.map(c=>c.y)),unit(-14));
  assert.ok(cells.every(c=>[c.x,c.y,c.w,c.h].every(n=>Number.isFinite(n)&&n*4===Math.round(n*4))&&c.w>0&&c.h>0));
  const v=Math.min(d,8-d),flip=d>4;
  const oldJaw=[[-5,5],[-7,3],[-8,3],[-7,-2],[-4,4]][v];
  assert.deepEqual(span(cells,10),flip?[unit(-oldJaw[1]),unit(-oldJaw[0])]:oldJaw.map(unit));
 }
 assert.deepEqual(span(render(2),-7),[unit(-13),unit(15)]);
 assert.deepEqual(span(render(6),-7),[unit(-15),unit(13)]);
});
test('skin choices keep identical anatomy geometry and distinct tonal palettes',()=>{
 for(let d=0;d<8;d++){
  const a=render(d),b=render(d,'#795032'),c=render(d,'#efd2b0');
  const geo=p=>p.map(({x,y,w,h})=>[x,y,w,h]);
  assert.deepEqual(geo(a),geo(b));assert.deepEqual(geo(a),geo(c));
  assert.notDeepEqual(a.map(p=>p.tone),b.map(p=>p.tone));
  assert.notDeepEqual(a.map(p=>p.tone),c.map(p=>p.tone));
 }
});
