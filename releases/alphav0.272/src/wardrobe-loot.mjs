import {ITEMS} from './items.mjs';
import {givePickup} from './inventory-containers.mjs';
import {expeditionRoom} from './expedition-player-layers.mjs';
import {WARDROBE_ROOM} from './wardrobe-room-layout.mjs';
import {WARDROBE_COAT_TYPES} from './wardrobe-items.mjs';

// Stable global-per-wardrobe object IDs; each is claimed once into the exact
// interacting actor's ordinary backpack. No item is removed if that pack is full.
const xOf=x=>7720+x*2,yOf=y=>5160+y*2;
export const WARDROBE_COATS=Object.freeze(WARDROBE_COAT_TYPES.map((type,index)=>Object.freeze({
 id:type,type,index,x:xOf([122,136,152,166][index]),y:yOf(92),qty:1,kind:'coat',
})));
export const WARDROBE_MOTHBALLS=Object.freeze([[120,114],[164,119],[179,141]].map(([x,y],index)=>Object.freeze({
 id:'mothball-'+(index+1),type:'mothball',index,x:xOf(x),y:yOf(y),qty:1,kind:'floor',
})));
const all=Object.freeze([...WARDROBE_COATS,...WARDROBE_MOTHBALLS]);
const empty=Object.freeze({});
const stateOf=g=>g?.trainTest?.wardrobeRoom||null;
const isLooted=(g,id)=>stateOf(g)?.lootedWardrobeItems?.[id]===true;
export const wardrobeLooted=(g,id)=>isLooted(g,id);
// Set bits represent claimed/removed coats, not visible ones.
export function wardrobeCoatMask(g){return WARDROBE_COATS.reduce((mask,item)=>mask|(isLooted(g,item.id)?1<<item.index:0),0);}
export function wardrobeFloorLoot(g){return WARDROBE_MOTHBALLS.filter(item=>!isLooted(g,item.id));}
export function wardrobeRoomLoot(g){
 const s=stateOf(g);
 if(!s)return [];
 return all.filter(item=>!isLooted(g,item.id)&&(item.kind==='floor'||s.doorsOpen));
}
function eligible(g,p){
 return !!(p&&p.hp>0&&!p.ui&&!p.room&&!p.trainRide&&!p.pirateRide&&!p.vehicleId&&!p.swimming&&!p.broomMount&&!p.wingHover&&!(p.jumpHeight>5)&&Array.isArray(p.inventory)&&expeditionRoom(g,p)===WARDROBE_ROOM);
}
export function nearestWardrobeLoot(g,p,{floorOnly=false,coatOnly=false}={}){
 if(!eligible(g,p))return null;
 let best=null,distance=Infinity;
 for(const item of wardrobeRoomLoot(g)){
  if(floorOnly&&item.kind!=='floor'||coatOnly&&item.kind!=='coat')continue;
  const d=Math.hypot(p.x-item.x,p.y-item.y);
  if(d<=(item.kind==='coat'?27:21)&&d<distance){best=item;distance=d;}
 }
 return best;
}
export function wardrobeLootPrompt(g,p,options){
 const item=nearestWardrobeLoot(g,p,options);
 return item?'Pick up '+(ITEMS[item.type]?.name||item.type):'';
}
export function interactWardrobeLoot(g,p,options){
 const s=stateOf(g),item=nearestWardrobeLoot(g,p,options);
 if(!s||!item)return false;
 // The normal inventory system validates capacity and character fate.
 if(!givePickup(p,{type:item.type,qty:1})){
  g.message?.('No room in your backpack.');return true;
 }
 (s.lootedWardrobeItems||=(Object.create(null)))[item.id]=true;
 g.onSound?.('pickup',p);g.message?.('Picked up '+ITEMS[item.type].name+'.');
 p.interactUsed=true;g.persist?.();
 return true;
}
