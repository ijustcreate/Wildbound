import assert from 'node:assert/strict';
import {test} from 'node:test';
import {Game} from '../src/core.mjs';
import {CRAB_PINCER_PHASES} from '../src/crab-pincer.mjs';
import {CREATURE_PACK_SUBJECTS} from '../src/creature-packs/index.mjs';
import {creaturePackVisualActor} from '../src/creature-pack-animation-routing.mjs';
import {crabBodyFacing,crabScuttleClip,upgradeCrabGait} from '../src/crab-scuttle.mjs';
import {poseAt} from '../src/player-motion.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {wildLandsSurface} from '../src/wild-lands-world.mjs';
import {clearShot} from '../src/navigation.mjs';

test('authored pincer movement stays attached and continuous across the strike phases',()=>{
 const rig=CREATURE_PACK_SUBJECTS.crab.data;
 const raised=poseAt(rig,'raise-claws',7),opened=poseAt(rig,'pinch',0),closed=poseAt(rig,'pinch',7);
 const recover=poseAt(rig,'recover',0),rest=poseAt(rig,'recover',7),idle=poseAt(rig,'idle',0);
 for(const side of ['L','R']){
  const claw='claw'+side;
  assert.deepEqual(raised[claw],opened[claw]);
  assert.deepEqual(closed[claw],recover[claw]);
  assert.deepEqual(rest[claw],idle[claw]);
  assert.ok(raised[claw][2]>idle[claw][2]+7);
  assert.ok(closed[claw][1]>opened[claw][1]+8);
 }
});

test('real Wild Lands crab lifts, pinches and recovers through the existing hit path',()=>{
 const g=new Game(()=>.5),p=g.addPlayer('keyboard');
 g.start();g.openingBoard=false;g.persist=()=>{};
 assert.ok(enterWildLands(g,{persistent:true}).ok);
 const t=g.trainTest;t.preparing=false;
 Object.assign(p,{x:12950,y:8170});
 for(let i=0;i<50;i++)g.update(1/30,{});
 const crab=g.enemies.find(e=>e.kind==='crab');
 assert.ok(crab?.wildSpawnKey);
 g.enemies=[crab];
 // Use a physically accessible spot, not the old fixed angle that now lies
 // inside coastal rock/foundation scenery. Keep identical attack distance.
 const approach=Array.from({length:16},(_,i)=>{const a=(i+1)*Math.PI/8;return {x:crab.x+42*Math.cos(a),y:crab.y+42*Math.sin(a)};}).find(q=>wildLandsSurface(t.design,q.x,q.y)==='grass'&&!g.blocked(q.x,q.y,8)&&clearShot(g,crab,q));
 assert.ok(approach,'dry and unobstructed pincer target');
 Object.assign(p,{...approach,swimming:false});
 assert.equal(wildLandsSurface(t.design,p.x,p.y),'grass');
 const phases=new Map(),startingHP=p.hp;
 for(let i=0;i<42;i++){
  g.update(1/30,{});
  const visual=creaturePackVisualActor(crab),phase=crab.wildlifeBehaviorPhase;
  if(!phase)continue;
  assert.equal(visual.animationAction,CRAB_PINCER_PHASES[phase].clip);
  phases.set(phase,(phases.get(phase)||[]).concat(visual.poseTime));
  if(phase!=='recover')assert.equal(p.hp,startingHP);
 }
 assert.deepEqual([...phases.keys()],['windup','attack','recover']);
 assert.ok([...phases.values()].every(times=>times[0]===0&&times.at(-1)>.7));
 assert.ok(p.hp<startingHP);
});


