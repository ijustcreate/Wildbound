import test from 'node:test';
import assert from 'node:assert/strict';
import {driveSpeed,handlingFor} from '../src/car-handling.mjs';
import {carMph,carDisplayMph,drawSpeedometer} from '../src/car-time.mjs';
import {DISPLAY_SPEED_PER_MPH,TIME_CROSSING_SPEED,timeBarrierForce,timeBarrierVisual,tickTimeBarrierVisual} from '../src/car-time-speed.mjs';

const milestones=[66,74,79,82,84,85,86,87,88];
function drive(hz=60,kind='time-machine'){
 const v={kind,speed:0,wheelAngle:0},profile=handlingFor(v),times={},dt=1/hz;
 let elapsed=0,distance=0;
 while(v.speed<TIME_CROSSING_SPEED&&elapsed<20){
  const old=v.speed;v.speed=driveSpeed(v,profile,1,1,0,dt,83.52);
  elapsed+=dt;distance+=(old+v.speed)*dt*.5;
  for(const mph of milestones)if(v.speed>=mph*DISPLAY_SPEED_PER_MPH&&!(mph in times))times[mph]=elapsed;
 }
 return {v,times,elapsed,distance};
}
test('Actual force progressively tapers between every requested reading; 88 is reachable',()=>{
 const run=drive();
 assert.ok(run.elapsed>=10.6&&run.elapsed<=11.2);
 assert.ok(run.distance>2450&&run.distance<2600);
 for(let i=1;i<milestones.length;i++){
  const a=milestones[i-1],b=milestones[i];
  assert.ok(timeBarrierForce(a*5)>timeBarrierForce(b*5));
  assert.ok(run.times[b]-run.times[a]>=.25);
 }
 // No fake speed levels, engine can still reach the existing post-travel top speed.
 for(let i=0;i<600;i++)run.v.speed=driveSpeed(run.v,handlingFor(run.v),1,1,0,1/60,83.52);
 assert.equal(carDisplayMph(run.v),112);
 assert.equal(TIME_CROSSING_SPEED,440);
});
test('Requested high speed curve is consistent from 30–120 Hz, reverse and braking remain available',()=>{
 const slow=drive(30),fast=drive(120);
 assert.ok(Math.abs(slow.elapsed-fast.elapsed)<.12);
 assert.ok(Math.abs(slow.distance-fast.distance)<20);
 const v=slow.v,profile=handlingFor(v),previous=v.speed;
 v.speed=driveSpeed(v,profile,-1,0,1,.25,83.52);
 assert.ok(v.speed<previous-18);
 v.speed=0;
 for(let i=0;i<540;i++)v.speed=driveSpeed(v,profile,-1,1,0,1/60,83.52);
 assert.equal(v.speed,-84.5);
});
test('84 activates flux alone; 86 adds sparks/wheel heat; decay and re-engagement are bounded and use no serialized fields',()=>{
 const v={kind:'time-machine',speed:83.99*5,throttle:1};
 const cold=timeBarrierVisual(v);
 tickTimeBarrierVisual(v,.2);assert.equal(timeBarrierVisual(v),cold);
 v.speed=84*5;
 tickTimeBarrierVisual(v,.25);
 assert.ok(timeBarrierVisual(v).flux>.15);
 assert.equal(timeBarrierVisual(v).heat,0);
 v.speed=86*5;
 tickTimeBarrierVisual(v,.25);
 assert.ok(timeBarrierVisual(v).flux>.5&&timeBarrierVisual(v).heat>.2);
 const before=timeBarrierVisual(v).heat,phase=timeBarrierVisual(v).phase;
 v.throttle=0;v.braking=true;
 tickTimeBarrierVisual(v,.1);
 assert.ok(timeBarrierVisual(v).heat>0&&timeBarrierVisual(v).heat<before&&timeBarrierVisual(v).phase!==phase);
 tickTimeBarrierVisual(v,1.2);
 assert.equal(timeBarrierVisual(v),cold);
 v.throttle=1;v.braking=false;v.speed=87*5;
 tickTimeBarrierVisual(v,.25);
 assert.ok(timeBarrierVisual(v).flux>.7&&timeBarrierVisual(v).heat>.5);
 assert.deepEqual(Object.keys(v).sort(),['braking','kind','speed','throttle']);
 v.submerging=true;tickTimeBarrierVisual(v,1.2);assert.equal(timeBarrierVisual(v),cold);
});
test('Visual state cannot be raised by reverse speed or other cars',()=>{
 for(const v of [{kind:'car',speed:440,throttle:1},{kind:'time-machine',speed:-440,throttle:1}]){
  tickTimeBarrierVisual(v,.5);assert.equal(timeBarrierVisual(v).flux,0);assert.equal(timeBarrierVisual(v).heat,0);
 }
});

test('Speedometer preserves ordinary HUD position and uses safe dynamic-pane anchor',()=>{
 const g={players:[{vehicleId:'car',id:1}],house:{vehicles:[{id:'car',kind:'time-machine',speed:215}]}};
 const positions=[];const c={save(){},restore(){},translate(x,y){positions.push([x,y])},scale(){},fillRect(){}};
 drawSpeedometer(c,g,300,460,[1]);drawSpeedometer(c,g,300,460,[1],{x:180,y:210});
 assert.deepEqual(positions,[[12,424],[142,222]]);
});