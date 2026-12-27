import test from 'node:test';import assert from 'node:assert/strict';
import {huntKeyDrop,HUNT_REGULAR_KEY_PERIOD} from '../src/felix-arcade-survivor-key-drop.mjs';
import {createSurvivorGame} from '../src/felix-arcade-survivor.mjs';
test('ordinary keys are approximately half as frequent, deterministic, and do not consume random state',()=>{
 assert.equal(HUNT_REGULAR_KEY_PERIOD,96);let old=0,now=0;const n=100000;
 for(let i=1;i<=n;i++){const seed=17;old+=Number(((Math.imul(i,0x45d9f3b)^seed)>>>0)%48===0);const value=huntKeyDrop(i,seed);assert.equal(value,huntKeyDrop(i,seed));now+=Number(value);assert(huntKeyDrop(i,seed,true));}
 assert(now/n>.0095&&now/n<.0114);assert(now/old>.47&&now/old<.53);console.log(JSON.stringify({n,old,now,ratio:now/old}));
});
test('actual elite defeat guarantees one native key with new slower ordinary roll and persists via save',()=>{
 for(const id of ['slime','beholder']){
  const g=createSurvivorGame({seed:70});g.start();const d=g.exportSave(),base=d.enemies[0];d.spawnClock=99;d.burstClock=99;
  d.enemies=[{...base,id,uid:418,mini:id==='slime',hp:1,maxHp:100,x:d.p.x+20,y:d.p.y,age:1,warning:0,attack:0,cast:99}];d.p.weapons=[{id:'sword',level:5,cd:0}];assert(g.importSave(d));g.update(.1,{});
  const keys=g.inspect().gems.filter(e=>e.kind==='key');assert.equal(keys.length,1,id);assert.equal(keys[0].xp,1);if(id==='slime'){const restored=createSurvivorGame({seed:2});assert(restored.importSave(g.exportSave()));assert.equal(restored.inspect().gems.filter(e=>e.kind==='key').length,1);}else{assert.equal(g.getState().mode,'won');assert.equal(g.exportSave(),null);}
 }
});
test('XP magnet never pulls health/key items; dedicated Copper Lodestone draws only those items and scales by rank',()=>{
 function run(passives,delta,frames=12){
  const g=createSurvivorGame({seed:17});g.start();const d=g.exportSave();d.spawnClock=99;d.burstClock=99;d.enemies=[];d.p.hp=70;d.p.maxHp=100;d.p.passives=passives;
  const x=d.p.x,y=d.p.y;d.gems=[{kind:'xp',xp:1,x:x+delta,y,age:1},{kind:'key',xp:1,x:x-delta,y,age:1},{kind:'health',xp:0,x,y:y+delta,age:1}];
  assert(g.importSave(d));for(let i=0;i<frames;i++)g.update(1/60,{});return {g,x,y};
 }
 const a=run({magnet:5},22),key=a.g.inspect().gems.find(e=>e.kind==='key'),health=a.g.inspect().gems.find(e=>e.kind==='health');
 assert.deepEqual([key.x,key.y],[a.x-22,a.y]);assert.deepEqual([health.x,health.y],[a.x,a.y+22]);assert.equal(a.g.getState().keys,0);assert.equal(a.g.getState().hp,70);
 assert(a.g.getState().xp===1||a.g.inspect().gems.find(e=>e.kind==='xp').x<a.x+22);
 const b=run({itemmagnet:1},22,45);assert.equal(b.g.getState().keys,1);assert.equal(b.g.getState().hp,88);
 const c=run({itemmagnet:1},45),d=run({itemmagnet:5},45);assert.equal(c.g.inspect().gems.find(e=>e.kind==='key').x,c.x-45);assert(d.g.inspect().gems.find(e=>e.kind==='key').x>d.x-45);
 const saved=d.g.exportSave(),copy=createSurvivorGame({seed:2});assert(copy.importSave(saved));assert.equal(copy.exportSave().p.passives.itemmagnet,5);
});
