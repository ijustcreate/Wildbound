import test from 'node:test';
import assert from 'node:assert/strict';
import {huntWallSolid,huntWallHit,huntWallClear,huntBuildingRoute,huntShotActorHit} from '../src/felix-arcade-survivor-building-collision.mjs';
import {createSurvivorGame} from '../src/felix-arcade-survivor.mjs';
const near=(a,b,r=2)=>Math.hypot(a.x-b.x,a.y-b.y)<r;
const sample={id:'test',x:100,y:100,w:48,h:36};
test('swept projectile walls stop both directions and diagonal corner grazes; actual fourteen-pixel door works',()=>{
 const buildings=[sample],x=124,y=136;
 for(const [a,b] of [[{x:80,y:118},{x:124,y:118}],[{x:124,y:118},{x:80,y:118}],[{x:124,y:80},{x:124,y:118}],[{x:124,y:118},{x:124,y:80}],[{x:112,y:150},{x:112,y:115}],[{x:112,y:115},{x:112,y:150}]]){
  const hit=huntWallHit(buildings,a.x,a.y,b.x,b.y,2);assert(hit!==null&&hit>=0&&hit<=1);assert(!huntWallClear(buildings,a.x,a.y,b.x,b.y,2));
 }
 assert(huntWallClear(buildings,x,150,x,115,4));assert(huntWallClear(buildings,x,115,x,150,4));
 assert(!huntWallClear(buildings,x+6,150,x+6,115,2));
 assert.equal(huntShotActorHit(0,0,100,0,50,0,10),.4);assert.equal(huntShotActorHit(0,0,100,0,50,20,10),null);
 assert(huntWallHit(buildings,50,100,175,100,2)!==null);
});
test('door pathfinding approaches south threshold from every side, both directions; outside-to-outside detours walls',()=>{
 const buildings=[sample],inside={x:124,y:115},outside=[{x:70,y:118},{x:175,y:118},{x:124,y:65},{x:124,y:170}];
 function walk(a,b){const e={...a,age:0},history=[];for(let i=0;i<1200&&!near(e,b);i++){e.age+=.04;const w=huntBuildingRoute(buildings,e,b,3)||b,dx=w.x-e.x,dy=w.y-e.y,d=Math.hypot(dx,dy)||1,step=Math.min(d,1.4),x=e.x+dx/d*step,y=e.y+dy/d*step;
 assert(!huntWallSolid(buildings,x,y,3),'path position intersects wall');assert(huntWallClear(buildings,e.x,e.y,x,y,3));Object.assign(e,{x,y});history.push({x,y});}
 assert(near(e,b),'unreached goal '+JSON.stringify({a,b,e}));return history;}
 for(const o of outside){for(const [a,b] of [[o,inside],[inside,o]]){const history=walk(a,b);assert(history.some(p=>Math.abs(p.y-136)<2&&Math.abs(p.x-124)<4),'real south door crossing');}}
 walk(outside[0],outside[1]);walk(outside[2],outside[3]);
});
function setup({side=false,hostile=false,actual=false,through=true}={}){
 const g=createSurvivorGame({seed:17});g.start();const b=g.inspect().buildings[0],d=g.exportSave(),x=b.x+b.w/2,inside={x,y:b.y+16},outside=side?{x:b.x-22,y:inside.y}:{x,y:b.y+b.h+22};
 const origin=hostile?outside:inside,target=hostile?inside:outside;
 Object.assign(d.p,{...(hostile?target:origin),hp:100,maxHp:100,inv:0});d.enemies=[{...d.enemies[0],id:hostile?'skeleton_archer':'zombie',x:hostile?origin.x:target.x,y:hostile?origin.y:target.y,hp:600,maxHp:600,age:1,cast:99,warning:0,attack:0,slow:20}];d.spawnClock=99;d.burstClock=99;d.waveBanner=0;d.p.weapons=[{id:'wand',level:1,cd:actual&&!hostile?0:99}];
 if(actual&&hostile)d.enemies[0].cast=0;
 const dx=target.x-origin.x,dy=target.y-origin.y,n=Math.hypot(dx,dy);
 if(!actual)d.projectiles=[{uid:99999,x:origin.x,y:origin.y-6,vx:dx/n*275,vy:dy/n*275,age:0,life:3,r:2,damage:20,pierce:0,hostile,color:'#ffffff',hit:[],style:'bolt',blast:0}];
 assert(g.importSave(d));return {g,b};
}
test('actual engine projectiles in both directions are blocked by side walls and pass the open doorway',()=>{
 for(const hostile of [false,true])for(const side of [false,true]){
  const {g}=setup({side,hostile}),before=g.getState().hp;for(let i=0;i<28;i++)g.update(1/60,{});
  const after=g.inspect(),hp=hostile?g.getState().hp:after.enemies[0].hp;assert.equal(hp<(hostile?before:600),!side,JSON.stringify({hostile,side,hp}));assert.equal(after.projectiles.length,0);
 }
});
test('actual player wand chooses visible doorway target and refuses wall-obstructed target',()=>{
 for(const side of [false,true]){const {g}=setup({side,actual:true});for(let i=0;i<26;i++)g.update(1/60,{});const after=g.inspect();assert.equal(after.enemies[0].hp<600,!side,JSON.stringify({side,hp:after.enemies[0].hp}));}
});
test('actual enemy pursuit navigates around outside wall and enters through the southern doorway',()=>{
 const g=createSurvivorGame({seed:17});g.start();const b=g.inspect().buildings[0],d=g.exportSave();Object.assign(d.p,{x:b.x+b.w/2,y:b.y+15,hp:100,maxHp:100,inv:999});
 d.enemies=[{...d.enemies[0],id:'zombie',x:b.x+b.w/2,y:b.y-27,hp:600,maxHp:600,age:1,cast:99,warning:0,attack:0}];d.spawnClock=99;d.burstClock=99;d.waveBanner=0;d.p.weapons=[{id:'wand',level:1,cd:99}];assert(g.importSave(d));
 const buildings=g.inspect().buildings,history=[];for(let i=0;i<1400;i++){g.update(1/60,{});const e=g.inspect().enemies[0];assert(e);assert(!huntWallSolid(buildings,e.x,e.y,2),'enemy clipped wall');history.push(e);if(Math.hypot(e.x-d.p.x,e.y-d.p.y)<13)break;}
 assert(history.some(p=>Math.abs(p.y-(b.y+b.h))<2&&Math.abs(p.x-(b.x+b.w/2))<4),'enemy crossed door');assert(near(history.at(-1),d.p,14),'enemy never reached player');
});
test('legacy actor loaded inside a wall escapes by decreasing overlap, not teleporting or freezing',()=>{
 const g=createSurvivorGame({seed:17});g.start();const b=g.inspect().buildings[0],d=g.exportSave();Object.assign(d.p,{x:b.x+b.w/2,y:b.y+15,hp:100,maxHp:100,inv:999});d.enemies=[{...d.enemies[0],id:'zombie',x:b.x+1,y:b.y+1,hp:600,maxHp:600,age:1,cast:99,warning:0,attack:0}];d.spawnClock=99;d.burstClock=99;d.p.weapons=[{id:'sword',level:1,cd:99}];assert(g.importSave(d));const buildings=g.inspect().buildings;let last=g.inspect().enemies[0],escaped=false;
 for(let i=0;i<180;i++){g.update(1/60,{});const e=g.inspect().enemies[0];assert(Math.hypot(e.x-last.x,e.y-last.y)<3,'teleport');if(!huntWallSolid(buildings,e.x,e.y,2))escaped=true;last=e;}
 assert(escaped);
});
