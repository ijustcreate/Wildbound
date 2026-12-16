import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {articulated,deathDirection,deathPose} from '../src/humanoid-death.mjs';
import {rigSubject} from '../src/rig-subjects.mjs';
import {fittedEquipment} from '../src/explorer-equipment.mjs';
import {ITEMS} from '../src/items.mjs';
import {hairDrawing,hairWind} from '../src/hero-hair-native.mjs';
import {HAIR_STYLES} from '../src/appearance.mjs';

test('fatal attacks choose a fall in player facing space, including an incoming projectile',()=>{
 for(const side of [-1,1]){
  const game=new Game(()=>.5,{deferWorld:true});
  Object.assign(game,{phase:'play',openingBoard:false,enemies:[],persist(){},onSound(){}});
  const player=game.addPlayer('pad:0');
  Object.assign(player,{x:500,y:500,hp:2,faceX:1,faceY:0,invuln:0});
  game.hurt(player,100,{x:500+side*25,y:500});
  assert.equal(player.hp,0);
  assert.equal(player.deathFall,side>0?'knockdown':'collapse');
 }
 assert.equal(deathDirection({faceY:1,x:3,y:1},{owner:2,vx:0,vy:-9,x:3,y:0}),'knockdown');
});
test('humanoid fall stays finite, seats limbs, settles and rewinds by elapsed death time',()=>{
 for(const kind of ['skeleton','zombie','imp','alley_goblin','safari_hunter','oathless_captain']){
  const m=rigSubject(kind).data,a={id:4,deathTimer:0};
  assert.ok(articulated(m));
  const start=deathPose(a,m);
  for(let i=1;i<90;i++){
   a.deathTimer=i/60;
   const p=deathPose(a,m);
   assert.ok(Object.values(p).flat().every(Number.isFinite));
   assert.ok(p.head[2]>0);
   if(i===89)assert.ok(p.head[2]<start.head[2]*.4);
  }
  a.deathTimer=0;assert.deepEqual(deathPose(a,m),start);
 }
 for(const kind of ['lion','monkey','chicken','pelican'])assert.ok(!articulated(rigSubject(kind).data));
});
test('mixed pieces preserve equipment, authored replacements and independent colors',()=>{
 const actor={equipment:{chest:'sun_plate',pants:'ranger_pants',feet:'moon_steps',head:'moon_helm',back:'hogwarts_scarf_red'}};
 const before=structuredClone(actor),f=fittedEquipment(actor,{},ITEMS);
 assert.deepEqual(actor,before);
 assert.deepEqual([f.coat,f.pants,f.boots,f.scarf],[2,3,9,'ruby']);
 assert.equal(f.actor.previewHat,'moon_helm');
 assert.equal(fittedEquipment(actor,{wearables:{sun_plate:{}}},ITEMS).actor.equipment.chest,'sun_plate');
});
test('all Explorer hair contours have finite geometry in each direction',()=>{
 for(const style of Object.keys(HAIR_STYLES))for(let d=0;d<8;d++){
  const art=hairDrawing(style,d,4,'run',true);
  for(const part of ['front','rear','crown'])assert.ok(art[part].flat(2).every(Number.isFinite),style);
 }
});

import {paintLayers} from '../src/render-order.mjs';
import {scarfLayer} from '../src/explorer-kit-art.mjs';

test('rear cape covers limbs but leaves the scarf and head clear',()=>{
 const ids=['Cape','Body and pelvis','Leg L','Leg R','Cape yoke','Fitted scarf','Head shape','Upper arm L','Forearm R'];
 for(const d of [3,4,5]){
  const painted=[];
  const queue=ids.map((id,depth)=>({id,depth,fittedCape:id==='Cape',fn:()=>painted.push(id)}));
  paintLayers(queue,{},d,{}, {shoulderL:{depth:d-4},shoulderR:{depth:4-d}});
  const before=(a,b)=>assert.ok(painted.indexOf(a)<painted.indexOf(b),a+' before '+b);
  if(d<=4)before('Upper arm L','Cape');
  if(d>=4)before('Forearm R','Cape');
  if(d===3)before('Cape','Forearm R');
  if(d===5)before('Cape','Upper arm L');
  before('Leg L','Cape');before('Leg R','Cape');before('Cape','Cape yoke');
  before('Cape yoke','Fitted scarf');before('Fitted scarf','Head shape');
 }
});

test('running scarf tips remain visible from the rear throughout the cycle',()=>{
 const pose={shoulderL:{x:-5,y:0},shoulderR:{x:5,y:0},pelvis:{x:0,y:12}};
 for(const d of [3,4,5])for(let j=0;j<24;j++){
  let reach=0;
  const c={__motion:{action:'run',phase:j/24,scarf:'honey'},__separate:true,__strand:0,
   save(){},restore(){},translate(){},rotate(){},fillRect(x,y,w,h){reach=Math.max(reach,Math.hypot(x+w/2,y+h/2))}};
  scarfLayer(c,pose,d);
  assert.ok(reach>5,'view '+d+' frame '+j+' distance '+reach);
 }
});

test('rear robe stays above the seat and both legs, beneath the cape',()=>{
 for(const d of [3,4,5]){
  const order=[];
  const queue=['Body and pelvis','Leg R','Cape','Leg L','Trouser seat'].map((id,depth)=>({
   id,depth,robePanel:id==='Body and pelvis',fittedCape:id==='Cape',fn:()=>order.push(id)
  }));
  paintLayers(queue,{},d,{}, {});
  assert.deepEqual(order.slice(-2),['Body and pelvis','Cape']);
 }
});

test('a trailing sleeve stays in front of the cape through front and side turns',()=>{
 for(const d of [0,1,2,6,7])for(const side of ['L','R']){
  const painted=[];
  const ids=['Forearm '+side,'Upper arm '+side,'Leg L','Cape','Body and pelvis','Leg R','Cape yoke'];
  const queue=ids.map((id,depth)=>({id,depth,fittedCape:id==='Cape',fn:()=>painted.push(id)}));
  paintLayers(queue,{},d,{}, {});
  assert.equal(painted[0],'Cape');
  assert.equal(painted.at(-1),'Cape yoke');
 }
});

test('flowing hair keeps its ties, lifts in profile, loops and settles',()=>{
 for(const style of ['long','ponytail','twinbraids','braids','orchard_braid','netmaker_plait','sideponytail','locs','waves','salt_ringlets']){
  for(let d=0;d<8;d++){
   const draw=(phase,wind)=>hairDrawing(style,d,0,'idle',true,hairWind(style,'run',phase,wind));
   const still=draw(0,0),run=draw(0,1);
   assert.deepEqual(run.details,still.details);
   assert.deepEqual(run,draw(1,1));
   assert.deepEqual(still,draw(.5,0));
   const coords=h=>[...h.crown,...h.front,...h.rear].flat();
   for(let i=0;i<12;i++)assert.ok(coords(draw(i/12,1)).flat().every(Number.isFinite));
   if(d===2||d===6){
    const reach=h=>Math.max(...coords(h).map(([x])=>d===2?x:-x));
    assert.ok(reach(draw(.25,1))>reach(still),style+' view '+d);
   }
  }
 }
});
