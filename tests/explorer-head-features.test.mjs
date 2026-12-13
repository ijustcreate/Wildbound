import test from 'node:test';
import assert from 'node:assert/strict';
import {drawTurnaroundSkull,drawTurnaroundEars,drawTurnaroundFace} from '../src/explorer-turnaround-art.mjs';

const p={head:{x:0,y:0},earL:{x:-5,y:.5},earR:{x:5,y:.5},nose:{x:0,y:3}};
const look={skin:'#d9ab76',hairColor:'#593923',facialHair:'none'};
function marks(draw){
 const pixels=[];
 draw({fillRect(x,y,w,h){pixels.push([x,y,w,h,this.fillStyle]);}});
 return pixels;
}
test('front ears can be hidden independently without painting across the face',()=>{
 const ear=id=>marks(c=>drawTurnaroundEars(c,p,0,look.skin,name=>name===id));
 const left=ear('earL'),right=ear('earR');
 assert.ok(left.length&&right.length);
 assert.ok(left.every(([x,,w])=>x+w<0));
 assert.ok(right.every(([x])=>x>0));
 assert.deepEqual(ear('none'),[]);
});
test('standard haired nose projects past both rear diagonals but stays hidden in the straight back view',()=>{
 for(let d=0;d<8;d++){
  const draw=enabled=>marks(c=>drawTurnaroundFace(c,p,d,look,id=>enabled&&id==='nose'));
  const off=draw(false),on=draw(true);
  assert.equal(on.length>off.length,d!==4);
  if(d===3||d===5){
   assert.equal(off.length,1,'brow stays when the nose is hidden');
   assert.ok(on.slice(1).every(([x])=>d===3?x<0:x>0));
  }else assert.deepEqual(off,[]);
 }
});

test('bald rear turns show only a brow tip and separate nose, with neither visible from behind',()=>{
 for(let d=0;d<8;d++){
  const face=show=>marks(c=>drawTurnaroundFace(c,p,d,look,id=>show&&id==='nose',true));
  const hidden=face(false),shown=face(true);
  if(d===4)assert.deepEqual(shown,[]);
  else assert.ok(shown.length>hidden.length);
  if(d===3||d===5){
   assert.equal(hidden.length,1);
   assert.deepEqual(marks(c=>drawTurnaroundFace(c,p,d,look,()=>true,true)),shown);
   assert.ok(shown.every(([x,,w])=>d===3?x+w<0:x>0));
  }
 }
});

test('bald silhouettes reflect across paired turns and ears remain separate on the pixel grid',()=>{
 const silhouette=d=>marks(c=>drawTurnaroundSkull(c,p.head,d,look.skin,undefined,false,true))
   .filter(row=>row[4]==='#361e17').map(row=>row.slice(0,4));
 for(let d=1;d<=3;d++)assert.deepEqual(silhouette(8-d),silhouette(d).map(([x,y,w,h])=>[-x-w,y,w,h]));
 for(const id of ['earL','earR']){
  const ear=marks(c=>drawTurnaroundEars(c,p,0,look.skin,name=>name===id,undefined,true));
  assert.ok(ear.length);
  for(const [x,y,w,h] of ear){
   assert.ok(id==='earL'?x+w<0:x>0);
   assert.ok([x,y,w,h].every(n=>Number.isInteger(n*4)));
  }
 }
});

test('both profile mouths survive half-unit sampling, and diagonal eyes share a baseline',()=>{
 for(const d of [2,6]){
  const mouth=marks(c=>drawTurnaroundFace(c,{...p,mouth:{x:4,y:2.5}},d,look,id=>id==='mouth'));
  assert.ok(mouth.some(([, ,width,height])=>width>=1&&height>=.5));
 }
 for(const d of [1,7]){
  const far=d===1?'eyeL':'eyeR',near=d===1?'eyeR':'eyeL';
  const points={...p,[near]:{x:1,y:0},[far]:{x:4.5,y:-.5}};
  const eye=id=>marks(c=>drawTurnaroundFace(c,points,d,look,name=>name===id)).find(row=>row[4]==='#281818');
  assert.equal(eye(far)[1],eye(near)[1]);
  assert.ok(eye(far)[2]<eye(near)[2]);
 }
});

test('profile eyes clear the outline and rear ears have a distinct inner edge',()=>{
 for(const d of [2,6]){
  const sign=d===2?-1:1,id=d===2?'eyeL':'eyeR';
  const points={...p,[id]:{x:sign*4,y:0}};
  const eye=marks(c=>drawTurnaroundFace(c,points,d,look,name=>name===id)).find(row=>row[4]==='#281818');
  assert.ok(Math.abs(eye[0]+eye[2]/2)<4);
 }
 for(const d of [3,4,5]){
  const ear=marks(c=>drawTurnaroundEars(c,p,d,look.skin,id=>id==='earR'));
  assert.ok(new Set(ear.map(row=>row[4])).size>=3);
 }
});

test('fractional ear anchors paint only whole pixels on the 4x head tile',()=>{
 const points={...p,earL:{x:-5.12,y:.42},earR:{x:5.12,y:.42}};
 for(let d=0;d<8;d++){
  const cells=marks(c=>drawTurnaroundEars(c,points,d,look.skin,()=>true));
  assert.ok(cells.length);
  for(const cell of cells)assert.ok(cell.slice(0,4).every(value=>Number.isInteger(value*4)), 'unaligned ear at facing '+d);
 }
});
