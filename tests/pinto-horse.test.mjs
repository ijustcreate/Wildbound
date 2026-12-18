import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultPintoHorseMotion,pintoHorsePose,validatePintoHorseMotion} from '../src/pinto-horse-rig.mjs';

const gaits=['walk','trot','run','gallop'];
const feet=['frontHoofL','frontHoofR','rearHoofL','rearHoofR'];
const length=(a,b)=>Math.hypot(...a.map((value,index)=>value-b[index]));
const pose=(clip,frame,model)=>pintoHorsePose({animationAction:clip,playerFrame:frame},0,model);

test('each ground gait plants and releases all four hooves through a closed stride',()=>{
 const model=defaultPintoHorseMotion();
 assert.ok(validatePintoHorseMotion(model));
 for(const gait of gaits){
  const clip=model.clips[gait],positions=clip.keys.map(({frame})=>pose(gait,frame,model));
  assert.ok(clip.loop,gait);
  for(const foot of feet){
   const heights=positions.map(p=>p[foot][2]);
   assert.ok(heights.every(z=>z>=1.3),`${gait} ${foot} stays above the floor`);
   assert.ok(heights.filter(z=>z===1.3).length>=3,`${gait} ${foot} has a planted stance`);
   assert.ok(Math.max(...heights)>3.5,`${gait} ${foot} lifts through its swing`);
  }
  for(const side of ['L','R']){
   for(const p of positions){
    assert.ok(Math.abs(length(p['shoulder'+side],p['elbow'+side])-9.35)<.01,gait);
    assert.ok(Math.abs(length(p['elbow'+side],p['frontFetlock'+side])-11.05)<.01,gait);
    assert.ok(Math.abs(length(p['hip'+side],p['stifle'+side])-7.7)<.01,gait);
    assert.ok(Math.abs(length(p['stifle'+side],p['hock'+side])-9.9)<.01,gait);
   }
  }
  const first=posesAtStart(gait,clip.length,model);
  for(const id of Object.keys(first[0]))assert.ok(length(first[0][id],first[1][id])<.002,`${gait} seamless ${id}`);
 }
});

function posesAtStart(clip,cycle,model){
 return [pose(clip,0,model),pose(clip,cycle-.0001,model)];
}

test('speed selects walk, trot, run and gallop and the astral wing joints remain connected',()=>{
 const model=defaultPintoHorseMotion();
 for(const [speed,gait] of [[25,'walk'],[95,'trot'],[208,'run'],[289,'gallop']]){
  assert.deepEqual(pintoHorsePose({moving:true,moveSpeed:speed,playerFrame:5},0,model),pose(gait,5,model));
 }
 for(const action of ['fly','glide','takeoff','land']){
  for(const {frame} of model.clips[action].keys){
   const p=pose(action,frame,model);
   for(const side of ['L','R']){
    assert.ok(Math.abs(length(p['wingRoot'+side],p['wingElbow'+side])-15)<.006,action);
    assert.ok(Math.abs(length(p['wingElbow'+side],p['wingWrist'+side])-20)<.006,action);
    assert.ok(Math.abs(length(p['wingWrist'+side],p['wingTip'+side])-13)<.006,action);
   }
  }
 }
});

test('idle horses stand squarely without knee reversal or foot drift between keys',()=>{
 const model=defaultPintoHorseMotion(),start=pose('idle',0,model);
 for(let frame=0;frame<=model.clips.idle.length;frame+=.125){
  const p=pose('idle',frame,model);
  for(const id of feet)assert.deepEqual(p[id],start[id]);
  for(const side of ['L','R']){
   const a=p['shoulder'+side],b=p['elbow'+side],c=p['frontFetlock'+side];
   const line=a[1]+(c[1]-a[1])*(b[2]-a[2])/(c[2]-a[2]);
   assert.ok(line-b[1]>.3 && line-b[1]<.9);
   assert.ok(Math.abs(length(a,b)-9.35)<.01);
   assert.ok(Math.abs(length(b,c)-11.05)<.01);
  }
 }
});
