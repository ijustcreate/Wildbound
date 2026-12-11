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
