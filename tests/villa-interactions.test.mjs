import test from 'node:test';
import assert from 'node:assert/strict';
import {interactHouseLiving,tickHouseLiving} from '../src/house-living.mjs';
import {teaReady,hasKettle} from '../src/house-appliance-state.mjs';
import {houseFurnitureModel,rugPatterns} from '../src/house-furniture-model.mjs';
import {activeHouseSeat,houseSeatPose,houseSeatPrompt} from '../src/house-chair-seating.mjs';
import {damageStructureVehicle,damageStructureProjectile,damageSupplyChestMelee} from '../src/structure-destruction.mjs';
import {openHouseChest} from '../src/house-vehicles.mjs';
import {worldChestFor} from '../src/world-chest.mjs';
import {interactWildLandsSite} from '../src/wild-lands-content.mjs';
import {wardPressure,wardBlocks,updateFinalExploration,homesteadWard} from '../src/final-expedition.mjs';
import {visibleRoofGeometry} from '../src/house-roof.mjs';
import {roofDamage} from '../src/house-roof-damage.mjs';

function fixture(kind){
 const p={x:120,y:145,hp:100,inventory:[]},f={kind,x:100,y:100,w:40,h:32};
 const drops=[];
 const g={players:[p],house:{walls:[],doors:[],furniture:[f]},time:1,message(){},
  dropLoot(x,y,type,qty){drops.push([type,qty]);},openInventory(p,storage){p.ui={storage};}};
 return {g,p,f,drops};
}

test('tea requires a continuous minute and stays available until there is room',()=>{
 const {g,p,f}=fixture('stove');
 interactHouseLiving(g,p);tickHouseLiving(g,59);
 interactHouseLiving(g,p);interactHouseLiving(g,p);tickHouseLiving(g,59);
 assert.ok(!teaReady(f));tickHouseLiving(g,1);assert.ok(teaReady(f));
 p.inventory=Array.from({length:32},()=>({type:'sword',qty:1}));
 interactHouseLiving(g,p);assert.ok(teaReady(f));p.inventory.pop();
 interactHouseLiving(g,p);assert.equal(p.inventory.at(-1).type,'cup_of_tea');
 assert.ok(!hasKettle(f));interactHouseLiving(g,p);tickHouseLiving(g,61);assert.ok(!teaReady(f));
 assert.ok(hasKettle(JSON.parse(JSON.stringify(f))));
});

test('three couch cushions can be occupied independently',()=>{
 const {g,f}=fixture('sofa');Object.assign(f,{w:28,h:90});
 g.players=[121,145,169,145].map(y=>({x:145,y,hp:100}));
 for(const p of g.players.slice(0,3))assert.ok(interactHouseLiving(g,p));
 assert.equal(new Set(g.players.slice(0,3).map(p=>houseSeatPose(p,activeHouseSeat(g,p),48).y)).size,3);
 assert.equal(houseSeatPrompt(g,g.players[3],f),'SEAT OCCUPIED');
});

test('a mailbox only drops a letter if it was not taken',()=>{
 for(const take of [false,true]){
  const {g,p,f,drops}=fixture('mailbox');
  openHouseChest(g,p);assert.equal(p.ui.chestTitle,'Mailbox');
  if(take)worldChestFor(g,p.ui.worldChest).loot.pop();
  damageStructureProjectile(g,{x:120,y:110,structureCharge:1,damage:200,vx:0,vy:1});
  assert.deepEqual(drops,take?[]:[['santa_letter',1]]);assert.equal(p.ui,null);
 }
});

test('Wild Lands chest UI, vehicle impacts and melee share one remaining loot list',()=>{
 for(const take of [true,false]){
  const {g,p,drops}=fixture('plant');
  g.trainTest={design:{wildLands:true}};Object.assign(p,{x:8580,y:7456,faceY:1});
  assert.ok(interactWildLandsSite(g,p));assert.equal(p.ui.panel,'chest');assert.equal(drops.length,0);
  if(take)worldChestFor(g,p.ui.worldChest).loot.pop();
  assert.ok(damageStructureVehicle(g,{...p,faceX:0},100,40));
  assert.ok(!damageSupplyChestMelee(g,p,100,40));
  assert.deepEqual(drops,take?[['potion',2]]:[['potion',2],['maple_pin',1]]);assert.ok(!interactWildLandsSite(g,p));
 }
 const {g,p,drops}=fixture('plant');g.supplyChests=[{x:p.x,y:p.y,potions:3}];
 assert.ok(damageSupplyChestMelee(g,p,50,40));
 assert.deepEqual(drops,[['empty_jar',1],['potion',3]]);
});

test('roof gaps spread locally, restore from walls and leave the attached wing supported',()=>{
 const {g}=fixture('plant');
 const a={x:0,y:0,w:240,h:240},b={x:120,y:240,w:240,h:200};
 g.players=[];g.house.floors=[a,b];g.house.walls=[0,224,420].map(y=>({kind:'wall',x:y===420?120:0,y,w:240,h:16}));
 const roofs=visibleRoofGeometry(g);assert.equal(roofs.length,2);
 const hit=x=>damageStructureProjectile(g,{x,y:8,damage:210,structureCharge:1,vx:1,vy:0});
 hit(20);const first=roofDamage(g.house,a).holes.length;hit(60);
 const next=roofDamage(g.house,a);assert.ok(first>0&&next.holes.length>first);
 assert.equal(roofDamage(g.house,b).holes.length,0);
 const restored=structuredClone(g.house);
 assert.deepEqual(roofDamage(restored,restored.floors[0]).lost,next.lost);
});

test('the closed mist gives one stride, springs back and releases after opening',()=>{
 const t={design:{},finalGame:{last:{},cells:{}}},y=7000;
 const x=homesteadWard.left-25+wardPressure(homesteadWard.left-25,y).x;
 const p={id:1,hp:100,x:x-15,y,device:'keyboard'};
 assert.ok(!wardBlocks(t,p.x,y,8));assert.ok(wardBlocks(t,x-17,y,8));
 for(let i=0;i<20;i++)updateFinalExploration({trainTest:t,players:[p]},.03);
 assert.ok(Math.abs(p.x-x)<.1);t.finalGame.opened=true;assert.ok(!wardBlocks(t,x-100,y,8));
});

test('each rug mirrors its motifs and fringe across both axes on odd and even floors',()=>{
 for(const [w,h] of [[56,112],[101,73],[128,160]]){
  const designs=new Set();
  for(const index of rugPatterns.keys()){
   const raster=Array.from({length:h},()=>Array(w).fill(''));
   for(const [x,y,dx,dy,color] of houseFurnitureModel('rug',w,h,false,index)[1])
    for(let j=y+h/2;j<y+h/2+dy;j++)raster[j].fill(color,x+w/2,x+w/2+dx);
   for(const row of raster)assert.deepEqual(row,[...row].reverse());
   assert.deepEqual(raster,[...raster].reverse());designs.add(JSON.stringify(raster));
  }
  assert.equal(designs.size,rugPatterns.length);
 }
});
