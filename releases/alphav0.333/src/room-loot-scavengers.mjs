import {scavengerEligible,tickLootScavengers,frightenLootScavengers,lootScavengerPresentation,lootScavengerSubjects,lootScavengerHoles} from './loot-scavengers.mjs';
import {storageRoomLoot} from './room-loot-data.mjs';
import {roomBlocked} from './shops.mjs';
import {locationFloorBlocked} from './location-designs.mjs';
// Match the well's authored tiles and closed gates without importing its
// actor/render module (which itself consumes the room-scavenger adapter).
function wellTunnelBlocked(s,x,y,r=6){
 if(!s||!Number.isFinite(x+y))return true;
 const tile=s.tile||16;
 if((s.gates||[]).some(d=>!d.opened&&Math.abs(d.x-x)<tile*1.3+r&&Math.abs(d.y-y)<tile*.25+r))return true;
 return [[-r,-r],[r,-r],[-r,r],[r,r],[0,0]].some(([dx,dy])=>{const tx=Math.floor((x+dx)/tile),ty=Math.floor((y+dy)/tile);return tx<0||ty<0||tx>=s.width||ty>=s.height||!s.tiles[ty*s.width+tx];});
}
const stamps=new WeakMap();
const realm=p=>p?.twilightReality===true?'void':'ordinary';
export const roomLootMatchesRealm=(item,p)=>!item.scavengerRealm||item.scavengerRealm===realm(p);
const clock=g=>Number.isFinite(g.scavengerRoomTime)?g.scavengerRoomTime:Number(g.time)||0;
function doorItems(g,door){
 if(!door)return null;
 if(door.temple)return {list:g.templeLoot||[],match:l=>l.room===door.id,blocked:(x,y)=>x<28||x>292||y<48||y>214||(door.id==='temple-rain-crown'?(x<47||x>273||y<83):locationFloorBlocked('temple-upper',x,y))};
 if(door.oldWell&&door.well)return {list:door.well.drops||[],match:()=>true,blocked:(x,y,r)=>wellTunnelBlocked(door.well,x,y,r)};
 if(door.owner!=null)return {list:storageRoomLoot(g,door),match:()=>true,blocked:(x,y)=>x<25||x>295||y<45||y>218||roomBlocked(x,y)};
 return null;
}
function roomFacade(g,door,which,descriptor=doorItems(g,door),time=clock(g)){
 if(!descriptor)return null;
 const selected=descriptor.list.filter(l=>descriptor.match(l)&&(!l.scavengerRealm||l.scavengerRealm===which));
 const viewers=(g.players||[]).filter(p=>p.room===door.id&&realm(p)===which&&Number.isFinite(p.roomX)&&Number.isFinite(p.roomY));
 return {phase:'play',time,paused:g.paused,scavengerRoomScope:true,loot:selected,players:viewers.map(p=>({...p,x:p.roomX,y:p.roomY,room:null,wildLandsRoom:null,twilightReality:which==='void'})),scenery:[],blocked:descriptor.blocked,trainTest:{design:{wildLands:true},activeTwilightReality:which==='void'},allocateScavengerLootId(){return Number.isSafeInteger(g.nextId)?g.nextId++:undefined;},persist(){this.changed=true;}};
}
function writeBack(g,descriptor,facade,original){
 if(!facade.changed)return;
 // A scavenged bag may be replaced by protected contents. Compare actual
 // identities rather than count, including one-for-one replacements.
 const gone=new Set(original.filter(l=>!facade.loot.includes(l))),added=facade.loot.filter(l=>!original.includes(l));
 if(gone.size)for(let i=descriptor.list.length-1;i>=0;i--)if(gone.has(descriptor.list[i]))descriptor.list.splice(i,1);
 if(added.length)descriptor.list.push(...added);
 g.persist?.();
}
export function tickRoomLootScavengers(g,dt,time=clock(g)){
 if(g.paused||!['play','won','lobby'].includes(g.phase))return;
 const grouped=new Set();
 for(const door of g.portals||[]){
  if(g.phase==='lobby'&&!door.lobby)continue;if(g.phase!=='lobby'&&door.lobby)continue;
  const descriptor=doorItems(g,door);if(!descriptor?.list?.length)continue;
  const occupied=(g.players||[]).filter(p=>p.room===door.id);
  const defaultRealm=occupied.length?realm(occupied[0]):door.twilightReality?'void':'ordinary';
  // Tag legacy unowned room loot once in its observed realm; shared storage
  // records never get swept from the other realm's simulation.
  for(const l of descriptor.list)if(descriptor.match(l)&&!l.scavengerRealm&&scavengerEligible(l))l.scavengerRealm=defaultRealm;
  for(const which of ['ordinary','void']){
   let map=stamps.get(descriptor.list);if(!map){map=new Map();stamps.set(descriptor.list,map);}
   const key=(door.temple?door.id:'room')+':'+which;
   if(map.get(key)===time)continue;map.set(key,time);
   const f=roomFacade(g,door,which,descriptor,time);if(!f.loot.length)continue;
   const original=[...f.loot];tickLootScavengers(f,dt);writeBack(g,descriptor,f,original);
  }
  grouped.add(descriptor.list);
 }
 // Closed storage rooms retain their independent ground lists in saves.
 for(const [key,list] of Object.entries(g.storageRoomLoot||{}))if((g.phase==='lobby')===key.startsWith('lobby:')&&Array.isArray(list)&&list.length&&!grouped.has(list)){
  let map=stamps.get(list);if(!map){map=new Map();stamps.set(list,map);}
  if(map.get('closed')===time)continue;map.set('closed',time);
  for(const which of ['ordinary','void']){
   const d={list,match:l=>(l.scavengerRealm||'ordinary')===which,blocked:()=>true};
   const f=roomFacade(g,{id:'closed-storage'},which,d,time),original=[...f.loot];tickLootScavengers(f,dt);writeBack(g,d,f,original);
  }
 }
}
export function roomScavengerView(g,p){
 const door=g.portals?.find(d=>d.id===p.room);return roomFacade(g,door,realm(p));
}
export function frightenRoomLootScavengers(g,p,reach=55){
 const f=roomScavengerView(g,p);if(!f)return 0;
 const actor=f.players.find(q=>q.id===p.id);if(!actor)return 0;
 const result=frightenLootScavengers(f,actor,reach);
 if(result)g.persist?.();return result;
}
export const roomScavengerPresentation=(view,item)=>view?lootScavengerPresentation(view,item):null;
export const roomScavengerSubjects=view=>view?lootScavengerSubjects(view):[];
export const roomScavengerHoles=view=>view?lootScavengerHoles(view):[];
