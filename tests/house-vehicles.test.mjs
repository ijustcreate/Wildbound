import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {defaultHouse,validateHouse} from '../src/house-design.mjs';
import {enterOrExitHouseVehicle,vehicleMotion,tickVehicleEffects,resolveVehicleImpact} from '../src/house-vehicles.mjs';
import {vehiclePadInput} from '../src/controls.mjs';
import {carMph,carDisplayMph,crossTimeSpeed,flashCar,sampleTires,withMapleView,burningTracks,wheelFireAge} from '../src/car-time.mjs';

test('one car takes both seats but leaves the witness and burning tracks in town',()=>{
 const {g,p,v}=driveFixture();
 const passenger=g.addPlayer('pad:1'),witness=g.addPlayer('keyboard');
 v.kind='time-machine';v.seats.front=passenger.id;passenger.vehicleId=v.id;
 const state={neighborhood:true,courtCars:[v]};
 g.trainTest={design:{wildLands:true},finalGame:state};
 for(let i=0;i<30;i++){v.x+=10;g.time+=.05;sampleTires(g,v);}
 v.speed=440;crossTimeSpeed(g,p,v,438);
 assert.ok(passenger.mapleWest&&p.mapleWest&&!witness.mapleWest);
 const party=g.players,cars=g.house.vehicles;
 withMapleView(g,witness,()=>{
  assert.deepEqual(g.players,[witness]);assert.equal(state.western,false);
  assert.ok(!state.courtCars.includes(v)&&!g.house.vehicles.includes(v));
  assert.ok(burningTracks(g)[0].before.length>10);
 });
 withMapleView(g,p,()=>{
  assert.deepEqual(g.players,[p,passenger]);assert.equal(state.western,true);
  assert.ok(state.courtCars.includes(v));
 });
 assert.equal(g.players,party);assert.equal(g.house.vehicles,cars);
 for(let i=0;i<30;i++){v.x+=10;g.time+=.04;sampleTires(g,v);}
 assert.equal(burningTracks(g)[0].after.length,16);
 g.time+=4;assert.equal(burningTracks(g).length,0);
 crossTimeSpeed(g,p,v,438);assert.ok(!passenger.mapleWest&&!p.mapleWest);
 state.opened=true;g.time+=5;crossTimeSpeed(g,p,v,438);
 assert.equal(wheelFireAge(v,g.time),0);
 assert.equal(burningTracks(g).length,0);
 assert.ok(!p.mapleWest&&!passenger.mapleWest);
});

test('88 mph is an upward time-machine crossing, with a short local flash in the Wilds',()=>{
 const {g,p,v}=driveFixture(),pulses=[];
 g.onTimeRumble=index=>pulses.push(index);
 const state={neighborhood:true,opened:false};
 g.trainTest={finalGame:state,design:{}};
 v.speed=220;
 crossTimeSpeed(g,p,v,219);
 assert.equal(state.western,undefined);
 v.kind='time-machine';
 v.speed=220;crossTimeSpeed(g,p,v,219);assert.equal(state.western,undefined);
 v.speed=439.99;assert.equal(carDisplayMph(v),87);
 crossTimeSpeed(g,p,v,438);
 v.speed=440;assert.equal(carDisplayMph(v),88);
 crossTimeSpeed(g,p,v,439.99);
 assert.equal(state.western,true);
 v.speed=460;crossTimeSpeed(g,p,v,440);
 assert.equal(state.western,true);
 v.speed=-460;crossTimeSpeed(g,p,v,-430);
 assert.equal(state.western,true);
 v.speed=445;crossTimeSpeed(g,p,v,435);
 assert.equal(state.western,false);
 state.opened=true;g.time=10;
 crossTimeSpeed(g,p,v,435);
 assert.equal(state.western,false);
 assert.deepEqual(pulses,[0,0,0]);
 let fills=0;
 const ctx={save(){},restore(){},rotate(){},translate(){},fillRect(){fills++},createRadialGradient:()=>({addColorStop(){}})};
 flashCar(ctx,v,g);assert.ok(fills>0);
 g.time+=.5;fills=0;flashCar(ctx,v,g);assert.equal(fills,0);
});

function driveFixture(){
 const g=new Game(()=>.5);Object.assign(g,{house:defaultHouse(),generatedEnvironment:'house',environment:'house',phase:'play',openingBoard:false,enemies:[],scenery:[],portals:[]});
 const p=g.addPlayer('pad:0');const v=g.house.vehicles[0];Object.assign(p,{x:v.x,y:v.y,hp:100,inventory:[]});
 enterOrExitHouseVehicle(g,p);return {g,p,v};
}

