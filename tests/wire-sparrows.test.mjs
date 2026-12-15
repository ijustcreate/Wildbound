import test from 'node:test';
import assert from 'node:assert/strict';
import {X,Y,unit,poles} from '../src/maple-court.mjs';
import {advanceScenes,sceneFor} from '../src/field-scenes.mjs';
import {wireBirds,wireBirdCasters,cableHeight} from '../src/wire-sparrows.mjs';

function street(x=116,y=52){
 const p={id:1,hp:30,x:X(x),y:Y(y)};
 const g={time:0,phase:'play',players:[p],enemies:[],blocked:()=>true,
  trainTest:{design:{wildLands:true},finalGame:{neighborhood:true}}};
 const step=dt=>{g.time+=dt;advanceScenes(g,dt);};
 step(.01);
 return {g,p,step};
}

test('a flock brakes, lands on the sagging cable and ignores walkers below',()=>{
 const {g,p,step}=street();
 assert.equal(wireBirds(g).length,5);
 assert.ok(wireBirds(g).every(b=>b.phase==='fly'));
 step(2.12);
 assert.ok(wireBirds(g).some(b=>b.phase==='landing'));
 step(1);
 const seats=wireBirds(g);
 assert.ok(seats.every(b=>b.phase==='perch'));
 assert.equal(new Set(seats.map(b=>b.x)).size,5);
 for(const seat of seats){
  assert.ok(Math.abs(seat.wireY-seat.y+seat.z)<=1);
  Object.assign(p,{x:seat.x,y:seat.y});
  step(1);
  assert.ok(wireBirds(g).every(b=>b.phase==='perch'));
 }
 assert.deepEqual(wireBirds(g).map(b=>b.wireY),seats.map(b=>b.wireY));
 const lines=[];wireBirdCasters(g,lines);
 for(const b of seats)assert.ok(lines.some(([x,y,z])=>x===b.x&&y===b.y&&z===b.z));
 p.jumpHeight=seats[4].z-25;step(.01);step(.55);
 assert.equal(wireBirds(g)[4].phase,'takeoff');
 step(.18);
 assert.ok(wireBirds(g).every(b=>b.phase==='fly'));
 const flying=[];wireBirdCasters(g,flying);
 assert.ok(flying.length>lines.length);
 p.jumpHeight=0;step(4);
 assert.ok(wireBirds(g).every(b=>b.phase==='perch'&&b.x>seats[4].x));
});

test('ground flock takes the free wire and a startled group circles if both are occupied',()=>{
 const {g,p,step}=street();
 step(4);
 const state=sceneFor(g);
 state.flocks.push({x:p.x+27,y:p.y-2});
 step(.02);
 assert.equal(state.flocks.length,0);
 assert.equal(wireBirds(g).length,10);
 step(4);
 const seats=wireBirds(g);
 assert.equal(new Set(seats.map(b=>b.x)).size,10);
 const b=seats[1];
 Object.assign(p,{x:b.x,y:b.y,jumpHeight:b.z-20});
 step(.01);step(.8);
 assert.equal(wireBirds(g).filter(b=>b.phase==='fly').length,5);
 p.jumpHeight=0;step(4);
 assert.deepEqual(wireBirds(g).map(b=>b.x),seats.map(b=>b.x));
 g.trainTest.finalGame.opened=true;step(.05);
 assert.equal(wireBirds(g).length,0);
});

test('diagonal and vertical spans use the same rounded samples as the wire painter',()=>{
 const pixels=new Set();
 for(let i=1;i<poles.length;i++){
  const [a,b]=poles[i-1],[x,y]=poles[i],length=Math.hypot(x-a,y-b)*unit;
  for(let j=0;j<=length;j++){
   const t=j/length,px=Math.round(X(a+t*(x-a))/2)*2,py=Math.round((Y(b+t*(y-b))-cableHeight(length,t))/2)*2;
   for(const side of [-25,25])pixels.add([px+side+1,py].join());
  }
 }
 for(const [x,y] of [[116,52],[176,74],[187,124],[70,266]]){
  const {g,step}=street(x,y);step(4);
  assert.ok(wireBirds(g).length>=5);
  for(const b of wireBirds(g))assert.ok(pixels.has([b.x,b.wireY].join()));
 }
});
