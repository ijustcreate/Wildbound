import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {restoreSession,saveSession} from '../src/session.mjs';
import {trainLocal,trainWorld} from '../src/train-track.mjs';
import {trainInteriorBlocked,trainInteraction,trainPrompt} from '../src/train-test.mjs';
import {trainInterior,trainSideDoorway} from '../src/train-design.mjs';
import {studentSpeech,trainStudents} from '../src/train-students.mjs';
import {northernTrainBehavior} from '../src/train-northern-passengers.mjs';
import {trainLiveryPaint} from '../src/train-livery.mjs';
import {trainOcclusionGeometry} from '../src/train-occlusion-geometry.mjs';
import {MAIN_WILDS_ROUTE,NORTH_RAIL_ROUTE,WILDS_JUNCTION_STOPS} from '../src/northern-rail-layout.mjs';
import {railStateFor,trainCarsForService,withRailService} from '../src/railway-dual-service.mjs';

function setup(){
 const game=new Game(()=>.42,{deferWorld:true});
 const a=game.addPlayer('keyboard','Mainland conductor'),b=game.addPlayer('pad:0','Northern conductor');
 game.persist=()=>{};game.openingBoard=false;
 assert.ok(enterWildLands(game,{persistent:true}).ok);
 game.trainTest.preparing=false;
 return {game,t:game.trainTest,a,b};
}

test('northern caboose passengers have separate conversations without reaching the mainland train',()=>{
 const {game,t,a,b}=setup();
 const aCars=trainCarsForService(t,'A'),bCars=trainCarsForService(t,'B');
 const students=trainStudents(game,aCars),travelers=trainStudents(game,bCars);
 assert.deepEqual(students.map(person=>person.id),['harry','hermione','ron']);
 assert.deepEqual(travelers.map(person=>person.id),['jasper','anya','pip','brindle']);
 assert.ok(travelers.every(person=>person.car.kind==='caboose'));
 assert.equal(new Set(travelers.map(person=>person.id)).size,4);
 assert.equal(new Set(travelers.filter(person=>person.seatId).map(person=>person.seatId)).size,2);
 const anya=travelers.find(person=>person.id==='anya'),puppy=travelers.find(person=>person.id==='pip');
 assert.ok(puppy.actor.trainPuppy);assert.notEqual(puppy.actor.id,anya.actor.id);
 assert.ok(Math.hypot(puppy.local.x-anya.local.x,puppy.local.y-anya.local.y)>20);
 withRailService(t,'B',()=>{
  const first=travelers[0];
  a.trainRide={car:first.car.index,service:'A',...first.local};
  assert.equal(studentSpeech(game,bCars),null);
  for(const person of travelers){
   const {car,local}=person,x=local.x,y=person.id==='pip'?local.y:Math.sign(local.y||1)*8;
   assert.equal(trainInteriorBlocked(t,car,x,y),false);
   Object.assign(b,trainWorld(car,x,y),{trainRide:{car:car.index,service:'B',x,y},consumeInput:false});
   assert.match(trainPrompt(game,b),new RegExp(person.name.toUpperCase()));
   assert.ok(trainInteraction(game,b,bCars));
   assert.equal(b.ui,null);
   assert.equal(studentSpeech(game,bCars).npc.id,person.id);
  }
 });
 assert.equal(t.studentSpeech,undefined);
 const restored=restoreSession(JSON.parse(JSON.stringify(saveSession(game))));
 const after=trainStudents(restored,trainCarsForService(restored.trainTest,'B'));
 assert.deepEqual(after.map(person=>person.seatId),travelers.map(person=>person.seatId));
});

test('northern caboose behavior changes for a station stop, the suspension bridge, and the reef tunnel',()=>{
 assert.equal(northernTrainBehavior({speed:0},{x:0,y:0}),'stop');
 assert.equal(northernTrainBehavior({speed:80},{x:9600,y:-4480}),'bridge');
 assert.equal(northernTrainBehavior({speed:80},{x:7000,y:-4320}),'reef');
 assert.equal(northernTrainBehavior({speed:80},{x:5000,y:-3500}),'rolling');
});

test('both physical trains leave their independent initial dwell on the appropriate circuit',()=>{
 const {game,t}=setup(),main=railStateFor(t,'A'),north=railStateFor(t,'B');
 assert.equal(main.route.id,MAIN_WILDS_ROUTE);assert.equal(north.route.id,NORTH_RAIL_ROUTE);
 const startA=main.distance,startB=north.distance,platform=WILDS_JUNCTION_STOPS.find(stop=>stop.platform==='B');
 const lead=trainCarsForService(t,'B')[0];
 assert.ok(Math.hypot(lead.x-platform.x,lead.y-platform.y)<12);
 t.time=13;
 for(let i=0;i<6;i++)game.update(.05,{});
 assert.ok(main.distance>startA);assert.equal(north.distance,startB);
 t.time=19;
 const nextA=main.distance;
 for(let i=0;i<8;i++)game.update(.05,{});
 assert.ok(main.distance>nextA);assert.ok(north.distance>startB);
 assert.equal(t.railService,'A');
});

