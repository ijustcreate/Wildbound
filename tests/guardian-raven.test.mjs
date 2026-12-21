import test from 'node:test';
import assert from 'node:assert/strict';
import {albumFlight,guardianFlight,guardianRavenPose} from '../src/guardian-raven.mjs';
import {ravenPose} from '../src/raven-art.mjs';

test('Medivh’s pet takes off, stays behind his walk and returns to the moving staff cap',()=>{
 const states=new WeakMap(),actor={moving:false,faceX:1,faceY:0,x:0,y:0};
 const at=(time,x=14)=>guardianRavenPose(guardianFlight(states,actor,time),time,{x,y:-16},actor);
 assert.equal(ravenPose(at(0)).phase,'perch');
 actor.moving=true;
 assert.equal(ravenPose(at(.1)).phase,'takeoff');
 for(const t of [.5,1,2,3]){
  const pet=at(t);
  assert.equal(ravenPose(pet).phase,'fly');
  assert.ok(pet.x<0);
 }
 actor.faceX=-1;
 assert.ok(at(4).x>0);
 actor.moving=false;
 assert.equal(ravenPose(at(4.1)).phase,'landing');
 assert.equal(ravenPose(at(4.5)).phase,'landing');
 const landed=at(4.8,17);
 assert.equal(ravenPose(landed).phase,'perch');
 assert.deepEqual([landed.x,landed.y],[17,-16]);
 assert.equal(at(5,12).x,12);
 assert.ok(!('raven' in actor));
});
test('A short stop reverses the same flight, and card casting resets into a landing',()=>{
 const states=new WeakMap(),actor={moving:true};
 guardianFlight(states,actor,0);
 actor.moving=false;
 guardianFlight(states,actor,.1);
 actor.moving=true;
 const resumed=guardianFlight(states,actor,.4);
 assert.ok(Math.abs(resumed.amount-.5)<1e-8);
 assert.equal(guardianFlight(states,actor,.4).amount,resumed.amount);
 assert.equal(albumFlight(2).amount,0);
 assert.equal(albumFlight(4.5).amount,1);
 assert.equal(albumFlight(5).moving,false);
 assert.equal(albumFlight(5.7).amount,0);
});