test('native six numbered legs alternate raised swing and grounded stance; pincer clips unchanged',()=>{
 const rig=CREATURE_PACK_SUBJECTS.crab.data,clip=rig.clips.scuttle,rest=poseAt(rig,'idle',0);
 assert.ok(clip.length>=8);for(const side of ['L','R'])for(let i=0;i<3;i++){
  const n='foot'+i+side,k='knee'+i+side,poses=Array.from({length:clip.length},(_,f)=>poseAt(rig,'scuttle',f));
  assert.ok(Math.max(...poses.map(p=>p[n][0]))-Math.min(...poses.map(p=>p[n][0]))>6);
  assert.ok(Math.max(...poses.map(p=>p[n][2]))>rest[n][2]+2);assert.ok(Math.min(...poses.map(p=>p[n][2]))===rest[n][2]);
  assert.ok(Math.max(...poses.map(p=>p[k][2]))>rest[k][2]+.8);assert.deepEqual(poses[0][n],poses.at(-1)[n]);
 }
 const middle=poseAt(rig,'scuttle',Math.floor(clip.length*.75));assert.notEqual(middle.foot0L[2],middle.foot1L[2]);assert.notEqual(middle.foot0L[2],middle.foot0R[2]);
 assert.deepEqual(poseAt(rig,'idle',0).clawL,poseAt(rig,'scuttle',4).clawL);
});
test('actual travel drives lateral body facing and animation, idle and pincer stay untouched',()=>{
 const crab={kind:'crab',hp:52,moving:true,faceX:1,faceY:0,step:2,animationAction:'scuttle'};
 const a=creaturePackVisualActor(crab),b=creaturePackVisualActor({...crab,step:3});
 assert.equal(a.animationAction,'scuttle');assert.ok(Math.abs(a.faceX*crab.faceX+a.faceY*crab.faceY)<1e-8);assert.notEqual(a.poseTime,b.poseTime);
 const r=crabBodyFacing({...crab,crabBodyFaceX:a.faceX,crabBodyFaceY:a.faceY},-1,0);assert.ok(r.faceX===a.faceX&&r.faceY===a.faceY);assert.equal(r.side,-1);
 assert.equal(creaturePackVisualActor({...crab,moving:false}).animationAction,'idle');assert.equal(creaturePackVisualActor({...crab,moving:false}).poseTime,0);
 const attack=creaturePackVisualActor({...crab,moving:false,wildlifeBehaviorPhase:'attack',wildlifeBehaviorTime:.08});assert.equal(attack.animationAction,'pinch');assert.equal(attack.faceX,1);assert.equal(attack.faceY,0);
 const legacy=structuredClone(CREATURE_PACK_SUBJECTS.crab.data),oldClaws=structuredClone(legacy.clips.pinch);legacy.clips.scuttle={length:6,fps:10,loop:true,keys:[{frame:0,joints:{head:[0,0,1]}},{frame:5,joints:{head:[0,0,2]}}]};upgradeCrabGait(legacy);assert.deepEqual(legacy.clips.scuttle.keys[0].joints.head,[0,0,1]);assert.deepEqual(legacy.clips.scuttle.keys.at(-1).joints.head,[0,0,2]);assert.deepEqual(legacy.clips.pinch,oldClaws);assert.ok(legacy.clips.scuttle.keys.some(k=>k.joints.foot0L[2]>0));
});
test('native beach enemy actually skitters sideways while traveling and keeps attack aiming intact',()=>{
 const g=new Game(()=>.5),p=g.addPlayer('keyboard');g.start();g.openingBoard=false;g.persist=()=>{};assert.ok(enterWildLands(g,{persistent:true}).ok);g.trainTest.preparing=false;Object.assign(p,{x:12950,y:8170});for(let i=0;i<50;i++)g.update(1/30,{});const crab=g.enemies.find(e=>e.kind==='crab');assert.ok(crab?.wildSpawnKey);g.enemies=[crab];Object.assign(p,{x:crab.x+85*Math.cos(Math.PI/8),y:crab.y+85*Math.sin(Math.PI/8),swimming:false});
 const phases=[];for(let i=0;i<45;i++){const x=crab.x,y=crab.y;g.update(1/30,{});const dx=crab.x-x,dy=crab.y-y,d=Math.hypot(dx,dy);if(d>.1){const v=creaturePackVisualActor(crab);assert.equal(v.animationAction,'scuttle');assert.ok(Math.abs((v.faceX*dx+v.faceY*dy)/d)<.001);phases.push(v.poseTime);}}
 assert.ok(phases.length>5);assert.ok(new Set(phases).size>5);
});