test('players board their own train, operate two cabs, and reload both services without crossing state',()=>{
 const {game,t,a,b}=setup();
 // Real airborne movement through the two existing coach doorway apertures.
 const entrances=new Map([['A',a],['B',b]].map(([service,player])=>{
  const cars=trainCarsForService(t,service),coach=cars[2];
  const side=service==='A'?1:-1;
  const clear=Array.from({length:Math.floor(coach.length)},(_,i)=>i-coach.length/2)
   .filter(x=>trainSideDoorway(coach,x)&&!trainInteriorBlocked(t,coach,x,side*(coach.width/2-4),null,5));
  const localX=clear[Math.floor(clear.length/4)];
  assert.ok(Number.isFinite(localX));
  const point=trainWorld(coach,localX,side*(coach.width/2+2));
  Object.assign(player,point,{jumpHeight:Math.max(26,27+coach.z),jumpVelocity:1,trainGround:0,swimming:false,underBridge:false});
  return [player.device,{x:side*Math.sin(coach.a),y:-side*Math.cos(coach.a)}];
 }));
 for(let i=0;i<3;i++)game.update(.03,Object.fromEntries(entrances));
 assert.equal(a.trainRide?.service,'A');assert.equal(b.trainRide?.service,'B');
 for(const [service,player]of [['A',a],['B',b]]){
  const cab=trainCarsForService(t,service)[0],console=trainInterior(t.design,cab).find(item=>item.kind==='console');
  Object.assign(player.trainRide,{car:cab.index,x:console.x,y:console.y});
  Object.assign(player,trainWorld(cab,console.x,console.y),{jumpHeight:0,jumpVelocity:0});
  assert.match(trainPrompt(game,player),/START ENGINE/);
 }
 game.update(.03,{});game.update(.03,{keyboard:{interact:true},'pad:0':{interact:true}});
 assert.equal(railStateFor(t,'A').driver,a.id);assert.equal(railStateFor(t,'B').driver,b.id);
 assert.ok(a.trainRide.driving&&b.trainRide.driving);
 withRailService(t,'B',()=>{t.doors['car-2:door-2']=true;});
 assert.equal(t.doors['car-2:door-2'],undefined);
 for(let i=0;i<8;i++)game.update(.05,{keyboard:{y:-1},'pad:0':{y:1}});
 assert.ok(railStateFor(t,'A').throttle>railStateFor(t,'B').throttle);
 const restored=restoreSession(JSON.parse(JSON.stringify(saveSession(game)))),next=restored.trainTest;
 assert.equal(railStateFor(next,'A').driver,a.id);assert.equal(railStateFor(next,'B').driver,b.id);
 assert.equal(railStateFor(next,'B').doors['car-2:door-2'],true);
 assert.equal(railStateFor(next,'A').doors['car-2:door-2'],undefined);
 assert.equal(trainLiveryPaint(next.design,trainCarsForService(next,'A')[0]).body,'#9b3546');
 assert.equal(trainLiveryPaint(next.design,trainCarsForService(next,'B')[0]).body,'#314d72');
 for(const [i,service]of ['A','B'].entries()){
  const player=restored.players[i],cab=trainCarsForService(next,service)[0];
  assert.equal(player.trainRide.service,service);
  const cabin=trainLocal(cab,player);
  assert.ok(Math.abs(cabin.x-player.trainRide.x)<.001&&Math.abs(cabin.y-player.trainRide.y)<.001);
 }
});

test('an older northern checkpoint assigns its untagged riders to Train B',()=>{
 const {game,t,a}=setup();
 const record=JSON.parse(JSON.stringify(saveSession(game)));
 const prior=record.wilds.railwayServices.B;
 delete record.wilds.railwayServices;
 record.wilds.design.activeRoute=NORTH_RAIL_ROUTE;
 Object.assign(record.wilds.progress,prior.progress);
 record.wilds.routeTrail=prior.trail;
 record.state.players[0].trainRide={car:2,x:20,y:32};
 const restored=restoreSession(record),newPlayer=restored.players.find(p=>p.id===a.id);
 assert.equal(newPlayer.trainRide.service,'B');
 assert.equal(restored.trainTest.route.id,MAIN_WILDS_ROUTE);
 assert.equal(railStateFor(restored.trainTest,'B').route.id,NORTH_RAIL_ROUTE);
 assert.equal(railStateFor(restored.trainTest,'B').distance,railStateFor(t,'B').distance);
 assert.equal(trainLiveryPaint(restored.trainTest.design,trainCarsForService(restored.trainTest,'B')[0]).body,'#314d72');
 assert.equal(restored.trainTest.design.paint.body,'#9b3546');
});

test('custom shared railway paint survives a save and is respected on both services',()=>{
 const {game,t}=setup();
 t.design.paint.body='#6b326f';
 t.design.paint.lining='#e7dcc3';
 const {trainTest:restored}=restoreSession(JSON.parse(JSON.stringify(saveSession(game))));
 for(const service of ['A','B'])for(const car of trainCarsForService(restored,service)){
  assert.equal(trainLiveryPaint(restored.design,car).body,'#6b326f');
  assert.equal(trainLiveryPaint(restored.design,car).lining,'#e7dcc3');
 }
});

test('the foreground mesh keeps each service paint for matching cars and poses',()=>{
 const {t}=setup(),ctx={save(){},restore(){},globalAlpha:1};
 const a={...trainCarsForService(t,'A')[2],a:0},b={...a,service:'B'};
 const colors=car=>trainOcclusionGeometry(ctx,t.design,car,'body',{}).groups
  .flatMap(group=>group.primitives.map(primitive=>primitive.color));
 assert.ok(colors(a).includes('#9b3546'));
 const trackB=colors(b);
 assert.ok(trackB.includes('#314d72'));
 assert.ok(!trackB.includes('#9b3546'));
 assert.ok(colors(a).includes('#9b3546'));
 assert.equal(trainLiveryPaint(t.design,{...b,service:undefined}).body,'#9b3546');
 assert.equal(trainLiveryPaint({...t.design,wildLands:false},b).body,'#9b3546');
});
