import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands,wildLandsDesign} from '../src/wild-lands.mjs';
import {restoreSession,saveSession} from '../src/session.mjs';
import {validateTrainDesign,defaultTrainDesign} from '../src/train-design.mjs';
import {buildTrainRoute,nearestTrainTrack,railwayWater,trainCars,trainWorld} from '../src/train-track.mjs';
import {trainInteraction,trainInteriorBlocked,trainPrompt,requestTrainRoute} from '../src/train-test.mjs';
import {trainRouteStations} from '../src/train-autostop.mjs';
import {bridgeSupportAt} from '../src/train-bridges.mjs';
import {NORTH_RAIL_GATE,NORTH_RAIL_ROUTE,NORTH_RAIL_STOPS,SQUID_HOME} from '../src/northern-rail-layout.mjs';
import {railAquariumViewer,tickNorthernRail,tickNorthernSwimmer,tryStrikeNorthernSquid} from '../src/northern-rail.mjs';
import {trainCarsForService,withRailService} from '../src/railway-dual-service.mjs';
import {canSquidReach} from '../src/northern-squid.mjs';
import {northernSquidCrossing,squidWaterBlocked} from '../src/northern-squid-water.mjs';
import {reefSchoolPositions,tickReefSchools} from '../src/northern-reef-life.mjs';
import {exposedRailSample,PEARLWATER_PORTAL,WEST_RAIL_PORTAL} from '../src/northern-rail-layout.mjs';
import {northernRailLandmarks} from '../src/northern-rail-art.mjs';

test('Pearlwater rails run continuously from the island to the shoreline arch',()=>{
 const {g,t}=setup();
 const route=[t.route,...t.otherRoutes].find(r=>r.id===NORTH_RAIL_ROUTE);
 const {x,y}=PEARLWATER_PORTAL;
 assert.ok(nearestTrainTrack(route,x,y).distance<3);
 for(let u=x+4;u<8130;u+=4)assert.ok(exposedRailSample(route,nearestTrainTrack(route,u,y)),u);
 assert.ok(!exposedRailSample(route,nearestTrainTrack(route,x-70,y)));
 for(const [cx,cy] of [[x,y],[WEST_RAIL_PORTAL.x,WEST_RAIL_PORTAL.y]]){
  const bounds={left:cx-80,right:cx+80,top:cy-80,bottom:cy+80};
  assert.equal(northernRailLandmarks(g,bounds).length,1);
 }
});

function setup(){
 const g=new Game(()=>.4,{deferWorld:true}),p=g.addPlayer('keyboard');
 g.persist=()=>{};assert.ok(enterWildLands(g,{persistent:true}).ok);
 const t=g.trainTest;t.preparing=false;
 return {g,p,t};
}
function toNorthernAquarium(t){
 t.distance=nearestTrainTrack(t.route,7320,-4230).s;
 return trainCars(t);
}
function aquariumTest(name,run){
 test(name,()=>{const scene=setup();return withRailService(scene.t,'B',()=>run(scene));});
}

test('native track spans northern islands with a graded aquarium and leaves the authored editor bounds',()=>{
 const design=validateTrainDesign(wildLandsDesign()),route=buildTrainRoute(design,NORTH_RAIL_ROUTE);
 assert.ok(route.length>33000);
 assert.ok(route.points.some(point=>point.z>80&&point.y<-400));
 assert.ok(route.points.some(point=>point.z<-65&&point.y<-4100));
 for(const marker of NORTH_RAIL_STOPS)assert.ok(nearestTrainTrack(route,marker.x,marker.y).distance<70);
 const invalid=defaultTrainDesign();invalid.nodes[0].y=-200;
 assert.throws(()=>validateTrainDesign(invalid),/Invalid or duplicate/);
 invalid.nodes[0].y=1800;invalid.nodes[0].z=-20;
 assert.throws(()=>validateTrainDesign(invalid),/Invalid or duplicate/);
});

test('the fixed northern circuit has its own stations and checkpoints preserve both carriage positions',()=>{
 const {g,p,t}=setup();
 assert.ok(!trainRouteStations(t).some(stop=>stop.id==='north-school'));
 withRailService(t,'B',()=>{
  toNorthernAquarium(t);t.speed=84;
  assert.ok(trainRouteStations(t).some(stop=>stop.id==='north-school'));
 });
 p.trainRide={service:'B',car:2,x:0,y:23};
 const positions=(train,id)=>trainCarsForService(train,id).map(({x,y,z})=>({x,y,z}));
 const copied=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));
 for(const id of ['A','B'])assert.deepEqual(positions(copied.trainTest,id),positions(t,id));
 assert.equal(copied.players[0].trainRide.service,'B');
 assert.equal(requestTrainRoute(g,NORTH_RAIL_ROUTE).ok,false);
});

