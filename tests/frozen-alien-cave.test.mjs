import test from 'node:test';import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {stopRailwayStream} from '../src/railway-stream.mjs';
import {trainPrompt,trainInteraction,trainWorldBlocked} from '../src/train-test.mjs';
import {ALIEN_CAVE_ROOM,ALIEN_CAVE_ENTRY,ALIEN_CAVE_RETURN,ALIEN_CAVE_CHEST,ALIEN_CAVE_ALIEN,ALIEN_CAVE_THAW_SECONDS,alienCaveState,alienCaveSurface,alienCavePrompt,interactAlienCave,ownsBabblefish,tickAlienCaveThaw} from '../src/frozen-alien-cave.mjs';
import {expeditionRoom,withExpeditionPlayer} from '../src/expedition-player-layers.mjs';
import {snapshotWildLands,restoreWildLands} from '../src/wild-lands-session.mjs';
import {give,count,equip,ITEMS} from '../src/items.mjs';
import {npcDialogueView} from '../src/npc-quests.mjs';
import {waterAt} from '../src/environment.mjs';
function setup(coop=false){
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Tester'),q=coop?g.addPlayer('pad0','Other'):null;
 g.start();g.persist=()=>{};g.onSound=()=>{};
 enterWildLands(g,{persistent:true});const t=g.trainTest;t.preparing=false;t.streamDisabled=true;stopRailwayStream(t);g.enemies=[];
 Object.assign(p,{...ALIEN_CAVE_ENTRY,room:null,ui:null,hp:100,swimming:false,diveDepth:0,breath:12});
 if(q)Object.assign(q,{x:8640,y:2210,room:null,ui:null,hp:100});
 return {g,p,q,t};
}
function enter(g,p){Object.assign(p,{...ALIEN_CAVE_ENTRY,swimming:true,underWildIce:true,diveDepth:.8,breath:12});assert.match(trainPrompt(g,p),/underwater passage/);assert.ok(trainInteraction(g,p));assert.equal(expeditionRoom(g,p),ALIEN_CAVE_ROOM);}
function dry(p,x,y){Object.assign(p,{x,y,swimming:false,diveDepth:0,ui:null,room:null,jumpHeight:0,underWildIce:false});}
test('surface secret hidden, real submerged prompt and native input enter with same breath, exits same lake',()=>{
 const {g,p,t}=setup();assert.doesNotMatch(trainPrompt(g,p),/hidden underwater passage/);assert.equal(interactAlienCave(g,p),false);
 Object.assign(p,{swimming:true,underWildIce:true,diveDepth:.8});
 g.update(.05,{keyboard:{interact:true}});assert.equal(expeditionRoom(g,p),ALIEN_CAVE_ROOM);assert.equal(p.breath,12);assert.ok(p.swimming);assert.equal(waterAt(g,p.x,p.y),'water');
 const start=p.y;
 for(let i=0;i<40;i++)g.update(.05,{keyboard:{y:-1}});
 assert.ok(p.y<start-90);assert.equal(p.swimming,false);assert.equal(waterAt(g,p.x,p.y),'grass');assert.ok(p.breath>=12);
 assert.equal(trainWorldBlocked(g,8450,1450,7),true);
 Object.assign(p,{...ALIEN_CAVE_RETURN,swimming:true,diveDepth:.8,breath:9});
 assert.match(trainPrompt(g,p),/Swim back/);assert.ok(trainInteraction(g,p));assert.equal(expeditionRoom(g,p),null);assert.equal(p.x,ALIEN_CAVE_ENTRY.x);assert.equal(p.y,ALIEN_CAVE_ENTRY.y);assert.equal(p.breath,9);
});
test('frozen visitor requires actual eligible sustained heat, inactive saber or immersed torch cannot thaw',()=>{
 const {g,p}=setup();enter(g,p);dry(p,ALIEN_CAVE_ALIEN.x,ALIEN_CAVE_ALIEN.y+36);
 const s=alienCaveState(g);assert.match(alienCavePrompt(g,p),/Inspect/);assert.ok(interactAlienCave(g,p));assert.equal(p.ui,null);
 p.equipment.hand1='energy_blade_red';p.energyBladeActive=false;
 for(let i=0;i<80;i++)tickAlienCaveThaw(g,.05);assert.equal(s.thaw,0);
 p.equipment.hand1='torch';p.swimming=true;p.diveDepth=.5;
 for(let i=0;i<80;i++)tickAlienCaveThaw(g,.05);assert.equal(s.thaw,0);
 p.swimming=false;p.diveDepth=0;p.equipment.hand1='energy_blade_red';p.energyBladeActive=true;
 for(let i=0;i<40;i++)tickAlienCaveThaw(g,.05);assert.ok(s.thaw>1.8&&s.thaw<ALIEN_CAVE_THAW_SECONDS);
 for(let i=0;i<40;i++)tickAlienCaveThaw(g,.05);assert.ok(s.thawed);assert.match(alienCavePrompt(g,p),/Talk/);
 const save=JSON.parse(JSON.stringify(snapshotWildLands(g.trainTest))),restored=restoreWildLands(save);assert.equal(restored.alienCave.thawed,true);
});
test('chest capacity atomic, actual torch grant; character reward and replacement only when missing',()=>{
 const {g,p}=setup();enter(g,p);dry(p,ALIEN_CAVE_CHEST.x,ALIEN_CAVE_CHEST.y+30);
 p.inventory=Array(32).fill(null).map(()=>({type:'stone',qty:999}));assert.ok(interactAlienCave(g,p));assert.equal(p.npcQuests?.alienCaveChest,undefined);
 p.inventory=[];assert.ok(interactAlienCave(g,p));assert.equal(count(p,'torch'),1);assert.equal(count(p,'potion'),2);assert.equal(p.npcQuests.alienCaveChest,true);assert.equal(interactAlienCave(g,p),false);
 dry(p,ALIEN_CAVE_ALIEN.x,ALIEN_CAVE_ALIEN.y+36);p.equipment.hand1='torch';for(let i=0;i<80;i++)tickAlienCaveThaw(g,.05);
 assert.ok(interactAlienCave(g,p));assert.match(npcDialogueView(g,p).text,/Babblefish/);
 p.inventory=Array(32).fill(null).map(()=>({type:'stone',qty:999}));g.inventoryAction(p,'alien:fish');assert.equal(p.npcQuests.babblefishReward,undefined);assert.match(p.ui.notice,/full/);
 p.inventory=[];g.inventoryAction(p,'alien:fish');assert.equal(count(p,'babblefish'),1);assert.ok(p.npcQuests.babblefishReward);g.inventoryAction(p,'alien:fish');assert.equal(count(p,'babblefish'),1);
 g.inventoryAction(p,'close');p.chests=[[{type:'babblefish',qty:1}]];p.inventory=[];assert.ok(ownsBabblefish(p));assert.ok(interactAlienCave(g,p));assert.equal(npcDialogueView(g,p).choices.length,1);
 g.inventoryAction(p,'close');p.chests=[];assert.ok(interactAlienCave(g,p));assert.match(npcDialogueView(g,p).text,/lost/i);g.inventoryAction(p,'alien:fish');assert.equal(count(p,'babblefish'),1);
});
test('co-op individual entry and independent reward',()=>{
 const {g,p,q}=setup(true),before={x:q.x,y:q.y};enter(g,p);assert.equal(expeditionRoom(g,q),null);assert.deepEqual({x:q.x,y:q.y},before);
 // Other visitor must enter their own partition, no party teleport.
 withExpeditionPlayer(g,q,()=>enter(g,q));assert.equal(expeditionRoom(g,q),ALIEN_CAVE_ROOM);
 dry(p,ALIEN_CAVE_ALIEN.x,ALIEN_CAVE_ALIEN.y+36);p.equipment.hand1='torch';
 dry(q,ALIEN_CAVE_ALIEN.x+35,ALIEN_CAVE_ALIEN.y+24);for(let i=0;i<80;i++)tickAlienCaveThaw(g,.05);
 for(const a of [p,q]){a.inventory=[];assert.ok(interactAlienCave(g,a));g.inventoryAction(a,'alien:fish');assert.equal(count(a,'babblefish'),1);g.inventoryAction(a,'close');}
 assert.notEqual(p.inventory,q.inventory);
 Object.assign(p,{...ALIEN_CAVE_RETURN,swimming:true,diveDepth:.8});assert.ok(interactAlienCave(g,p));assert.equal(expeditionRoom(g,q),ALIEN_CAVE_ROOM);
});
test('replacement purges only own previously dropped fish, after capacity check',async()=>{
 const {dropInventoryItem}=await import('../src/inventory-world.mjs');
 const {g,p,q}=setup(true);enter(g,p);dry(p,ALIEN_CAVE_ALIEN.x,ALIEN_CAVE_ALIEN.y+36);
 alienCaveState(g).thawed=true;p.npcQuests={babblefishReward:true};p.inventory=[];
 const own=dropInventoryItem(g,p,'babblefish',1),other=dropInventoryItem(g,q,'babblefish',1);
 assert.ok(own&&other);assert.equal(own.babblefishOwner,String(p.profileId??p.id));assert.equal(other.babblefishOwner,String(q.profileId??q.id));
 assert.ok(interactAlienCave(g,p));p.inventory=Array(32).fill(null).map(()=>({type:'stone',qty:999}));g.inventoryAction(p,'alien:fish');assert.ok(g.loot.includes(own));
 p.inventory=[];g.inventoryAction(p,'alien:fish');assert.equal(count(p,'babblefish'),1);assert.ok(!g.loot.includes(own));assert.ok(g.loot.includes(other));
});
test('original shore crystal props mark the actual secret entry without blocking the approach',async()=>{
 const {nativeWildProps,nativeWildBlocked,nativeWildTile}=await import('../src/wild-native-biomes.mjs');
 const {frostmereFrozenLakeDepthAt}=await import('../src/frostmere-lake-layout.mjs');
 const {t}=setup();const props=nativeWildProps(t,{left:8600,top:1900,right:9000,bottom:2160});
 const ids=['winter:22:12','winter:24:11'],expected=[[8704,2044],[8848,1988]];
 for(let i=0;i<ids.length;i++){
  const matches=props.filter(o=>o.kind==='ice_spire'&&o.id.endsWith(':'+ids[i]));assert.equal(matches.length,1);const p=matches[0];
  assert.deepEqual([p.x,p.rootY],expected[i]);assert.equal(nativeWildTile(t,p.x,p.rootY),'snow');assert.ok(frostmereFrozenLakeDepthAt(p.x,p.rootY)<-31);assert.ok(nativeWildBlocked(t,p.x,p.rootY,8));
 }
 assert.ok(expected[0][0]<ALIEN_CAVE_ENTRY.x&&expected[1][0]>ALIEN_CAVE_ENTRY.x);
 for(let y=1990;y<=ALIEN_CAVE_ENTRY.y;y+=10)assert.equal(nativeWildBlocked(t,ALIEN_CAVE_ENTRY.x,y,9),false,`clear approach at ${y}`);
});
