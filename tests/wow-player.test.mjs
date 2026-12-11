import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultNativePlayerMotion,playerModelFor,playerPose,replacePlayerMotion,playerMotion,heldItemWorld,playerProjector} from '../src/player-motion.mjs';
import {WOW_EXPLORER_ACTIONS,createWoWExplorerRebind} from '../src/wow-explorer-rebind.mjs';
import {createExplorerTurnaround} from '../src/explorer-turnaround-rig.mjs';

test('gameplay uses reviewed keys, preserves other actions, and keeps hand anchors in world scale',()=>{
 const base=defaultNativePlayerMotion();
 replacePlayerMotion(base);
 const actor={device:0,x:0,y:0,faceX:0,faceY:1,animationAction:'run',playerFrame:2};
 const rig=playerModelFor(actor),study=createWoWExplorerRebind(createExplorerTurnaround(base));
 for(const name of Object.keys(WOW_EXPLORER_ACTIONS))assert.deepEqual(rig.clips[name].keys,study.clips[name].keys);
 assert.deepEqual(Object.keys(rig.clips).sort(),Object.keys(base.clips).sort());
 for(const [animationAction,clip] of Object.entries(rig.clips)){
  for(const playerFrame of [0,clip.length/2,clip.length-1]){
   const pose=playerPose({...actor,animationAction,playerFrame},0);
   assert.ok(Object.values(pose).flat().every(Number.isFinite),animationAction);
  }
 }
 const point=playerProjector(rig)(playerPose(actor,0).handR,0);
 const hand=heldItemWorld(actor,'hand1',0,playerMotion,48);
 assert.equal(hand.x,point.x*rig.gameplayScale);
 assert.equal(hand.y,point.y*rig.gameplayScale);
 assert.equal(playerModelFor({kind:'npc'}).wowRebound,undefined);
 assert.equal(playerModelFor({rigOverride:true}),playerMotion);
 base.clips.run.keys[0].joints.handR[0]+=1;
 replacePlayerMotion(base);
 assert.equal(playerModelFor(actor).clips.run.bootRoll,undefined);
});

test('idle stays seated at the collar for every height and both transition directions',()=>{
 replacePlayerMotion(defaultNativePlayerMotion());
 const rig=playerModelFor({device:0});
 const gap=p=>p.head[2]-(p.shoulderL[2]+p.shoulderR[2])/2;
 for(let heightLevel=1;heightLevel<=5;heightLevel++){
  const actor={device:0,appearance:{heightLevel},animationAction:'idle'};
  for(let playerFrame=0;playerFrame<rig.clips.idle.length;playerFrame++){
   const pose=playerPose({...actor,playerFrame},0);
   assert.ok(gap(pose)<=6.65001);
  }
  for(const action of ['walk','run']){
   const sample=(to,from,weight)=>playerPose({...actor,animationAction:to,playerFrame:2,locomotionTransition:{action:from,frame:2,weight}},0);
   for(const weight of [0,.25,.5,.75,1]){
    const a=sample('idle',action,weight),b=sample(action,'idle',1-weight);
    assert.ok(Math.abs(gap(a)-gap(b))<1e-6);
    assert.ok(gap(a)<8.2);
   }
  }
 }
});

test('slash keeps the knee between hip and ankle through the full lunge',()=>{
 replacePlayerMotion(defaultNativePlayerMotion());
 const actor={device:0,animationAction:'slash'};
 for(let playerFrame=0;playerFrame<playerModelFor(actor).clips.slash.length;playerFrame+=.25){
  const pose=playerPose({...actor,playerFrame},0);
  for(const side of ['L','R']){
   const [hip,knee,foot]=['hip','knee','foot'].map(k=>pose[k+side]);
   assert.ok(hip[2]-knee[2]>3&&knee[2]-foot[2]>3);
   assert.ok(knee[1]>(hip[1]+foot[1])/2);
  }
 }
});

test('running hips stay below the chest while the feet keep the donor contact path',async()=>{
 const {default:donor}=await import('../src/oathless-captain-data.mjs');
 const {rebindWoWPose}=await import('../src/wow-explorer-rebind.mjs');
 const art=createExplorerTurnaround(defaultNativePlayerMotion());
 const rig=createWoWExplorerRebind(art);
 for(const key of donor.clips.run.keys){
  const source=Object.fromEntries(Object.entries(donor.joints).map(([id,j])=>[id,j.position.map((v,i)=>v+(key.joints[id]?.[i]||0))]));
  const original=rebindWoWPose(source,art);
  const pose=playerPose({animationAction:'run',playerFrame:key.frame},0,rig);
  assert.ok(Math.abs(pose.pelvis[1]-pose.chest[1])<.5);
  for(const side of ['L','R']){
   const foot='foot'+side,hip='hip'+side;
   assert.ok(Math.abs(pose[hip][1]-original[hip][1]-1.2)<1e-6);
   assert.ok(pose[foot].every((v,i)=>Math.abs(v-original[foot][i])<1e-6));
  }
 }
});
