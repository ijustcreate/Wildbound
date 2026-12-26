import test from 'node:test';import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';import {enterWildLands} from '../src/wild-lands.mjs';import {tickWildBiomeSpawns,recordWildBiomeDefeat,wildBiomeSafe,tickWildBiomeLeash} from '../src/wild-biome-spawns.mjs';import {woodlandPlantPack,woodlandPlantEdge,woodlandPlantViewClear,initializeWildPlant,upgradeLegacyWildPlants,WILD_PLANT_LAYOUT} from '../src/wild-plant-colonies.mjs';import {wildLandsSurfaceAt} from '../src/wild-lands-world.mjs';import {saveSession,restoreSession} from '../src/session.mjs';import {expeditionCreatureRenderSize} from '../src/expedition-render-size.mjs';
const alive=g=>g.enemies.filter(e=>e.hp>0&&e.wildSpawnKey);
function wake(g,p,x,y){Object.assign(p,{x,y,ui:null});g.trainTest.streamDisabled=true;for(let i=0;i<45;i++){g.trainTest.time+=.36;tickWildBiomeSpawns(g);}}
test('native fringe excludes bare field, closed tree ring and foreground canopy; stable pack offsets',()=>{
 const p={x:500,y:500},tree=(x,y,size=100)=>({kind:'tree',x,y,rootY:y,size}),index=trees=>{const m=new Map;for(const t of trees){const key=Math.floor(t.x/256)+':'+Math.floor(t.rootY/256);if(!m.has(key))m.set(key,[]);m.get(key).push(t);}return {nativeCollision:m}};
 assert.ok(woodlandPlantEdge(index([tree(500,400)]),p));assert.ok(woodlandPlantViewClear(index([tree(500,400)]),p,'giant'));
 assert.equal(woodlandPlantEdge(index([]),p),false);assert.equal(woodlandPlantViewClear(index([tree(500,560,200)]),p,'giant'),false);
 assert.equal(woodlandPlantEdge(index([tree(420,420),tree(580,420),tree(580,580),tree(420,580)]),p),false);
 const pack=woodlandPlantPack('surface:1:2',.7,3);assert.equal(pack.length,4);assert.equal(pack[0].wildPlantRole,'giant');assert.equal(new Set(pack.map(m=>m.key)).size,4);for(const m of pack.slice(1))assert.ok(Math.hypot(m.offset.x,m.offset.y)>75&&Math.hypot(m.offset.x,m.offset.y)<110);
});
test('only unmanaged ambient legacy vine changes, preserving its wound fraction',()=>{
 const old={id:1,kind:'vine',skin:'vine',sprite:'vine',wildSpawnKey:'surface:12:9:0',wildSpawnBiome:'forest',faction:'enemy',hp:30,maxHp:60,x:20,y:30};
 const board={...old,id:2,wildSpawnKey:undefined,boardPlantRole:'giant'},ally={...old,id:3,faction:'ally'},g={enemies:[old,board,ally]};
 upgradeLegacyWildPlants(g);assert.equal(old.kind,'carnivorous_flower');assert.equal(old.wildPlantRole,'giant');assert.equal(old.hp/old.maxHp,.5);assert.equal(old.sprite,undefined);assert.equal(old.wildSpawnLayout,WILD_PLANT_LAYOUT);assert.equal(board.kind,'vine');assert.equal(ally.kind,'vine');
});
test('native woodland colony preserves homes, individual defeats and exact scale after hibernation and reload',()=>{
 const g=new Game(()=>.5),p=g.addPlayer('keyboard','QA');g.start();g.openingBoard=false;g.persist=()=>{};assert.ok(enterWildLands(g,{persistent:true}).ok);g.trainTest.preparing=false;
 wake(g,p,6000,4800);const giant=alive(g).find(e=>e.wildPlantRole==='giant');assert.ok(giant,'native colony spawned');
 const group=giant.group,plants=alive(g).filter(e=>e.group===group&&e.wildPlantRole),sprout=plants.find(e=>e.wildPlantRole==='sprout');assert.ok(plants.length>=3&&plants.length<=4);
 assert.ok(woodlandPlantEdge(g.trainTest,{x:giant.homeX,y:giant.homeY}));assert.ok(plants.every(e=>woodlandPlantViewClear(g.trainTest,{x:e.homeX,y:e.homeY},e.wildPlantRole)));
 assert.ok(expeditionCreatureRenderSize(giant)>2*expeditionCreatureRenderSize(sprout));for(const e of plants){assert.equal(wildLandsSurfaceAt(g.trainTest.design,e.homeX,e.homeY),'grass');assert.ok(!wildBiomeSafe(g.trainTest,e.homeX,e.homeY,e.wildSpawnKey));assert.equal(e.speed,0);}
 giant.hp-=17;const before={homeX:giant.homeX,homeY:giant.homeY,hp:giant.hp};const dead=sprout.wildSpawnKey;recordWildBiomeDefeat(g,sprout);sprout.hp=0;
 wake(g,p,4100,2200);assert.equal(g.trainTest.wildBiomeSpawns[giant.wildSpawnKey].layout,WILD_PLANT_LAYOUT);const loaded=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));loaded.trainTest.preparing=false;
 wake(loaded,loaded.players[0],6000,4800);const liveGiant=alive(loaded).find(e=>e.wildSpawnKey===giant.wildSpawnKey);assert.ok(liveGiant);assert.deepEqual({homeX:liveGiant.homeX,homeY:liveGiant.homeY,hp:liveGiant.hp},before);assert.ok(!alive(loaded).some(e=>e.wildSpawnKey===dead));assert.ok(alive(loaded).length<=24);
});
