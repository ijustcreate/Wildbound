import test from 'node:test';
import assert from 'node:assert/strict';
import {brinebellConfig,validateBrinebellConfig,BRINEBELL_CAST} from '../src/brinebell-data.mjs';
import {brinebellState,brinebellSheep,sheepWool,canShear,brinebellSchedule,tickBrinebell} from '../src/brinebell.mjs';
import {BRINEBELL_SHEEP_MOTION} from '../src/brinebell-sheep-motion-data.mjs';
import {BRINEBELL_DOCKS,BRINEBELL_LOST,surveyPoint,brinebellSurface,brinebellBlocked,brinebellBuildings} from '../src/brinebell-layout.mjs';
import {wildLandsSurface} from '../src/wild-lands-world.mjs';
import {applyUnitRoute,unitRoute} from '../src/live-edit-routes.mjs';

const game=()=>({trainTest:{design:{wildLands:true},time:0},players:[],sky:{elapsed:0}});
test('older expeditions lazily acquire independent saved flock state',()=>{
  const a=game(),b=game(),state=brinebellState(a);
  assert.equal(state.sheep.filter(s=>s.id.startsWith('brinebell-sheep-')).length,9);assert.equal(state.sheep.filter(s=>s.id.startsWith('orchard-ewe-')).length,2);assert.equal(state.sheep.filter(s=>s.blackWool).length,1);
  state.sheep[0].shornAt=0;assert.equal(brinebellState(b).sheep[0].shornAt,undefined);
  const restored=JSON.parse(JSON.stringify(state));assert.equal(restored.sheep[0].shornAt,0);
});
test('fleece grows from zero continuously and clamps after three days',()=>{
  const g=game(),s={shornAt:0};
  for(const [time,expected] of [[0,0],[360,.25],[720,.5],[1440,1],[5000,1],[-1,0]]){
    g.sky.elapsed=time;assert.equal(sheepWool(g,s),expected);
  }
  assert.equal(sheepWool(g,{}),1);
});
test('shearing requires a held tool and accepts existing dagger variants',()=>{
  for(const id of ['brinebell_shears','dagger','starter_dagger','ritual_dagger'])assert.equal(canShear({equipment:{hand2:id}}),true);
  assert.equal(canShear({equipment:{hand1:'sword'},inventory:[{type:'brinebell_shears',qty:1}]}),false);
});
test('Classic NPC 1933 uses its exact display and model with finite transferred tracks',()=>{
  assert.match(BRINEBELL_SHEEP_MOTION.provenance.donor,/1933.*856.*125865/);
  assert.equal(BRINEBELL_SHEEP_MOTION.provenance.sourceBones,55);
  for(const clip of Object.values(BRINEBELL_SHEEP_MOTION.clips))for(const key of clip.keys)
    assert.ok(Object.values(key.joints).flat().every(Number.isFinite));
});
test('resident schedules include work, market, inn and home destinations',()=>{
  const g=game(),npc=BRINEBELL_CAST.find(n=>n.key==='fenna');
  for(const [hour,activity] of [[8,'working'],[12,'at Bell Square market'],[19,'at the Copper Gull'],[23,'sleeping']]){
    g.sky.elapsed=((hour+18)%24)/24*480;assert.equal(brinebellSchedule(g,{id:npc.id}).activity,activity);
  }
});
test('every new dock has a dry landing and a native walkable pier',()=>{
  const d={wildLands:true};
  for(const dock of BRINEBELL_DOCKS){
    assert.equal(wildLandsSurface(d,dock.x,dock.y),'grass');
    const mid=dock.id==='brinebell'?surveyPoint(440,521):{x:(dock.x+dock.pierX)/2,y:(dock.y+dock.pierY)/2};
    assert.equal(brinebellSurface(mid.x,mid.y),'grass');
  }
  const house=brinebellBuildings(d)[0],f=house.floors[0];
  assert.equal(brinebellBlocked(d,f.x+4,f.y+40,8),true);
  assert.equal(brinebellBlocked(d,f.x+f.w/2,f.y+f.h,8),false);
});
test('the live route editor persists native world coordinates for villagers and sheep',()=>{
  const g=game();brinebellState(g);brinebellSheep(g);
  const nodes=[{x:15700,y:-4600,world:true},{x:15730,y:-4600,world:true}];
  for(const id of ['brinebell_pip','brinebell-sheep-0']){
    assert.equal(applyUnitRoute(g,id,{nodes}),true);assert.deepEqual(unitRoute(g,id).nodes,nodes);
    assert.equal(applyUnitRoute(g,id,null),true);
  }
});
test('town definitions reject partial or non-finite editor changes',()=>{
  const c=brinebellConfig();assert.equal(validateBrinebellConfig(c),true);
  c.cast[0].work.x=Infinity;assert.equal(validateBrinebellConfig(c),false);
  const other=brinebellConfig();other.cast[0].id=other.cast[1].id;assert.equal(validateBrinebellConfig(other),false);
});

