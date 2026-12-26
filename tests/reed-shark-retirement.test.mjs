import test from 'node:test';
import assert from 'node:assert/strict';
import {REED_SHARKS,REED_SHARK_HABITATS,REED_SHARKS_ENABLED,retireReedSharks} from '../src/reed-shark-data.mjs';
import {wakeReedSharks} from '../src/reed-shark-encounters.mjs';
test('Reed Shark encounters retired without deleting authored crops or art definitions',()=>{
 assert.equal(REED_SHARKS_ENABLED,false);assert.equal(Object.keys(REED_SHARKS).length,4);assert.equal(REED_SHARK_HABITATS.length,4);
 let n=0;const t={design:{activeRoom:null}};wakeReedSharks({},t,[{x:9850,y:7040}],[],new Set(),()=>n++,100);assert.equal(n,0);
});
test('active, saved, and chamber Reed Sharks are removed without killing or touching other creatures',()=>{
 const enemy={kind:'wolf',hp:100};const shark={kind:'reed_shark_mako',hp:58};const game={enemies:[enemy,shark],houseWorlds:{worlds:{house:{enemies:[shark,enemy]}}},trainTest:{expeditionRoomActors:{x:{enemies:[shark]}},wildBiomeRoomActors:{surface:{enemies:[shark,enemy]}},hollowActors:{enemies:[shark]},wildBiomeSpawns:{'reed-shark:mako-clearing:0':{hp:15},wolf:{hp:20}}}};
 assert.equal(retireReedSharks(game,true),5);assert.deepEqual(game.enemies,[enemy]);assert.deepEqual(game.trainTest.wildBiomeRoomActors.surface.enemies,[enemy]);assert.deepEqual(game.trainTest.wildBiomeSpawns,{wolf:{hp:20}});assert.equal(enemy.hp,100);assert.equal(retireReedSharks(game,true),0);
});
