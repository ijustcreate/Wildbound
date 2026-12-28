import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {enableExpeditionLayers,withExpeditionPlayer,focusExpeditionLayer} from '../src/expedition-player-layers.mjs';
import {scavengerEligible,tickLootScavengers,tickInactiveLootScavengers,lootScavengerPresentation} from '../src/loot-scavengers.mjs';
import {tickRoomLootScavengers} from '../src/room-loot-scavengers.mjs';
import {dropRoomLoot} from '../src/room-loot-data.mjs';
import {saveSession,restoreSession} from '../src/session.mjs';
const bagTypes=['armor_bag','relic_bag'];
function native(voidRealm=false){
 const g=new Game(()=>.5);g.addPlayer('keyboard','DAD');g.start();g.openingBoard=false;g.persist=g.onSound=()=>{};assert(enterWildLands(g,{persistent:true}).ok);g.trainTest.preparing=false;g.openingBoard=false;
 const p=g.players[0];Object.assign(p,{x:14106,y:4721,name:'DAD',inventory:[]});g.loot=[];g.enemies=[];g.update(.02,{keyboard:{}});g.random=()=>0;
 enableExpeditionLayers(g);p.twilightReality=voidRealm;focusExpeditionLayer(g);g.loot=[];
 return {g,p};
}
function step(g,seconds){const end=g.time+seconds;while(g.time<end-.00001){const dt=Math.min(.05,end-g.time);g.time+=dt;g.tickWorldLoot(dt);}}
function nativeEnemyBags(g,p){
 for(let i=0;i<2;i++)g.enemyLoot({kind:'skeleton',x:p.x+30,y:p.y+20,hp:0,maxHp:20});
 return g.loot.filter(l=>bagTypes.includes(l.type));
}
function dropPack(g,p,items){p.inventory=structuredClone(items);p.ui={panel:'pack',index:0};for(let i=0;i<items.length;i++){p.ui.index=i;g.inventoryAction(p,'drop');}p.ui=null;return g.loot.filter(l=>l.playerDropped);}
test('real East Forest enemy-generated bags are eligible in ordinary and Twilight; old Recovered bag remains eligible',()=>{
 for(const voidRealm of [false,true]){
  const {g,p}=native(voidRealm),bags=nativeEnemyBags(g,p);assert.deepEqual(bags.map(l=>l.type),bagTypes);
  assert(bags.every(l=>l.source==='Enemy bag'&&l.qty===1&&l.contents.length===0&&scavengerEligible(l)));
  bags[0].source='Recovered bag';assert(scavengerEligible(bags[0]));g.loot=bags.slice();g.tickWorldLoot(0);
  step(g,voidRealm?9.9:59.9);assert(bags.every(l=>!l.scavenger&&g.loot.includes(l)));
  step(g,.4);assert(bags.some(l=>l.scavenger));step(g,voidRealm?32:12);
  assert.equal(g.loot.length,0,JSON.stringify(bags.map(l=>({type:l.type,phase:l.scavenger?.phase,realm:l.scavenger?.realm}))));
 }
});
test('exact manual filled reliquary and armor bag drops are collectible until fade, preserving fields; fresh redrop gets a fresh timer',()=>{
 const {g,p}=native(false),items=[{type:'armor_bag',qty:1,contents:[{type:'leather_hood',qty:1}]},{type:'relic_bag',qty:1,contents:[{type:'moon_reliquary',qty:1},{type:'jade_scarab',qty:1}]}];
 const bags=dropPack(g,p,items);assert.deepEqual(bags.map(l=>l.type),bagTypes);assert(bags.every(scavengerEligible));assert.deepEqual(bags[1].contents,items[1].contents);
 g.tickWorldLoot(0);step(g,69.5);const bag=bags.find(l=>l.scavenger?.phase==='carry');assert(bag);assert(lootScavengerPresentation(g,bag).alpha>0);
 Object.assign(p,bag.scavenger.origin);assert(g.collect(p,bag));assert(!g.collect(p,bag));assert.deepEqual(p.inventory.find(i=>i?.type===bag.type).contents,items.find(i=>i.type===bag.type).contents);
 p.ui={panel:'pack',index:p.inventory.findIndex(i=>i?.type===bag.type)};g.inventoryAction(p,'drop');p.ui=null;const fresh=g.loot.find(l=>l.type===bag.type);assert(fresh&&!fresh.scavenger&&fresh.id!==bag.id);
 g.tickWorldLoot(0);step(g,59.9);assert(g.loot.includes(fresh)&&!fresh.scavenger);step(g,12);assert(!g.loot.includes(fresh));
});
test('deliberate filled bag preserves only protected quest content after final fade, not ordinary contents or bag; saved cycle no duplicate',()=>{
 const {g,p}=native(false),items=[{type:'armor_bag',qty:1,starterStock:true,contents:[{type:'keeper_crown',qty:1,roll:{armor:4}},{type:'leather_hood',qty:1}]}];
 const [bag]=dropPack(g,p,items);assert(scavengerEligible(bag));g.tickWorldLoot(0);step(g,64);
 const saved=JSON.parse(JSON.stringify(g.loot));g.loot=saved;step(g,9);
 assert(!g.loot.some(i=>i.type==='armor_bag'||i.type==='leather_hood'));
 const kept=g.loot.filter(i=>i.type==='keeper_crown');assert.equal(kept.length,1);assert(kept[0].protected);assert.deepEqual(kept[0].roll,{armor:4});assert(!scavengerEligible(kept[0]));
 step(g,80);assert.equal(g.loot.filter(i=>i.type==='keeper_crown').length,1);
});
test('closed and occupied room bags preserve one-for-one protected contents and do not touch storage inventory',()=>{
 const player={id:1,name:'DAD',hp:100,room:'store',roomX:150,roomY:150,x:999,y:999,twilightReality:false},contents=[{type:'keeper_crown',qty:1}],g={phase:'play',time:0,players:[player],portals:[{id:'store',owner:1}],storageRoomLoot:{'expedition:1':[]},nextId:20,persist(){},onSound(){}};
 const list=g.storageRoomLoot['expedition:1'],bag=dropRoomLoot(g,player,'armor_bag',1,{contents});assert(scavengerEligible(bag));tickRoomLootScavengers(g,0,0);
 for(let i=0;i<740;i++){g.time+=.1;tickRoomLootScavengers(g,.1,g.time);}
 assert.equal(list.length,1);assert.equal(list[0].type,'keeper_crown');assert(list[0].protected);assert.notEqual(list[0].id,bag.id);
 player.room=null;const second={id:35,type:'relic_bag',qty:1,x:150,y:150,source:'DAD dropped',playerDropped:true,contents:[],scavengerRealm:'ordinary'};list.push(second);g.portals=[];
 for(let i=0;i<740;i++){g.time+=.1;tickRoomLootScavengers(g,.1,g.time);}
 assert.deepEqual(list.map(i=>i.type),['keeper_crown']);
});
test('actual session roundtrip retains revived legacy bag cleanup and inactive realm removes ordinary bags only',()=>{
 const {g,p}=native(true);const bags=nativeEnemyBags(g,p);g.loot=bags.slice();bags[0].source='Recovered bag';g.tickWorldLoot(0);step(g,10.6);
 const snapshot=JSON.parse(JSON.stringify(saveSession(g))),loaded=restoreSession(snapshot);assert(loaded);loaded.trainTest.preparing=false;loaded.persist=loaded.onSound=()=>{};const hero=loaded.players[0];focusExpeditionLayer(loaded);
 const restored=loaded.loot.filter(l=>bagTypes.includes(l.type));assert.equal(restored.length,2);assert(restored.every(scavengerEligible));
 hero.x+=1200;hero.y+=1200;step(loaded,35);assert(!loaded.loot.some(l=>bagTypes.includes(l.type)));
 const old={id:400,type:'armor_bag',qty:1,x:100,y:100,contents:[],source:'Recovered bag',scavengeSince:0},protectedItem={...old,id:401,recoveryId:'owner-recovery'};
 loaded.trainTest.expeditionRoomActors.surface={loot:[old,protectedItem]};loaded.time+=80;tickInactiveLootScavengers(loaded);assert.deepEqual(loaded.trainTest.expeditionRoomActors.surface.loot,[protectedItem]);
});
test('true recovery, protected container, noncanonical and nonempty enemy bag remain excluded',()=>{
 const base={id:1,type:'armor_bag',qty:1,x:100,y:100,source:'Recovered bag',contents:[]};
 for(const flags of [{recoveryId:'id'},{dropOwner:1},{protected:true},{contents:[{type:'leather_hood',qty:1}]},{source:'Quest reward'},{source:'DAD dropped',playerDropped:true,protected:true}])assert(!scavengerEligible({...base,...flags}));
 assert(scavengerEligible(base));assert(scavengerEligible({...base,source:'DAD dropped',playerDropped:true,starterStock:true}));
});