aquariumTest('veil responds to rider or foot crossings, and the swim hatch uses the lower track',({g,p,t})=>{
 t.time=12;
 Object.assign(p,NORTH_RAIL_GATE);tickNorthernRail(g,trainCars(t),.02);
 assert.equal(p.northernVeilAt,12);
 p.y-=180;tickNorthernRail(g,trainCars(t),.02);
 t.time=14;p.trainRide={service:'B',car:2,x:0,y:32};Object.assign(p,NORTH_RAIL_GATE);tickNorthernRail(g,trainCars(t),.02);
 assert.equal(p.northernVeilAt,14);
 const cars=toNorthernAquarium(t),coach=cars[2];
 assert.equal(railAquariumViewer(g,[p],[p.id],cars),p);
 // Shoreline mouth moved seaward; the passenger coach remains below the water surface on the graded run.
 assert.ok(coach.z<-38);
 assert.equal(bridgeSupportAt(t,coach.x,coach.y),false);
 Object.assign(p,trainWorld(coach,0,32));
 assert.match(trainPrompt(g,p),/Open swim hatch/);
 assert.ok(trainInteraction(g,p,cars));
 assert.equal(p.trainRide,undefined);assert.ok(p.swimming&&p.northernAquarium);
});

aquariumTest('squid lifts a cooperative swimmer aboard, but a provocation causes one squeeze',({g,p,t})=>{
 const cars=toNorthernAquarium(t);
 t.engine=true;t.speed=62;
 Object.assign(p,SQUID_HOME,{northernAquarium:true,swimming:true,faceX:1,faceY:0,consumeInput:false,invuln:0});
 tickNorthernRail(g,cars,.05);
 assert.match(trainPrompt(g,p),/lift you back aboard/);
 assert.ok(trainInteraction(g,p,cars));
 for(let step=0;step<20;step++)assert.equal(step>15?true:tickNorthernSwimmer(g,p,cars,.05),true);
 assert.ok(p.trainRide);assert.equal(p.swimming,false);
 delete p.trainRide;Object.assign(p,SQUID_HOME,{northernAquarium:true,swimming:true,faceX:1,faceY:0,consumeInput:false,invuln:0});
 const hp=p.hp;
 assert.ok(tryStrikeNorthernSquid(g,p,{attack:true},{}));
 t.time+=.8;tickNorthernRail(g,cars,.05);
 assert.ok(p.hp<hp&&p.stun>0);
 const squeezed=p.hp;
 t.time+=1;tickNorthernRail(g,cars,.05);
 assert.equal(p.hp,squeezed);
});

aquariumTest('Pearlwater squid patrols clear of glass and crosses beneath it to reach the far hatch',({g,p,t})=>{
 let cars=toNorthernAquarium(t);
 t.distance=nearestTrainTrack(t.route,7430,-4208).s;
 t.speed=63;cars=trainCars(t);
 const advance=()=>{
  t.time+=.05;t.distance+=t.speed*.05;cars=trainCars(t);
  tickNorthernRail(g,cars,.05);
 };
 tickNorthernRail(g,cars,.05);
 const squid=g.enemies.find(actor=>actor.northernSquid),start={x:squid.x,y:squid.y};
 const channel=northernSquidCrossing(t);
 assert.equal(squidWaterBlocked(t,channel.center.x,channel.center.y),true);
 assert.ok(channel.mouths.every(point=>!squidWaterBlocked(t,point.x,point.y)));
 for(let frame=0;frame<70;frame++){
  t.time+=.05;tickNorthernRail(g,cars,.05);
  assert.equal(squid.mode,'patrol');assert.equal(squidWaterBlocked(t,squid.x,squid.y),false);
 }
 assert.ok(Math.hypot(squid.x-start.x,squid.y-start.y)>30);
 assert.ok(Math.abs(Math.hypot(squid.facingX,squid.facingY)-1)<1e-7);
 p.trainRide={service:'B',car:2,x:0,y:32};Object.assign(p,trainWorld(cars[2],0,32));
 assert.equal(trainInteraction(g,p,cars),true);
 assert.equal(canSquidReach(t,squid,p),false);
 assert.equal(trainInteraction(g,p,cars),true,'explicitly call squid from far hatch');
 let underTicks=0;
 for(let frame=0;frame<120&&!canSquidReach(t,squid,p);frame++){
  advance();
  if(squid.underTube){
   underTicks++;
   assert.equal(squid.submergence,1);
   assert.equal(railwayWater(t.design,squid.x,squid.y),true);
   assert.equal(squid.reach,0);
  }else assert.equal(squidWaterBlocked(t,squid.x,squid.y),false);
 }
 assert.ok(underTicks>12);
 assert.equal(canSquidReach(t,squid,p),true);
 assert.equal(trainInteraction(g,p,cars),true);
 const catchStart={x:p.x,y:p.y},coachBefore={...cars[squid.lift.car]};
 let height=0;
 for(let frame=0;frame<16;frame++){
  advance();
  assert.equal(tickNorthernSwimmer(g,p,cars,.05),true);
  height=Math.max(height,p.northernSquidLift?.height||0);
 }
 const coach=cars[p.trainRide.car];
 assert.equal(p.swimming,false);
 assert.equal(squid.lift,undefined);
 assert.equal(trainInteriorBlocked(t,coach,p.trainRide.x,p.trainRide.y),false);
 assert.ok(Math.hypot(coach.x-coachBefore.x,coach.y-coachBefore.y)>30);
 assert.ok(Math.hypot(p.x-catchStart.x,p.y-catchStart.y)>30&&height>20);
});

