import test from 'node:test';
import assert from 'node:assert/strict';
import {castFishing,tickFishing,fishingCatch,fishingTarget,fishingBobbing} from '../src/water-fishing.mjs';
import {ITEMS,give,equip} from '../src/items.mjs';

const game={random:()=>.5,terrain:Array(2500).fill('shallow')};
const player=()=>({x:300,y:300,faceX:1,faceY:0,hp:100,inventory:[],equipment:{hand1:'whale_fishing_pole'}});
test('casting requires a hand pole and a wet target',()=>{
 const p=player();assert.ok(fishingTarget(game,p));
 p.equipment.hand1=null;give(p.inventory,'whale_fishing_pole');assert.equal(castFishing(game,p),false);
 p.equipment.hand2='whale_fishing_pole';
 assert.equal(castFishing({...game,terrain:Array(2500).fill('grass')},p),false);
 assert.equal(castFishing(game,p),true);
});
test('bite lasts one second and accepts one press, with early, late and movement cancellation',()=>{
 const p=player();castFishing(game,p);
 p.waterFishing.age=p.waterFishing.bobAt-.01;assert.equal(fishingBobbing(p.waterFishing),false);
 tickFishing(game,p,{jump:true},{},0);assert.equal(p.inventory.length,0);
 castFishing(game,p);p.waterFishing.age=p.waterFishing.bobAt+.9;
 tickFishing(game,p,{jump:true},{},.05);assert.equal(p.inventory[0].type,'amber_perch');
 assert.equal(tickFishing(game,p,{jump:true},{jump:true},.1),false);
 castFishing(game,p);p.waterFishing.age=p.waterFishing.bobAt+1.1;
 tickFishing(game,p,{}, {},0);assert.equal(p.waterFishing,undefined);
 castFishing(game,p);tickFishing(game,p,{x:1},{},.1);assert.equal(p.waterFishing,undefined);
});
test('three fish and rare boot are distinct inventory items and boot equips',()=>{
 assert.deepEqual([.01,.1,.5,.9].map(v=>fishingCatch(()=>v)),['castaway_boot','silverfin','amber_perch','blue_darter']);
 const p=player();give(p.inventory,'castaway_boot');assert.equal(equip(p,0),true);
 assert.equal(p.equipment.feet,'castaway_boot');assert.ok(ITEMS.castaway_boot.singleBoot);
});
test('the single boot restores ordinary ground speed in shallow water only',async()=>{
 const {Game}=await import('../src/core.mjs');
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard');
 g.terrain=Array(2500).fill('shallow');g.scenery=[];p.x=300;p.y=300;
 g.moveActor(p,10,0);assert.equal(p.x,305.5);
 p.x=300;p.equipment.feet='castaway_boot';g.moveActor(p,10,0);assert.equal(p.x,310);
 g.terrain.fill('water');p.x=300;g.moveActor(p,10,0);assert.ok(Math.abs(p.x-305.8)<1e-8);
});
