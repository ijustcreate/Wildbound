import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {defaultNativePlayerMotion,upgradePlayerToNative,validatePlayerMotion,poseAt,playerPose,playerGaitBootRoll} from '../src/player-motion.mjs';
import {completeHumanoidActions} from '../src/native-humanoid-base.mjs';
import {createExplorerTurnaround} from '../src/explorer-turnaround-rig.mjs';
import {BRINEBELL_RIGS} from '../src/brinebell-rigs.mjs';
import captain from '../src/oathless-captain-data.mjs';

test('native player retains a valid editable action library and fixed segment lengths',()=>{
 const m=defaultNativePlayerMotion();assert.equal(m.nativeHumanoidRevision,1);assert.ok(validatePlayerMotion(m));
 for(const action of Object.keys(m.clips))for(const frame of [0,Math.floor(m.clips[action].length/2),m.clips[action].length-1]){
  const p=playerPose({animationAction:action,playerFrame:frame,equipment:{}},0,m);
  assert.ok(Object.values(p).flat().every(Number.isFinite));
  for(const side of ['L','R'])for(const [a,b] of [['shoulder','elbow'],['elbow','hand'],['hip','knee'],['knee','foot']]){
   const len=(x,y)=>Math.hypot(...x.map((v,i)=>v-y[i]));
   const rest=len(m.joints[a+side].position,m.joints[b+side].position);
   const locomotion=['idle','walk','run'].includes(action);
   const fit=locomotion&&a==='shoulder'?1.075:locomotion&&a==='elbow'?1.16:1;
   assert.ok(Math.abs(len(p[a+side],p[b+side])-rest*fit)<.01,action+' '+a+side);
  }
 }
});
test('migration is idempotent and retains custom source keys and wearable overrides',()=>{
 const old=JSON.parse(readFileSync(new URL('../authored/rigs.json',import.meta.url))).player;
 old.clips.cast.keys[0].joints.handR[0]+=.1;
 old.wearables.test={2:{x:3,pixels:[null,'#ffffff']}};
 const before=structuredClone(old),m=upgradePlayerToNative(old);
 assert.deepEqual(old,before);assert.equal(m.nativeHumanoidRevision,1);
 assert.deepEqual(m.nativeHumanoidSource.preservedClips.cast,before.clips.cast);
 assert.deepEqual(m.wearables.test,before.wearables.test);
 assert.deepEqual(upgradePlayerToNative(m),m);
});

test('stock idle hangs the hands below the belt and supports nearly straight legs',()=>{
 const source=JSON.parse(readFileSync(new URL('../authored/rigs.json',import.meta.url))).player;
 const model=upgradePlayerToNative(source);
 for(const {frame} of model.clips.idle.keys){
  const pose=poseAt(model,'idle',frame);
  for(const side of ['L','R']){
   const [hip,knee,foot]=['hip','knee','foot'].map(n=>pose[n+side]);
   assert.ok(pose['hand'+side][2]<pose.pelvis[2]-.5);
   assert.ok(knee[1]-(hip[1]+foot[1])/2<1.25);
   assert.ok(foot.every((v,i)=>Math.abs(v-model.joints['foot'+side].position[i])<1e-6));
  }
 }
 const custom=structuredClone(model);
 custom.clips.idle.keys[0].joints.handR[2]+=.25;
 assert.deepEqual(upgradePlayerToNative(custom).clips.idle,custom.clips.idle);
});
test('Captain gains every missing player action without replacing donor keys',()=>{
 const target=structuredClone(captain),idle=structuredClone(target.clips.idle),player=defaultNativePlayerMotion();
 completeHumanoidActions(target,player);
 assert.deepEqual(target.clips.idle,idle);
 for(const name of Object.keys(player.clips)){
  assert.ok(target.clips[name],name);assert.ok(Object.values(poseAt(target,name,1)).flat().every(Number.isFinite));
 }
});

