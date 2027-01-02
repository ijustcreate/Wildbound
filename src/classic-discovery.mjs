// Per-character Classic travel knowledge; use only real destination entries.
// The field journal survives inventory swaps, checkpoint restoration, and lobby returns.
export const CLASSIC_AREAS=Object.freeze({forest:'Forest',desert:'Desert',ice:'Ice',temple:'Jungle Temple',beach:'Beach',graveyard:'Graveyard',swamp:'Bayou Marsh',caverns:'Hollowdeep Caverns',shadow:'The Shadow Realm'});
export const classicRequirement='Discover a region in Wildbound first.';
export const isClassicArea=area=>Object.hasOwn(CLASSIC_AREAS,area);
export const knownClassicAreas=(...records)=>[...new Set(records.flatMap(p=>Array.isArray(p?.field?.classicAreas)?p.field.classicAreas:[]).filter(isClassicArea))];
export const classicTravelers=players=>(players||[]).filter(p=>p.profileId&&!p.spectator&&!p.disconnected&&!p.lobbyDisconnected&&!p.unavailable);
export const partyClassicAreas=players=>knownClassicAreas(...classicTravelers(players));
export function canStartClassic(players,area){
 const known=partyClassicAreas(players);
 return area==='random'?known.length>0:known.includes(area);
}
export function classicDestination(players,area,seed=0){
 if(!canStartClassic(players,area))return null;
 if(area!=='random')return area;
 const known=partyClassicAreas(players);
 return known[Math.abs(Math.trunc(seed)||0)%known.length];
}
export function classicAreaStatus(players,player,area){
 if(area==='random')return canStartClassic(players,area)?'Choose a surprise from discovered destinations.':classicRequirement;
 if(knownClassicAreas(player).includes(area))return '';
 return canStartClassic(players,area)?'Available with your party.':classicRequirement;
}
export function unlockClassicArea(p,area){
 if(!p?.profileId||!isClassicArea(area)||knownClassicAreas(p).includes(area))return false;
 (p.field??={}).classicAreas=[...knownClassicAreas(p),area];
 return true;
}
export function unlockClassicParty(g,area){
 let changed=false;
 for(const p of classicTravelers(g.players))if(unlockClassicArea(p,area)){
  changed=true;
  g.effects?.push({x:p.x,y:p.y-45,text:"Classic unlocked: "+CLASSIC_AREAS[area],color:"#f2df93",life:3.6});
 }
 return changed;
}
export const characterWildsUnlocked=p=>p?.wildboundWon===true||p?.field?.wildboundPorted===true;
export function markWildboundPorted(p){
 if(!p?.profileId||characterWildsUnlocked(p))return false;
 (p.field??={}).wildboundPorted=true;
 return true;
}
export function classicAreaFromBiome(biome,room){
 if(room)return room==='caverns'||room==='shadow'?room:null;
 const area=biome==='jungle'?'temple':biome;
 return isClassicArea(area)?area:null;
}
const samples=new WeakMap();
export function observeClassicArea(g,p,area,now){
 // The fixed .25s exploration scan is cheap; require a sustained entry to avoid biome-edge flicker.
 if(!area||!p.profileId||p.hp<=0||p.spectator||p.disconnected||p.lobbyDisconnected||p.trainRide||p.room){
  samples.delete(p);return false;
 }
 if(knownClassicAreas(p).includes(area)){samples.delete(p);return false;}
 const last=samples.get(p);
 if(last?.area!==area||now<last.last||now-last.last>0.75){samples.set(p,{area,first:now,last:now});return false;}
 last.last=now;
 if(now-last.first<.5)return false;
 samples.delete(p);
 if(!unlockClassicArea(p,area))return false;
 g.effects?.push({x:p.x,y:p.y-45,text:'Classic unlocked: '+CLASSIC_AREAS[area],color:'#f2df93',life:3.6});
 return true;
}
const classicScans=new WeakMap();
export function tickClassicWildLandsDiscovery(g,{ground,surface}){
 const t=g.trainTest;if(!t?.design.wildLands||t.wildLandsOverview)return;
 // Exploration's original site timer belongs to the whole map; a separate
 // traveller timer is necessary when split-screen players occupy other layers.
 let classicChanged=false;
 if(t.persistent)for(const p of g.players){
  const last=classicScans.get(p);
  if(last!=null&&t.time>=last&&t.time-last<.25)continue;
  classicScans.set(p,t.time);
  // Legacy checkpoints can already contain a successful board landing. Recover only
  // the individual traveller, never other characters who remained at the house.
  if(t.finalGame?.opened&&(p.boardArrivalAt!=null||t.homesteadBoard?.quests?.some(q=>q.travelers?.includes(p.id))))
   classicChanged=markWildboundPorted(p)||classicChanged;
  const d=t.design,room=d.activeRoom||null;
  const area=p.hp>0&&!p.trainRide&&!p.room&&(!t.finalGame||t.finalGame.opened)&&(room||surface(d,p.x,p.y)==='grass')
   ?classicAreaFromBiome(room?null:ground(d,p.x,p.y),room):null;
  classicChanged=observeClassicArea(g,p,area,t.time)||classicChanged;
 }
 if(classicChanged)g.persist?.();
}
