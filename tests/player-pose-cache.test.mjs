import test from 'node:test';
import assert from 'node:assert/strict';
import {playerMotion,poseAt,withPlayerPoseCache} from '../src/player-motion.mjs';
test('scoped key indexing preserves every native clip pose including fractional and looping frames',()=>{for(const name of Object.keys(playerMotion.clips))for(const frame of [-1,0,.375,4.125,1000]){const expected=poseAt(playerMotion,name,frame),actual=withPlayerPoseCache(()=>poseAt(playerMotion,name,frame));assert.deepEqual(actual,expected,name+' at '+frame);}});
test('pose results remain independent and live clip edits appear in the next paint',()=>{const model={joints:{a:{position:[0,0,0]}},clips:{idle:{length:4,loop:false,keys:[{frame:0,joints:{a:[1,2,3]}},{frame:3,joints:{a:[4,5,6]}}]}}};withPlayerPoseCache(()=>{const first=poseAt(model,'idle',0);first.a[0]=999;assert.equal(poseAt(model,'idle',0).a[0],1);});model.clips.idle.keys[0].joints.a[0]=20;assert.equal(withPlayerPoseCache(()=>poseAt(model,'idle',0)).a[0],20);assert.throws(()=>withPlayerPoseCache(()=>{throw Error('paint');}));model.clips.idle.keys[0].joints.a[0]=30;assert.equal(poseAt(model,'idle',0).a[0],30);});


test('compiled tracks follow timeline and sparse joint edits across paints',()=>{
 const keys=[{frame:0,joints:{a:[1,0,0]}},{frame:4,joints:{a:[5,0,0]}}];
 const model={joints:{a:{position:[0,0,0]},b:{position:[0,1,0]}},clips:{idle:{length:8,loop:true,keys}}};
 const compare=()=>{for(const t of [-.5,0,1.25,4,8]){
   assert.deepEqual(withPlayerPoseCache(()=>poseAt(model,'idle',t)),poseAt(model,'idle',t));
 }};
 compare();
 keys[0].frame=6;compare();
 keys[1].joints={b:[3,2,1]};compare();
 keys[0]={frame:1,joints:{a:[2,0,1],b:[4,3,1]}};compare();
 keys[0].interpolation={b:'hold'};compare();
 keys.splice(0,1);compare();
});
