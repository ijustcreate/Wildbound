import test from 'node:test';
import assert from 'node:assert/strict';
import {paintCables} from '../src/maple-power-art.mjs';
import {sway} from '../src/maple-power.mjs';
import {X,Y} from '../src/maple-court.mjs';
import {advanceScenes,sceneFor} from '../src/field-scenes.mjs';
import {wireBirds,wireBirdCasters} from '../src/wire-sparrows.mjs';

function street(x=116,y=52,seed=0){
 const p={id:1,hp:30,x:X(x),y:Y(y)};
 const g={seed,time:0,phase:'play',players:[p],enemies:[],blocked:()=>true,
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
 const pen={save(){},restore(){},globalAlpha:1,fillRect(x,y,w,h){
  for(let i=0;i<w;i++)for(let j=0;j<h;j++)pixels.add([x+i,y+j].join());
 }};
 for(const [x,y,seed] of [[116,52,0],[176,74,2],[187,124,1],[70,266,1]]){
  const {g,step}=street(x,y,seed);step(4);
  assert.ok(wireBirds(g).length>=2);
  pixels.clear();
  paintCables(pen,g,{left:0,right:20000,top:0,bottom:20000});
  for(const b of wireBirds(g)){
   const y=Math.round(b.y-b.z-sway(g.time,b.span,b.t,b.side));
   assert.ok(pixels.has([b.x,y].join()));
  }
 }
});

test('night sends ground birds up, silences both flocks and cycles one sleep cue until dawn',()=>{
 const {g,p,step}=street(),sounds=[];
 step(4);
 g.onSound=name=>sounds.push(name);
 const f={x:p.x+90,y:p.y+100};
 sceneFor(g).flocks=[f];
 g.sky={elapsed:300};
 step(.01);step(4);
 assert.equal(sceneFor(g).flocks.length,0);
 assert.equal(wireBirds(g).length,10);
 assert.ok(wireBirds(g).every(b=>b.sleeping));
 g.blocked=()=>false;
 g.baits=[{type:'fruit',life:30,x:p.x,y:p.y+135}];
 const cues=new Set();
 for(let i=0;i<160;i++){
  step(.1);
  const birds=wireBirds(g);
  assert.ok(birds.every(b=>b.sleeping&&b.wireY!=null));
  const z=birds.filter(b=>b.zzz!=null);
  assert.ok(z.length<=1);
  cues.add(z[0]?.x);
 }
 assert.ok(cues.has(undefined)&&cues.size>=3);
 assert.deepEqual(sounds,['sparrowWings']);
 assert.equal(sceneFor(g).flocks.length,0);
 assert.equal(g.baits.length,1);
 g.baits=[];g.sky.elapsed=450;step(.01);
 assert.equal(wireBirds(g).filter(b=>b.sleeping).length,8);
 assert.ok(wireBirds(g).every(b=>b.zzz==null));
 const seen=new Set();
 for(let j=0;j<45;j++){
  step(.1);
  const birds=wireBirds(g);
  birds.forEach((b,i)=>{
   assert.ok(Math.abs(b.wireY-b.y+b.z)<=1);
   if(b.phase==='stretch')seen.add(i);
  });
  if(j===9)assert.ok(birds.some(b=>b.sleeping)&&birds.some(b=>b.phase==='stretch'));
  if(j<31)assert.deepEqual(sounds,['sparrowWings']);
 }
 assert.equal(seen.size,10);
 assert.ok(wireBirds(g).every(b=>!b.sleeping&&b.phase==='perch'));
 step(2);
 assert.ok(sounds.some(name=>/^sparrow(Chirp|Trill|Pip)$/.test(name)));
});

test('a monster interrupts sleep, then birds settle back down quietly',()=>{
 const {g,step}=street(),sounds=[];
 g.sky={elapsed:449.9};g.onSound=name=>sounds.push(name);
 step(4);
 const seat=wireBirds(g)[2];
 assert.ok(seat.sleeping);
 g.enemies=[{kind:'wolf',hp:12,x:seat.x,y:seat.y}];
 step(.02);step(.75);
 assert.ok(wireBirds(g).every(b=>!b.sleeping&&b.zzz==null));
 g.enemies=[];step(5);step(10);
 assert.ok(wireBirds(g).every(b=>b.sleeping));
 assert.deepEqual(sounds,['sparrowWings']);
});

