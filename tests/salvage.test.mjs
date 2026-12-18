import test from 'node:test';import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {ITEMS,give,sellStack,sellValue} from '../src/items.mjs';
import {salvageYield,tickSalvage,salvageProgress} from '../src/salvage.mjs';
import {cleanInput} from '../src/rooms.mjs';
import {category} from '../src/field-systems.mjs';
import {playerAction,playerPose,defaultPlayerMotion,upgradePlayerMotion} from '../src/player-motion.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {trainCars,trainRiderWorld} from '../src/train-track.mjs';
import {visitQuidditchPitch,leaveQuidditchPitch} from '../src/quidditch-scene.mjs';
const setup=(type='sword')=>{const g=new Game(()=>.5),p=g.addPlayer('keyboard');g.start();g.openingBoard=false;g.loot=[];p.inventory=[{type,qty:1}];p.x=600;p.y=600;g.openInventory(p);return {g,p};};
const hold=(g,p,n=26)=>{for(let i=0;i<n;i++)tickSalvage(g,p,true,.05);};
test('salvage yields common dust, magic essence, and separate legendary essence',()=>{
 assert.deepEqual(salvageYield('sword'),[{type:'relic_dust',qty:1}]);
 assert.ok(salvageYield('wand').some(d=>d.type==='magic_essence'));
 assert.ok(salvageYield('moon_blade').some(d=>d.type==='magic_essence'));
 const legendary=Object.keys(ITEMS).find(id=>ITEMS[id].slot&&ITEMS[id].rarity==='legendary');
 assert.deepEqual(salvageYield(legendary),[{type:'relic_dust',qty:8},{type:'legendary_essence',qty:1}]);
 for(const id of ['relic_dust','magic_essence','legendary_essence','arrow','potion','starheart','friendship_wand'])assert.deepEqual(salvageYield(id),[]);
});
test('only returned, unlocked brooms salvage for unique materials',()=>{
 for(const type of ['flying_broom','nimbus_2000','firebolt']){
  const {g,p}=setup(type);
  p.field.favorites=[type];hold(g,p);assert.equal(p.inventory[0].type,type);
  tickSalvage(g,p,false,.05);p.field.favorites=[];hold(g,p);
  assert.ok(!p.inventory.some(Boolean));
  assert.deepEqual(g.loot.map(l=>[l.type,l.qty]),[['relic_dust',4],['magic_essence',2]]);
 }
 assert.deepEqual(salvageYield('mounted_broom'),[]);
});
test('release cancels progress and completed hold cannot salvage the next item',()=>{
 const {g,p}=setup();p.inventory.push({type:'sword',qty:1});hold(g,p,10);assert.ok(salvageProgress(p)>.3);tickSalvage(g,p,false,.05);assert.equal(salvageProgress(p),0);assert.equal(g.loot.length,0);
 hold(g,p);assert.equal(p.inventory[0],null);assert.equal(g.loot.length,1);p.ui.index=1;hold(g,p,50);assert.equal(p.inventory[1].type,'sword');
 tickSalvage(g,p,false,.05);hold(g,p);assert.equal(g.loot.length,2);
});
test('selection changes, other actions and locked gear cannot accidentally salvage',()=>{
 const {g,p}=setup();p.inventory.push({type:'wand',qty:1});hold(g,p,20);p.ui.index=1;hold(g,p);assert.equal(g.loot.length,0);
 tickSalvage(g,p,false,.05);hold(g,p,20);g.inventoryAction(p,'prev');hold(g,p);assert.equal(g.loot.length,0);
 tickSalvage(g,p,false,.05);p.field.favorites=['sword'];p.ui.index=0;hold(g,p);assert.equal(g.loot.length,0);
});
test('socketed trinkets drop intact and materials require manual pickup',()=>{
 const {g,p}=setup('moon_blade');p.inventory[0].sockets=['starheart'];hold(g,p);
 assert.deepEqual(g.loot.map(l=>l.type),['relic_dust','magic_essence','starheart']);assert.ok(g.loot.every(l=>l.manualPickup&&l.salvageBorn===g.time));
 for(const loot of [...g.loot])assert.ok(g.collect(p,loot));assert.equal(g.loot.length,0);assert.ok(p.inventory.some(i=>i?.type==='starheart'));
});
test('materials merge to 999, overflow to another stack and sell by quantity',()=>{
 for(const type of ['relic_dust','magic_essence','legendary_essence']){
  const {p}=setup();p.inventory=[];assert.equal(ITEMS[type].stack,999);assert.equal(category(type),'Materials');
  give(p.inventory,type,998);give(p.inventory,type,5);assert.deepEqual(p.inventory.map(i=>i.qty),[999,4]);
  const before=p.coins;sellStack(p,0);assert.equal(p.coins-before,999*sellValue(type));
 }
});
test('dead, stunned, equipped and private-room selections are protected',()=>{
 for(const state of [{hp:0},{stun:1},{room:'storage'},{ui:{panel:'gear',index:8}},{ui:{panel:'pack',index:0,socket:{}}}]){
  const {g,p}=setup();Object.assign(p,state);hold(g,p);assert.equal(g.loot.length,0);assert.equal(p.inventory[0].type,'sword');
 }
});
test('network-safe input and adventure update drive a complete hold',()=>{
 assert.equal(cleanInput({salvage:true}).salvage,true);const {g,p}=setup();
 for(let i=0;i<28;i++)g.tickAdventure(.05,{keyboard:{salvage:true}});
 assert.equal(g.loot.length,1);assert.ok(!p.inventory[0]);
});
test('salvage animates the hands, completes with a short release and upgrades older rigs',()=>{
 const {g,p}=setup();const m=defaultPlayerMotion(),before=playerPose(p,0,m);hold(g,p,12);assert.equal(playerAction(p),'salvage');assert.notDeepEqual(playerPose(p,0,m).handR,before.handR);
 tickSalvage(g,p,false,.05);assert.notEqual(playerAction(p),'salvage');hold(g,p);assert.equal(playerAction(p),'salvage');assert.equal(p.salvageFinish,.3);
 for(let i=0;i<8;i++)g.tickAdventure(.05,{keyboard:{}});assert.notEqual(playerAction(p),'salvage');
 delete m.clips.salvage;assert.ok(upgradePlayerMotion(m).clips.salvage);
});
test('lobby salvage returns materials and sockets directly, and full backpacks fail atomically',()=>{
 const {g,p}=setup('moon_blade');g.phase='lobby';p.inventory[0].sockets=['azure_bead'];hold(g,p);
 assert.equal(g.loot.length,0);assert.ok(p.inventory.some(i=>i?.type==='relic_dust'));assert.ok(p.inventory.some(i=>i?.type==='magic_essence'));assert.ok(p.inventory.some(i=>i?.type==='azure_bead'));
 const second=setup('moon_blade');second.g.phase='lobby';second.p.inventory=Array.from({length:32},()=>({type:'sword',qty:1}));second.p.inventory[0]={type:'moon_blade',qty:1,sockets:['starheart']};const before=structuredClone(second.p.inventory);
 hold(second.g,second.p);assert.deepEqual(second.p.inventory,before);assert.equal(second.g.loot.length,0);assert.match(second.p.ui.notice,/space|full/i);
});

