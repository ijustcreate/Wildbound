import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {defaultNightMotion,nightFrame,nightMotions,replaceNightMotion} from '../src/night-rigs.mjs';
import {captureLayers,capturedLayers,releaseLayers,renderLayers} from '../src/render-order.mjs';
import {drawElephantPixels} from '../src/elephant-pixels.mjs';
import {poseAt} from '../src/player-motion.mjs';
import {creatureRenderSize} from '../src/render-settings.mjs';
const stored=JSON.parse(fs.readFileSync(new URL('../authored/rigs.json',import.meta.url))).nightMotions;
const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
for(const kind of ['elephant','zebra']){
 test(kind+' stock rig upgrades in memory without overwriting edited keys or artwork',()=>{
  const before=structuredClone(nightMotions[kind]);
  try{
   replaceNightMotion(kind,stored[kind]);
   const model=nightMotions[kind];
   assert.equal(model.herdFit,kind==='elephant'?3:1);
   assert.deepEqual(model.clips.charge,defaultNightMotion(kind).clips.charge);
   const edit=structuredClone(stored[kind]);
   edit.clips.charge.keys[0].joints.chest=[2,1,3];
   edit.palette.body='#aa4488';
   replaceNightMotion(kind,edit);
   assert.deepEqual(model.clips.charge,edit.clips.charge);
   assert.equal(model.palette.body,edit.palette.body);
  }finally{replaceNightMotion(kind,before);}
 });
 for(const action of ['walk','run','charge'])test(kind+' '+action+' plants every foot and keeps the knee bend through wrap',()=>{
  const model=defaultNightMotion(kind),clip=model.clips[action];
  const frameAt=x=>nightFrame(kind,{state:'stampede',step:x*.13},0,model);
  const distance=clip.stride*creatureRenderSize(kind)/48;
  if(action==='charge')assert.ok(Math.abs(frameAt(distance)-clip.length)<1e-6);
  assert.deepEqual(poseAt(model,action,0),poseAt(model,action,clip.length));
  for(const s of ['L','R'])for(const front of [false,true]){
   const [root,mid,end]=(front?['shoulder','elbow','frontPaw']:['hip','knee','rearPaw']).map(n=>n+s);
   const floor=model.joints[end].position[2];
   let planted=0;
   for(let i=0;i<clip.length*2;i++){
    const pose=poseAt(model,action,i/2),a=pose[root],b=pose[mid],f=pose[end];
    const next=poseAt(model,action,(i+1)/2)[end];
    assert.ok(f[2]>=floor-.001);
    if(Math.abs(f[2]-floor)<.001&&Math.abs(next[2]-floor)<.001){
     planted++;
     assert.ok(Math.abs(f[1]-next[1]-clip.stride/(2*clip.length))<.002);
    }
    const bend=(b[1]-a[1])*(a[2]-f[2])-(a[2]-b[2])*(f[1]-a[1]);
    assert.ok(front||kind==='elephant'?bend>0:bend<0,mid+' frame '+i/2);
    for(const [u,v] of [[root,mid],[mid,end]]){
     const length=dist(model.joints[u].position,model.joints[v].position);
     assert.ok(Math.abs(dist(pose[u],pose[v])-length)<length*.09,kind+' '+u+' '+i);
    }
   }
   assert.ok(planted>=6);
  }
 });
}

test('elephant soles stay flat, with mirrored toe blocks only on the visible front of the foot',()=>{
 const m=defaultNightMotion('elephant'),pen={fillRect(){}};
 captureLayers(m);
 try{
  for(const action of ['walk','run'])for(let d=0;d<8;d++){
   drawElephantPixels(pen,m,poseAt(m,action,3.5),d);
   const legs=capturedLayers(m,d).filter(layer=>layer.id.includes(' leg '));
   assert.equal(legs.length,4);
   for(const {sprite:s} of legs){
    const pixel=(x,y)=>s.palette[s.pixels[(y-s.y)*s.width+x-s.x]];
    assert.equal(s.y+s.height-1,2);
    for(let x=-4;x<=4;x++)assert.equal(pixel(x,2),m.palette.outline);
    const toes=[];
    for(let x=-4;x<=4;x++)if(['#dacdb2','#859697'].includes(pixel(x,1))){
     assert.equal(pixel(x,0),pixel(x,1));
     toes.push(x);
    }
    assert.equal(toes.length,[6,6,4,0,0,0,4,6][d]);
    if(d===2)assert.deepEqual(toes,[-4,-3,-1,0]);
    if(d===6)assert.deepEqual(toes,[0,1,3,4]);
   }
  }
 }finally{releaseLayers(m);}
});