test('sleepers follow cable sag, breathe independently and spread back out at dawn',()=>{
 for(const [x,y,seed] of [[116,52,0],[188,125,1],[70,265,1]]){
  const {g,step}=street(x,y,seed);
  step(4);
  const original=wireBirds(g);
  const count=original.length;
  assert.ok(count>=2&&count<=7);
  const span=birds=>Math.hypot(birds[0].x-birds.at(-1).x,birds[0].y-birds.at(-1).y);
  g.sky={elapsed:300};step(.7);
  assert.ok(span(wireBirds(g))<span(original)&&span(wireBirds(g))>16*(count-1));
  step(.7);
  const close=wireBirds(g);
  assert.ok(Math.abs(span(close)-16*(count-1))<=2);
  assert.ok(close.every(b=>Math.abs(b.y-b.z-b.wireY)<=1));
  const lines=[];wireBirdCasters(g,lines);
  for(const b of close)assert.ok(lines.some(([x,y,z])=>x===b.x&&y===b.y&&z===b.z));
  assert.ok(new Set(close.map(b=>b.breath)).size===count);
  step(.8);
  const anchors=birds=>birds.map(b=>[b.x,b.y,b.z,b.wireY]);
  assert.deepEqual(anchors(wireBirds(g)),anchors(close));
  assert.notEqual(wireBirds(g)[0].breath,close[0].breath);
  g.sky.elapsed=450;step(4);
  assert.deepEqual(anchors(wireBirds(g)),anchors(original));
  assert.ok(wireBirds(g).every(b=>b.breath==null));
 }
});

test('a startled huddle takes off from the sleeping positions',()=>{
 const {g,step}=street();
 g.sky={elapsed:370};step(4);
 const close=wireBirds(g);
 g.enemies=[{kind:'wolf',hp:10,x:close[2].x,y:close[2].y}];
 step(.02);
 assert.deepEqual(wireBirds(g).map(b=>[b.x,b.y,b.z]),close.map(b=>[b.x,b.y,b.z]));
});

test('stretch stays on the cable with wing shadows and can be interrupted',()=>{
 const {g,step}=street(),sounds=[];
 g.sky={elapsed:380};step(4);g.onSound=name=>sounds.push(name);
 g.sky.elapsed=450;step(1.03);
 const birds=wireBirds(g),stretch=birds.find(b=>b.phase==='stretch');
 assert.ok(stretch);
 const lines=[];wireBirdCasters(g,lines);
 assert.ok(lines.length>birds.length*4);
 step(.17);
 const held=wireBirds(g)[stretch.i];
 assert.deepEqual([held.x,held.y,held.wireY],[stretch.x,stretch.y,stretch.wireY]);
 g.enemies=[{kind:'wolf',hp:12,x:held.x,y:held.y}];
 step(.01);step(.72);
 assert.ok(wireBirds(g).every(b=>b.phase==='fly'));
 assert.deepEqual(sounds,['sparrowWings']);
});

test('most spans stay empty even if a player waits by the wire',()=>{
 const {g,step}=street(116,52,1);
 for(let n=0;n<90;n++)step(1);
 assert.equal(wireBirds(g).length,0);
});

test('resident pairs through seven keep every bird through a meal, sleep and sunrise',async()=>{
 const {feedingPeck}=await import('../src/sparrow-foraging.mjs');
 const sizes=[];
 for(let seed=0;seed<27;seed+=3){
  const {g,p,step}=street(116,52,seed);
  step(4);
  const count=wireBirds(g).length;
  sizes.push(count);
  const seats=()=>wireBirds(g).map(b=>[b.x,b.wireY]);
  const home=seats();
  assert.equal(new Set(home.map(s=>s.join())).size,count);
  g.blocked=()=>false;
  const fruit={type:'fruit',x:p.x,y:p.y+135,life:8};
  g.baits=[fruit];
  const pecks=new Set();
  while(g.baits.length&&fruit.life>0){
   fruit.life-=.025;step(.025);
   assert.equal(wireBirds(g).length,count);
   for(const b of wireBirds(g)){
    assert.ok(Number.isFinite(b.x+b.y+b.z+b.d));
    if(feedingPeck(b.mealTime,b.i)===1)pecks.add(b.i);
   }
  }
  assert.ok(fruit.life>0);
  assert.equal(pecks.size,count);
  step(4);assert.deepEqual(seats(),home);
  g.sky={elapsed:375};step(3);
  assert.equal(wireBirds(g).filter(b=>b.sleeping).length,count);
  g.sky.elapsed=450;
  const stretches=new Set();
  for(let n=0;n<50;n++){
   step(.1);
   for(const b of wireBirds(g))if(b.phase==='stretch')stretches.add(b.i);
  }
  assert.equal(stretches.size,count);
  assert.deepEqual(seats(),home);
 }
 assert.deepEqual(sizes.sort(),[2,2,3,3,4,4,5,6,7]);
});

test('ground flocks keep their size on transfer to a spare cable',()=>{
 for(let count=2;count<=7;count++){
  const {g,p,step}=street();
  step(4);
  sceneFor(g).flocks.push({x:p.x,y:p.y,offsets:Array.from({length:count},(_,i)=>[i*7,0])});
  step(.01);step(4);
  assert.equal(sceneFor(g).flocks.length,0);
  const birds=wireBirds(g);
  assert.equal(birds.length,5+count);
  assert.equal(new Set(birds.map(b=>[b.x,b.wireY].join())).size,birds.length);
 }
});
