import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {startHouseHorde} from '../src/homestead-board.mjs';
import {wildBoardCards} from '../src/wild-board-cards.mjs';
import {tickBoardEncounters} from '../src/wild-board-encounters.mjs';
import {snapshotWildLands,restoreWildLands} from '../src/wild-lands-session.mjs';
import {wildHomestead} from '../src/wild-homestead-layout.mjs';
import {buildField} from '../src/horde-field.mjs';
import {separateActorBodies,contactCandidates,spacingRadius} from '../src/enemy-separation.mjs';
import {duringCrowd} from '../src/crowd-grid.mjs';
import {tickZombie} from '../src/zombies.mjs';
import {readFileSync} from 'node:fs';
import frames from '../src/siege-frames.mjs';
import {zombieMotion} from '../src/zombie-motion.mjs';
import {ZOMBIE_VARIANTS} from '../src/zombie-roles.mjs';

test('siege sheets cover eight views and every idle, travel and claw frame',()=>{
 for(const variant of [...ZOMBIE_VARIANTS,'runner']){
  for(const action of ['idle',variant==='runner'?'run':'walk','claw']){
   const id=variant+'-'+action;
   const png=readFileSync(new URL('../assets/siege/'+id+'.png',import.meta.url));
   assert.equal(frames.sheets[id],zombieMotion.clips[action].length);
   assert.equal(png.readUInt32BE(16),8*128);
   assert.equal(png.readUInt32BE(20),frames.sheets[id]*160);
  }
 }
});

test('a blocked distant zombie backs off but responds immediately at close range',()=>{
 const p={id:1,hp:10,x:150,y:0},e={id:4,hp:80,kind:'zombie',houseSiege:true,x:0,y:0,speed:32,faceX:1,faceY:0,cooldown:1};
 let probes=0;
 const g={players:[p],projectileBlocked:()=>false,moveActor(){probes++;return 0;}};
 const tick=i=>{g.time=i/60;tickZombie(g,e,[p],1/60);};
 tick(1);assert.equal(probes,0);
 tick(2);assert.equal(probes,2);
 for(let i=3;i<=7;i++)tick(i);
 assert.equal(probes,2);
 p.x=70;tick(8);assert.ok(probes>2);
});

