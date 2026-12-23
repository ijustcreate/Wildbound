import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {creatures} from '../src/definitions.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {wildLandsGround,wildLandsSurfaceAt} from '../src/wild-lands-world.mjs';
import {WILD_BIOME_GROUPS,recordWildBiomeDefeat,tickWildBiomeSpawns,wildBiomeSafe,wildBiomeTargets} from '../src/wild-biome-spawns.mjs';
import {nearestTrainTrack} from '../src/train-track.mjs';
import {saveSession,restoreSession} from '../src/session.mjs';
import {NORTH_PYRAMID} from '../src/wildbound-north-desert.mjs';
const desert={x:9500,y:-1050};
const scorpions=g=>g.enemies.filter(e=>e.hp>0&&e.wildSpawnKey&&e.kind==='scorpion');
function wake(g,p,point){
 Object.assign(p,point,{ui:null,swimming:false});
 g.trainTest.preparing=false;g.trainTest.streamDisabled=true;
 for(let i=0;i<20;i++){g.trainTest.time+=.36;tickWildBiomeSpawns(g);}
}
function fixture(){
 const g=new Game(()=>.5),p=g.addPlayer('keyboard','Desert explorer');g.start();
 g.openingBoard=false;g.persist=()=>{};
 assert.ok(enterWildLands(g,{persistent:true}).ok);
 return {g,p};
}
test('normal scorpion populations belong only to the Wilds desert, not the boss encounter',()=>{
 const {g,p}=fixture();
 assert.equal(creatures.scorpion.stats.hp,34);assert.equal(creatures.scorpion_boss.stats.hp,420);
 assert.ok(WILD_BIOME_GROUPS.desert.every(group=>group.length<=2&&group.every(kind=>kind==='scorpion')));
 assert.ok(Object.entries(WILD_BIOME_GROUPS).filter(([biome])=>biome!=='desert').every(([,groups])=>groups.every(group=>!group.includes('scorpion'))));
 wake(g,p,{x:6000,y:4800});assert.equal(scorpions(g).length,0);
 wake(g,p,desert);
 const actors=scorpions(g);assert.ok(actors.length>=2);
 for(const actor of actors){
  const x=actor.homeX,y=actor.homeY,t=g.trainTest;
  assert.equal(actor.wildSpawnBiome,'desert');assert.equal(actor.wildSpawnRoom,'surface');
  assert.equal(wildLandsGround(t.design,x,y),'desert');assert.equal(wildLandsSurfaceAt(t.design,x,y),'grass');
  assert.equal(actor.faction,'enemy');assert.equal(actor.maxHp,34);assert.equal(actor.damage,10);assert.ok(!actor.boss);
  assert.ok(!wildBiomeSafe(t,x,y,actor.wildSpawnKey));
  assert.ok(Math.hypot(x-NORTH_PYRAMID.x,y-NORTH_PYRAMID.y)>170);
  assert.ok(nearestTrainTrack(t.route,x,y).distance>=105);assert.ok(!g.blocked(x,y,10));
  assert.ok(Math.hypot(x-p.x,y-p.y)>=490);
 }
 assert.ok(g.enemies.filter(e=>e.wildSpawnKey&&e.hp>0).length<=24);
 assert.ok(!g.enemies.some(e=>e.wildSpawnKey&&e.kind==='scorpion_boss'));
 const sample=actors[0],close={...p,x:sample.homeX,y:sample.homeY};
 assert.deepEqual(wildBiomeTargets(g,sample,[close,{...close,id:'rider',trainRide:{}}]),[close]);
});
test('a wounded desert scorpion resumes after hibernation and save; a defeat observes the ordinary regrowth delay',()=>{
 const {g,p}=fixture();wake(g,p,desert);
 const enemy=scorpions(g)[0],key=enemy.wildSpawnKey,home={x:enemy.homeX,y:enemy.homeY};
 enemy.hp=19;wake(g,p,{x:6000,y:4800});
 assert.equal(scorpions(g).length,0);assert.deepEqual(g.trainTest.wildBiomeSpawns[key],{home,hp:19});
 const loaded=restoreSession(JSON.parse(JSON.stringify(saveSession(g)))),hero=loaded.players[0];
 wake(loaded,hero,desert);
 const returned=scorpions(loaded).find(e=>e.wildSpawnKey===key);
 assert.ok(returned);assert.equal(returned.hp,19);assert.deepEqual([returned.homeX,returned.homeY],[home.x,home.y]);
 returned.hp=0;recordWildBiomeDefeat(loaded,returned);loaded.enemies=loaded.enemies.filter(e=>e!==returned);
 wake(loaded,hero,desert);assert.ok(!scorpions(loaded).some(e=>e.wildSpawnKey===key));
 // Hibernate the rest too, so the expired birth point has room under the ambient cap.
 wake(loaded,hero,{x:6000,y:4800});loaded.trainTest.time+=480;
 wake(loaded,hero,desert);
 assert.ok(scorpions(loaded).some(e=>e.wildSpawnKey===key&&e.hp===34));
});
