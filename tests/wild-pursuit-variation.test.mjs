import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {creatures} from '../src/definitions.mjs';
import {tickSpider} from '../src/expansion.mjs';
import {spiderInterceptGoal,wildPursuitPace} from '../src/wild-pursuit-variation.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {tickWildBiomeSpawns} from '../src/wild-biome-spawns.mjs';
test('native Wilds pace is stable by persistent spawn key, bounded and excludes bespoke actors',()=>{
 const factors=Array.from({length:32},(_,i)=>wildPursuitPace({id:i,kind:'ghost',faction:'enemy',speed:70,wildSpawnKey:'forest:'+i}));
 assert(factors.every(x=>x>=.92&&x<=1.08));assert(new Set(factors).size>28);
 const base={id:4,kind:'skeleton',faction:'enemy',speed:60,wildSpawnKey:'surface:15:5:0'};
 assert.equal(wildPursuitPace(base),wildPursuitPace({...base,id:99}));
 for(const opt of [{boss:true},{cryptBoss:true},{combatRole:'shield'},{kind:'wolf'},{faction:'ally'},{ownerKey:'p'},{wildSpawnKey:null}])assert.equal(wildPursuitPace({...base,...opt}),1);
 assert.equal(wildPursuitPace(base,true),1);
});
test('actual moving spider pursues a modest lead/flank, then uses current prey for attack',()=>{
 const g=new Game(()=>.5),p=g.addPlayer('keyboard');g.phase='play';g.house=null;g.scenery=[];g.terrain.fill('grass');g.traps=[];g.webs=[];
 Object.assign(p,{x:850,y:600,moving:true,faceX:0,faceY:1});
 const base={group:20,kind:'spider',x:650,y:600,hp:70,maxHp:70,speed:68,damage:11,cooldown:0,state:'hunt',step:0};
 const candidates=Array.from({length:50},(_,i)=>({...base,id:i+1}));
 const lead=candidates.find(e=>spiderInterceptGoal(e,p,200)!==p),direct=candidates.find(e=>spiderInterceptGoal(e,p,200)===p);
 assert(lead&&direct);
 for(const actor of [lead,direct]){g.enemies=[actor];tickSpider(g,actor,.1,[p]);}
 assert(lead.y>600,'intercept travels ahead of moving target');assert.equal(direct.y,600);
 const hp=p.hp;Object.assign(lead,{x:p.x-28,y:p.y,cooldown:0,attack:0});g.enemies=[lead];tickSpider(g,lead,.1,[p]);assert(p.hp<hp,'actual prey remains melee target');
 const leash={x:750,y:600,r:100};assert.equal(spiderInterceptGoal(lead,p,200,leash),p);
 assert.equal(spiderInterceptGoal(lead,{...p,moving:false},200).y,p.y);
 assert.equal(spiderInterceptGoal(lead,p,90),p);
});
test('real streamed Wilds spawning applies only the stable deterministic species pace',()=>{
 const g=new Game(()=>.5),p=g.addPlayer('keyboard');g.start();g.openingBoard=false;g.persist=()=>{};
 assert(enterWildLands(g,{persistent:true}).ok);const t=g.trainTest;t.preparing=false;t.streamDisabled=true;
 const observed=new Map();
 for(const [x,y] of [[4550,6600],[6000,4800],[4100,2600]]){Object.assign(p,{x,y,ui:null});for(let i=0;i<19;i++){t.time+=.36;tickWildBiomeSpawns(g);}
 for(const e of g.enemies.filter(e=>e.wildSpawnKey&&['ghost','spider','tarantula','skeleton','skeleton_unarmed','archer','bat'].includes(e.kind))){const expect=creatures[e.kind].stats.speed*wildPursuitPace(e,creatures[e.kind].edited);assert(Math.abs(e.speed-expect)<1e-8,e.kind+' actual pace');observed.set(e.wildSpawnKey,e.speed);}}
 assert(observed.size>0,'must wake relevant real biome species');
});