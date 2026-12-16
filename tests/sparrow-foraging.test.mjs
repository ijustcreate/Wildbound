import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {advanceScenes,sceneFor} from '../src/field-scenes.mjs';
import {hunterPetRenderScale} from '../src/hunter-pet-render.mjs';
import {X,Y} from '../src/maple-court.mjs';
import {wireBirds,wireOpacity} from '../src/wire-sparrows.mjs';

function field(){
 const p={hp:10,x:300,y:300,moving:true,walking:true,movementGait:'walk'};
 const g={phase:'play',players:[p],time:1,generatedEnvironment:'forest',enemies:[],baits:[]};
 const step=(n=1)=>{for(let i=0;i<n;i++){g.time+=.025;advanceScenes(g,.025);}};
 step();
 const f=sceneFor(g).flocks[0];
 return {g,p,step,f};
}
test('ground sparrows tolerate slow approaches and respond sooner to running',()=>{
 for(const gait of ['walk','run']){
  const {p,f,step}=field();
  Object.assign(p,{x:f.x-43,y:f.y+2});step();
  assert.equal(f.age,undefined);
  if(gait==='run'){p.movementGait=gait;p.walking=false;}
  else p.x+=4;
  step();assert.equal(f.age,0);
 }
});
test('fruit draws the flock closer while meat, expired and distant bait do not',()=>{
 const {g,f,step}=field(),x=f.x,y=f.y;
 g.baits=[{type:'meat',life:7,x:x+30,y},{type:'fruit',life:0,x:x+50,y},{type:'fruit',life:8,x:x+301,y}];
 step(20);assert.equal(f.x,x);
 g.baits.push({type:'fruit',life:7,x:x+160,y});
 step(80);assert.ok(f.x>x+60&&f.x<x+160);
 g.baits=[];step(30);const stopped=f.x;step(30);assert.equal(f.x,stopped);
 g.loot=[{type:'fruit',playerDropped:true,x:x+180,y}];
 g.blocked=()=>true;step(30);assert.equal(f.x,stopped);
 g.blocked=()=>false;step(40);assert.ok(f.x>stopped);
});
test('walking, overlap fade, running and fruit on a paired telephone line',()=>{
 const {p,g,step}=field();
 g.trainTest={design:{wildLands:true},finalGame:{neighborhood:true}};
 Object.assign(p,{x:X(116),y:Y(52)});
 step(140);
 const bird=wireBirds(g)[2];
 p.x=bird.x;p.y=bird.wireY+17;step(10);
 assert.ok(wireOpacity(g,bird)<.2);
 assert.equal(wireOpacity(g,wireBirds(g)[0]),1);
 p.y=bird.y;step(10);
 assert.equal(wireOpacity(g,bird),1);
 assert.ok(wireBirds(g).every(b=>b.phase==='perch'));
 g.baits=[{type:'fruit',life:8,x:p.x,y:p.y+145}];step(120);
 assert.ok(wireBirds(g).every(b=>b.z===0));
 g.baits=[];step(120);
 assert.ok(wireBirds(g).every(b=>b.wireY!=null));
 p.movementGait='run';p.walking=false;step(32);
 assert.ok(wireBirds(g).every(b=>b.phase==='fly'));
});
test('the bait action remembers food type and still uses meat first',()=>{
 const g=new Game(()=>.5),p=g.addPlayer('keyboard','Finch');
 g.start();g.persist=()=>{};
 p.inventory=[{type:'fruit',qty:1},{type:'meat',qty:1}];
 Object.assign(p,{faceX:1,faceY:0});
 assert.ok(g.throwBait(p));assert.ok(g.throwBait(p));assert.equal(g.throwBait(p),false);
 assert.deepEqual(g.baits.map(b=>b.type),['meat','fruit']);
 assert.equal(g.baits[1].x,p.x+90);
});
test('Beholder companion scale is halved and other pet sizes stay intact',()=>{
 assert.equal(hunterPetRenderScale('beholder'),.5);
 assert.equal(hunterPetRenderScale('spider'),.7);
 assert.equal(hunterPetRenderScale('wolf'),1);
});