test('cars accelerate progressively, coast and brake according to vehicle class',()=>{
 let lastRun=0,lastStop=0;
 for(const kind of ['time-machine','car','pickup','iceCream','rv']){
  const {g,p,v}=driveFixture();
  g.terrain.fill('grass');
  Object.assign(v,{kind,iceCream:kind==='iceCream',speed:0,heading:0});
  let distance=0,steps=0;
  const gas=()=>vehicleMotion(g,p,{vehicleGas:1},.01);
  while(carMph(v)<88&&steps<2500){
   distance-=gas().dy;
   steps++;
  }
  assert.ok(steps>lastRun&&steps<2500,kind);lastRun=steps;
  if(kind==='time-machine')assert.ok(distance>0&&distance<1250);
  const speed=v.speed;if(kind==='time-machine')v.speed=440;const high=v.speed;gas();const highIncrement=v.speed-high;
  v.speed=150;gas();const midIncrement=v.speed-150;v.speed=speed;
  assert.ok(highIncrement<midIncrement,'acceleration tapers above 60 mph');
  for(let i=0;i<(kind==='time-machine'?1600:900);i++)gas();
  assert.equal(carMph(v),kind==='time-machine'?224:112);
  v.speed=150;
  for(let i=0;i<100;i++)vehicleMotion(g,p,{},.01);
  assert.ok(carMph(v)>=53&&carMph(v)<60);
  v.speed=150;
  let stop=0;
  while(v.speed>0&&stop<500){vehicleMotion(g,p,{vehicleBrake:1},.01);stop++;}
  assert.ok(stop>lastStop&&stop<500);lastStop=stop;
  assert.equal(v.speed,0);
  for(let i=0;i<1400;i++)vehicleMotion(g,p,{vehicleBrake:1},.01);
  assert.equal(v.speed,-84.5);
 }
});

test('steering lock eases at speed and analog inputs can sustain a cruise',()=>{
 const {g,p,v}=driveFixture();
 g.terrain.fill('grass');
 Object.assign(v,{heading:0,speed:0});
 for(let i=0;i<60;i++)vehicleMotion(g,p,{x:1},1/60);
 const park=v.wheelAngle;
 v.speed=220;
 vehicleMotion(g,p,{x:1,vehicleGas:1},1/60);
 assert.ok(v.wheelAngle>0&&v.wheelAngle<park*.5);
 v.speed=150;
 for(let i=0;i<600;i++)vehicleMotion(g,p,{vehicleGas:.38},1/60);
 assert.ok(Math.abs(v.speed-150)<2,'about 38% throttle maintains 60 mph');
 for(let i=0;i<60;i++)vehicleMotion(g,p,{vehicleGas:.25},1/60);
 assert.ok(v.speed<150,'lighter throttle slows the car');
});

test('dry road handling stays consistent from 30 to 120 Hz for pedals and keyboard',()=>{
 for(const kind of ['car','time-machine','pickup','rv']){
  const run=(hz,device)=>{
   const {g,p,v}=driveFixture();
   g.terrain.fill('grass');
   p.device=device;Object.assign(v,{kind,heading:0,speed:0});
   let x=0,y=0;
   for(let i=0;i<hz*6;i++){
    const gas=i<hz*4,brake=i>=hz*5;
    const controls=device==='keyboard'?{y:brake?1:gas?-1:0}:{vehicleGas:+gas,vehicleBrake:+brake};
    const step=vehicleMotion(g,p,{...controls,x:i>=hz*2&&i<hz*4?.65:0},1/hz);
    x+=step.dx;y+=step.dy;
   }
   return {x,y,speed:v.speed,heading:v.heading};
  };
  const a=run(30,'keyboard'),b=run(120,'pad:0');
  assert.ok(Math.abs(a.heading-b.heading)<.04,kind);
  assert.ok(Math.abs(a.speed-b.speed)<1,kind);
  assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<8,kind);
 }
});

test('physical bottom drives forward and left drives backward independently of stick throttle',()=>{
 const {g,p,v}=driveFixture(),pad={axes:[0,-1],buttons:Array.from({length:16},()=>({pressed:false,value:0}))};
 vehicleMotion(g,p,{y:-1,...vehiclePadInput(pad)},.1);assert.equal(v.speed,0);
 pad.buttons[0]={pressed:true,value:.7};vehicleMotion(g,p,vehiclePadInput(pad),.2);assert.ok(v.speed>0);
 pad.buttons[2]={pressed:true,value:1};for(let i=0;i<30;i++)vehicleMotion(g,p,vehiclePadInput(pad),1/60);assert.equal(v.speed,0,'both pedals brake');
 pad.buttons[0]={pressed:false,value:0};for(let i=0;i<30;i++)vehicleMotion(g,p,vehiclePadInput(pad),1/60);assert.ok(v.speed<0,'left alone reverses');
 pad.buttons[2]={pressed:false,value:0};pad.buttons[0]={pressed:true,value:1};for(let i=0;i<90;i++)vehicleMotion(g,p,vehiclePadInput(pad),1/60);assert.ok(v.speed>0,'bottom brakes then accelerates forward');
});

