import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterTrainTest} from '../src/train-test.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {defaultTrainDesign,validateTrainDesign,trainInterior} from '../src/train-design.mjs';
import {buildTrainRoute,trainWorld,trainCars,nearestTrainTrack} from '../src/train-track.mjs';
import {trainCarDepth,trainActorDepth,trainFootprintSlice,trainWallOccludes} from '../src/train-visibility.mjs';
import {trainFrontContact,tickTrainImpacts} from '../src/train-impact.mjs';
import {syncStationAssets,stationBlocked,railwayStations,stationPlatformSamples,stationHouse} from '../src/railway-station.mjs';
import {damageStructureVehicle} from '../src/structure-destruction.mjs';
const game=(enter=enterTrainTest)=>{const g=new Game(()=>.5);g.addPlayer('keyboard');g.phase='play';assert.ok(enter(g).ok);return g;};
test('outside characters sort by the near carriage edge at their feet in all eight views',()=>{for(let v=0;v<8;v++){const c={x:1000,y:1000,a:v*Math.PI/4,length:320,width:100,index:2};for(const along of[-115,0,115])for(const side of[-1,1]){const p=trainWorld(c,along,side*62),slice=trainFootprintSlice(c,p.x);if(!slice)continue;const depth=trainActorDepth(p,[c]);if(p.y>slice.front+1)assert.ok(depth>trainCarDepth(c));else if(p.y<slice.back-1)assert.ok(depth<trainCarDepth(c));}}});
test('gangway passengers always sort above both supporting carriage floors',()=>{for(let v=0;v<8;v++){const a=v*Math.PI/4,c={index:2,x:1000,y:1000,a,length:320,width:100},b={...c,index:3,...trainWorld(c,-340,0)};for(const f of[0,.25,.5,.75,1]){const p={...trainWorld(c,-146-48*f,0),trainRide:{car:2,gangway:{to:3,progress:f}}};assert.ok(trainActorDepth(p,[c,b])>Math.max(trainCarDepth(c),trainCarDepth(b)));}}});
test('long foreground wall spans occlude nearby riders even when the wall center is behind them',()=>{const c={a:Math.PI/4};assert.equal(trainWallOccludes(c,[{x:-120,y:35}],0,47,57,312,6,7),true);assert.equal(trainWallOccludes(c,[{x:-120,y:35}],0,-47,19,260,6,18),false);});
test('old four-car designs upgrade with a caboose without changing authored coaches or art',()=>{const old=defaultTrainDesign();old.cars.pop();old.cars[2].length=370;old.art={};const next=validateTrainDesign(old);assert.equal(old.cars.length,4);assert.equal(next.cars.length,5);assert.equal(next.cars[2].length,370);assert.equal(next.cars[4].kind,'caboose');assert.ok(trainInterior(next,next.cars[4]).some(o=>o.kind==='seat'));});
test('front contact sweeps across fast motion and excludes the side and rear',()=>{for(let v=0;v<8;v++){const c={x:1000,y:1000,a:v*Math.PI/4,length:250,width:96},b={...c,...trainWorld(c,80,0)};assert.ok(trainFrontContact(c,b,trainWorld(c,170,0)));assert.ok(!trainFrontContact(c,b,trainWorld(c,0,0)));assert.ok(!trainFrontContact(c,b,trainWorld(c,170,90)));}});
test('train impacts damage front targets once per contact and spare riders and swimmers below bridges',()=>{const g=game(),t=g.trainTest,c=trainCars(t)[0],nose=trainWorld(c,c.length/2+12,0),e={id:900,kind:'lion',x:nose.x,y:nose.y,hp:1000,maxHp:1000};g.enemies=[e];t.speed=100;t.time=1;tickTrainImpacts(g,c,c);assert.ok(e.hp<1000);const hp=e.hp;tickTrainImpacts(g,c,c);assert.equal(e.hp,hp);e.hp=1000;e.underBridge=true;t.time=2;tickTrainImpacts(g,c,c);assert.equal(e.hp,1000);t.speed=0;e.underBridge=false;t.time=3;tickTrainImpacts(g,c,c);assert.equal(e.hp,1000);});
test('native station wall sections share destruction and collision',()=>{const g=game();syncStationAssets(g);const wall=g.house.walls.find(w=>w.kind==='wall'&&w.h>=80&&w.h>w.w),x=wall.x+wall.w/2,y=wall.y+55;assert.ok(stationBlocked(g.trainTest.design,x,y,4));damageStructureVehicle(g,{x,y,faceX:1,faceY:0},240,18);assert.ok(Object.values(wall.sectionDamage).some(s=>s.broken));assert.equal(stationBlocked(g.trainTest.design,x,y,4),false);});
test('station platforms preserve their rail shoulders and waiting halls retain distinct furnishings',()=>{
 const {trainTest:t}=game(enterWildLands),worlds=railwayStations(t.design),combos=new Set(),interiors=new Set();
 for(const w of worlds){
  const route=buildTrainRoute(t.design,w._stationContext.routeId);
  for(const p of stationPlatformSamples(w))assert.ok(nearestTrainTrack(route,p.near.x,p.near.y).distance>t.design.gauge/2+28);
  if(w.station.platformOnly)continue;
  combos.add(w.station.props.map(p=>p.kind).join(','));
  interiors.add(JSON.stringify(stationHouse(w).furniture.map(f=>[f.kind,f.x-w.station.x,f.y-w.station.y,f.w,f.h])));
 }
 assert.equal(combos.size,8);
 assert.equal(interiors.size,8);
});

