import test from 'node:test';
import assert from 'node:assert/strict';
import {drawScuffDust,explorerIdleBeat} from '../src/explorer-idle.mjs';
import {LocomotionHistory} from '../src/native-locomotion.mjs';
import {defaultNativePlayerMotion,replacePlayerMotion,playerPose} from '../src/player-motion.mjs';

test('idle phrase breathes three ways and resets on activity',()=>{
 assert.deepEqual([1,5,8].map(t=>explorerIdleBeat(t).breath),[0,1,2]);
 assert.deepEqual([29.99,30,34,50,70,90].map(t=>explorerIdleBeat(t).gesture),Array(6).fill(null));
 const history=new LocomotionHistory();
 const actor={id:1,x:0,y:0,faceY:1};
 for(let i=0;i<=310;i++)assert.equal(history.sample(actor,i/10,'idle',0).idleSeconds,i/10);
 assert.equal(history.sample(actor,31.1,'run',1).idleSeconds,null);
 assert.equal(history.sample(actor,31.2,'idle',0).idleSeconds,0);
 assert.equal(history.sample({...actor,attack:.2},31.3,'slash',0).idleSeconds,null);
 assert.equal(history.sample(actor,31.4,'idle',0).idleSeconds,0);
 assert.equal(history.sample({...actor,faceX:1},31.5,'idle',0).idleSeconds,0);
});

test('only look around can roll after 30 seconds, with 30 seconds between rolls',()=>{
 let rolls=0;
 const history=new LocomotionHistory(()=>++rolls===1?.8:.2);
 const actor={id:1,x:0,y:0,faceY:1};
 const starts=[];
 for(let i=0;i<=1000;i++){
  const {idleSeconds,lookAge}=history.sample(actor,i/10,'idle',0);
  if(i===300)assert.equal(rolls,0);
  if(lookAge===0)starts.push(idleSeconds);
  const beat=explorerIdleBeat(idleSeconds,lookAge==null?null:'look',lookAge);
  assert.equal(beat.gesture,lookAge==null?null:'look');
 }
 assert.equal(rolls,3);
 assert.equal(starts.length,2);
 assert.ok(starts[0]>60&&starts[1]-starts[0]>=30);
 history.sample(actor,100.1,'run',1);
 for(let i=1002;i<=1301;i++)assert.equal(history.sample(actor,i/10,'idle',0).lookAge,null);
 assert.equal(rolls,3);
});

// Explicit gestures are for Motion Lab only.
const preview=t=>t>=70?explorerIdleBeat(t,'stretch',t-70):t>=50?explorerIdleBeat(t,'scuff',t-50):explorerIdleBeat(t,'look',t-30);

test('idle holds left foot and collar, lifts right boot only to scuff, and yields to movement',()=>{
 replacePlayerMotion(defaultNativePlayerMotion());
 const actor={device:0,hp:100,playerFrame:0};
 const rest=playerPose(actor,0);
 for(let i=0;i<75*15;i++){
  const explorerIdle=preview(i/15),pose=playerPose({...actor,explorerIdle},0);
  assert.deepEqual(pose.footL,rest.footL);
  if(explorerIdle.gesture!=='scuff')assert.deepEqual(pose.footR,rest.footR);
  assert.ok(pose.head[2]-(pose.shoulderL[2]+pose.shoulderR[2])/2<6.651);
  assert.ok(Object.values(pose).flat().every(Number.isFinite));
 }
 const beat=preview(51.5);
 const contact=playerPose({...actor,explorerIdle:beat},0);
 assert.equal(contact.footR[2],rest.footR[2]);
 assert.ok(contact.footR[1]>rest.footR[1]+2);
 assert.ok(contact.head[1]>rest.head[1]+2);
 assert.ok(playerPose({...actor,explorerIdle:preview(51.8)},0).footR[2]>rest.footR[2]+2);
 assert.deepEqual(playerPose({...actor,moving:true,explorerIdle:beat},0),playerPose({...actor,moving:true},0));
});

test('dust follows ground contact and the stretch supports the opposite elbow',()=>{
 replacePlayerMotion(defaultNativePlayerMotion());
 const count=t=>{
  let n=0;
  drawScuffDust({save(){},restore(){},globalAlpha:1,fillRect(){n++}},preview(t).scuff,[0,0,0],([x,y])=>({x,y}),0);
  return n;
 };
 assert.equal(count(51.2),0);
 assert.ok(count(51.6)>1);
 assert.equal(count(52.4),0);
 const actor={device:0,hp:100,playerFrame:0};
 const pose=t=>playerPose({...actor,explorerIdle:preview(t)},0);
 const held=pose(71.6);
 assert.ok(held.handR[0]<held.shoulderL[0]);
 assert.ok(Math.hypot(...held.handL.map((v,i)=>v-held.elbowR[i]))<2.5);
 assert.ok(Math.hypot(...pose(73.19).handR.map((v,i)=>v-pose(70).handR[i]))<.01);
});
