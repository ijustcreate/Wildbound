import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/core.mjs';

const {defaultTrainDesign}=await import('../src/train-design.mjs');
const {createTrainRuntime}=await import('../src/train-test.mjs');
const {trainRiderWorld,trainCars}=await import('../src/train-track.mjs');
const {captureTrainRenderStep,prepareTrainRenderFrame,presentTrainActor}=await import('../src/train-render-motion.mjs');
const {MultiplayerCamera,CAMERA_DEFAULTS}=await import('../src/multiplayer-camera.mjs');
const {FixedClock}=await import('../src/performance.mjs');

const assertNear=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} should equal ${b}`);
const advance=train=>{train.distance+=2;train.time+=1/60;};
function setup(ride={car:2,x:0,y:8}){
 const train=createTrainRuntime(defaultTrainDesign()),rider={id:1,trainRide:ride,jumpHeight:0};
 const game={trainTest:train,players:[rider]};
 Object.assign(rider,trainRiderWorld(trainCars(train),ride));
 return {game,train,rider};
}

test('the presented rider uses the interpolated coach and leaves the simulation position intact',()=>{
 const {game,train,rider}=setup(),previous=captureTrainRenderStep(game);
 advance(train);
 const cars=trainCars(train);
 Object.assign(rider,trainRiderWorld(cars,rider.trainRide));
 const frame=prepareTrainRenderFrame(game,previous,.5);
 const oldCar=previous.services.A.cars[2];
 assertNear(frame.groups.A[2].x,(oldCar.x+cars[2].x)/2);
 assertNear(frame.distances.A,(previous.services.A.distance+train.distance)/2);
 const expected=trainRiderWorld(frame.groups.A,rider.trainRide),shown=presentTrainActor(frame,rider);
 assertNear(shown.x,expected.x);
 assertNear(shown.y,expected.y);
 assertNear(shown.trainVisualLift,20+expected.z);
 assert.notEqual(shown.x,rider.x);
 assertNear(rider.x,trainRiderWorld(cars,rider.trainRide).x);
});

test('rider interpolation follows the same gangway at its entrance and far end',()=>{
 const entrance={car:2,x:-146,y:0},exit={car:3,x:146,y:0};
 const crossing=progress=>({...entrance,gangway:{to:3,direction:-1,progress}});
 for(const [before,ride] of [
  [{...entrance,x:-145},crossing(.05)],
  [crossing(.5),crossing(.55)],
  [crossing(.98),exit],
 ]){
  const {game,train,rider}=setup(before);
  const previous=captureTrainRenderStep(game);
  advance(train);
  rider.trainRide=ride;
  const frame=prepareTrainRenderFrame(game,previous,.5);
  const start=trainRiderWorld(frame.groups.A,before),end=trainRiderWorld(frame.groups.A,ride);
  const anchor=frame.actors.get(rider.id).anchor;
  assertNear(anchor.x,(start.x+end.x)/2);
  assertNear(anchor.y,(start.y+end.y)/2);
  assertNear(anchor.z,(start.z+end.z)/2);
 }
});

test('a scoped portal does not leave a ghost rider or reset the pose of the other player',()=>{
 const {game,train,rider}=setup();
 const second={...rider,id:2};game.players.push(second);
 const previous=captureTrainRenderStep(game);
 advance(train);
 game.portalTransition={serial:1,ids:[rider.id]};
 const frame=prepareTrainRenderFrame(game,previous,.5);
 assert.equal(presentTrainActor(frame,rider),rider);
 assert.notEqual(presentTrainActor(frame,second),second);
 assert.equal(prepareTrainRenderFrame(game,null,.5),null);
});

test('coach heading and seated facing take the short arc across a wrapped angle',()=>{
 const {game,train,rider}=setup({car:2,x:10,y:8,seat:'coach:seat',facing:.6});
 const previous=captureTrainRenderStep(game);
 advance(train);
 const current=trainCars(train)[2];
 previous.services.A.cars[2].a=current.a+2*Math.PI-.1;
 const frame=prepareTrainRenderFrame(game,previous,.5);
 const angle=current.a-.05;
 assertNear(Math.sin(frame.groups.A[2].a),Math.sin(angle));
 assertNear(Math.cos(frame.groups.A[2].a),Math.cos(angle));
 assertNear(frame.actors.get(rider.id).faceX,Math.cos(angle+rider.trainRide.facing));
});

test('close riders and platform players use separate panes even when they fit one view',()=>{
 const players=[{id:1,x:40,y:12,trainRide:{car:2}},{id:2,x:42,y:85}];
 const camera=new MultiplayerCamera();
 assert.deepEqual(camera.update(players,800,500,0,CAMERA_DEFAULTS).map(pane=>pane.key),['1','2']);
 assert.deepEqual(camera.update(players,800,500,0,{...CAMERA_DEFAULTS,enabled:false}).map(pane=>pane.key),['1,2']);
 const acrossRooms=[...players,{id:3,x:40,y:12,wildLandsRoom:'station'}];
 assert.deepEqual(camera.update(acrossRooms,800,500,0,CAMERA_DEFAULTS).map(pane=>pane.key),['1','2','3']);
});

test('the last available fixed step is marked once, with residual time left for drawing',()=>{
 const clock=new FixedClock(),steps=[];
 assert.equal(clock.advance(clock.step*3.5,(_,last)=>steps.push(last)),3);
 assert.deepEqual(steps,[false,false,true]);
 assertNear(clock.remainder/clock.step,.5);
 steps.length=0;
 assert.equal(clock.advance(1,(_,last)=>steps.push(last)),3);
 assertNear(clock.remainder/clock.step,.5);
 assert.equal(steps.filter(Boolean).length,1);
 assert.equal(steps.at(-1),true);
});
