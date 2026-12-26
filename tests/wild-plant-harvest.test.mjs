import test from 'node:test';import assert from 'node:assert/strict';
import {slashWildPlant,pickWildMushroom,nearestWildMushroom,applyWildPlantProgress,mushroomYield,drawWildPlantScars} from '../src/wild-plant-harvest.mjs';
import {ITEMS} from '../src/items.mjs';
import {footprintHit} from '../src/world.mjs';
import {propLightGeometry} from '../src/world-lighting.mjs';
import {Game} from '../src/core.mjs';
import {saveSession,restoreSession} from '../src/session.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {FELIX_ARCADE_ROOM} from '../src/felix-arcade-layout.mjs';
test('actual cactus and bush planted records cut in place, native progress restores and collision clears only on break',()=>{
 for(const kind of ['cactus','bush']){const o={id:kind,kind,x:100,y:90,rootY:100,size:52,procedural:true};const p={id:1,x:100,y:120,hp:100,faceX:0,faceY:-1};const t={design:{wildLands:true},nativeCollision:new Map([['0:0',[o]]])},g={phase:'play',trainTest:t,persist(){}};
 const before=footprintHit(o,null,100,100,8);assert(slashWildPlant(g,p,12,45));assert(!o.depleted);assert.equal(t.nativePlantCuts[kind],12);const pixels=[];drawWildPlantScars({fillRect(...a){pixels.push(a)}},o);assert(pixels.length>0);assert.equal(footprintHit(o,null,100,100,8),before);
 while(!o.depleted)assert(slashWildPlant(g,p,12,45));assert.equal(footprintHit(o,null,100,100,8),false);assert(!slashWildPlant(g,p,12,45));
 const restored=applyWildPlantProgress(t,{id:kind,kind,x:100,y:90,rootY:100,size:52});assert(restored.depleted);}
});
test('seeded mushroom prop varieties produce safe matching material quantities, nearest and atomic no duplicate',()=>{
 const a={id:'a',kind:'forest_understory',forestAsset:'forest_fly_agaric_pair',x:100,y:100,rootY:100},b={id:'b',kind:'forest_understory',forestAsset:'forest_porcini_trio',x:125,y:100,rootY:100},c={id:'c',kind:'cave_mushroom',x:200,y:100,rootY:100};
 const p={hp:100,x:102,y:100,inventory:Array(32).fill(null)},t={design:{wildLands:true},nativeCollision:new Map([['0:0',[a,b,c]]])},g={phase:'play',trainTest:t,persist(){}};
 assert.equal(nearestWildMushroom(g,p),a);assert(pickWildMushroom(g,p));assert(a.depleted);assert.deepEqual(p.inventory.find(i=>i?.type==='red_mushroom'),{type:'red_mushroom',qty:2});assert.equal(nearestWildMushroom(g,p),b);assert(pickWildMushroom(g,p));assert.equal(p.inventory.find(i=>i?.type==='foraged_mushroom').qty,3);assert.equal(nearestWildMushroom(g,p),null);
 p.x=200;p.inventory=Array.from({length:32},()=>({type:'sword',qty:1}));assert(pickWildMushroom(g,p));assert(!c.depleted);p.inventory[0]=null;assert(pickWildMushroom(g,p));assert(c.depleted);assert.equal(p.inventory[0].type,'cave_fungus');
 assert.equal(mushroomYield({kind:'squashling'}),null);assert.equal(mushroomYield({kind:'mushroom_monster'}),null);for(const id of ['red_mushroom','foraged_mushroom','cave_fungus'])assert(ITEMS[id].material&&!ITEMS[id].heal);
});
test('cactus upright branch silhouette has five precise volumes; depleted casts none',()=>{
 const p={id:'c',kind:'cactus',x:100,y:100,rootY:112,size:64},q=propLightGeometry(p);assert.equal(q.volumes.length,5);assert.equal(q.volumes[0].maxZ,48);assert(q.volumes.some(v=>v.x<100&&v.minZ>0));assert(q.volumes.some(v=>v.x>100&&v.maxZ===40));p.depleted=true;assert.equal(propLightGeometry(p).volumes.length,0);
});
test('actual native session retains mushroom and slash damage ledgers',()=>{
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard');assert(enterWildLands(g,{persistent:true,homeStart:true}).ok);const t=g.trainTest;t.nativePlantCuts={a:34};t.pickedWildMushrooms={b:true};const b=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));assert.equal(b.trainTest.nativePlantCuts.a,34);assert.equal(b.trainTest.pickedWildMushrooms.b,true);
});
