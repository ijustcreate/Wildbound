import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultWhaleStudy} from '../src/whale-study-rig.mjs';
import {poseAt,validateMotion} from '../src/player-motion.mjs';
const length=(a,b)=>Math.hypot(...a.map((n,i)=>n-b[i]));
test('articulated whale has valid native tracks and fixed jaw, flipper and tail links',()=>{
 const model=defaultWhaleStudy();assert.ok(validateMotion(model,defaultWhaleStudy()));
 const pairs=[['jawTip','jawHinge'],['tailBase','body'],['tailMid','tailBase'],['tailTip','tailMid'],['flipperTipL','flipperL'],['flipperTipR','flipperR']];
 for(const [name,clip]of Object.entries(model.clips))for(let frame=0;frame<clip.length;frame++){
  const pose=poseAt(model,name,frame);
  for(const [child,parent]of pairs)assert.ok(Math.abs(length(pose[child],pose[parent])-length(model.joints[child].position,model.joints[parent].position))<1e-6,`${name}/${frame}/${child}`);
 }
});
test('breach anticipates, rises, holds open and closes decisively on the same jaw',()=>{
 const m=defaultWhaleStudy(),angle=f=>{const p=poseAt(m,'breach',f);return Math.atan2(p.jawTip[2]-p.jawHinge[2],p.jawTip[1]-p.jawHinge[1])-Math.atan2(p.head[2]-p.body[2],p.head[1]-p.body[1]);};
 assert.ok(poseAt(m,'breach',4).body[2]<m.joints.body.position[2]);
 assert.ok(poseAt(m,'breach',16).body[2]>poseAt(m,'breach',4).body[2]+10);
 assert.ok(Math.abs(angle(16)-angle(23))<.05);assert.ok(angle(31)>angle(23)+.9);
});
