import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {normalHunterBase,defaultSafariHunterMotion,upgradeSafariHunterMotion,safariHunterPose,safariHunterVisualActor,validateSafariHunterMotion} from '../src/safari-hunter-motion.mjs';
import {legacySafariHunterMotion} from '../src/safari-hunter-legacy.mjs';
import {poseAt} from '../src/player-motion.mjs';
import {safariIcons} from '../src/safari-hunter-icons.mjs';
const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
test('Hunter shares the shipping humanoid skeleton, face system and walking legs',()=>{
 const hunter=defaultSafariHunterMotion(),normal=normalHunterBase();
 assert.deepEqual(hunter.joints,normal.joints);assert.equal(hunter.type,undefined);
 assert.equal(hunter.nativeHumanoidRevision,1);assert.ok(hunter.wowRebound.tailored);
 assert.equal(safariHunterVisualActor({}).appearance.face,'classic');
 assert.ok(validateSafariHunterMotion(hunter));
 for(let f=0;f<hunter.clips.walk.length;f++){
  const a=poseAt(hunter,'hunter_rifle_walk',f),b=poseAt(normal,'walk',f);
  for(const id of ['pelvis','hipL','hipR','kneeL','kneeR','footL','footR'])assert.deepEqual(a[id],b[id]);
 }
});
test('Rifle poses preserve arm segment lengths through interpolated frames',()=>{
 const m=defaultSafariHunterMotion();
 for(const action of Object.keys(m.clips).filter(k=>k.startsWith('hunter_'))){
  for(let frame=0;frame<m.clips[action].length;frame+=.5){
   const p=safariHunterPose({hp:100,animationAction:action,playerFrame:frame},0,m);
   for(const side of ['L','R'])for(const [a,b]of [['shoulder','elbow'],['elbow','hand']])
    assert.ok(Math.abs(dist(p[a+side],p[b+side])-dist(m.joints[a+side].position,m.joints[b+side].position))<1e-6,action+'/'+frame);
  }
 }
});
test('Legacy rig migration upgrades stock geometry and preserves authored changes without mutating input',()=>{
 const old=legacySafariHunterMotion(),stock=upgradeSafariHunterMotion(old);
 assert.deepEqual(stock,defaultSafariHunterMotion());
 old.palette.skin='#b38669';old.clips.hunter_shoot.keys[0].joints.handR[0]+=2;
 old.joints.head.position[2]+=1;old.joints.head.editor={locked:true};
 old.wearables=[{name:'User field pouch',pixels:[[0,0,'#997744']]}];
 const snapshot=structuredClone(old),next=upgradeSafariHunterMotion(old);
 assert.deepEqual(old,snapshot);assert.equal(next.palette.skin,'#b38669');
 assert.deepEqual(next.wearables,old.wearables);assert.deepEqual(next.joints.head.editor,old.joints.head.editor);
 assert.notDeepEqual(next.clips.hunter_shoot,stock.clips.hunter_shoot);
 assert.ok(next.joints.head.position[2]>stock.joints.head.position[2]);
 assert.deepEqual(upgradeSafariHunterMotion(next),next);assert.ok(validateSafariHunterMotion(next));
});
test('Aiming plants the feet, keeps the kneeling knee above ground and points both hands forward',()=>{
 const m=defaultSafariHunterMotion();
 for(const action of ['hunter_kneel_aim','hunter_shoot'])for(let frame=0;frame<m.clips[action].length;frame+=.5){
  const p=safariHunterPose({hp:100,animationAction:action,playerFrame:frame},0,m);
  for(const side of ['L','R']){assert.ok(p['knee'+side][2]>=0);assert.ok(Math.abs(p['foot'+side][2]-m.joints['foot'+side].position[2])<1e-6);}
  assert.ok(p.handL[1]>p.handR[1]+5);assert.ok(Math.abs(p.handL[2]-p.handR[2])<1);
 }
});
test('Safari inventory pieces have distinct native 48 pixel drawings',()=>{
 const unique=new Set();
 for(const [id,paint]of Object.entries(safariIcons)){
  const marks=[];paint({fillRect(x,y,w,h){assert.ok([x,y,w,h].every(Number.isInteger)&&x>=0&&y>=0&&x+w<=48&&y+h<=48,id);marks.push([x,y,w,h,this.fillStyle]);}});
  assert.ok(marks.length>30,id);unique.add(JSON.stringify(marks));
 }
 assert.equal(unique.size,7);
});
test('Shared authored Hunter upgrades to the normal skeleton and reload keeps planted feet',()=>{
 const authored=JSON.parse(readFileSync(new URL('../authored/rigs.json',import.meta.url),'utf8')).safari_hunter;
 assert.ok(validateSafariHunterMotion(authored));
 const m=upgradeSafariHunterMotion(authored);
 assert.deepEqual(m.joints,normalHunterBase().joints);
 const first=poseAt(m,'hunter_reload',0);
 for(let f=0;f<m.clips.hunter_reload.length;f+=.5){
  const pose=poseAt(m,'hunter_reload',f);
  for(const id of ['pelvis','kneeL','kneeR','footL','footR'])assert.deepEqual(pose[id],first[id]);
 }
});