test('turnaround study uses editable proportions and preserves the live player rig',()=>{
 const base=defaultNativePlayerMotion(),original=structuredClone(base);
 const study=createExplorerTurnaround(base);
 assert.ok(validatePlayerMotion(study));
 for(const id of ['shoulderR','elbowR','handR','hipR','kneeR','footR']){
  const rest=study.joints[id].position;
  const standing=poseAt(study,'idle',0)[id];
  assert.ok(standing.every((n,i)=>Math.abs(n-rest[i])<1e-5),id);
 }
 assert.ok(Math.abs(study.joints.hipR.position[0]-study.joints.kneeR.position[0])<.2);
 assert.equal(study.joints.shoulderR.position[0],4.05*1.15);
 assert.equal(study.joints.hipL.position[0],-2.28*1.15);
 assert.ok(study.joints.footR.position[2]>base.joints.footR.position[2]);
 for(const action of ['walk','run']){
  assert.ok(study.clips[action].stride<base.clips[action].stride,action);
  const wristTravel=[];
  for(let frame=0;frame<=study.clips[action].length;frame+=.5){
   const pose=poseAt(study,action,frame);
   assert.ok(Math.min(pose.footL[2],pose.footR[2])>=study.joints.footL.position[2]-.1,action+' '+frame);
   if(action==='walk'){
    assert.ok(pose.pelvis[2]>=study.joints.pelvis.position[2]-.4,'pelvis remains near standing height');
    for(const side of ['L','R'])assert.ok(pose['hip'+side][2]>=study.joints['hip'+side].position[2]-.75,'walk hip '+side);
   }
   for(const side of ['L','R']){
    const hand=pose['hand'+side],shoulder=pose['shoulder'+side];
    assert.ok(hand[2]-pose.pelvis[2]<(action==='walk'?1:2.25),action+' '+frame+' hand '+side);
    wristTravel.push(hand[1]-shoulder[1]);
   }
  }
  assert.ok(Math.min(...wristTravel)<-1&&Math.max(...wristTravel)>1,action+' keeps a forward and back swing');
 }
 for(const [action,clip] of Object.entries(base.clips)){
  assert.equal(study.clips[action].length,clip.length,action);
  assert.equal(study.clips[action].fps,clip.fps,action);
 }
 assert.deepEqual(base,original);
});

test('Brinebell humanoids inherit the upright walk and keep their named trade motions',()=>{
 const cast=Object.values(BRINEBELL_RIGS).filter(({data})=>!data.type);
 assert.equal(cast.length,15);
 for(const {data} of cast){
  assert.equal(data.explorerTurnaround,true,data.name);
  assert.ok(poseAt(data,'walk',2).pelvis[2]>=data.joints.pelvis.position[2]-.4,data.name);
  assert.ok(Object.keys(data.clips).length>Object.keys(defaultNativePlayerMotion().clips).length,data.name);
 }
});

test('stock gaits and transitions keep knees forward and boots within anatomical roll',()=>{
 const study=createExplorerTurnaround(defaultNativePlayerMotion());
 const sample=(action,frame,transition)=>{
  const actor={hp:100,moving:action!=='idle',walking:action==='walk',playerFrame:frame,equipment:{},locomotionTransition:transition};
  const pose=playerPose(actor,0,study);
  for(const side of ['L','R']){
   const [hip,knee,ankle]=['hip','knee','foot'].map(name=>pose[name+side]);
   const ratio=(knee[2]-hip[2])/(ankle[2]-hip[2]);
   assert.ok(knee[1]>hip[1]+ratio*(ankle[1]-hip[1]),'knee stays forward at '+action+' '+frame);
   if(!transition)assert.ok(Math.abs(knee[0]-hip[0]-ratio*(ankle[0]-hip[0]))<.12,'knee stays in the walking plane at '+frame);
   const planted=!transition&&ankle[2]-study.joints['foot'+side].position[2]<.03;
   for(let direction=0;direction<8;direction+=.5){
    const boot=playerGaitBootRoll(actor,0,study,direction,'foot'+side);
    assert.ok(Number.isFinite(boot)&&Math.abs(boot)<=(planted?4:25),`boot roll ${boot} at ${action} ${frame}, view ${direction}`);
   }
  }
 };
 for(const action of ['walk','run'])for(let frame=0;frame<=study.clips[action].length;frame+=.125)sample(action,frame);
 for(const [from,to] of [['idle','walk'],['walk','idle'],['run','walk'],['walk','run'],['idle','run'],['run','idle']])
  for(const weight of [.2,.5,.8])for(let frame=0;frame<study.clips[to].length;frame++)
   for(let previous=0;previous<study.clips[from].length;previous+=3)sample(to,frame,{action:from,frame:previous,weight});
});
