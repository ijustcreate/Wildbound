import test from 'node:test';
import assert from 'node:assert/strict';
import {syncWildWebs} from '../src/wild-biome-spawns.mjs';
import {webSlow} from '../src/expansion.mjs';

function fixture(){
 const enemies=['spider','spider_egg','baby_spider'].map((kind,id)=>({id,kind,hp:24,group:'brood',nestX:100,nestY:100,wildSpawnKey:'brood:'+id}));
 const g={enemies,webs:[],trainTest:{time:0,design:{},wildBiomeSpawns:{}}};
 syncWildWebs(g);return {g,enemies,web:g.webs[0]};
}
for(const last of [0,1,2])test('web waits for the last '+['adult','egg','baby'][last]+' then dissolves for eight seconds',()=>{
 const {g,enemies,web}=fixture();
 for(let i=0;i<enemies.length;i++)if(i!==last)enemies[i].hp=0;
 g.trainTest.time=12;syncWildWebs(g);assert.equal(web.clearStartedAt,undefined);assert.equal(g.webs[0],web);
 assert.ok(webSlow(g,{x:100,y:100,kind:'human'}));
 enemies[last].hp=0;syncWildWebs(g);assert.equal(web.clearStartedAt,12);assert.equal(webSlow(g,{x:100,y:100,kind:'human'}),false);
 g.trainTest.time=16;syncWildWebs(g);assert.equal(web.clearProgress,.5);assert.equal(web.radius,145);
 g.trainTest.time=19.99;syncWildWebs(g);assert.equal(g.webs[0],web);
 g.trainTest.time=20;syncWildWebs(g);assert.equal(g.webs.length,0);
});
test('recorded defeats survive removal of dead actors before web synchronization',()=>{
 const {g,enemies,web}=fixture();for(const e of enemies)g.trainTest.wildBiomeSpawns[e.wildSpawnKey]={defeatedAt:0};
 g.enemies=[];syncWildWebs(g);assert.equal(g.webs[0],web);assert.equal(web.clearStartedAt,0);
});
test('sleeping brood unloads without leaving a phantom clearing web and reconstructs on return',()=>{
 const {g,enemies}=fixture();g.enemies=[];syncWildWebs(g);assert.equal(g.webs.length,0);
 g.enemies=enemies;syncWildWebs(g);assert.equal(g.webs.length,1);assert.equal(g.webs[0].clearStartedAt,undefined);
});
test('one defeated brood clears independently and clearing webs cannot leak across rooms',()=>{
 const {g,enemies,web}=fixture();g.enemies.push({id:9,kind:'spider',hp:20,group:'other',nestX:500,nestY:500,wildSpawnKey:'other'});
 syncWildWebs(g);enemies.slice(0,3).forEach(e=>e.hp=0);syncWildWebs(g);assert.equal(web.clearStartedAt,0);assert.equal(g.webs.find(w=>w.group==='other').clearStartedAt,undefined);
 g.trainTest.design.activeRoom='caverns';g.enemies=[];syncWildWebs(g);assert.equal(g.webs.length,0);
});
test('a returning survivor cancels clearing without changing the native web footprint',()=>{
 const {g,enemies,web}=fixture();enemies.forEach(e=>e.hp=0);syncWildWebs(g);g.trainTest.time=4;syncWildWebs(g);
 enemies[1].hp=24;syncWildWebs(g);assert.equal(web.clearStartedAt,undefined);assert.equal(web.clearProgress,undefined);assert.equal(web.radius,145);
});