test('elephant profiles keep a continuous tail and mirrored layer order throughout each stride',()=>{
 const m=defaultNightMotion('elephant'),pen={fillRect(){}};
 const tail=['tailBase','tailMid','tailTip'].map(n=>'Elephant tail '+n);
 const expected=['Elephant ear far','Rear leg far','Front leg far',...tail,'Elephant body',
  'Rear leg near','Front leg near','Elephant head','Elephant ear near',
  'Elephant trunk base','Elephant trunk middle','Elephant trunk tip','Elephant tusk near','Elephant eye near'];
 for(const clip of ['idle','walk','run','charge']){
  for(let frame=0;frame<m.clips[clip].length;frame+=.5){
   const pose=poseAt(m,clip,frame);
   for(const d of [2,6]){
    drawElephantPixels(pen,m,pose,d);
    const near=d===2?'R':'L';
    const layers=renderLayers(m,d).map(id=>id.replace(/[LR]$/,side=>side===near?'near':'far'));
    assert.deepEqual(layers,expected,clip+' frame '+frame+' direction '+d);
   }
  }
 }
});

test('elephant running head tips downward and dust follows each rear foot leaving the ground',async()=>{
 const {drawElephantGround}=await import('../src/elephant-ground.mjs');
 const model=defaultNightMotion('elephant');
 for(const action of ['walk','run','charge']){
  const clip=model.clips[action],running=action!=='walk';
  const nose=poseAt(model,action,0);
  const pitch=Math.atan2(nose.jaw[2]-nose.head[2],nose.jaw[1]-nose.head[1]);
  assert.ok(Math.abs(pitch+Math.PI/4+(running?Math.PI/30:0))<.001);
  for(const t of [0,.4,.5,.9]){
   const grains=[];
   const pen={save(){},restore(){},scale(){},translate(){},fillRect(x,y){grains.push([x,y]);}};
   drawElephantGround(pen,{kind:'elephant',animationAction:action,faceX:1,faceY:0,playerFrame:clip.length*t},0,48,{x:0,y:1},215,false);
   assert.equal(grains.length,running&&(t===0||t===.5)?5:0);
   assert.ok(grains.every(([x])=>x<0));
  }
 }
});

test('elephant ears show only gray backs from behind and the far tusk passes behind the trunk',()=>{
 const m=defaultNightMotion('elephant'),pen={fillRect(){}};
 captureLayers(m);
 try{
  for(const action of ['idle','walk','run','charge'])for(const t of [0,.25,.5,.75])for(let d=0;d<8;d++){
   drawElephantPixels(pen,m,poseAt(m,action,m.clips[action].length*t),d);
   const ears=capturedLayers(m,d).filter(layer=>layer.id.startsWith('Elephant ear '));
   assert.equal(ears.length,2);
   for(const {id,sprite} of ears){
    const inner=d<2||d>6||d===2&&id.endsWith('R')||d===6&&id.endsWith('L');
    assert.equal(sprite.palette.includes('#bc9990'),inner,id+' direction '+d);
   }
   const eyes=renderLayers(m,d).filter(id=>id.startsWith('Elephant eye '));
   assert.equal(eyes.length,[2,2,1,0,0,0,1,2][d]);
   if(d===1||d===7){
    const layers=renderLayers(m,d),trunk=layers.indexOf('Elephant trunk base');
    assert.ok(layers.indexOf('Elephant tusk '+(d===1?'L':'R'))<trunk);
    assert.ok(layers.indexOf('Elephant tusk '+(d===1?'R':'L'))>trunk);
   }
  }
 }finally{releaseLayers(m);}
});