test('the Homestead skips Brinebell residents while a remote sheep follow can expire',()=>{
  const g=game();
  g.players=[{id:1,x:8197,y:7039,hp:10},{id:2,x:8203,y:7061,hp:10}];
  const state=brinebellState(g),initial=structuredClone(state.actors);
  Object.assign(state.lost,{following:'1',followUntil:1});
  g.trainTest.time=2;
  tickBrinebell(g,1/60);
  assert.deepEqual(state.actors,initial);
  assert.equal(state.lost.following,undefined);
  Object.assign(g.players[1],BRINEBELL_LOST);
  g.sky.elapsed=160;
  tickBrinebell(g,1/60);
  assert.ok(state.actors.some(actor=>actor.activity==='working'));
});
test('indexed Brinebell collision matches a scan around walls, furniture and orchard roots',()=>{
  const indexed={wildLands:true},scan={wildLands:true,liveEditPlacements:{}};
  for(const house of brinebellBuildings(indexed)){
    const points=[...house.walls,...house.furniture,...house.trees.map(t=>({x:t.x,y:t.rootY}))];
    for(const p of points)for(const offset of [-17,0,17]){
      assert.equal(brinebellBlocked(indexed,p.x+offset,p.y-offset,8),brinebellBlocked(scan,p.x+offset,p.y-offset,8));
    }
  }
});

import {fitPlayerHeight,heightReach} from '../src/player-height.mjs';
import {meleeProfile,meleeContact} from '../src/melee-geometry.mjs';
import {defaultNativePlayerMotion,poseAt,upgradePlayerMotion} from '../src/player-motion.mjs';
import {startFiddle,tickFiddle,fiddleExperience,FIDDLE_RADIUS} from '../src/brinebell-fiddle.mjs';

test('five rig heights preserve the whole face and move the contact edge of the same weapon',()=>{
 const model=defaultNativePlayerMotion(),pose=poseAt(model,'swipe_one',2);
 assert.equal(fitPlayerHeight(pose,{}),pose);
 const heights=[],reach=[];
 for(let i=1;i<=5;i++){
  const appearance={heightLevel:String(i)},fitted=fitPlayerHeight(pose,appearance);
  heights.push(fitted.head[2]);
  for(const name of ['earR','earL','eyeR','eyeL','nose','mouth'])for(let k=0;k<3;k++)
   assert.ok(Math.abs((fitted[name][k]-fitted.head[k])-(pose[name][k]-pose.head[k]))<.000001);
  const hero={appearance,equipment:{hand1:'dagger'},x:0,y:0,faceX:1,faceY:0};
  const profile=meleeProfile(hero);reach.push(profile.range);
  assert.ok(meleeContact(hero,{x:profile.range-.01,y:0,hitRadius:0},profile));
  assert.equal(meleeContact(hero,{x:profile.range+.01,y:0,hitRadius:0},profile),null);
 }
 assert.ok(heights.every((h,i)=>i===0||h>heights[i-1]));
 assert.ok(reach.every((r,i)=>i===0||r>reach[i-1]));
 assert.equal(heightReach({heightLevel:'3'}),0);assert.ok(reach[4]-reach[0]<6);
 const old=structuredClone(model);delete old.clips.play_violin;
 assert.ok(upgradePlayerMotion(old).clips.play_violin);
});

