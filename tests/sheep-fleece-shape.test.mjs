import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {BRINEBELL_RIGS} from '../src/brinebell-rigs.mjs';
const subject=BRINEBELL_RIGS.brinebell_sheep;
const sheepPixels=(d,growth,blackWool=false,frame=0,action='freeze')=>{
 const pixels=new Map(),c={fillStyle:'#000000',fillRect(x,y,w,h){
  assert.ok([x,y,w,h].every(Number.isInteger),'native pixel grid');
  for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)pixels.set(`${i},${j}`,this.fillStyle);
 }};
 const a=d*Math.PI/4;
 subject.draw(c,{woolGrowth:growth,blackWool,faceX:-Math.sin(a),faceY:Math.cos(a),moving:action==='walk',animationAction:action,playerFrame:frame},0);
 return pixels;
};
const bounds=p=>{
 const xs=p.map(v=>v[0]),ys=p.map(v=>v[1]);return {w:Math.max(...xs)-Math.min(...xs)+1,h:Math.max(...ys)-Math.min(...ys)+1};
};
const woolColors=new Set(['#dfd7bf','#f3eddc','#f0e7d2']);
const hoofColors=new Set(['#4b4542','#776c60','#373638','#332f30']);
const fleeceBounds=p=>bounds([...p].filter(([,v])=>woolColors.has(v)).map(([k])=>k.split(',').map(Number)));
const visible=(p,palette)=>[...p.values()].filter(v=>palette.has(v)).length;

test('grown fleece is longitudinal in true side views and foreshortens naturally at the ends',()=>{
 for(const d of [2,6]){
  const {w,h}=fleeceBounds(sheepPixels(d,1));assert.ok(w/h>=1.4,`fleece profile ${d}: ${w}×${h}`);
 }
 for(const d of [0,4]) assert.ok(fleeceBounds(sheepPixels(d,1)).w<=23,`end-on fleece does not balloon sideways: ${d}`);
});

test('fleece grows noticeably in all eight native facings without hiding the face or hooves',()=>{
 for(let d=0;d<8;d++){
  const sizes=[0,.5,1].map(g=>sheepPixels(d,g).size);
  assert.ok(sizes[0]<sizes[1]&&sizes[1]<sizes[2],`growth ${d}: ${sizes}`);
  const full=sheepPixels(d,1);
  assert.ok(visible(full,hoofColors)>=15,`visible hoof detail ${d}`);
  assert.ok(visible(full,new Set(['#51443e','#d4b596']))>=25,`visible face detail ${d}`);
 }
});

test('freshly shorn stock sheep keep the exact Alpha 287 native raster in eight facings',()=>{
 const hash=createHash('sha256');for(let d=0;d<8;d++)hash.update(JSON.stringify([...sheepPixels(d,0)].sort()));
 assert.equal(hash.digest('hex'),'21433af0fd759ab90660e1efd08ffee2ad95561ce42a10f0d00c37e78fcbdbd1');
});

test('black wool and a complete walking cycle stay articulated and grounded',()=>{
 const frames=subject.data.clips.walk.length;
 for(let d=0;d<8;d++)for(const black of [false,true]){
  for(let i=0;i<8;i++){
   const p=sheepPixels(d,1,black,i*frames/8,'walk');
   assert.ok(p.size>200&&visible(p,hoofColors)>5,`sheep gait ${d}/${black}/${i}`);
   assert.ok(black?visible(p,new Set(['#55545a','#85818a','#65616a']))>100:visible(p,woolColors)>100);
  }
  assert.deepEqual(sheepPixels(d,1,black,0,'walk'),sheepPixels(d,1,black,frames,'walk'),'loop wrap');
 }
});
