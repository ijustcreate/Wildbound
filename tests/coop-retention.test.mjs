import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {tickWildBiomeSpawns} from '../src/wild-biome-spawns.mjs';

// Isolate population bookkeeping. No drawing, attacks or elapsed movement.
// Jump between fixed anchors so the only variable is the revisit count.
test('an injured mob sleeps only after both players leave and repeated visits reuse its record',()=>{
 const g=new Game(()=>.5,{deferWorld:true});
 g.persist=g.onSound=()=>{};
 const a=g.addPlayer('keyboard','Walker'),b=g.addPlayer('benchmark','Ranger');
 assert.ok(enterWildLands(g,{persistent:true}).ok);
 const t=g.trainTest;
 t.streamDisabled=true;t.preparing=false;
 const jungle={x:4100,y:2600},ice={x:9050,y:5380};
 const count=()=>Object.keys(t.wildBiomeSpawns||{}).length;
 let peak=0;
 function visit(here,there){
  Object.assign(a,here);Object.assign(b,there);
  for(let i=0;i<19;i++){
   t.time+=.36;
   tickWildBiomeSpawns(g);
   const live=g.enemies.filter(e=>e.hp>0&&e.wildSpawnKey);
   peak=Math.max(peak,live.length);
   assert.ok(live.length<=24);
   assert.equal(new Set(live.map(e=>e.wildSpawnKey)).size,live.length);
  }
 }
 visit(jungle,jungle);
 const enemy=g.enemies.find(e=>e.wildSpawnKey&&e.wildSpawnBiome==='jungle');
 assert.ok(enemy);
 const key=enemy.wildSpawnKey,hp=--enemy.hp;
 visit(ice,jungle);
 assert.ok(g.enemies.includes(enemy));
 let settled;
 for(let i=0;i<12;i++){
  visit(ice,ice);
  assert.ok(!g.enemies.some(e=>e.wildSpawnKey===key));
  assert.equal(t.wildBiomeSpawns[key].hp,hp);
  visit(jungle,jungle);
  assert.equal(g.enemies.find(e=>e.wildSpawnKey===key)?.hp,hp);
  if(i===3)settled=count();
  if(i>3)assert.equal(count(),settled);
 }
 console.log({peak,records:count(),revisits:12});
});
