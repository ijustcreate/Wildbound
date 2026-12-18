import test from 'node:test';
import assert from 'node:assert/strict';
import {FixedClock} from '../src/performance.mjs';
import {limitShadows} from '../src/simulation-cadence.mjs';

test('shadow fallback ignores spikes and waits for sustained recovery',()=>{
 const g={};
 const frames=(n,dt)=>{for(let i=0;i<n;i++)frameLoad(g,dt);};
 frames(1,.2);frames(60,.033);
 assert.equal(limitShadows(g),false);
 frames(8,.06);frames(90,.033);frames(10,.016);
 assert.equal(limitShadows(g),true);
 frames(60,.016);
 assert.equal(limitShadows(g),false);
 frames(10,.1);resetCadence(g);
 assert.equal(limitShadows(g),false);
});
import {ambientDelta,captureMotion,decision,frameLoad,motionPhase,pathPeriod,presentedActor,resetCadence,underLoad} from '../src/simulation-cadence.mjs';

test('a sustained stall runs at most three fixed updates with one final tick',()=>{
 const clock=new FixedClock();
 for(let i=0;i<60;i++){
  const calls=[];
  clock.advance(.25,(dt,last)=>{assert.equal(dt,1/60);calls.push(last);});
  assert.deepEqual(calls,[false,false,true]);
 }
 assert.ok(Math.abs(clock.dropped-12)<1e-7);
 assert.equal(clock.advance(1/60,()=>{}),1);
});

test('decisions scale by distance, bypass invalid choices and recover from pressure',()=>{
 const game={},actor={id:11};
 frameLoad(game,1/60);
 function rates(){
  let near=0,far=0,ambient=0,total=0;
  for(let i=0;i<60;i++){
   game.time=i/60;
   decision(game,actor,'near',90,()=>++near);
   decision(game,actor,'far',450,()=>++far);
   const dt=ambientDelta(game,'forest',1/60);
   if(dt){ambient++;total+=dt;}
  }
  assert.ok(Math.abs(total-1)<1e-8);
  return [near,far,ambient];
 }
 assert.deepEqual(rates(),[15,5,10]);
 assert.equal(pathPeriod(game,50),.2);
 assert.equal(pathPeriod(game,500),.5);
 for(let i=0;i<8;i++)frameLoad(game,.05);
 assert.ok(underLoad(game));
 assert.deepEqual(rates(),[10,4,5]);
 assert.equal(decision(game,actor,'near',90,()=>42,()=>false),42);
 for(let i=0;i<30;i++)frameLoad(game,1/60);
 assert.ok(!underLoad(game));
});

test('visual motion never moves hitboxes and snaps on warps, attacks and reset',()=>{
 const p={x:0,y:0,hp:10},e={...p,moving:true},g={players:[p],enemies:[e]};
 frameLoad(g,1/60);captureMotion(g);
 p.x=2;e.x=4;captureMotion(g);motionPhase(g,.5);
 assert.equal(presentedActor(g,p).x,1);
 assert.equal(presentedActor(g,e).x,1);
 assert.equal(p.x,2);assert.equal(e.x,4);
 captureMotion(g);assert.equal(presentedActor(g,e).x,3);
 p.x=800;e.state='windup';captureMotion(g);
 assert.equal(presentedActor(g,p),p);assert.equal(presentedActor(g,e),e);
 p.x++;captureMotion(g);resetCadence(g);assert.equal(presentedActor(g,p),p);
});
