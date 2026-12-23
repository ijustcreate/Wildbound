import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {stopRailwayStream} from '../src/railway-stream.mjs';
import {spawnBoardCardActor} from '../src/wild-biome-spawns.mjs';
import {hitNativeWildIce,nativeWildIceDepthAt} from '../src/wild-native-biomes.mjs';
import {hitClassicIce} from '../src/ice-thermal.mjs';
import {waterAt} from '../src/environment.mjs';
import {enemyIceWaterCapability,ICE_ENEMY_SINK_SECONDS,tickEnemyIceWater} from '../src/enemy-ice-water.mjs';
import {frostmereFrozenLakeDepthAt} from '../src/frostmere-lake-layout.mjs';
const center={x:8792,y:2568};
function fixture(){
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Ice survey');g.start();g.persist=g.onSound=()=>{};
 assert.ok(enterWildLands(g,{persistent:true}).ok);g.openingBoard=false;const t=g.trainTest;
 t.preparing=false;t.streamDisabled=true;stopRailwayStream(t);g.enemies=[];
 Object.assign(p,{x:center.x+100,y:center.y,room:null,ui:null,invuln:0,swimming:false});
 return {g,p,t};
}
function hole(t,at=center,r=32,depth='water'){
 for(let dy=-r;dy<=r;dy+=16)for(let dx=-r;dx<=r;dx+=16){
  assert.equal(nativeWildIceDepthAt(t,at.x+dx,at.y+dy),depth);
  for(let k=0;k<10;k++)hitNativeWildIce(t,at.x+dx,at.y+dy);
 }
}
function tick({g,t},n=1){for(let i=0;i<n;i++){g.time+=.05;t.time+=.05;g.tickCombatActors(.05);}}
test('explicit ice-water capabilities preserve fliers and aquatic enemies; natural swimmers and dense/sinking creatures differ',()=>{
 for(const kind of ['wolf','fox','forest_fox','white_lion','crocodile','boar','snake','water_elemental'])assert.equal(enemyIceWaterCapability({kind}),'swim',kind);
 for(const kind of ['skeleton','skeleton_unarmed','golem','fire_elemental','spider'])assert.equal(enemyIceWaterCapability({kind}),'sink',kind);
 for(const kind of ['bat','dragon','ghost','beholder','wasp'])assert.equal(enemyIceWaterCapability({kind}),'float',kind);
 assert.equal(enemyIceWaterCapability({kind:'custom',northernSquid:true}),'aquatic');
});
test('actual Frostmere broad thaw: wolf swims, escapes and resumes attacking; skeleton progressively sinks and dies once',()=>{
 const q=fixture(),{g,p,t}=q;hole(t);
 const wolf=spawnBoardCardActor(g,'wolf',center,'ice-qa-wolf',0),skeleton=spawnBoardCardActor(g,'skeleton',{x:center.x-16,y:center.y},'ice-qa-skeleton',0);
 const bat=spawnBoardCardActor(g,'bat',{x:center.x,y:center.y-16},'ice-qa-bat',0);
 Object.assign(skeleton,{wildSpawnKey:'qa-sinking',wildSpawnRoom:'surface',wildSpawnBiome:'ice',killedBy:p.id,ritualKill:true});
 let drops=0;const loot=g.enemyLoot.bind(g);g.enemyLoot=e=>{if(e===skeleton)drops++;return loot(e);};
 const hp=p.hp;tick(q);
 assert.equal(wolf.iceEnemyWater.mode,'swim');assert.ok(wolf.swimming);
 assert.equal(skeleton.iceEnemyWater.mode,'sink');assert.ok(skeleton.diveDepth>0&&skeleton.diveDepth<.12);
 assert.equal(bat.iceEnemyWater,undefined);
 tick(q,40);assert.equal(wolf.iceEnemyWater,undefined);assert.equal(wolf.swimming,false);
 assert.notEqual(waterAt(g,wolf.x,wolf.y),'water');assert.ok(p.hp<hp,'wolf attacks once on solid ground');
 assert.ok(skeleton.hp>0&&skeleton.diveDepth>.5);
 tick(q,30);assert.equal(skeleton.hp,0);assert.ok(skeleton.defeated&&skeleton.drownedByIce);assert.equal(skeleton.killedBy,undefined);
 assert.equal(t.wildBiomeSpawns['qa-sinking'].defeatedAt>0,true);assert.equal(drops,1);
 tick(q,80);assert.equal(drops,1);assert.ok(!g.enemies.includes(skeleton));
 assert.ok(bat.hp>0&&!bat.iceEnemyWater);
});
test('unthawed dry ice, melted shallow water, and Classic shallow thaw never trigger sinking',()=>{
 const q=fixture(),{g,p,t}=q;
 const shallow=Array.from({length:60},(_,i)=>({x:center.x+i*16,y:center.y})).find(a=>frostmereFrozenLakeDepthAt(a.x,a.y)>16&&nativeWildIceDepthAt(t,a.x,a.y)==='shallow');
 assert.ok(shallow);hole(t,shallow,0,'shallow');
 const first=spawnBoardCardActor(g,'skeleton',shallow,'qa-shallow',0);
 const dry=spawnBoardCardActor(g,'skeleton',center,'qa-dry',0);
 assert.equal(tickEnemyIceWater(g,first,.05),false);assert.equal(tickEnemyIceWater(g,dry,.05),false);
 assert.ok(!first.iceEnemyWater&&!dry.iceEnemyWater);assert.equal(waterAt(g,shallow.x,shallow.y),'shallow');
 const classic=new Game(()=>.5,{deferWorld:true}),hero=classic.addPlayer('keyboard','Classic survey');
 classic.environment='ice';classic.start();classic.openingBoard=false;classic.persist=classic.onSound=()=>{};classic.scenery=[];
 const i=classic.terrain.findIndex(v=>v==='ice'),x=i%50*32+16,y=Math.floor(i/50)*32+16;
 for(let k=0;k<10;k++)hitClassicIce(classic,x,y);
 const crawler={id:99,kind:'skeleton',faction:'enemy',x,y,hp:80,maxHp:80};
 assert.equal(waterAt(classic,x,y),'shallow');assert.equal(tickEnemyIceWater(classic,crawler,.05),false);assert.equal(crawler.hp,80);
});
test('serialized pending sink cannot kill a respawned enemy on restored solid ice',()=>{
 const {g}=fixture(),e={id:91,kind:'skeleton',faction:'enemy',...center,hp:80,maxHp:80,swimming:true,diveDepth:.5,iceEnemyWater:{mode:'sink',age:ICE_ENEMY_SINK_SECONDS-.05,x:center.x,y:center.y}};
 assert.equal(tickEnemyIceWater(g,e,.1),false);assert.equal(e.hp,80);assert.equal(e.iceEnemyWater,undefined);assert.equal(e.swimming,false);
});

