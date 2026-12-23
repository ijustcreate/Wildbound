import test from 'node:test';
import assert from 'node:assert/strict';
import {ITEMS,equip,count,stat} from '../src/items.mjs';
import {WARDROBE_COATS,WARDROBE_MOTHBALLS,wardrobeCoatMask,wardrobeFloorLoot,wardrobeLootPrompt,interactWardrobeLoot,nearestWardrobeLoot} from '../src/wardrobe-loot.mjs';
import {WARDROBE_ITEMS,paintWardrobeItem} from '../src/wardrobe-items.mjs';

function fixture(){
 let persisted=0;
 const g={trainTest:{time:3,design:{activeRoom:'wardrobe-room',wildLands:true},wardrobeRoom:{doorsOpen:true}},players:[],
 message(){},onSound(){},persist(){persisted++;}};
 const player=(x,y)=>({x,y,hp:50,maxHp:50,mana:10,maxMana:10,inventory:[],equipment:{},equipmentSockets:{},fate:'',ui:null});
 const p=player(0,0),other=player(0,0);g.players=[p,other];
 return {g,p,other,persisted:()=>persisted};
}
function place(p,item){p.x=item.x;p.y=item.y;p.interactUsed=false;}
test('all four independent jackets are real chest-slot items and use native 24/48 icons',()=>{
 assert.equal(WARDROBE_COATS.length,4);
 assert.equal(new Set(WARDROBE_COATS.map(q=>q.type)).size,4);
 for(const [index,coat] of WARDROBE_COATS.entries()){
  assert.equal(coat.index,index);const item=ITEMS[coat.type];
  assert.ok(item&&item.wardrobeJacket);assert.equal(item.slot,'chest');assert.equal(item.stack,1);
  const actual={fills:0,fillRect(){this.fills++;}};
  assert.equal(paintWardrobeItem(actual,coat.type,48),true);assert.ok(actual.fills>50);
  assert.equal(paintWardrobeItem(actual,coat.type,24),true);
 }
 assert.ok(ITEMS.mothball);assert.equal(ITEMS.mothball.slot,undefined);
});
test('coat loot commits only once and into the interacting player pack; equipped armor works',()=>{
 const {g,p,other,persisted}=fixture(),coat=WARDROBE_COATS[2];place(p,coat);place(other,coat);
 assert.match(wardrobeLootPrompt(g,p),/Cream fur coat/);
 assert.equal(interactWardrobeLoot(g,p,{coatOnly:true}),true);
 assert.equal(count(p,coat.type),1);assert.equal(count(other,coat.type),0);assert.equal(wardrobeCoatMask(g),4);
 assert.equal(persisted(),1);
 // A second player standing at the same exact point cannot claim the item again.
 for(const next of WARDROBE_COATS.filter(c=>c!==coat)){g.trainTest.wardrobeRoom.lootedWardrobeItems[next.id]=true;}
 assert.equal(nearestWardrobeLoot(g,other,{coatOnly:true}),null);
 assert.equal(interactWardrobeLoot(g,other,{coatOnly:true}),false);
 assert.equal(equip(p,0,'chest'),true);assert.equal(p.equipment.chest,coat.type);assert.ok(stat(p,'armor')>=4);
 assert.equal(JSON.parse(JSON.stringify(g.trainTest.wardrobeRoom)).lootedWardrobeItems[coat.id],true);
});
test('closed doors, full pack, different per-player room and ghost cannot lose a coat',()=>{
 const {g,p}=fixture(),coat=WARDROBE_COATS[0];place(p,coat);
 g.trainTest.wardrobeRoom.doorsOpen=false;
 assert.equal(wardrobeLootPrompt(g,p,{coatOnly:true}),'');
 g.trainTest.wardrobeRoom.doorsOpen=true;
 p.inventory=Array.from({length:32},()=>({type:'stone',qty:1}));
 assert.equal(interactWardrobeLoot(g,p,{coatOnly:true}),true);assert.equal(wardrobeCoatMask(g),0);
 p.inventory=[];p.fate='ghost';assert.equal(interactWardrobeLoot(g,p,{coatOnly:true}),true);assert.equal(wardrobeCoatMask(g),0);
 p.fate='';g.trainTest.expeditionRoomActors={};p.wildLandsRoom=null;
 assert.equal(interactWardrobeLoot(g,p,{coatOnly:true}),false);assert.equal(wardrobeCoatMask(g),0);
 p.wildLandsRoom='wardrobe-room';assert.equal(interactWardrobeLoot(g,p,{coatOnly:true}),true);assert.equal(wardrobeCoatMask(g),1);
});
test('three physical mothballs have separate stable IDs, stacking in actor inventory and disappearing after pickup',()=>{
 const {g,p,other,persisted}=fixture();assert.equal(wardrobeFloorLoot(g).length,3);
 assert.equal(new Set(WARDROBE_MOTHBALLS.map(q=>q.id)).size,3);
 for(const item of WARDROBE_MOTHBALLS){place(p,item);assert.match(wardrobeLootPrompt(g,p,{floorOnly:true}),/Mothball/);assert.equal(interactWardrobeLoot(g,p,{floorOnly:true}),true);}
 assert.equal(count(p,'mothball'),3);assert.equal(count(other,'mothball'),0);
 assert.equal(wardrobeFloorLoot(g).length,0);assert.equal(wardrobeCoatMask(g),0);assert.equal(persisted(),3);
});
