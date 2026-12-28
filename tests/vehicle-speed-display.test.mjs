import test from 'node:test';
import assert from 'node:assert/strict';
import {carMph,carDisplayMph,drawSpeedometer} from '../src/car-time.mjs';
import {TIME_CROSSING_SPEED,CAR_SPEED_PER_MPH} from '../src/car-time-speed.mjs';
import {driveSpeed,handlingFor} from '../src/car-handling.mjs';
import {createWildboundRallyGame,rallySpeedText} from '../src/felix-arcade-rally.mjs';

test('road HUD uses half the raw displayed MPH, retains floor and magnitude while the time barrier follows displayed 88',()=>{
 for(const speed of [0,1,4.999,5,62.25,219.99,220,280,-84.5]){
  const v={speed};assert.equal(carDisplayMph(v),Math.floor(Math.abs(speed)/5));assert.equal(carMph(v),Math.floor(Math.abs(speed)/2.5));
 }
 assert.equal(CAR_SPEED_PER_MPH,2.5);assert.equal(TIME_CROSSING_SPEED,440);assert.equal(carDisplayMph({speed:TIME_CROSSING_SPEED}),88);
 const v={kind:'time-machine',speed:0,wheelAngle:0};for(let i=0;i<750;i++)v.speed=driveSpeed(v,handlingFor(v),1,1,0,1/60,83.52);
 assert.ok(v.speed>=TIME_CROSSING_SPEED);assert.ok(carDisplayMph(v)>0);
});
test('Rally native race uses half its displayed conversion and unchanged raw engine state and save',()=>{
 const a=createWildboundRallyGame({seed:123}),b=createWildboundRallyGame({seed:123});a.start();b.start();
 for(let i=0;i<300;i++){const input={fire:true,x:i>250?.1:0};a.update(1/60,input);b.update(1/60,input);rallySpeedText(a.getState());}
 const s=a.getState();assert.ok(s.speed>0);assert.equal(rallySpeedText(s),String(Math.round(s.speed*.32)).padStart(3,'0')+' MPH');assert.deepEqual(a.exportSave(),b.exportSave());
 assert.equal(rallySpeedText({speed:125,reversing:true}),'R 040 MPH');
 assert.equal(rallySpeedText({speed:0,reversing:false}),'000 MPH');
});
