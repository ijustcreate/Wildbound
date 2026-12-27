import test from 'node:test';
import assert from 'node:assert/strict';
import {syncWildWebs} from '../src/wild-biome-spawns.mjs';
import {DEN_GATE} from '../src/spider-den.mjs';
import {silkfallWebAnchorStrength,drawSilkfallPillarWebs} from '../src/silkfall-pillar-webs.mjs';
import {webSlow} from '../src/expansion.mjs';
const {x,y}=DEN_GATE;
const sentry=(i,dx,dy)=>({id:i+1,kind:'spider',wildSpawnKey:'silkfall-sentry-'+i,group:'silkfall-sentries',hp:70,x:x+dx,y:y+dy,homeX:x+dx,homeY:y+dy});
test('the three sentries generate ordinary stable, actor-owned ground webs and keep actual approach center clear',()=>{
 const enemies=[sentry(0,-113,27),sentry(1,132,46),sentry(2,91,159)],g={enemies,webs:[],players:[],trainTest:{time:0,design:{activeRoom:null},wildBiomeSpawns:{}}};
 syncWildWebs(g);assert.equal(g.webs.length,3);assert.ok(g.webs.every(w=>w.wildNest&&w.room==='surface'&&w.radius===96));
 assert.equal(webSlow(g,{x,y:y+90}),false);assert.equal(webSlow(g,{x:x+132,y:y+46}),true);assert.equal(webSlow(g,enemies[1]),false);
 assert.deepEqual(silkfallWebAnchorStrength(g.webs,x,y),{left:1,right:1,cross:1});
 const old=g.webs[0];enemies[0].x+=201;syncWildWebs(g);assert.equal(g.webs[0],old);assert.equal(old.x,x-113);
 enemies[0].hp=0;syncWildWebs(g);assert.equal(old.clearProgress,0);g.trainTest.time=6;syncWildWebs(g);assert.ok(silkfallWebAnchorStrength(g.webs,x,y).left<1);
 g.trainTest.time=9;syncWildWebs(g);assert.ok(!g.webs.includes(old));assert.deepEqual(silkfallWebAnchorStrength(g.webs,x,y),{left:0,right:1,cross:0});
 g.trainTest.design.activeRoom='silkfall';syncWildWebs(g);assert.equal(g.webs.length,0);
});
test('only actual nearby web footprints support native masonry fans: no web, no paint; unrelated distant webs do not anchor',()=>{
 assert.deepEqual(silkfallWebAnchorStrength([],x,y),{left:0,right:0,cross:0});
 assert.deepEqual(silkfallWebAnchorStrength([{wildNest:true,room:'surface',x:x+600,y,radius:145}],x,y),{left:0,right:0,cross:0});
 assert.deepEqual(silkfallWebAnchorStrength([{wildNest:true,room:'silkfall',x:x-104,y,radius:145}],x,y),{left:0,right:0,cross:0});
 let pixels=0;const c={globalAlpha:1,save(){},restore(){},fillRect(){pixels++}};
 drawSilkfallPillarWebs(c,x,y,{left:0,right:0,cross:0});assert.equal(pixels,0);
 drawSilkfallPillarWebs(c,x,y,{left:1,right:0,cross:0});assert.ok(pixels>60);
});
