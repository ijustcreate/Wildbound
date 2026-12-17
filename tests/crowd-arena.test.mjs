import test from 'node:test';
import assert from 'node:assert/strict';
import {arenaKinds,arenaRoster,spawnHorde} from '../scripts/horde.mjs';
import {creatures} from '../src/definitions.mjs';
import {Game} from '../src/core.mjs';
import {approachDelta,crowdGrid,duringCrowd,movedInCrowd} from '../src/crowd-grid.mjs';
import {spacingRadius,contactCandidates} from '../src/enemy-separation.mjs';

test('arena accepts every registered kind, round robin and exact counts',()=>{
 assert.deepEqual(arenaKinds(),Object.keys(creatures).filter(k=>k!=='mausoleum'));
 assert.throws(()=>arenaRoster('mausoleum',100));
 for(const kind of arenaKinds())assert.deepEqual(arenaRoster(kind,100),Array(100).fill(kind));
 assert.deepEqual(arenaRoster('wolf,archer',3),['wolf','archer','wolf']);
 assert.deepEqual(arenaRoster('wolf:2,archer:1',3),['wolf','wolf','archer']);
 for(const bad of ['wolf:3,archer','wolf:1','wolf:0','no_such_enemy','wolf:99999999','constructor'])
  assert.throws(()=>arenaRoster(bad,100));
});

test('custom roster spawns real mixed combatants and counts survivors in view',()=>{
 const game=new Game(()=>.35,{deferWorld:true});
 game.addPlayer('keyboard','Walker');
 const lab=spawnHorde(game,{roster:'wolf:25,zombie:25,archer:25,spider:25',count:100},
  {animator:{},viewport:{w:881,h:469},visible:()=>true});
 assert.deepEqual(lab.stats().composition,{wolf:25,zombie:25,archer:25,spider:25});
 assert.ok(game.enemies.find(e=>e.kind==='zombie').zombieVariant);
 assert.equal(lab.stats().visible,100);
 game.enemies[0].hp=0;lab.step(1);assert.equal(lab.stats().alive,99);
});

test('every registered kind initializes in a 100-unit roster',()=>{
 const game=new Game(()=>.35,{deferWorld:true});
 game.addPlayer('keyboard','Walker');
 game.houseWorldsEnabled=false;game.environment='forest';game.mapMode='classic';
 game.start();game.scenery=[];game.obstacles=[];
 for(const roster of arenaKinds()){
  spawnHorde(game,{roster,count:100},{});
  assert.equal(game.enemies.length,100);
  assert.ok(game.enemies.every(e=>e.kind===roster&&Number.isFinite(e.hp)&&Number.isFinite(e.x)&&Number.isFinite(e.y)),roster);
 }
});

test('staggered movement integrates elapsed ticks and discards stale travel',()=>{
 const game={enemies:Array(100)},e={id:0};
 const step=n=>{game.time=n/60;return approachDelta(game,e,1/60);};
 assert.deepEqual([1,2,3,4].map(step),[0,2/60,0,2/60]);
 assert.deepEqual([5,50,51,52,53].map(step),[0,0,2/60,0,2/60]);
});

test('a moved body crosses cells and a summon invalidates the active movement grid',()=>{
 const enemies=Array.from({length:30},(_,id)=>({kind:id%2?'spider':'wolf',id,hp:30,x:id*100,y:0}));
 const g={players:[],enemies};
 duringCrowd(g,enemies,spacingRadius,()=>{
  assert.ok(crowdGrid(g));
  enemies[9].x=12;movedInCrowd(g,enemies[9]);
  assert.equal(contactCandidates(g,enemies[0],1,0)[0].other,enemies[9]);
  enemies.push({kind:'dragon',x:32,y:0,hp:30});
  assert.equal(crowdGrid(g),undefined);
  assert.equal(contactCandidates(g,enemies[0],1,0).length,2);
 });
});
