import {stationEntrance} from '../src/station-building.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {give} from '../src/items.mjs';
import {useBroom} from '../src/broom-mount.mjs';
import {railwayStations,stationBlocked,stationDeckAt,stationHardscapeHeightAt,stationTicketBooths,tickStationCats,platformSamples} from '../src/railway-station.mjs';
import {EVENTS,Game} from '../src/core.mjs';
import {enterTrainTest,leaveTrainTest,spawnOutside,updateTrainWater} from '../src/train-test.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {WILD_LANDS_STOPS} from '../src/wild-lands-world.mjs';
import {NORTH_RAIL_STOPS} from '../src/northern-rail-layout.mjs';
import {trainCars,trainWorld} from '../src/train-track.mjs';
import {railwaySurface,railwayTravelSurface} from '../src/railway-water.mjs';
import {waterAt} from '../src/environment.mjs';
const setup=enter=>{const g=new Game(()=>.5);g.addPlayer('keyboard');g.start();const original=g.players;assert.ok(enter(g).ok);const p=g.players[0];Object.assign(p,{equipment:{hand1:'sword'},faceX:1,faceY:0,consumeInput:false});return {g,p,original};};

test('Homestead Station paving supports characters above the underlying water',()=>{
 const {g,p}=setup(enterWildLands),t=g.trainTest,d=t.design;
 g.enemies=[];g.openingBoard=false;t.preparing=false;
 const world=railwayStations(d).find(w=>w.station.visualId==='house'),entry=stationEntrance(world.station);
 Object.assign(p,{x:8312,y:7910,swimming:true,underBridge:true,diveDepth:.8});
 assert.equal(railwaySurface(d,p.x,p.y),'shallow');
 assert.equal(stationHardscapeHeightAt(d,p.x,p.y),world.station.floorHeight);
 assert.equal(waterAt(g,p.x,p.y),'grass');
 updateTrainWater(t,p);
 assert.equal(p.swimming,false);assert.equal(p.underBridge,false);assert.equal(p.diveDepth,0);
 assert.equal(p.trainGround,world.station.floorHeight);
 assert.equal(g.blocked(p.x,p.y,7,false,false,false,0),false);
 const samples=platformSamples(world);
 for(const {near,far} of samples){
  assert.equal(railwayTravelSurface(d,(near.x+far.x)/2,(near.y+far.y)/2),'grass');
 }
 const walk=(x,y)=>{
  for(let i=0;i<120&&Math.hypot(p.x-x,p.y-y)>6;i++){
   const dx=x-p.x,dy=y-p.y,scale=Math.max(4.4,Math.hypot(dx,dy));
   g.update(.03,{keyboard:{x:dx/scale,y:dy/scale}});
   assert.equal(p.swimming,false);assert.equal(p.underBridge,false);
  }
  assert.ok(Math.hypot(p.x-x,p.y-y)<=6,`walk to ${x},${y} stopped at ${p.x},${p.y}`);
 };
 // Walk around the blocked platform sections, then approach from the door side.
 const landing=world.station.platformLanding;
 const aisle=landing.y-16;
 assert.ok(stationBlocked(d,8200,7910),'the old straight-line route is obstructed');
 walk(p.x,aisle);
 walk(landing.x,aisle);
 walk(world.station.platformLanding.x,world.station.platformLanding.y-1);
 walk(entry.x+entry.nx*20,entry.y+entry.ny*20);
 Object.assign(p,{x:7690,y:8120,swimming:false,underBridge:false});
 assert.equal(stationHardscapeHeightAt(d,p.x,p.y),0);
 assert.equal(waterAt(g,p.x,p.y),'water');
 g.update(.03,{keyboard:{}});
 assert.equal(p.swimming,true);
 assert.equal(p.underBridge,false);
});
for(const [name,enter]of [['railway',enterTrainTest],['Wild Lands',enterWildLands]]){
 test(name+' uses normal charged melee contact and timers',()=>{const {g,p}=setup(enter);const e={id:901,kind:'lion',x:p.x+40,y:p.y,hp:1000,maxHp:1000,speed:0,damage:0,frozen:100,state:'hunt',cooldown:99,faceX:-1,faceY:0};g.enemies=[e];g.update(.02,{keyboard:{attack:true}});assert.ok(p.charge>0);g.update(.02,{keyboard:{}});assert.ok(p.attack>0);assert.equal(e.hp,1000);for(let i=0;i<8;i++)g.update(.02,{});assert.ok(e.hp<1000);for(let i=0;i<40;i++)g.update(.02,{});assert.equal(p.attack,0);});
 test(name+' uses normal dash speed, cooldown and release latch',()=>{const {g,p}=setup(enter);const before={x:p.x,y:p.y};g.update(.02,{keyboard:{x:1,dodge:true}});assert.ok(p.dashTime>0);assert.ok(Math.hypot(p.x-before.x,p.y-before.y)>6);const cooldown=p.dodge;for(let i=0;i<30;i++)g.update(.02,{keyboard:{dodge:true}});assert.equal(p.dashTime,0);assert.ok(p.dodge<cooldown);});
 test(name+' keeps dash available when riding a broom outdoors',()=>{
  const {g,p}=setup(enter);
  p.inventory=[{type:'nimbus_2000',qty:1}];
  assert.ok(useBroom(g,p,0));
  const {x,y}=p;
  g.update(.025,{keyboard:{x:1,dodge:true}});
  assert.ok(p.broomMount&&p.dashTime>0&&p.jumpHeight>0);
  assert.ok(Math.hypot(p.x-x,p.y-y)>8);
  assert.equal(p.dodge,2.7);
 });
 test(name+' retains expedition state and renders functional ranged shots beyond old map bounds',()=>{const {g,p,original}=setup(enter);p.equipment.hand1='bow';give(p.inventory,'arrow',10);g.update(.02,{keyboard:{attack:true}});g.update(.02,{keyboard:{}});assert.ok(g.arrows.length>0);const a=g.arrows[0],x=a.x;g.update(.02,{});assert.ok(a.x>x&&!a.stuck);leaveTrainTest(g);assert.equal(g.players,original);assert.notEqual(original[0].inventory,p.inventory);});
 test(name+' dashes inside coaches without passing solid walls',()=>{const {g,p}=setup(enter),c=trainCars(g.trainTest)[2];p.trainRide={car:2,x:0,y:0};Object.assign(p,trainWorld(c,0,0));g.update(.02,{keyboard:{x:Math.cos(c.a),y:Math.sin(c.a),dodge:true}});assert.ok(p.dashTime>0);assert.ok(p.trainRide);});
}