test('the full reel refreshes nearby listeners individually and retains small XP awards',()=>{
 const g=game(),state=brinebellState(g),jory=state.actors.find(a=>a.id==='brinebell_jory');
 const hero=(dx)=>({x:jory.x+dx,y:jory.y,hp:10});
 const [near,edge,distant]=[hero(2),hero(FIDDLE_RADIUS),hero(FIDDLE_RADIUS+1)];
 g.players=[near,edge,distant];let count=0;g.onSound=()=>count++;
 startFiddle(g,jory,state);startFiddle(g,jory,state);assert.equal(count,1);
 g.sky.elapsed=9.99;tickFiddle(g,state);assert.equal(fiddleExperience(g,near,1),1);
 g.sky.elapsed=10;tickFiddle(g,state);
 assert.equal(fiddleExperience(g,near,1),1.05);assert.equal(fiddleExperience(g,edge,10),10.5);
 assert.equal(fiddleExperience(g,distant,2),2);
 startFiddle(g,jory,state);g.sky.elapsed=20;tickFiddle(g,state);assert.equal(fiddleExperience(g,near,1),1.05);
 assert.equal(near.npcQuests.brinebell.happyUntil,200);
 g.sky.elapsed=200;assert.equal(fiddleExperience(g,near,1),1);
});
import {BRINEBELL_FIELD,BRINEBELL_GATE,brinebellSite} from '../src/brinebell-layout.mjs';
import {strikeTallGrass} from '../src/tall-grass.mjs';

test('the previous flock moves once while custom spawns and the orchard stay put',()=>{
 const g=game(),state=brinebellState(g),old=surveyPoint(-74,-60);
 const sheep=state.sheep[0],fixed=state.sheep[1],orchard=state.sheep.at(-1);
 const orchardX=orchard.x;
 Object.assign(sheep,{x:old.x+51,y:old.y+48,shornAt:22});
 Object.assign(fixed,{spawnX:42,x:42});
 state.version=2;
 brinebellState(g);brinebellState(g);
 assert.equal(sheep.x,BRINEBELL_FIELD.x+51);
 assert.equal(sheep.y,BRINEBELL_FIELD.y+48);
 assert.equal(sheep.shornAt,22);
 assert.equal(orchard.x,orchardX);
 assert.equal(fixed.x,42);
 assert.equal(state.actors.find(a=>a.id==='brinebell_pip').x,BRINEBELL_GATE.x);
});

test('flight clears only the fence and walking can still use the gates',()=>{
 const f=BRINEBELL_FIELD,d={wildLands:true},h=brinebellSite('croft');
 for(const [x,y] of [[f.x,f.y+55],[f.x+f.w,f.y+55],[f.x+330,f.y],[f.x+50,f.y+f.h]]){
  assert.ok(brinebellBlocked(d,x,y,8));
  assert.ok(!brinebellBlocked(d,x,y,8,true));
 }
 assert.ok(brinebellBlocked(d,h.base.x,h.base.y+34,8,true));
 assert.ok(!brinebellBlocked(d,h.x,f.y,8));
 assert.ok(!brinebellBlocked(d,BRINEBELL_GATE.x,BRINEBELL_GATE.y,8));
});

test('both arms of the tidal channel have a single wet span per section',()=>{
 for(const v of [45,65,90,110,165,195,225,250,280,300]){
  let spans=0,wet=false;
  for(let u=812;u<945;u++){
   const p=surveyPoint(u,v),next=brinebellSurface(p.x,p.y)!=='grass';
   if(next&&!wet)spans++;
   wet=next;
  }
  assert.equal(spans,1,'section '+v);
 }
});