function setup(){
 const g=new Game(()=>.31,{deferWorld:true}),p=g.addPlayer('keyboard','Defender');
 g.onSound=g.persist=()=>{};enterWildLands(g,{persistent:true,homeStart:true});
 return {g,p};
}
test('home presets use real exterior ground, native zombie variants and separate objectives',()=>{
 const {g,p}=setup(),house=wildHomestead(g.trainTest.design);
 assert.equal(startHouseHorde(g,p.id,22).ok,false);
 for(const n of [10,25,50,75,100]){
  const {quest:q,ok}=startHouseHorde(g,p.id,n);
  assert.ok(ok);
  const s=g.trainTest.homesteadBoard;
  assert.equal(startHouseHorde(g,p.id,n).ok,false);
  const enemies=()=>g.enemies.filter(a=>a.group===q.group&&a.hp>0);
  assert.equal(enemies().length,n===100?25:n);
  if(n===100){
   tickBoardEncounters(g,s,14.99,{});assert.equal(enemies().length,25);
   tickBoardEncounters(g,s,.02,{});assert.equal(enemies().length,50);
   const restored=restoreWildLands(structuredClone(snapshotWildLands(g.trainTest)));
   assert.deepEqual(restored.homesteadBoard.quests.at(-1).horde,q.horde);
   tickBoardEncounters(g,s,15,{});tickBoardEncounters(g,s,15,{});
  }
  assert.equal(enemies().length,n);
  assert.equal(new Set(enemies().map(e=>e.boardCardMember)).size,n);
  assert.ok(new Set(enemies().map(e=>e.zombieVariant)).size>=3);
  for(const e of enemies()){
   assert.ok(!house.floors.some(b=>e.x>b.x&&e.x<b.x+b.w&&e.y>b.y&&e.y<b.y+b.h));
   assert.ok(!g.blocked(e.x,e.y,8,false,false,false,0));
   assert.equal(e.kind,'zombie');assert.ok(e.fromWildboundBoard);
   e.hp=0;
  }
  tickBoardEncounters(g,s,.016,{});assert.ok(q.done);
 }
 assert.equal(wildBoardCards.find(c=>c.id==='wild-4').actors.length,3);
});
test('fast clears release exactly four waves without completing early',()=>{
 const {g,p}=setup(),{quest:q}=startHouseHorde(g,p.id,100);
 for(let i=1;i<=4;i++){
  assert.equal(q.horde.sent,i*25);
  for(const e of g.enemies)e.hp=0;
  tickBoardEncounters(g,g.trainTest.homesteadBoard,.016,{});
  assert.equal(q.done,i===4);
 }
});
test('field routes through a gap without horizontal wrap or crossing walls',()=>{
 const cells=new Uint8Array([1,0,1,1,0,1,1,1,1]),next=buildField({cells,width:3,goal:2});
 assert.deepEqual([...next],[3,-1,2,6,-1,2,7,8,5]);
 cells[7]=0;assert.equal(buildField({cells,width:3,goal:2})[0],-1);
});
test('crowd queries match an exhaustive scan and pair order including cell crossings',()=>{
 const actors=Array.from({length:90},(_,i)=>({x:i%10*17-96,y:Math.floor(i/10)*16-66,id:i+1,hp:90,kind:i%19?'zombie':'elephant'}));
 const g={players:[],enemies:actors,crowdStats:{},moveActor(a,x,y){a.x+=x;a.y+=y;}};
 const expected=actors.map(a=>contactCandidates(g,a,5,-2));
 duringCrowd(g,actors,spacingRadius,()=>actors.forEach((a,i)=>assert.deepEqual(contactCandidates(g,a,5,-2),expected[i])));
 const slow=structuredClone(actors);
 // The original two passes in the same order, using the same push cap.
 for(let pass=0;pass<2;pass++)for(let i=0;i<slow.length;i++)for(let j=i+1;j<slow.length;j++){
  const a=slow[i],b=slow[j],x=b.x-a.x,y=b.y-a.y,d=Math.hypot(x,y),min=spacingRadius(a)+spacingRadius(b)+5;
  if(d>=min)continue;
  const push=Math.min((min-d)*.52,110/60),angle=Math.atan2(y,x);
  const dx=Math.cos(angle)*push,dy=Math.sin(angle)*push;
  g.moveActor(a,-dx,-dy);g.moveActor(b,dx,dy);
 }
 separateActorBodies(g,1/60);assert.deepEqual(actors,slow);
 assert.ok(g.crowdStats.pairs<90*89);
});
test('a lost target still cancels a siege claw on the next tick',()=>{
 const p={id:1,hp:10,x:20,y:0},e={id:2,hp:50,kind:'zombie',x:0,y:0,houseSiege:true,zombieWindup:.2,zombieTarget:1,faceX:1,faceY:0};
 tickZombie({time:0,players:[p],projectileBlocked:()=>true},e,[p],1/60);
 assert.equal(e.zombieWindup,0);
});
test('recycled emitters discard stale fields and retain unrelated effects',async()=>{
 const {spawnParticleEffect,expireEffects}=await import('../src/particles.mjs');
 const g={effects:[{text:'damage',life:3}]};
 assert.ok(spawnParticleEffect(g,'blade-spark',1,2,3));
 const item=g.effects[1];item.debris=true;
 expireEffects(g.effects,1);assert.equal(g.effects.length,1);
 assert.ok(spawnParticleEffect(g,'blade-spark',3,4,5));
 assert.equal(g.effects[1],item);assert.equal(item.debris,undefined);
 assert.equal(item.seed,5);assert.equal(g.effects[0].life,2);
});
test('multi-source routes use the closest entrance on either side of the house',()=>{
 const cells=new Uint8Array(15).fill(1);cells[7]=0;
 const next=buildField({cells,width:5,goals:[0,14]});
 assert.equal(next[1],0);assert.equal(next[13],14);assert.equal(next[7],-1);
});
test('crowd spell hits the first eligible body even across cell boundaries',()=>{
 const g=new Game(()=>.31,{deferWorld:true}),p=g.addPlayer('keyboard','Defender');
 g.persist=g.onSound=()=>{};g.projectileBlocked=()=>false;
 g.enemies=Array.from({length:40},(_,id)=>({id:id+10,kind:'zombie',x:id<2?96:500+id*25,y:100,hp:100,maxHp:100,faction:'enemy'}));
 g.spells=[{owner:p.id,x:87,y:100,vx:240,vy:0,life:1,damage:8,size:6}];
 g.tickProjectiles(1/60);
 assert.ok(g.enemies[0].hp<100);
 assert.equal(g.enemies[1].hp,100);
});