test('the wire flock takes five turns, consumes bait and returns without an expiry or test removal',async()=>{
 const {feedingPeck,fruitSize}=await import('../src/sparrow-foraging.mjs');
 const {p,g,step}=field();
 g.trainTest={design:{wildLands:true},finalGame:{neighborhood:true}};
 Object.assign(p,{x:X(116),y:Y(52)});
 step(140);
 const home=wireBirds(g).map(b=>[b.x,b.wireY]);
 const fruit={type:'fruit',x:p.x,y:p.y+135,life:8};
 g.baits=[fruit];
 const pecks=new Set();
 let smallest=16;
 for(let n=0;n<300&&g.baits.length;n++){
  fruit.life-=.025;
  step();
  smallest=Math.min(smallest,fruitSize(fruit,16));
  for(const b of wireBirds(g))if(feedingPeck(b.mealTime,b.i)===1){
   assert.equal(b.z,0);
   assert.ok(Math.hypot(b.x-fruit.x,b.y-fruit.y)<15);
   pecks.add(b.i);
  }
 }
 assert.equal(pecks.size,5);
 assert.ok(smallest<10);
 assert.ok(fruit.life>0);
 assert.equal(g.baits.length,0);
 step(28);
 assert.ok(wireBirds(g).some(b=>b.phase==='fly'));
 step(110);
 assert.deepEqual(wireBirds(g).map(b=>[b.x,b.wireY]),home);
});

test('two flocks at one dropped stack only consume a single fruit',()=>{
 const {g,f,step}=field();
 const fruit={type:'fruit',playerDropped:true,qty:3,x:f.x,y:f.y};
 g.loot=[fruit];
 sceneFor(g).flocks.push({...f});
 step(130);
 assert.equal(fruit.qty,2);
 assert.equal(g.loot[0],fruit);
 assert.ok(f.age>0);
 step(160);
 assert.equal(fruit.qty,2);
});
test('pickup or a scare cancels feeding without consuming an item',()=>{
 for(const pickup of [true,false]){
  const {g,p,f,step}=field();
  const fruit={type:'fruit',playerDropped:true,qty:2,x:f.x,y:f.y};
  g.loot=[fruit];step(35);
  assert.ok(f.mealTime>0);
  if(pickup)g.loot=[];
  else Object.assign(p,{x:f.x-14,y:f.y});
  step(100);
  assert.equal(fruit.qty,2);
  assert.ok(f.age>0);
 }
});
test('single dropped fruit disappears and the ground flock flies away',()=>{
 const {g,f,step}=field();
 g.loot=[{type:'fruit',playerDropped:true,qty:1,x:f.x+90,y:f.y}];
 step(200);
 assert.equal(g.loot.length,0);
 assert.ok(f.age>0);
});

test('sparrows chirp at rest, ignore friendly actors and flee a passing monster mid-meal',()=>{
 const {g,f,step}=field(),sounds=[];
 g.onSound=(key,point)=>sounds.push({key,point});
 const wolf={kind:'wolf',hp:10,x:f.x+180,y:f.y};
 g.enemies=[wolf,...[{pet:true},{faction:'neutral'},{hp:0},{friendly:true},{room:'cellar'}].map(extra=>({...wolf,x:f.x,...extra}))];
 step(120);
 assert.equal(sounds.length,1);
 assert.match(sounds[0].key,/^sparrow(Chirp|Pip|Trill)$/);
 assert.equal(sounds[0].point,f);
 const fruit={type:'fruit',life:9,x:f.x,y:f.y};
 g.baits=[fruit];step(36);
 assert.ok(f.mealTime>0);
 wolf.x=f.x+75;step();
 assert.equal(f.age,0);
 assert.ok(Math.cos(f.angle)<0);
 assert.equal(f.mealTime,undefined);
 step(120);
 assert.equal(g.baits[0],fruit);
 assert.deepEqual(sounds.slice(1).map(s=>s.key),['sparrowWings']);
});

