import assert from 'node:assert/strict';
import {test} from 'node:test';
import {sandpiperHomes,tickSandpiper} from '../src/sandpiper-coast.mjs';
const habitat=(x,y)=>Math.abs(y)<=40;
const home={id:'s',x:0,y:0,tx:1,ty:0,random:.78};
test('deterministic rare flock never exceeds three distinct shoreline homes',()=>{
 const a=sandpiperHomes(home,habitat);assert.deepEqual(a,sandpiperHomes(home,habitat));assert.ok(a.length>=1&&a.length<=3);assert.equal(new Set(a.map(p=>p.id)).size,a.length);assert.ok(a.every(p=>habitat(p.x,p.y)));
 assert.deepEqual(sandpiperHomes(home,()=>false),[]);assert.deepEqual(sandpiperHomes({...home,random:.62},habitat),[]);
 const n=Array.from({length:1000},(_,i)=>sandpiperHomes({...home,id:'site'+i,random:i/1000},habitat).length).filter(Boolean).length;assert.equal(n,240);
});
test('ground scuttle accelerates, flees, then flight lands safely; shallow step splashes expire',()=>{
 const a=sandpiperHomes(home,habitat)[0],x=a.x;
 for(let i=0;i<24;i++)tickSandpiper(a,1/60,10+i/60,[{x:x-40,y:a.y,hp:1}],habitat,()=>true);
 assert.ok(a.x>x+5);assert.ok(a.splash.until>10);
 tickSandpiper(a,1/60,10.41,[{x:a.x-3,y:a.y,hp:1}],habitat,()=>true);
 assert.ok(a.flight);
 for(let i=0;i<120;i++)tickSandpiper(a,1/60,10.42+i/60,[],habitat,()=>false);
 assert.equal(a.flight,null);assert.equal(a.flightHeight,0);assert.ok(habitat(a.x,a.y));assert.ok(a.splash.until<12);
});
test('normal 60Hz bird motion has bounded position and heading, stable runs and pauses',()=>{
 const a=sandpiperHomes(home,habitat)[0];let moving=0,idle=0,maxStep=0,maxTurn=0,peak=0;
 for(let i=0;i<720;i++){const old={x:a.x,y:a.y,heading:a.motion?.heading??Math.atan2(a.faceY,a.faceX)};tickSandpiper(a,1/60,i/60,[],habitat,()=>false);
  const step=Math.hypot(a.x-old.x,a.y-old.y),turn=Math.abs(Math.atan2(Math.sin(a.motion.heading-old.heading),Math.cos(a.motion.heading-old.heading)));maxStep=Math.max(maxStep,step);maxTurn=Math.max(maxTurn,turn);peak=Math.max(peak,a.motion.speed);if(step>.01)moving++;else idle++;
  assert(habitat(a.x,a.y));}
 assert(moving>120&&idle>60);assert(maxStep<=32/60+.001&&maxTurn<=7.5/60+.001&&peak>20);
});
