import assert from 'node:assert/strict';
import test from 'node:test';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {hogwartsWorldPoint} from '../src/hogwarts-layout.mjs';
import {HOGWARTS_GREENHOUSES,tickHogwartsGreenhouse} from '../src/hogwarts-greenhouses.mjs';
import {trainInteraction,trainPrompt} from '../src/train-test.mjs';
import {restoreSession,saveSession} from '../src/session.mjs';

function setup(){
 const game=new Game(()=>.42,{deferWorld:true});
 game.addPlayer('keyboard','Explorer');game.addPlayer('pad:1','Companion');
 assert.ok(enterWildLands(game,{persistent:true}).ok);
 game.trainTest.preparing=false;game.persist=()=>{};game.enemies=[];
 return game;
}

test('the six Hogwarts greenhouse doors open their distinct walkable rooms and return outside',()=>{
 const g=setup(),hero=g.players[0];
 assert.equal(HOGWARTS_GREENHOUSES.length,6);
 for(const map of HOGWARTS_GREENHOUSES){
  Object.assign(hero,map.door);
  assert.equal(g.blocked(hero.x,hero.y,9),false,map.id+' has a clear threshold');
  assert.match(trainPrompt(g,hero),new RegExp('ENTER '+map.name.toUpperCase()));
  assert.ok(trainInteraction(g,hero));
  assert.equal(g.trainTest.design.activeRoom,map.id);
  assert.ok(g.players.every(q=>!g.blocked(q.x,q.y,9)));
  assert.ok(Math.hypot(g.players[0].x-g.players[1].x,g.players[0].y-g.players[1].y)>=20);
  const bench=hogwartsWorldPoint(map.beds[0]);
  assert.ok(g.blocked(bench.x,bench.y,8));
  const safeAisle=hogwartsWorldPoint({x:map.width/2,y:84});
  assert.ok(!g.blocked(safeAisle.x,safeAisle.y,8));
  tickHogwartsGreenhouse(g);
  assert.equal(g.enemies.filter(enemy=>enemy.hogwartsGreenhousePlant).length,map.species==='restricted'?3:0);
  Object.assign(hero,hogwartsWorldPoint(map.ports[0]));
  assert.match(trainPrompt(g,hero),new RegExp('LEAVE '+map.name.toUpperCase()));
  assert.ok(trainInteraction(g,hero));
  assert.equal(g.trainTest.design.activeRoom??null,null);
  assert.ok(Math.hypot(hero.x-map.door.x,hero.y-map.door.y)<=25);
 }
});

test('a checkpoint inside a greenhouse restores its room and an exit to the same door',()=>{
 const g=setup(),map=HOGWARTS_GREENHOUSES[3];
 Object.assign(g.players[0],map.door);
 assert.ok(trainInteraction(g,g.players[0]));
 const restored=restoreSession(JSON.parse(JSON.stringify(saveSession(g)))),hero=restored.players[0];
 assert.equal(restored.trainTest.design.activeRoom,map.id);
 Object.assign(hero,hogwartsWorldPoint(map.ports[0]));
 assert.ok(trainInteraction(restored,hero));
 assert.equal(restored.trainTest.design.activeRoom??null,null);
 assert.ok(Math.hypot(hero.x-map.door.x,hero.y-map.door.y)<=25);
});