import {wildLandmarkBuildings} from '../src/wild-landmark-buildings.mjs';
import {structureBlocked,toggleDoor} from '../src/expansion.mjs';
import {nativeWildBiome,nativeWildProps,nativeWildBlocked} from '../src/wild-native-biomes.mjs';
test('native landmark walls and doors share combat collision and keep authored libraries isolated',()=>{const g=game(enterWildLands);syncStationAssets(g);const houses=wildLandmarkBuildings(g.trainTest.design);assert.equal(houses.filter(h=>h.brinebell).length,15);assert.equal(houses.filter(h=>!h.brinebell).length,2);for(const h of houses){assert.ok(h.walls.length>4&&h.furniture.length>0);const wall=h.walls[0],x=wall.x+wall.w/2,y=wall.y+wall.h/2;assert.ok(g.house.walls.includes(wall));assert.ok(structureBlocked(g,x,y,2,false,0));wall.destroyed=true;assert.equal(wildLandmarkBuildings(g.trainTest.design).find(b=>b.id===h.id).walls[0].destroyed,true);if(h.brinebell){assert.equal(h.apertures[0].open,true);continue;}if(h.temple){assert.equal(h.doors.length,0,"Rainwheel has an open stair entrance");continue;}const door=h.doors.find(b=>!b.open)||h.doors[0];door.open=false;const p={x:door.x+door.w/2,y:door.y+door.h/2};assert.ok(toggleDoor(g,p));assert.equal(door.open,true);}});
test('streamed collision populates a new region without replacing visible scenery',()=>{const g=game(enterWildLands),t=g.trainTest;nativeWildProps(t,{left:4000,top:2500,right:4400,bottom:2900});const visible=t.visibleForest;nativeWildBlocked(t,11000,6000);assert.equal(t.visibleForest,visible);assert.ok(t.nativeCollisionAreas.has('6:3'));});

import {meadowAllowed} from '../src/pixel-meadow.mjs';
import {sketchUniformSurfaceTile,sketchSurfaceAt} from '../src/wild-lands-geography.mjs';
test('native building floors exclude meadow and room layers replace their collision index',()=>{const g=game(enterWildLands),t=g.trainTest;assert.equal(meadowAllowed(g,8300,7060),false);nativeWildProps(t,{left:8000,top:5300,right:8100,bottom:5400});t.nativeCollision.set('sentinel',[{}]);t.design.activeRoom='shadow';nativeWildProps(t,{left:8000,top:5300,right:8100,bottom:5400});assert.equal(t.nativeCollisionRoom,'shadow');assert.equal(t.nativeCollision.has('sentinel'),false);});
test('uniform dry shoreline tiles never skip a wet pixel at sampled coast and river boundaries',()=>{for(let i=0;i<300;i++){const x=(i*197%500)*32,y=(i*71%300)*32;if(sketchUniformSurfaceTile(x,y)!=='grass')continue;for(const dx of[1,16,31])for(const dy of[1,16,31])assert.equal(sketchSurfaceAt(x+dx,y+dy),'grass');}});
