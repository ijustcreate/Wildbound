import test from 'node:test';import assert from 'node:assert/strict';
import {AIR_HOCKEY as C,createFelixAirHockeyEngine as make,sweptCircle,hockeyPanelToWorld,hockeyPanelVector} from '../src/felix-arcade-air-hockey.mjs';
const frame=(e,num=1)=>{for(let i=0;i<num;i++)e.tick(1/60);};
function ready(match='duo',seed=10){const e=make({seed});e.start(match);frame(e,64);return e;}
test('directed cabin engine starts, pauses, restarts and returns to lobby',()=>{
 const e=make();assert.equal(e.getState().mode,'lobby');e.start('solo');frame(e,10);assert.equal(e.getState().mode,'playing');
 const t=e.getState().time;assert.ok(e.pause());frame(e,60);assert.equal(e.getState().time,t);
 assert.ok(e.resume());frame(e,1);assert.ok(e.getState().time>t);e.restart();assert.deepEqual(e.getState().scores,[0,0]);e.menu();assert.equal(e.getState().mode,'lobby');
});
test('bounded swept circle catches a high-speed collision and moving target',()=>{
 assert.ok(Math.abs(sweptCircle({x:0,y:10},{x:1000,y:0},{x:40,y:10},{x:0,y:0},10,.05)-.03)<1e-9);
 assert.ok(Math.abs(sweptCircle({x:0,y:10},{x:1000,y:0},{x:40,y:10},{x:-500,y:0},10,.05)-.02)<1e-9);
 assert.equal(sweptCircle({x:0,y:25},{x:1000,y:0},{x:40,y:10},{x:0,y:0},10,.05),null);
});
test('two mallets controlled independently and stay on their halves',()=>{
 const e=ready();e.setTarget(0,640,0);e.setTarget(1,0,360);frame(e,120);const [a,b]=e.getState().mallets;
 assert.ok(a.x<=C.width/2-C.malletRadius-3+.01&&b.x>=C.width/2+C.malletRadius+3-.01);
 assert.ok(a.y<=C.malletRadius+4&&b.y>=C.height-C.malletRadius-4);
 const old=b.x;e.releaseTarget(1);e.setVector(1,1,0);e.releaseTarget(0);frame(e,5);assert.ok(e.getState().mallets[1].x>old);
});
test('puck reflects at side rails and goals award opposite player only',()=>{
 const e=ready();let p=e.getState().puck;Object.assign(p,{x:200,y:10,vx:0,vy:-500});frame(e,2);assert.ok(p.vy>0&&p.y>=C.puckRadius);
 Object.assign(p,{x:10,y:30,vx:-600,vy:0});frame(e,3);assert.ok(p.vx>0);assert.deepEqual(e.getState().scores,[0,0]);
 Object.assign(p,{x:12,y:180,vx:-700,vy:0});frame(e,4);assert.deepEqual(e.getState().scores,[0,1]);
});
test('actual puck strike reflects and limits max speed, tracks rally',()=>{
 const e=ready();const m=e.getState().mallets[0],p=e.getState().puck;
 Object.assign(p,{x:m.x+45,y:m.y,vx:-950,vy:0});frame(e,2);
 assert.ok(p.vx>0);assert.ok(Math.hypot(p.vx,p.vy)<=C.maxPuckSpeed+1e-4);assert.equal(e.getState().lastHit,0);
});
test('first seven goals ends match and restart clears scores',()=>{
 const e=ready();
 for(let i=0;i<7;i++){
  const s=e.getState();s.serve=0;Object.assign(s.puck,{x:C.width-5,y:C.height/2,vx:900,vy:0});frame(e,2);
 }
 assert.equal(e.getState().mode,'won');assert.deepEqual(e.getState().scores,[7,0]);assert.equal(e.getState().winner,0);
 e.restart();assert.equal(e.getState().mode,'playing');assert.equal(e.getState().scores[0],0);
});
test('solo AI moves to intercept and deterministic physics remain finite',()=>{
 const a=ready('solo',77),b=ready('solo',77);
 for(let i=0;i<2000;i++){
  const x=Math.sin(i/100),y=Math.cos(i/100);for(const e of [a,b]){e.setVector(0,x,y);e.tick(1/60);}
 }
 assert.deepEqual(a.getState(),b.getState());const s=a.getState();assert.ok(Number.isFinite(s.puck.x));assert.ok(s.bestRally>=1||s.scores[1]>0);
});
test('portrait panel transforms top to P2 and bottom to P1, preserving playable directions',()=>{
 const rect={left:10,top:20,width:360,height:640};
 assert.deepEqual(hockeyPanelToWorld(190,20,rect,true),{x:640,y:180});
 assert.deepEqual(hockeyPanelToWorld(190,660,rect,true),{x:0,y:180});
 assert.deepEqual(hockeyPanelVector(0,-1,true),{x:1,y:0});
});
