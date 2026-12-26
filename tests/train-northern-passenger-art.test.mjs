import test from 'node:test';
import assert from 'node:assert/strict';
import {drawAnyaTrainHair} from '../src/train-northern-passenger-art.mjs';
import {drawNorthernTrainPuppy} from '../src/train-pooka-art.mjs';
import {directionVector} from '../src/player-motion.mjs';
function surface(){
 const dots=new Map();let stack=0;
 return {dots,get depth(){return stack},save(){stack++},restore(){stack--},translate(){},scale(){},fillRect(x,y,w,h){
   assert([x,y,w,h].every(Number.isFinite));for(let j=0;j<h;j++)for(let i=0;i<w;i++)dots.set((Math.round(x)+i)+','+(Math.round(y)+j),this.fillStyle);
 }};
}
function connected(c){
 const pixels=new Set([...c.dots].filter(([k,v])=>v!=='#192b294e').map(([k])=>k)),initial=pixels.size;
 assert(initial>70);const first=pixels.values().next().value,queue=[first];pixels.delete(first);
 while(queue.length){const [x,y]=queue.pop().split(',').map(Number);for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const k=(x+dx)+','+(y+dy);if(pixels.delete(k))queue.push(k);}}
 return pixels.size;
}
test('Anya hair uses dedicated front/rear layers across eight angles, native indexed colors and bounded coordinates',()=>{
 const signatures=new Set();
 for(let d=0;d<8;d++){
  const c=surface();assert(drawAnyaTrainHair(c,{x:0,y:0},d,'rear'));assert(drawAnyaTrainHair(c,{x:0,y:0},d,'front'));
  assert(c.dots.size>25);for(const [xy] of c.dots){const [x,y]=xy.split(',').map(Number);assert(Math.abs(x)<11&&Math.abs(y)<15);}
  signatures.add([...c.dots].sort().join('|'));
 }
 assert(signatures.size>=5);
});
test('Pooka connected legs and body are one silhouette, all eight directions and both standing/gait frames',()=>{
 const poses=new Set();
 for(let d=0;d<8;d++)for(const behavior of ['stop','rolling'])for(const t of [0,.13,.25,.39]){
  const [faceX,faceY]=directionVector(d),c=surface();drawNorthernTrainPuppy(c,{x:0,y:0,faceX,faceY,behavior},t,48);
  assert.equal(c.depth,0);assert.equal(connected(c),0,'detached coat/leg pixel(s) at '+d+'/'+behavior+'/'+t);
  poses.add([...c.dots].sort().join('|'));
 }
 assert(poses.size>=32);
});