test('a monster passing under a wire scatters the flock with one positional flutter',()=>{
 const {p,g,step}=field(),sounds=[];
 g.trainTest={design:{wildLands:true},finalGame:{neighborhood:true}};
 Object.assign(p,{x:X(116),y:Y(52)});
 g.blocked=()=>true;
 g.onSound=(key,point)=>sounds.push({key,point});
 step(140);
 const seat=wireBirds(g)[2];
 const monster={kind:'wolf',hp:12,x:seat.x,y:seat.y,hunterPet:true};
 g.enemies=[monster];step(120);
 assert.ok(wireBirds(g).every(b=>b.phase==='perch'));
 assert.ok(sounds.some(s=>s.key.startsWith('sparrow')&&s.point.z>0));
 monster.hunterPet=false;
 g.trainTest.activeTwilightReality=true;
 g.trainTest.expeditionRoomActors={surface:{enemies:[]}};
 step(32);
 assert.ok(wireBirds(g).every(b=>b.phase==='perch'));
 g.trainTest.activeTwilightReality=false;
 step(32);
 assert.ok(wireBirds(g).every(b=>b.phase==='fly'));
 assert.deepEqual(sounds.filter(s=>s.key==='sparrowWings').map(s=>s.point.x),[seat.x]);
});

test('flocks occupy occasional fixed locations along a long open route',()=>{
 const p={hp:20,x:300,y:300},g={time:0,phase:'play',generatedEnvironment:'forest',players:[p],enemies:[]};
 const sites=new Set();
 let empty=0;
 for(let i=0;i<400;i++){
  g.time+=.7;advanceScenes(g,.7);
  const {flocks}=sceneFor(g);
  assert.ok(flocks.length<=2);
  if(!flocks.some(f=>Math.hypot(p.x-f.x,p.y-f.y)<540))empty++;
  for(const f of flocks)sites.add(f.site);
  p.x+=50;
 }
 console.log('Open route, 20000 units:',sites.size,'sites,',empty,'of 400 samples clear within 540 units');
 assert.ok(empty>220&&sites.size>0&&sites.size<13);
});

test('leaving and immediately returning does not replenish a startled flock',()=>{
 const {g,p,step,f}=field();
 p.x=f.x-27;p.y=f.y+2;step();
 p.x+=1500;step(40);
 p.x=300;p.y=300;step(2400);
 assert.ok(!sceneFor(g).flocks.some(q=>q.site===f.site));
});

test('a ground site varies by day and every bird keeps a place through feeding and departure',async()=>{
 const {feedingPeck}=await import('../src/sparrow-foraging.mjs');
 const counts=[];
 for(let days=0;days<9;days++){
  const g={phase:'play',generatedEnvironment:'forest',time:0,sky:{days,elapsed:days*480+120},
   players:[{x:300,y:300,hp:10}],enemies:[]};
  const step=()=>{g.time+=.025;advanceScenes(g,.025);};
  step();
  const f=sceneFor(g).flocks[0],count=f.offsets.length;
  counts.push(count);
  g.baits=[{type:'fruit',life:8,x:f.x+80,y:f.y}];
  const pecks=new Set();
  for(let frame=0;frame<320&&f.age==null;frame++){
   step();
   assert.equal(f.offsets.length,count);
   f.offsets.forEach(([x,y],i)=>{
    assert.ok(Number.isFinite(x+y));
    if(feedingPeck(f.mealTime,i)===1)pecks.add(i);
   });
  }
  assert.equal(pecks.size,count);
  assert.equal(f.age,0);
  assert.equal(g.baits.length,0);
 }
 assert.deepEqual(counts.sort(),[2,2,3,3,4,4,5,6,7]);
});