test('front steering turns only while moving, reverses correctly, and settles independently of frame rate',()=>{
 const {g,p,v}=driveFixture();
 for(let i=0;i<60;i++)vehicleMotion(g,p,{x:1},1/60);
 assert.equal(v.heading,0,'parked steering cannot spin the body');assert.ok(v.wheelAngle>0);
 v.speed=100;const motion=vehicleMotion(g,p,{x:1,vehicleGas:1},1/60);
 assert.ok(v.heading>0);assert.ok(motion.dx>0&&motion.dy<0);
 const forwardHeading=v.heading;v.speed=-60;vehicleMotion(g,p,{x:1,vehicleBrake:1},1/60);assert.ok(v.heading<forwardHeading);
 const simulate=hz=>{const {g,p,v}=driveFixture();for(let i=0;i<hz*2;i++)vehicleMotion(g,p,{x:.7,vehicleGas:1},1/hz);return v.heading;};
 assert.ok(Math.abs(simulate(30)-simulate(120))<.04);
});

test('driver pedals do not jump, dash, charge attacks, or block car motion in the real game update',()=>{
 const {g,p,v}=driveFixture();g.blocked=()=>false;
 for(let i=0;i<12;i++)g.update(1/60,{'pad:0':{vehicleGas:1,jump:true,attack:true,dodge:true,block:true,trap:true}});
 assert.ok(v.speed>0);assert.equal(p.jumpHeight||0,0);assert.equal(p.dashTime||0,0);assert.equal(p.charge||0,0);assert.equal(p.bowAiming,false);
 g.update(1/60,{'pad:0':{vehicleBrake:1}});assert.equal(p.attack||0,0);
 const passenger=g.addPlayer('pad:1');Object.assign(passenger,{x:v.x,y:v.y});enterOrExitHouseVehicle(g,passenger);
 const speed=v.speed;assert.deepEqual(vehicleMotion(g,passenger,{vehicleGas:1,x:1},.1),{dx:0,dy:0});assert.equal(v.speed,speed);
});

test('garden villa has a valid editable car and it can be entered, driven and exited',()=>{
 const h=defaultHouse();assert.equal(h.name,'The Garden Villa');assert.ok(validateHouse(h));assert.equal(h.vehicles.length,1);
 const g=new Game(()=>.5);g.house=h;g.generatedEnvironment='house';g.environment='house';g.phase='play';g.openingBoard=false;g.enemies=[];g.scenery=[];const p=g.addPlayer('keyboard');Object.assign(p,{x:400,y:1168,hp:100,inventory:[]});
 assert.equal(enterOrExitHouseVehicle(g,p),true);assert.equal(p.vehicleId,'villa-car');assert.equal(h.vehicles[0].occupiedBy,p.id);
 const passenger=g.addPlayer('pad:0','Passenger');Object.assign(passenger,{x:400,y:1168,hp:100});assert.equal(enterOrExitHouseVehicle(g,passenger),true);assert.equal(passenger.vehicleSeat,'front');
 const v=h.vehicles[0];v.enginePartInstalled=true;const before=v.speed??0;const motion=vehicleMotion(g,p,{x:0,y:-1},.2);assert.ok(motion.dx||motion.dy);assert.ok(v.speed>before);tickVehicleEffects(g,v,.2);assert.ok(Array.isArray(v.effects.tracks));
 v.speed=0;p.x=440;p.y=1168;p.faceX=1;p.faceY=0;assert.equal(enterOrExitHouseVehicle(g,p),true);assert.equal(p.vehicleId,null);assert.notEqual(p.y,1168);
});


test('car impact damages rooted enemies without displacing them',()=>{
 const {g,p,v}=driveFixture();g.house.walls=[];v.speed=120;v.effects={hitCooldown:0};
 const hive={id:88,kind:'bee_hive',x:p.x+10,y:p.y,hp:100};g.enemies=[hive];const before=[hive.x,hive.y];
 resolveVehicleImpact(g,p,p.x-2,p.y);assert.ok(hive.hp<100);assert.deepEqual([hive.x,hive.y],before);
});
