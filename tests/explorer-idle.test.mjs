import test from 'node:test';
import assert from 'node:assert/strict';
import {explorerIdleBeat} from '../src/explorer-idle.mjs';
import {LocomotionHistory} from '../src/native-locomotion.mjs';
import {defaultNativePlayerMotion,replacePlayerMotion,playerPose} from '../src/player-motion.mjs';

test('idle phrase breathes three ways and rotates gestures after thirty seconds',()=>{
 assert.deepEqual([1,5,8].map(t=>explorerIdleBeat(t).breath),[0,1,2]);
 assert.deepEqual([29.99,30,34,50,70,90].map(t=>explorerIdleBeat(t).gesture),[null,'look',null,'scuff','stretch','look']);
 const history=new LocomotionHistory();
 const actor={id:1,x:0,y:0,faceY:1};
 for(let i=0;i<=310;i++)assert.equal(history.sample(actor,i/10,'idle',0).idleSeconds,i/10);
 assert.equal(history.sample(actor,31.1,'run',1).idleSeconds,null);
 assert.equal(history.sample(actor,31.2,'idle',0).idleSeconds,0);
 assert.equal(history.sample({...actor,attack:.2},31.3,'slash',0).idleSeconds,null);
 assert.equal(history.sample(actor,31.4,'idle',0).idleSeconds,0);
 assert.equal(history.sample({...actor,faceX:1},31.5,'idle',0).idleSeconds,0);
});

test('idle holds left foot and collar, lifts right boot only to scuff, and yields to movement',()=>{
 replacePlayerMotion(defaultNativePlayerMotion());
 const actor={device:0,hp:100,playerFrame:0};
 const rest=playerPose(actor,0);
 for(let i=0;i<75*15;i++){
  const explorerIdle=explorerIdleBeat(i/15),pose=playerPose({...actor,explorerIdle},0);
  assert.deepEqual(pose.footL,rest.footL);
  if(explorerIdle.gesture!=='scuff')assert.deepEqual(pose.footR,rest.footR);
  assert.ok(pose.head[2]-(pose.shoulderL[2]+pose.shoulderR[2])/2<6.651);
  assert.ok(Object.values(pose).flat().every(Number.isFinite));
 }
 const beat=explorerIdleBeat(51.5);
 assert.ok(playerPose({...actor,explorerIdle:beat},0).footR[2]>rest.footR[2]+3);
 assert.deepEqual(playerPose({...actor,moving:true,explorerIdle:beat},0),playerPose({...actor,moving:true},0));
});