function wildsSalvage(){
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard');
 assert.ok(enterWildLands(g,{persistent:true,homeStart:true}).ok);
 g.trainTest.preparing=false;g.persist=()=>{};
 return {g,p};
}
const updateSalvage=(g,input,frames)=>{for(let i=0;i<frames;i++)g.update(.05,input);};

test('Wild Lands inventory advances holds, cancels selection changes, and finishes with manual loot',()=>{
 const {g,p}=wildsSalvage();p.inventory=[{type:'sword',qty:1},{type:'wand',qty:1}];g.openInventory(p);
 const held={keyboard:{salvage:true}};
 updateSalvage(g,held,10);assert.ok(salvageProgress(p)>.35);
 g.update(.05,{keyboard:{salvage:true,next:true}});
 updateSalvage(g,held,27);
 assert.deepEqual(p.inventory.map(item=>item.type),['sword','wand']);
 assert.equal(g.loot.length,0);
 g.update(.05,{});updateSalvage(g,held,25);
 assert.ok(!p.inventory[1]);
 assert.ok(g.loot.some(l=>l.type==='magic_essence'&&l.manualPickup));
 assert.equal(playerAction(p),'salvage');
 updateSalvage(g,{},7);assert.notEqual(playerAction(p),'salvage');
});

test('a rider can collect salvage and socketed items on a moving train',()=>{
 const {g,p}=wildsSalvage(),t=g.trainTest;
 p.trainRide={car:2,x:0,y:34};p.inventory=[{type:'moon_blade',qty:1,sockets:['starheart']}];
 Object.assign(p,trainRiderWorld(trainCars(t),p.trainRide));
 Object.assign(t,{engine:true,throttle:.4,speed:70});g.openInventory(p);
 const start=t.distance;
 p.ui.salvagePointer=true;updateSalvage(g,{},25);
 assert.ok(t.distance>start+20);
 assert.ok(!p.inventory[0]);
 const loot=g.loot.slice();assert.deepEqual(loot.map(l=>l.type),['relic_dust','magic_essence','starheart']);
 assert.ok(loot.every(l=>l.manualPickup&&l.railwaySurface?.car===2));
 const position=loot[0].x;updateSalvage(g,{},10);assert.ok(Math.abs(loot[0].x-position)>2);
 assert.ok(loot.every(item=>g.collect(p,item)));
 assert.ok(p.inventory.some(item=>item?.type==='starheart'));
});

test('salvage works from the pitch inventory and keeps the yard’s loot separate',()=>{
 const {g,p}=wildsSalvage(),t=g.trainTest;
 t.design.activeRoom='diagon';
 const alleyLoot=g.loot;assert.ok(visitQuidditchPitch(g,p,{x:8240,y:4820}));
 p.inventory=[{type:'sword',qty:1}];g.openInventory(p);
 updateSalvage(g,{keyboard:{salvage:true}},25);
 assert.ok(!p.inventory[0]);
 assert.ok(g.loot.some(l=>l.type==='relic_dust'));
 assert.equal(alleyLoot.length,0);
 assert.ok(leaveQuidditchPitch(g));
 assert.equal(g.loot,alleyLoot);
 assert.ok(t.pitchGroundLoot.some(l=>l.type==='relic_dust'&&l.manualPickup));
});