aquariumTest('squid holds one rescue, lets a peaceful swimmer pass, and never switches a retaliation target mid-windup',({g,p,t})=>{
 const guest=g.addPlayer('gamepad0'),cars=toNorthernAquarium(t);
 const setSwimmer=actor=>Object.assign(actor,SQUID_HOME,{northernAquarium:true,swimming:true,faceX:1,faceY:0,consumeInput:false,invuln:0});
 setSwimmer(p);setSwimmer(guest);
 tickNorthernRail(g,cars,.05);
 const squid=g.enemies.find(actor=>actor.northernSquid);
 assert.equal(trainInteraction(g,p,cars),true);
 assert.equal(trainInteraction(g,guest,cars),true);
 assert.equal(squid.lift.id,p.id);
 for(let frame=0;frame<16;frame++)tickNorthernSwimmer(g,p,cars,.05);
 delete p.trainRide;setSwimmer(p);
 t.time++;
 assert.equal(tryStrikeNorthernSquid(g,p,{attack:true},{}),true);
 assert.equal(tryStrikeNorthernSquid(g,guest,{attack:true},{}),true);
 assert.equal(squid.anger.id,p.id);
 const hp=p.hp,guestHp=guest.hp;
 tickNorthernRail(g,cars,.05);
 assert.equal(squid.mode,'windup');assert.equal(squid.targetId,p.id);
 assert.ok(squid.reach>0&&Number.isFinite(squid.reachX)&&Number.isFinite(squid.reachY));
 t.time+=.8;tickNorthernRail(g,cars,.05);
 assert.equal(squid.mode,'squeeze');assert.equal(squid.victim,p.id);
 assert.ok(p.hp<hp);assert.equal(guest.hp,guestHp);
 const squeezedHp=p.hp;
 t.time+=1;tickNorthernRail(g,cars,.05);
 assert.equal(squid.mode,'recover');
 t.time+=1;tickNorthernRail(g,cars,.05);
 assert.equal(squid.targetId,guest.id);assert.equal(p.hp,squeezedHp);assert.equal(guest.hp,guestHp);
});

