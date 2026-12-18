import test from 'node:test';
import assert from 'node:assert/strict';
import {playerSquints} from '../src/player-motion.mjs';
import {drawTurnaroundSkull,drawTurnaroundEars,drawTurnaroundFace,drawTurnaroundGlasses} from '../src/explorer-turnaround-art.mjs';

const p={head:{x:0,y:0},earL:{x:-5,y:.5},earR:{x:5,y:.5},nose:{x:0,y:3}};
const look={skin:'#d9ab76',hairColor:'#593923',facialHair:'none'};
test('player expression follows attack and hit timers, including a hit during another pose',()=>{
 const actor={kind:'player',hp:10};
 assert.equal(playerSquints(actor),false);
 for(const state of [{attack:.2},{hit:.1},{hit:.1,animationAction:'walk'},{attack:.1,attackClip:'custom'},
   ...['attack','hurt','punch_left','uppercut','swipe_big','ranged','cast'].map(animationAction=>({animationAction}))]){
  assert.equal(playerSquints({...actor,...state}),true);
 }
 for(const state of [{attack:0,hit:0},{sleeping:1,hit:.1},{hp:0,attack:.2},{kind:'npc',hit:.1},{blocking:true}]){
  assert.equal(playerSquints({...actor,...state}),false);
 }
});
test('squint narrows both eyes and replaces smile corners with a single mouth stroke',()=>{
 const points={...p,eyeL:{x:-2,y:0},eyeR:{x:2,y:0},mouth:{x:0,y:3.5}};
 for(const bald of [false,true]){
  const draw=squint=>marks(c=>drawTurnaroundFace(c,points,0,{...look,face:'glasses',squint},id=>id!=='nose',bald));
  const rest=draw(false),active=draw(true);
  const whites=rows=>rows.filter(row=>row[4]==='#fff9e9');
  assert.equal(whites(active).length,2);
  assert.ok(whites(active).every(row=>row[3]<whites(rest)[0][3]));
  assert.equal(active.filter(row=>row[1]>=2.5).length,1);
  assert.deepEqual(draw(false),rest);
 }
});
test('compact lens rims stay outside the whites on both head grids',()=>{
 for(const bald of [true,false])for(const d of [0,1,2,6,7]){
  const points={...p,eyeL:{x:d===1?-4.5:d===2?-4:-2,y:d===1?-.5:d===2?-1:0},
   eyeR:{x:d===7?4.5:d===6?4:2,y:d===7?-.5:d===6?-1:0}};
  const glasses={...look,face:'glasses'};
  const show=id=>id==='eyeL'&&d!==6||id==='eyeR'&&d!==2;
  const rims=marks(c=>drawTurnaroundGlasses(c,points,d,glasses,show,bald));
  const eyes=marks(c=>drawTurnaroundFace(c,points,d,glasses,show,bald)).filter(row=>row[4]==='#fff9e9');
  assert.ok(eyes.length&&rims.length);
  for(const [x,y,w,h] of eyes)for(const [a,b,r,s] of rims){
   assert.ok(x+w<=a||x>=a+r||y+h<=b||y>=b+s,'rim crosses eye at '+d+' bald='+bald);
  }
 }
});
test('profile moustaches follow the visible lip and leave the rear clear',()=>{
 const style={...look,face:'glasses',facialHair:'moustache'};
 for(const d of [2,6]){
  const sign=d===2?-1:1;
  const hair=marks(c=>drawTurnaroundFace(c,{...p,mouth:{x:sign*4,y:2.5}},d,style,()=>false));
  assert.ok(hair.length&&hair.every(([x,,w])=>(x+w/2)*sign>2));
 }
 assert.deepEqual(marks(c=>drawTurnaroundFace(c,p,4,style,()=>true)),[]);
});
test('classic eyes retain whites, iris color and highlights only when open',()=>{
 const points={...p,eyeL:{x:-2,y:0},eyeR:{x:2,y:0}};
 for(const bald of [false,true]){
  const colors=(d,options)=>marks(c=>drawTurnaroundFace(c,points,d,
    {...look,face:'classic',...options},id=>id.startsWith('eye'),bald)).map(row=>row[4]);
  for(const d of [0,1,2,6,7]){
   const open=colors(d,{}),custom=colors(d,{eyeColor:'#4086da'}),closed=colors(d,{eyesClosed:true});
   for(const color of ['#fff9e9','#32804d','#ffffff']){
    assert.ok(open.includes(color));
    assert.ok(!closed.includes(color));
   }
   assert.ok(custom.includes('#4086da')&&!custom.includes('#32804d'));
  }
  for(const d of [3,4,5])assert.ok(!colors(d,{}).includes('#fff9e9'));
 }
});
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
  // The sclera spans the full eye, while the rounded top lash is inset.
  const eye=id=>marks(c=>drawTurnaroundFace(c,points,d,look,name=>name===id)).find(row=>row[4]==='#fff9e9');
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

test('elf tips sweep outward in front and rear views and behind the cheek in profile',()=>{
 for(const [d,id,side] of [[0,'earL',-1],[0,'earR',1],[1,'earL',1],[2,'earL',1],
   [3,'earL',-1],[4,'earL',1],[4,'earR',-1],[5,'earR',1],[6,'earR',-1],[7,'earR',-1]]){
  const points={...p,[id]:{x:side*3.12,y:.42}};
  const cells=marks(c=>drawTurnaroundEars(c,points,d,look.skin,name=>name===id,'elf'));
  const center=([x,,w])=>x+w/2;
  const tip=cells.reduce((a,b)=>a[1]<b[1]?a:b);
  const root=cells.reduce((a,b)=>a[1]>b[1]?a:b);
  const sweep=side*(center(tip)-center(root));
  assert.ok(d===0?sweep>=1.75:sweep>2,'tip direction at '+d);
  if(d===0)for(const [x,,w] of cells){
   assert.ok((side===1?x:-x-w)>=3,'front root reaches into cheek');
  }
  if(d>=3&&d<=5){
   const edge=([x,,w])=>side===1?x:-x-w;
   const inner=Math.min(...cells.map(edge));
   const bridge=cells.filter(cell=>edge(cell)===inner);
   assert.ok(bridge.length>=2);
   assert.ok(bridge.every(cell=>cell[4]==='#d1a173'),'ink at rear attachment');
  }
  for(const cell of cells)assert.ok(cell.slice(0,4).every(v=>Number.isInteger(v*4)));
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
