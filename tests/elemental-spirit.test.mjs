import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultCreatureMotion,legacyCreatureMotion,upgradeCreatureMotion,validateCreatureMotion,creatureAction,creatureFrame} from '../src/creature-motion.mjs';
import {elementalVariant} from '../src/elemental-spirit-motion.mjs';
import {elementalLightSources} from '../src/elemental-lights.mjs';
import {CREATURE_PACK} from '../src/creature-packs/constructs.mjs';
import {poseAt,directionVector,facingIndex} from '../src/player-motion.mjs';

test('all elemental kinds retain editor-compatible joints, no visible legs, independent animated plume and arms',()=>{
 for(const kind of ['fire_elemental','water_elemental','blaise']){
  const m=kind==='blaise'?CREATURE_PACK.subjects.blaise.data:defaultCreatureMotion(kind);
  assert.equal(m.elementalSpiritRevision,1);
  for(const n of ['footL','footR'])assert.ok(m.visibility[n].every(v=>v===false));
  for(const name of ['idle','walk','run','windup','cast','attack','recover','hurt','death']){
   const clip=m.clips[name];assert.ok(clip.length>=12);
   for(let i=0;i<clip.length;i++){
    const pose=poseAt(m,name,i);assert.ok(pose.trailTip.every(Number.isFinite));
    assert.ok(pose.handL.every(Number.isFinite));assert.ok(pose.handR.every(Number.isFinite));
   }
  }
  assert.notDeepEqual(poseAt(m,'idle',0).trailTip,poseAt(m,'idle',3).trailTip);
  assert.notDeepEqual(poseAt(m,'run',0).handL,poseAt(m,'run',3).handL);
  assert.notDeepEqual(poseAt(m,'cast',0).handR,poseAt(m,'cast',11).handR);
  for(let d=0;d<8;d++)assert.equal(facingIndex(...directionVector(d)),d);
 }
});
test('legacy elemental imports preserve custom joint, palette and motion edits but receive new channels',()=>{
 for(const kind of ['fire_elemental','water_elemental']){
  const old=legacyCreatureMotion(kind);old.joints.handL.position[0]+=3;old.palette.body='#112233';old.clips.idle.keys[0].joints.handR[0]+=2;
  const m=upgradeCreatureMotion(kind,old);
  assert.deepEqual(m.joints.handL,old.joints.handL);assert.equal(m.palette.body,'#112233');
  assert.deepEqual(m.clips.idle.keys[0].joints.handR,old.clips.idle.keys[0].joints.handR);
  assert.ok(m.clips.idle.keys[0].joints.trailMid);assert.ok(validateCreatureMotion(kind,m));
 }
});
test('live casts use current 450ms fireball timing without changing damage',()=>{
 const kind='fire_elemental',m=defaultCreatureMotion(kind),a={hp:30,fireballsAttack:.45};
 assert.equal(creatureAction(kind,a),'cast');assert.equal(creatureFrame(kind,a,400,m),0);
 a.fireballsAttack=.01;assert.ok(creatureFrame(kind,a,400,m)>m.clips.cast.length-2);
 assert.equal(creatureAction(kind,{hp:30,fireCooldown:.1}),'windup');
 assert.equal(creatureAction(kind,{hp:30,moving:true}),'run');
 assert.equal(creatureAction(kind,{hp:0}),'death');
});
test('ice uses its existing water kind with distinct frost light, alongside original fire/water and Blaise',()=>{
 assert.equal(elementalVariant({wildSpawnBiome:'ice'},'water_elemental'),'ice');
 assert.equal(elementalVariant({name:'Ice Elemental'},'water_elemental'),'ice');
 assert.equal(elementalVariant({name:'Water Elemental'},'water_elemental'),'water_elemental');
 const enemies=['water_elemental','water_elemental','fire_elemental','blaise'].map((kind,i)=>({id:i+1,x:i*10,y:0,hp:90,kind,wildSpawnBiome:i===1?'ice':undefined}));
 const lights=elementalLightSources({players:[{hp:100,x:0,y:0}],enemies});assert.equal(lights.length,4);assert.equal(new Set(lights.map(x=>x.color)).size,4);
});
