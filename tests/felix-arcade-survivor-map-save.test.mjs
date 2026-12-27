import test from 'node:test';
import assert from 'node:assert/strict';
import {createSurvivorGame} from '../src/felix-arcade-survivor.mjs';
import {huntClimate,HUNT_WORLD_WIDTH,HUNT_WORLD_HEIGHT,huntLegacyBuildings,huntBuildings} from '../src/felix-arcade-survivor-world.mjs';
import {survivorLayout} from '../src/felix-arcade-survivor-layout.mjs';
test('2240x1408 is exactly fourfold area with four equal organic climate quadrants',()=>{
 assert.equal(HUNT_WORLD_WIDTH*HUNT_WORLD_HEIGHT,4*1120*704);
 const counts={forest:0,marsh:0,snow:0,desert:0};let total=0;
 for(let y=8;y<HUNT_WORLD_HEIGHT;y+=16)for(let x=8;x<HUNT_WORLD_WIDTH;x+=16){counts[huntClimate(x,y)]++;total++;}
 for(const [id,n] of Object.entries(counts))assert(Math.abs(n/total-.25)<.025,id+' '+n/total);
});
test('legacy save maps exactly once while retaining stats, keys, actors and claimed shrines',()=>{
 const g=createSurvivorGame({seed:17});g.start();const old=g.exportSave();delete old.mapVersion;
 Object.assign(old.p,{x:560,y:352,keys:4,hp:56});old.time=40;old.score=123;old.level=4;old.xp=3;
 old.shrines=[{x:200,y:150,kind:'grave',claimed:true},{x:171,y:540,kind:'marsh',claimed:false},{x:927,y:538,kind:'ruin',claimed:false},{x:914,y:156,kind:'frost',claimed:false}];
 old.gems=[{x:577,y:352,kind:'key',xp:1,age:1}];old.enemies=old.enemies.slice(0,1);Object.assign(old.enemies[0],{x:590,y:352});
 assert(g.importSave(old));let next=g.exportSave();assert.equal(next.mapVersion,2);assert.equal(next.p.x,1120);assert.equal(next.p.y,704);assert.equal(next.p.keys,4);assert.equal(next.p.hp,56);assert.equal(next.time,40);assert.equal(next.score,123);assert.equal(next.level,4);assert.equal(next.gems[0].x,1137);assert.equal(next.enemies[0].x,1150);assert.equal(next.shrines[0].x,400);assert(next.shrines[0].claimed);
 assert(g.importSave(next));assert.equal(g.exportSave().p.x,1120);
});
test('legacy player inside each house remains inside the same correctly translated house',()=>{
 const g=createSurvivorGame({seed:17});g.start();
 const layout=survivorLayout(17),old=huntLegacyBuildings(layout),next=huntBuildings(layout);
 for(let i=0;i<5;i++){const source=g.exportSave();delete source.mapVersion;source.shrines=source.shrines.map(s=>({...s,x:s.x/2,y:s.y/2}));Object.assign(source.p,{x:old[i].x+old[i].w*.5,y:old[i].y+old[i].h*.5});source.enemies=[];assert(g.importSave(source));assert.equal(g.inspect().player.inside,next[i].id);assert.equal(g.inspect().player.x,next[i].x+next[i].w*.5);g.start();}
});
