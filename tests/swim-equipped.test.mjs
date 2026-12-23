import test from 'node:test';
import assert from 'node:assert/strict';
import {playerPose,playerModelFor,playerProjector} from '../src/player-motion.mjs';
import {drawSwimmer} from '../src/swim-render.mjs';
import {hasHeldTorch} from '../src/torch-flame.mjs';
import {submergedEquipment,surfaceArmedSwim} from '../src/swim-equipment.mjs';
import {carriedLight,lightSources} from '../src/night-cycle.mjs';
import {equipmentLights} from '../src/equipment-runtime.mjs';

const actor={id:1,device:'keyboard',hp:100,x:300,y:300,swimming:true,diveDepth:0,faceX:0,faceY:1,equipment:{hand1:'sword',hand2:'torch'},inventory:[],moving:true};

test('native armed swim raises each true grip above the surface in all eight facings, including tread',()=>{
 for(const moving of [false,true])for(let d=0;d<8;d++)for(let f=0;f<12;f++){
  const a={...actor,moving,faceX:-Math.sin(d*Math.PI/4),faceY:Math.cos(d*Math.PI/4)},time=f/16;
  const m=playerModelFor(a),pose=playerPose(a,time),project=playerProjector(m),scale=43/48*(m.gameplayScale??1);
  for(const side of ['L','R']){
   const h=project(pose['hand'+side],d);
   const y=h.y*scale+20+Math.sin(time*3)*.6;
   assert.ok(y<-1.5,'hand '+side+' facing '+d+' frame '+f+' y '+y);
  }
 }
});

test('one free arm and lower body retain the original swim stroke and true equipped arm lengths',()=>{
 const a={...actor,equipment:{hand1:'sword'}},bare={...actor,equipment:{}};
 const aPose=playerPose(a,.13),base=playerPose(bare,.13),m=playerModelFor(a);
 for(const joint of ['pelvis','hipL','kneeL','footL','hipR','kneeR','footR','handL','elbowL'])assert.deepEqual(aPose[joint],base[joint],joint);
 const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
 for(const [x,y] of [['shoulderR','elbowR'],['elbowR','handR']])
  assert.ok(Math.abs(distance(aPose[x],aPose[y])-distance(m.joints[x].position,m.joints[y].position))<.1,'native segment');
});

test('surface swimmer keeps equipped hands, dive and under ice do not enter the normal surface draw',()=>{
 const ctx={save(){},restore(){},beginPath(){},rect(){},clip(){},ellipse(){},fill(){}};
 let shown;drawSwimmer(ctx,actor,0,value=>shown=value);
 assert.equal(shown.equipment.hand1,'sword');assert.equal(shown.equipment.hand2,'torch');assert.equal(shown.equipment.cape,null);
 assert.equal(surfaceArmedSwim(shown),true);
 for(const a of [{...actor,diveDepth:.5},{...actor,underWildIce:true,diveDepth:0}]){
  shown=null;drawSwimmer(ctx,a,0,value=>shown=value);assert.equal(shown,null);assert.equal(submergedEquipment(a),true);
 }
});

test('surface heat light survives; under ice or diving suppresses fire light without altering inventory/weapon flags',()=>{
 for(const gear of [{hand1:'torch'},{hand1:'lantern'},{hand1:'energy_blade_red'}]){
  const a={...actor,equipment:gear,energyBladeActive:true,inventory:[{type:'torch',qty:1}]};
  assert.ok(carriedLight(a));assert.ok(equipmentLights(a).length>0);
  for(const wet of [{diveDepth:.3},{underWildIce:true,diveDepth:0}]){
   const submerged={...a,...wet};
   assert.equal(carriedLight(submerged),null);assert.equal(equipmentLights(submerged).length,0);
   assert.equal(hasHeldTorch(submerged),false);assert.deepEqual(submerged.equipment,gear);assert.equal(submerged.energyBladeActive,true);
  }
  assert.ok(carriedLight(a));assert.equal(a.energyBladeActive,true);
 }
 // Same-frame cache must invalidate when only submersion state changes.
 const p={...actor,equipment:{hand1:'torch'}},g={players:[p],time:1,sky:{elapsed:360}};
 assert.ok(lightSources(g).some(light=>light.owner==='actor:1'));
 p.diveDepth=.6;assert.ok(!lightSources(g).some(light=>light.owner==='actor:1'));
 p.diveDepth=0;assert.ok(lightSources(g).some(light=>light.owner==='actor:1'));
 assert.equal(hasHeldTorch(p),true);p.underWildIce=true;assert.equal(hasHeldTorch(p),false);
});
