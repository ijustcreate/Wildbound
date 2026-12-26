import test from 'node:test';
import assert from 'node:assert/strict';
import {syncWildWebs} from '../src/wild-biome-spawns.mjs';
test('forest nocturnal black spiders establish a stable local web and do not share an unrelated pack',()=>{
 const a={id:1,kind:'spider',nocturnalForestSpider:true,hp:30,group:'wolf-group',homeX:600,homeY:700,x:650,y:740,wildSpawnKey:'forest:night-spider'};
 const b={id:2,kind:'spider',hp:30,group:'other',homeX:900,homeY:700};
 const g={enemies:[a,b],webs:[],trainTest:{time:4,design:{activeRoom:null},wildBiomeSpawns:{}}};
 syncWildWebs(g);assert.equal(g.webs.length,1);assert.equal(g.webs[0].group,'roaming-web:forest:night-spider');assert.equal(g.webs[0].x,600);assert.equal(g.webs[0].y,700);assert.equal(g.webs[0].radius,114);
 a.x+=200;syncWildWebs(g);assert.equal(g.webs.length,1);assert.equal(g.webs[0].x,600);assert.equal(g.webs[0].y,700);
 a.hp=0;syncWildWebs(g);assert.equal(g.webs[0].clearProgress,0);g.trainTest.time+=20;syncWildWebs(g);assert.equal(g.webs.length,0);
});
