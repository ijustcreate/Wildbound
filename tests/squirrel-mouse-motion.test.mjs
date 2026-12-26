import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultWizardMouseMotion,drawWizardMouse} from '../src/wizard-mouse-motion.mjs';
import {defaultSquirrelMouseMotion,SQUIRREL_MOUSE_ALIASES} from '../src/squirrel-mouse-motion.mjs';
import {CREATURE_PACK} from '../src/creature-packs/wildlife.mjs';
import {poseAt,directionVector} from '../src/player-motion.mjs';
import {renderLayers} from '../src/render-order.mjs';
const source=defaultWizardMouseMotion(), squirrel=defaultSquirrelMouseMotion();
const revised=new Set(squirrel.provenance.modifiedTracks);
const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
test('actual Hearth Mouse rig: all unmodified joints and original clip timings / keys are identical',()=>{
 assert.deepEqual(Object.keys(squirrel.joints),Object.keys(source.joints));
 for(const name of Object.keys(source.joints))if(!revised.has(name))assert.deepEqual(squirrel.joints[name],source.joints[name],name);
 for(const [name,clip] of Object.entries(source.clips)){
  const dst=squirrel.clips[name];assert.equal(dst.length,clip.length,name);assert.equal(dst.fps,clip.fps,name);assert.equal(dst.loop,clip.loop,name);
  for(let frame=0;frame<clip.keys.length;frame++)for(const bone of Object.keys(source.joints))if(!revised.has(bone))assert.deepEqual(dst.keys[frame].joints[bone],clip.keys[frame].joints[bone],name+':'+bone);
 }
 for(const [alias,original] of Object.entries(SQUIRREL_MOUSE_ALIASES)){
  assert.deepEqual(squirrel.clips[alias].keys,squirrel.clips[original].keys);
  assert.equal(squirrel.clips[alias].fps,squirrel.clips[original].fps);
  assert.equal(squirrel.clips[alias].loop,alias==='leap'?false:squirrel.clips[original].loop);
 }
});
test('squirrel muzzle shortens 47%, with an elevated curved tail retaining donor-driven sway',()=>{
 const rest=Object.fromEntries(Object.entries(squirrel.joints).map(([n,j])=>[n,j.position]));
 assert.ok(rest.tailTip[2]-rest.tailBase[2]>15);
 assert.ok(rest.tailTip[1]>rest.tailB[1]+4);
 assert.ok(squirrel.shape.tailWidth>9);
 for(const name of ['idle','walk','run','scamper','idle_groom']){
  const sourceName=SQUIRREL_MOUSE_ALIASES[name]??name;
  for(let f=0;f<squirrel.clips[name].length;f++){
   const p=poseAt(squirrel,name,f),q=poseAt(source,sourceName,f);
   assert.ok(Math.abs(dist(p.nose,p.head)/dist(q.nose,q.head)-.53)<1e-5,name);
   assert.ok(Object.values(p).every(v=>v.every(Number.isFinite)));
  }
  assert.notDeepEqual(poseAt(squirrel,name,0).tailTip,poseAt(squirrel,name,Math.floor(squirrel.clips[name].length/2)).tailTip,name);
 }
});
test('all eight facings use native shared renderer, with custom curl but no mouse hat',()=>{
 const model=CREATURE_PACK.subjects.squirrel.defaults(),subject=CREATURE_PACK.subjects.squirrel;
 for(let d=0;d<8;d++){
  const pixels=[],c={fillStyle:'#000',save(){},restore(){},scale(){},fillRect(...v){pixels.push(v)}};
  const [faceX,faceY]=directionVector(d);
  subject.draw(c,{hp:22,faceX,faceY,animationAction:'scamper',wizardMouseHat:true,equipment:{head:'witch_hat_slate'}},.12,model);
  assert.ok(pixels.length>100);assert.ok(pixels.flat().every(Number.isFinite));
  const ids=renderLayers(model,d);
  assert.ok(ids.includes('Squirrel curled feathered tail'));assert.ok(!ids.some(v=>v.includes('wizard hat')));
  drawWizardMouse(c,{hp:22,faceX,faceY,wizardMouseHat:true},0,source);
  assert.ok(renderLayers(source,d).includes('Mouse wizard hat'));
 }
});
test('squirrel remains neutral: same speed, HP, jump and flee behaviors, no combat or loot',()=>{
 const d=CREATURE_PACK.defaults.squirrel;
 assert.deepEqual([d.stats.hp,d.stats.speed,d.stats.damage],[22,112,0]);
 assert.equal(d.faction,'neutral');assert.equal(d.behaviors.flee,true);assert.equal(d.behaviors.jump,true);
 for(const b of ['loot','hunt','melee','dash'])assert.equal(d.behaviors[b],false);
});