test('wildflowers use blade reach and leave other plants untouched',()=>{
 const g=game(),plants=brinebellBuildings(g.trainTest.design).flatMap(h=>h.trees);
 for(const kind of ['tide_lavender','shell_poppy','amber_bellflower']){
  const s=plants.find(o=>o.kind===kind),p={x:s.x,y:s.rootY+8,faceX:0,faceY:-1};
  assert.equal(strikeTallGrass(g,p,35),false);
  assert.equal(strikeTallGrass(g,p,35,{blade:true}),true);
  assert.ok(g.trainTest.cutHarborPlants[s.id]);
 }
 assert.equal(Object.keys(g.trainTest.cutHarborPlants).length,3);
});

import {creaturePackVisualActor} from '../src/creature-pack-animation-routing.mjs';
import {BRINEBELL_RIGS} from '../src/brinebell-rigs.mjs';
test('flock walk plants feet, clears the ground and loops on all coats',()=>{
 const g=game(),ewe=brinebellState(g).sheep[0];
 ewe.moving=true;
 assert.equal(creaturePackVisualActor(brinebellSheep(g)[0]).animationAction,'walk');
 ewe.moving=false;
 assert.equal(creaturePackVisualActor(brinebellSheep(g)[0]).animationAction,'freeze');
 for(const key of ['brinebell_sheep','brinebell_shorn_sheep','brinebell_black_sheep']){
  const model=BRINEBELL_RIGS[key].data,frames=model.clips.walk.length;
  const sample=i=>poseAt(model,'walk',i);
  assert.deepEqual(sample(0),sample(frames));
  for(const side of ['L','R'])for(const leg of ['frontPaw','rearPaw']){
   const hoof=leg+side;
   let planted=0,lift=0;
   for(let i=0;i<frames;i+=.5){
    const a=sample(i)[hoof],b=sample(i+.5)[hoof];
    assert.ok(a[2]>=1&&Math.hypot(...b.map((v,k)=>v-a[k]))<2);
    if(a[2]===1&&b[2]===1&&Math.abs((b[1]-a[1])*38/48+6/frames)<.01)planted++;
    lift=Math.max(lift,a[2]-1);
   }
   assert.ok(planted>=frames&&lift>2.5,hoof);
  }
 }
});

test('Rowan joins an older town once without moving existing villagers or changing saved routes',()=>{
 const g=game(),t=g.trainTest,state=brinebellState(g);
 state.actors=state.actors.filter(n=>!n.id.startsWith('brinebell_rowan'));
 state.version=3;
 state.actors[0].x+=32;
 const before=structuredClone(state.actors);
 t.liveBrinebellRoutes={brinebell_fenna:{nodes:[{x:123,y:456}]}};
 brinebellState(g);brinebellState(g);
 assert.deepEqual(state.actors.slice(0,15),before);
 assert.equal(state.actors.length,17);
 const n=state.actors.at(-2),spec=BRINEBELL_CAST.find(a=>a.key==='rowan');
 assert.equal(n.id,spec.id);
 assert.equal(t.liveBrinebellRoutes.brinebell_fenna.nodes[0].x,123);
 for(const p of [spec.home,spec.work])assert.equal(brinebellBlocked(t.design,p.x,p.y,8),false);
 const config=brinebellConfig();config.cast.pop();
 assert.equal(validateBrinebellConfig(config),false);
 config.version=2;assert.equal(validateBrinebellConfig(config),true);
 config.cast.pop();config.version=1;assert.equal(validateBrinebellConfig(config),true);
 state.version=4;state.actors.pop();
 const native=brinebellState(g).actors.at(-1);
 assert.equal(native.id,'brinebell_rowan_native');
 for(const hour of [6,13,19,23]){
  g.sky.elapsed=(hour+18)%24*20;
  const a=brinebellSchedule(g,n),b=brinebellSchedule(g,native);
  assert.equal(b.y,a.y);if(hour===23){assert.equal(a.bedId,b.bedId);assert.notEqual(a.slot,b.slot);assert.ok(Math.abs(b.x-a.x)>=30);}else assert.equal(b.x-a.x,35);
  for(const p of [a,b])assert.equal(brinebellBlocked(t.design,p.x,p.y,8),false);
 }
});