test('Mainland and northern Wild Lands stations share supported platforms and furnished rooms',()=>{
 const {g}=setup(enterWildLands),d=g.trainTest.design,worlds=railwayStations(d);
 assert.deepEqual(worlds.map(world=>world.station.visualId),[...WILD_LANDS_STOPS,...NORTH_RAIL_STOPS].map(stop=>stop.id));
 for(const world of worlds){
  const s=world.station,t=world._stationContext,project=(x,y)=>({
   x:t.x+Math.cos(t.angle)*(x-t.x)-Math.sin(t.angle)*(y-t.y),y:t.y+Math.sin(t.angle)*(x-t.x)+Math.cos(t.angle)*(y-t.y),
  });
  const wall=project(s.x+s.w/2-8,s.y-s.h/2+8),door=stationEntrance(s),platform=platformSamples(world);
  const a=platform[Math.floor(platform.length/2)-1],b=platform[Math.floor(platform.length/2)];
  const x=(a.near.x+a.far.x+b.near.x+b.far.x)/4,y=(a.near.y+a.far.y+b.near.y+b.far.y)/4;
  assert.equal(stationDeckAt(d,x,y),10,'support matches the drawn curved platform at '+s.name);
  if(s.platformOnly){
   assert.equal(s.platform,'B');
   assert.ok(s.transferShelter);
   const booth=stationTicketBooths(d).find(item=>item.stationId===s.visualId);
   assert.ok(booth);
   assert.ok(!stationBlocked(d,booth.approach.x,booth.approach.y));
   assert.equal(stationHardscapeHeightAt(d,booth.approach.x,booth.approach.y),10);
   const {northern,mainland}=s.transferApproach;
   for(let i=0;i<=10;i++){
    const x=northern.x+(mainland.x-northern.x)*i/10,y=northern.y+(mainland.y-northern.y)*i/10;
    assert.equal(stationHardscapeHeightAt(d,x,y),10);
    assert.ok(!stationBlocked(d,x,y));
   }
   continue;
  }
  assert.ok(stationBlocked(d,wall.x,wall.y),s.name);assert.ok(!stationBlocked(d,door.x,door.y),s.name);
  if(s.visualId==='graveyard'){
   // The cemetery deliberately omits the owl cage.
   assert.deepEqual(s.props.map(p=>p.kind).sort(),['brazier','clock','lantern','lantern','newspaper','parcels','trunks']);
  }else assert.ok(s.props.length>=8,s.name+' has a complete themed arrangement');
  assert.ok(s.props.some(p=>p.kind==='clock'));assert.ok(s.props.some(p=>p.kind==='trunks'));
  assert.equal(new Set(s.props.map(p=>p.id)).size,s.props.length);
 }
 for(let i=0;i<100;i++)tickStationCats(g.trainTest,.05);
 assert.equal(g.trainTest.stationCats.size,worlds.reduce((sum,world)=>sum+world.station.cats.length,0));
 assert.ok([...g.trainTest.stationCats.values()].every(c=>Number.isFinite(c.x+c.y)));
});
test('train passengers activate cats near their station and local path searches still finish',()=>{
 const {g}=setup(enterWildLands),t=g.trainTest;
 const world=railwayStations(t.design)[0];
 const rider={x:world.station.x,y:world.station.y,hp:100,trainRide:{car:2}};
 tickStationCats(t,.05,[{...rider,x:-6000,y:-6000}]);
 assert.equal(t.stationCats?.size||0,0);
 for(let i=0;i<150;i++)tickStationCats(t,.05,[rider]);
 assert.ok(t.stationCats.size>0&&t.stationCats.size<railwayStations(t.design).length*2);
 assert.ok([...t.stationCats.values()].some(cat=>cat.step>0));
});
for(const [name,enter]of [['railway',enterTrainTest],['Wild Lands',enterWildLands]])test(name+' spawns normal enemies near explorers, and weapons work while riding above water',()=>{const {g,p}=setup(enter);const index=EVENTS.findIndex(e=>e.kind==='lion'&&!e.type);assert.ok(index>=0);assert.notEqual(g.spawnEvent(index,{force:true}),false);assert.ok(g.enemies.length>0);assert.ok(g.enemies.every(e=>Math.hypot(e.x-p.x,e.y-p.y)<500));g.enemies=[];p.trainRide={car:2,x:0,y:0};p.swimming=false;g.attack(p);assert.ok(p.attack>0);});

for(const [name,enter]of [['railway',enterTrainTest],['Wild Lands',enterWildLands]])test(name+' uses normal freeze expiry and returns control after thawing',()=>{const {g,p}=setup(enter);p.frozen=.08;p.bansheeIce=.08;for(let i=0;i<6;i++)g.update(.02,{});assert.equal(p.frozen,0);assert.equal(p.bansheeIce,0);g.update(.02,{keyboard:{x:1,dodge:true}});assert.ok(p.dashTime>0);});

for(const [name,enter]of [['railway',enterTrainTest],['Wild Lands',enterWildLands]])test(name+' closed carriage walls block shots and knockback respects the local floor',()=>{const {g,p}=setup(enter),t=g.trainTest,c=trainCars(t)[2],wall=trainWorld(c,0,c.width/2);assert.ok(g.projectileBlocked(wall.x,wall.y,2));p.trainRide={car:2,x:0,y:0};Object.assign(p,trainWorld(c,0,0));for(let i=0;i<30;i++)g.moveActor(p,-Math.sin(c.a)*20,Math.cos(c.a)*20);assert.ok(p.trainRide);assert.ok(Math.abs(p.trainRide.y)<=c.width/2-7);});