aquariumTest('a checkpoint resumes an active squid crossing and an earlier checkpoint without crossing data can recover',({g,p,t})=>{
 const cars=toNorthernAquarium(t);
 p.trainRide={service:'B',car:2,x:0,y:32};Object.assign(p,trainWorld(cars[2],0,32));
 assert.equal(trainInteraction(g,p,cars),true);
 tickNorthernRail(g,cars,.05);assert.equal(trainInteraction(g,p,cars),true,'call squid from hatch');
 let squid;
 for(let frame=0;frame<120&&!squid?.underTube;frame++){
  t.time+=.05;tickNorthernRail(g,cars,.05);
  squid=g.enemies.find(actor=>actor.northernSquid);
 }
 assert.equal(squid.underTube,true);
 const saved=JSON.parse(JSON.stringify(saveSession(g)));
 const restored=restoreSession(structuredClone(saved)),restoredTrain=restored.trainTest;
 const restoredSquid=restored.enemies.find(actor=>actor.northernSquid);
 withRailService(restoredTrain,'B',()=>{
  const restoredCars=trainCars(restoredTrain);
  for(let frame=0;frame<160&&!canSquidReach(restoredTrain,restoredSquid,restored.players[0]);frame++){
   restoredTrain.time+=.05;tickNorthernRail(restored,restoredCars,.05);
  }
  assert.equal(restoredSquid.underTube,false);
  assert.equal(canSquidReach(restoredTrain,restoredSquid,restored.players[0]),true);
 });

 const legacyActor=saved.state.enemies.find(actor=>actor.northernSquid);
 delete legacyActor.crossing;delete legacyActor.submergence;delete legacyActor.underTube;
 Object.assign(legacyActor,northernSquidCrossing(t).center);
 const legacy=restoreSession(saved),legacySquid=legacy.enemies.find(actor=>actor.northernSquid);
 withRailService(legacy.trainTest,'B',()=>tickNorthernRail(legacy,trainCars(legacy.trainTest),.05));
 assert.equal(squidWaterBlocked(legacy.trainTest,legacySquid.x,legacySquid.y),false);
});

test('reef boids share fixed-step motion while each school maintains spacing and common direction',()=>{
 const standard={},smallBatches={},untouched={};
 const first=reefSchoolPositions(standard);
 assert.equal(first.length,6);
 assert.equal(first.reduce((n,school)=>n+school.fish.length,0),104);
 for(let frame=0;frame<240;frame++)tickReefSchools(standard,.05);
 for(let frame=0;frame<600;frame++)tickReefSchools(smallBatches,.02);
 const after=reefSchoolPositions(standard);
 assert.deepEqual(after,reefSchoolPositions(smallBatches));
 assert.deepEqual(first,reefSchoolPositions(untouched));
 for(const [i,group] of after.entries()){
  const {fish,x,y,rx,ry}=group;
  const center=school=>school.reduce((a,b)=>({x:a.x+b.x/school.length,y:a.y+b.y/school.length}),{x:0,y:0});
  const before=center(first[i].fish),now=center(fish);
  assert.ok(Math.hypot(now.x-before.x,now.y-before.y)>26);
  let alignmentX=0,alignmentY=0,nearest=0;
  for(const body of fish){
   const speed=Math.hypot(body.vx,body.vy);
   assert.ok(speed>1&&speed<=41&&Math.abs(body.x-x)<=rx&&Math.abs(body.y-y)<=ry);
   alignmentX+=body.vx/speed;alignmentY+=body.vy/speed;
   nearest+=Math.min(...fish.filter(other=>other!==body).map(other=>Math.hypot(body.x-other.x,body.y-other.y)));
  }
  assert.ok(Math.hypot(alignmentX,alignmentY)/fish.length>.84);
  assert.ok(nearest/fish.length>8&&nearest/fish.length<32);
 }
});

aquariumTest('the school anticipates real reef obstacles, scatters around a squid and comes back together',({t})=>{
 toNorthernAquarium(t);
 const measure=()=>{
  const groups=reefSchoolPositions(t);
  assert.ok(groups.every(group=>group.fish.every(body=>!squidWaterBlocked(t,body.x,body.y,2))));
  const fish=groups[2].fish;
  const x=fish.reduce((sum,body)=>sum+body.x/fish.length,0),y=fish.reduce((sum,body)=>sum+body.y/fish.length,0);
  const mean=fn=>fish.reduce((sum,body)=>sum+fn(body)/fish.length,0);
  return {x,y,spread:mean(body=>Math.hypot(body.x-x,body.y-y)),alarm:mean(body=>body.alarm),
   speed:mean(body=>Math.hypot(body.vx,body.vy)),turns:groups.flatMap(group=>group.fish).filter(body=>body.turning>0).length};
 };
 for(let i=0;i<120;i++)tickReefSchools(t,1/30);
 const calm=measure();
 assert.ok(calm.turns>0&&calm.alarm===0);
 const squid={x:calm.x,y:calm.y,mode:'squeeze'};
 for(let i=0;i<42;i++)tickReefSchools(t,1/30,squid);
 const fleeing=measure();
 assert.ok(fleeing.alarm>.4&&fleeing.spread>calm.spread*2&&fleeing.speed>calm.speed*2);
 for(let i=0;i<175;i++)tickReefSchools(t,1/30);
 const regrouped=measure();
 assert.equal(regrouped.alarm,0);
 assert.ok(regrouped.spread<fleeing.spread*.65&&regrouped.speed<fleeing.speed*.65);
});
