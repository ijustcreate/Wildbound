import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {steerAroundCreatureWeb as steer} from '../src/creature-web-avoidance.mjs';
function fixture(){const g=new Game(()=>.42),p=g.addPlayer('keyboard');g.start();g.phase='play';g.openingBoard=false;g.house=null;g.trainTest=null;g.mapMode='classic';g.enemies=[];g.scenery=[];g.terrain.fill('grass');p.x=1400;p.y=1400;g.webs=[{x:400,y:400,radius:100}];return {g,p};}
function run(kind,inside=false,player=false){const {g,p}=fixture(),a=player?p:{kind,id:4,hp:100,speed:60,x:200,y:400};Object.assign(a,{x:inside?380:200,y:400,faceX:1,faceY:0});if(!player)g.enemies=[a];let min=Infinity,steps=0,escaped=false;
 for(;steps<500&&a.x<593;steps++){const d=Math.hypot(600-a.x,400-a.y),v=Math.min(d,2);g.moveActor(a,(600-a.x)/d*v,(400-a.y)/d*v);g.time+=1/30;const r=Math.hypot(a.x-400,a.y-400);min=Math.min(min,r);if(r>100)escaped=true;}
 return {a,min,steps,escaped};
}
test('actual living terrestrial creatures route around a web while spiders and manually controlled players cross',()=>{const zebra=run('zebra'),spider=run('spider'),player=run('player',false,true);assert.ok(zebra.a.x>=593);assert.ok(zebra.min>=100,zebra.min);assert.ok(spider.min<3,spider.min);assert.ok(player.min<3,player.min);assert.ok(player.steps>spider.steps);});
test('actual creature initially inside prefers a route to the nearest rim and eventually reaches target',()=>{const r=run('rabbit',true);assert.ok(r.escaped);assert.ok(r.a.x>=593);assert.ok(r.steps<500);});
test('clearing web, flying creature, special attack and blocked tangent remain non-solid',()=>{const a={kind:'rabbit',id:1,x:100,y:0,hp:100},g={time:0,webs:[{x:0,y:0,radius:95}]};assert.ok(steer(g,a,-2,0));assert.equal(steer(g,a,-2,0,8,()=>false),null);assert.equal(steer(g,{...a,flying:true},-2,0),null);assert.equal(steer(g,{...a,state:'attack'},-2,0),null);g.webs[0].clearStartedAt=0;assert.equal(steer(g,a,-2,0),null);});
test('shared spatial buckets avoid scanning unrelated webs per actor and rebuild on room/change',()=>{const g={time:3,webs:Array.from({length:1000},(_,i)=>({x:8000+i*300,y:9000,radius:100}))};g.webs.push({x:0,y:0,radius:100});const a={kind:'deer',id:2,x:-116,y:0,hp:100};const t=performance.now();for(let i=0;i<5000;i++)assert.ok(steer(g,a,2,0));assert.ok(performance.now()-t<1200);g.webs=[];assert.equal(steer(g,a,2,0),null);});
