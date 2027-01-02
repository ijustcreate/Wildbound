// Twilight scavengers: per-drop, persistable age and a bounded cosmetic swarm.
// Only ordinary replaceable ground loot is eligible. No inventory/reward or
// entity spawners are touched, and the loot remains authoritative until removal.
import {lanternLightRadius} from './lantern-growth.mjs';
import {ITEMS,itemKind} from './items.mjs';
import {submergedEquipment} from './swim-equipment.mjs';
import {nearbyScenery} from './performance.mjs';
import {expeditionReality,expeditionRoom,expeditionSceneFor} from './expedition-player-layers.mjs';
import {treeBase} from './forest-tree-art.mjs';

export const SCAVENGER_AGE=Object.freeze({ordinary:60,void:10});
export const DREAMEMBER_SCAVENGER_RADIUS=150;
export const MAX_SCAVENGER_GROUPS=8;
const retryPlans=new WeakMap();
const MAX_VISIBLE_DISTANCE=450, VOID_OFFSCREEN_GRACE=14, ORDINARY_GATHER=10;
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v)),distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const xy=(x,y)=>({x,y}),finitePoint=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
const idOf=p=>String(p.id??(p.kind+':'+Math.round(p.x)+':'+Math.round(p.rootY??p.y)));
const seed=n=>{let h=2166136261;for(const ch of String(n))h=Math.imul(h^ch.charCodeAt(0),16777619);return (h>>>0)/4294967296;};
const worldTime=g=>Number.isFinite(g.time)?g.time:0;
const keySource=/quest|reward|treasure|boss|legendary|unique|recovered bag|recovery|chest|starter|cache|trial|prize|moonveil|skiff|owned|lockbox|mystery|keepsake|lost item|return|loan|artifact|salvage/i;
const commonMaterials=new Set(['arrow','stick','log','stone','wood','ore','coal','fruit','apple','coconut','meat','bone_shard','web_silk','beast_fang','cloth','iron','copper','gold','potion','stamina_potion','cartridge','raw_ice','foraged_mushroom','red_mushroom','cave_fungus','honeycomb','water','rope','trap']);
const eligibleSource=/enemy drop|enemy equipment|skeleton drop|archer drop|skeleton remains|beast remains|spider silk|anaconda remains|ground loot|recovered arrows|arrow|harvest|tree|rock|fruit|wood|ore|scrap|wild |plant|dropped$/i;
// Explicit recovery/ownership and quest flags still protect an item. The
// inventory Drop action is otherwise a deliberate surrender of ground loot,
// including equipment and ordinary bags with their actual contents.
function canonicalPlayerDrop(item){return !!item?.playerDropped&&/ dropped$/i.test(String(item.source||''));}
function protectedDropSelf(item,fromPlayer=false){
 const def=ITEMS[item?.type];
 if((!def&&item.type!=='gold')||item.recovery||(!fromPlayer&&item.starterStock)||item.dropOwner!=null||item.recoveryId!=null||item.questItem||item.babblefishOwner||item.protected||item.captureContainer||item.desktopDropRecovery||def?.questReward||def?.bossOnly||def?.devOnly||def?.gmOnly||def?.npcOnly)return true;
 return item.type==='babblefish'||item.type.startsWith('caught_')||item.type.startsWith('library-')||item.type==='dreamember_lantern';
}
function protectedDrop(item,fromPlayer=false){
 return protectedDropSelf(item,fromPlayer)||Array.isArray(item.contents)&&item.contents.some(entry=>entry&&protectedDrop(entry,fromPlayer));
}
const deliberateBag=item=>canonicalPlayerDrop(item)&&!!ITEMS[item.type]?.bag;
export function scavengerEligible(item){
 if(!finitePoint(item)||!Number.isSafeInteger(item.qty)||item.qty<=0||item.railwaySurface||item.surfaceEmbedded||item.quicksandHidden||item.quicksandSink>0)return false;
 const deliberate=canonicalPlayerDrop(item),def=ITEMS[item.type];
 // Explicitly dropped ordinary bags can be carried away even when one of
 // their contents is quest-protected; only that contents record survives
 // final removal. Do not loosen recovery or protected containers themselves.
 if(deliberateBag(item)?protectedDropSelf(item,true)||item.contents!=null&&(!Array.isArray(item.contents)||item.contents.some(entry=>entry&&(!ITEMS[entry.type]||!Number.isSafeInteger(entry.qty)||entry.qty<=0))):protectedDrop(item,deliberate))return false;
 if(item.playerDropped){
  // A player's display name is not provenance; e.g. "Treasure dropped".
  return deliberate||!keySource.test(String(item.source||''));
 }
 if(item.type==='gold')return item.source==='Enemy gold';
 // The actual enemyLoot random bag is not personal recovery. Older saves
 // call it "Recovered bag"; accept that exact provenance only for an empty
 // real bag, not a recovered quest/container record.
 if(def?.bag&&['Enemy bag','Recovered bag'].includes(item.source)&&!item.contents?.some?.(Boolean))return true;
 if(item.sockets?.length||item.contents?.some?.(Boolean)||def.skillScroll||def.relic||def.bag||def.mount||def.trinket||def.supplyOnly||['unique','legendary','epic','mythic'].includes(def.rarity))return false;
 if(keySource.test(String(item.source||'')))return false;
 return commonMaterials.has(item.type)||(['common','uncommon','rare'].includes(def.rarity||'common')&&(!!item.source&&eligibleSource.test(item.source)||!item.source&&!def.slot));
}
// Atomic removal: the same bag is authoritative and fully collectible until
// its fade ends. At that instant only genuinely protected nested contents
// survive as separate protected drops, at the original reachable position.
// Ordinary contents and their bag are removed together (no duplication).
function removedLoot(g,list,remove){
 const remaining=[];
 for(const item of list){
  if(!remove.has(item)){remaining.push(item);continue;}
  if(!deliberateBag(item))continue;
  const protectedContents=(item.contents||[]).filter(entry=>entry&&protectedDrop(entry,true));
  const origin=finitePoint(item.scavenger?.origin)?item.scavenger.origin:item;
  for(const [index,entry] of protectedContents.entries()){
   const id=g.allocateScavengerLootId?.()??(Number.isSafeInteger(g.nextId)?g.nextId++:String(item.id)+':kept:'+index);
   const surviving={...structuredClone(entry),id,x:origin.x,y:origin.y,source:'Protected contents from scavenged bag',
    manualPickup:true,protected:true,...(item.room?{room:item.room}:{}),...(item.scavengerRealm?{scavengerRealm:item.scavengerRealm}:{})};
   delete surviving.scavenger;delete surviving.scavengeSince;delete surviving.playerDropped;
   remaining.push(surviving);
  }
 }
 return remaining;
}
export const lootScavengerCarried=item=>item?.scavenger?.phase==='carry';
// Until the final removal the loot record remains collectible. Unrevealed
// ordinary loot visibly sinks at its original location, while revealed/void
// carried loot follows the leading rat, so use the matching visible position.
export function lootScavengerPickupPoint(item,p,x=p.x,y=p.y){
 const s=item?.scavenger;if(s?.phase!=='carry'||s.realm!=='ordinary'||!finitePoint(s.origin))return item;
 const radius=lanternLightRadius(p,ITEMS.dreamember_lantern?.lightSource?.radius||DREAMEMBER_SCAVENGER_RADIUS,'dreamember_lantern');
 const revealed=!submergedEquipment(p)&&[p.equipment?.hand1,p.equipment?.hand2].includes('dreamember_lantern')&&Math.hypot(x-item.x,y-item.y)<=radius;
 return revealed?item:s.origin;
}
export function resetLootScavenger(item,g){if(!item)return;delete item.scavenger;item.scavengeSince=worldTime(g);}
export function scavengerSurface(g){
 return ['play','won','lobby'].includes(g.phase)&&!g.trainTest?.preparing&&!g.trainTest?.wildLandsOverview;
}
const isVoid=g=>expeditionReality(g);
const activePlayer=p=>p?.hp>0&&!p.room&&!p.spectator&&!p.disconnected&&!p.lobbyDisconnected&&!p.lobbyScavengerHidden&&!p.nothingDesktop&&!p.trainRide&&!p.pirateRide;
const players=g=>(g.players||[]).filter(p=>activePlayer(p)&&(!g.trainTest||expeditionRoom(g,p)===expeditionRoom(g)&&expeditionReality(g,p)===isVoid(g)));
export const heldDreamemberForRats=p=>activePlayer(p)&&!submergedEquipment(p)&&[p.equipment?.hand1,p.equipment?.hand2].includes('dreamember_lantern');
export function scavengerRatVisible(g,point,viewIds){
 if(isVoid(g))return true;
 const base=ITEMS.dreamember_lantern?.lightSource?.radius||DREAMEMBER_SCAVENGER_RADIUS;
 return players(g).some(p=>(!viewIds?.length&&!viewIds?.size||viewIds.includes?.(p.id)||viewIds.has?.(p.id))&&heldDreamemberForRats(p)&&distance(p,point)<=lanternLightRadius(p,base,'dreamember_lantern'));
}
const coverKind=p=>p&&!p.fallen&&!p.falling&&!p.depleted&&!p.destroyed&&!p.burning&&!p.chipped&&finitePoint(p)&&/(tree|palm|boulder|rock|cypress|mangrove|ruin|bush|shrub|stump)/i.test(p.kind||'')&&Number(p.size||p.width||0)>=24;
function coverBase(p){return /tree|palm|cypress|mangrove/i.test(p.kind)?treeBase(p):xy(p.x,Number.isFinite(p.rootY)?p.rootY:p.y+Number(p.size||0)*.19);}
function nearbyCover(g,point,radius=245){
 // Collision buckets and authoritative scenery, not camera-dependent draw list.
 const candidates=nearbyScenery(g.scenery||[],point.x,point.y,radius);
 const t=g.trainTest;if(t?.nativeCollisionRoom==='surface'&&t.nativeCollision instanceof Map)for(let cy=Math.floor((point.y-radius-120)/256);cy<=Math.floor((point.y+radius+120)/256);cy++)for(let cx=Math.floor((point.x-radius-120)/256);cx<=Math.floor((point.x+radius+120)/256);cx++)candidates.push(...(t.nativeCollision.get(cx+':'+cy)||[]));
 const seen=new Map();for(const p of candidates)if(coverKind(p)){const base=coverBase(p);if(finitePoint(base)&&distance(base,point)<=radius)seen.set(idOf(p),{...base,p,key:idOf(p)});}
 return [...seen.values()].sort((a,b)=>distance(a,point)-distance(b,point));
}
function validWalk(g,p){return finitePoint(p)&&!(g.blocked?.(p.x,p.y,3,false,false,false,0,0,false,null));}
function clearRoute(g,a,b){const n=Math.max(1,Math.ceil(distance(a,b)/8));for(let i=1;i<=n;i++)if(!validWalk(g,xy(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n)))return false;return true;}
function routeBetween(g,a,b){
 if(clearRoute(g,a,b))return [a,b];
 const dx=b.x-a.x,dy=b.y-a.y,n=Math.hypot(dx,dy)||1;
 for(const off of [24,-24,42,-42,62,-62]){const mid=xy((a.x+b.x)/2-dy/n*off,(a.y+b.y)/2+dx/n*off);if(validWalk(g,mid)&&clearRoute(g,a,mid)&&clearRoute(g,mid,b))return [a,mid,b];}
 return null;
}
function chooseHome(g,point,voidRealm,itemId){
 if(voidRealm){
  for(const c of nearbyCover(g,point).slice(0,7)){
   const base=xy(c.x,c.y),s=Number(c.p.size||c.p.width||45),offset=clamp(s*.22,9,25);
   if(distance(base,point)<25)continue;
   // Finish just behind the bearing edge, not through a wall or beneath the
   // earth. Path moves to a free rim; the last short occluded leg hides the rat.
   for(const angle of [-Math.PI/2,-Math.PI*.75,-Math.PI*.25,Math.PI,0,Math.PI*.75,Math.PI*.25]){
    const rim=xy(base.x+Math.cos(angle)*(offset+5),base.y+Math.sin(angle)*(offset+5));
    if(!validWalk(g,rim))continue;
    const route=routeBetween(g,point,rim);if(!route)continue;
    const hidden=xy(base.x+Math.cos(angle)*Math.min(6,offset*.28),base.y-3);
    return {kind:'cover',cover:c.key,home:hidden,rim,path:[...route,hidden]};
   }
  }
  // Actual room walls/furniture provide a concealed entrance in the Void.
  if(g.scavengerRoomScope||g.interiorWorld||g.localWorld||g.trainTest?.design?.activeRoom){
   const first=Math.floor(seed(itemId)*8);
   for(const radius of [12,20,28,42,58,78,110,145,190])for(let i=0;i<8;i++){
    const a=(i+first)*Math.PI/4,dx=Math.cos(a),dy=Math.sin(a),rim=xy(point.x+dx*radius,point.y+dy*radius),home=xy(rim.x+dx*12,rim.y+dy*12);
    if(!validWalk(g,rim)||validWalk(g,home))continue;
    const path=routeBetween(g,point,rim);if(path)return {kind:'room-edge',home,rim,path:[...path,home]};
   }
  }
  // Exposed stretches without nearby trees use a genuinely distant clear
  // origin, never a fabricated hole. If no dry route exists, retry later.
  const viewers=players(g),first=Math.floor(seed(itemId)*8);
  for(const radius of [720,900])for(let i=0;i<8;i++){
   const a=(i+first)*Math.PI/4,home=xy(point.x+Math.cos(a)*radius,point.y+Math.sin(a)*radius);
   if(viewers.some(p=>distance(p,home)<MAX_VISIBLE_DISTANCE+180)||!validWalk(g,home))continue;
   const path=routeBetween(g,point,home);if(path)return {kind:'offscreen',home,rim:home,path};
  }
  return null;
 }
 const first=Math.floor(seed(itemId)*8);
 for(const radius of [42,58,30,74,20,12])for(let i=0;i<8;i++){
  const a=(i+first)*Math.PI/4,home=xy(point.x+Math.cos(a)*radius,point.y+Math.sin(a)*radius);
  if(!validWalk(g,home))continue;const route=routeBetween(g,point,home);if(route)return {kind:'burrow',home,rim:home,path:route};
 }
 return null;
}
function pathLength(path){let sum=0;for(let i=1;i<path.length;i++)sum+=distance(path[i-1],path[i]);return sum;}
function routePoint(path,u){const total=pathLength(path);let d=total*clamp(u,0,1);for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],len=distance(a,b)||.001;if(d<=len||i===path.length-1){const q=clamp(d/len,0,1);return {x:a.x+(b.x-a.x)*q,y:a.y+(b.y-a.y)*q,faceX:(b.x-a.x)/len,faceY:(b.y-a.y)/len};}d-=len;}return {...path[0],faceX:0,faceY:1};}
const reverse=path=>[...path].reverse();
function validState(s,voidRealm){return s&&s.realm===(voidRealm?'void':'ordinary')&&['approach','gather','carry','flee'].includes(s.phase)&&Number.isFinite(s.elapsed)&&s.elapsed>=0&&s.elapsed<=30&&Number.isFinite(s.duration)&&s.duration>0&&s.duration<=30&&finitePoint(s.origin)&&finitePoint(s.home)&&Array.isArray(s.path)&&s.path.length>=2&&s.path.length<=5&&s.path.every(finitePoint)&&Number.isFinite(s.qty);}
function startScavenger(g,l,voidRealm){
 const origin=xy(l.x,l.y),plan=chooseHome(g,origin,voidRealm,l.id);
 if(!plan)return false;
 const length=pathLength(plan.path),approach=voidRealm?clamp(length/56,.65,plan.kind==='offscreen'?18:4.8):3.3;
 l.scavenger={realm:voidRealm?'void':'ordinary',origin,home:plan.home,rim:plan.rim,cover:plan.cover??null,
  kind:plan.kind,path:reverse(plan.path),phase:'approach',elapsed:0,duration:approach,qty:l.qty};
 return true;
}
function safeDrop(g,l,s){
 const q=routePoint(s.path,s.elapsed/s.duration);const ground=validWalk(g,q)?q:s.origin;
 l.x=ground.x;l.y=ground.y;if(l.embedded){delete l.embedded;delete l.surfaceEmbedded;delete l.z;}
}
function flee(g,l){
 const s=l.scavenger;if(!s||s.phase==='flee')return false;
 const q=routePoint(s.path,s.elapsed/s.duration),wasCarry=s.phase==='carry';
 if(wasCarry)safeDrop(g,l,s);l.scavengeSince=worldTime(g);
 // The frightened swarm reverses course, dropping any carried item. Keep
 // the retreat transient on that one ground record until all rats disappear.
 const path=routeBetween(g,xy(q.x,q.y),s.rim||s.home);
 const retreat=path&&['cover','room-edge'].includes(s.kind)?[...path,s.home]:path;
 if(!retreat){delete l.scavenger;return true;}
 Object.assign(s,{phase:'flee',elapsed:0,duration:clamp(pathLength(retreat)/95,.35,2.9),path:retreat,origin:xy(l.x,l.y),qty:l.qty});
 return true;
}
export function frightenLootScavengers(g,p,reach=55){
 if(!scavengerSurface(g)||!activePlayer(p)||!['hand1','hand2'].some(slot=>itemKind(p.equipment?.[slot])==='sword'&&p.equipment?.[slot]!=='stick'))return 0;
 let n=0;for(const l of g.loot||[]){const s=l.scavenger;if(!s||s.phase==='flee'||!validState(s,isVoid(g)))continue;
  const rats=lootScavengerRats(g,l);if(rats.some(r=>scavengerRatVisible(g,r)&&distance(r,p)<=clamp(reach+10,35,105))&&flee(g,l))n++;
 }
 if(n)g.persist?.();return n;
}
function updateGroup(g,l,dt,voidRealm){
 const s=l.scavenger;s.elapsed+=dt;
 if(s.phase==='carry'){
  const q=routePoint(s.path,s.elapsed/s.duration);l.x=q.x;l.y=q.y;
 }
 if(s.elapsed<s.duration)return false;
 if(s.phase==='approach'){
  Object.assign(s,{phase:'gather',elapsed:0,duration:voidRealm?.48:3.4,path:[s.origin,s.origin]});return false;
 }
 if(s.phase==='gather'){
  // Revalidate real cover on carrying; it may have been chopped/blocked.
  const plan=chooseHome(g,s.origin,voidRealm,l.id);if(!plan){resetLootScavenger(l,g);return false;}
  Object.assign(s,{phase:'carry',elapsed:0,path:plan.path,home:plan.home,rim:plan.rim,cover:plan.cover??null,kind:plan.kind,duration:voidRealm?clamp(pathLength(plan.path)/72,.55,plan.kind==='offscreen'?15:4.5):3.3});return false;
 }
 if(s.phase==='flee'){delete l.scavenger;return false;}
 if(s.phase==='carry'){
  if(voidRealm&&s.kind==='offscreen'&&players(g).some(p=>distance(p,s.home)<MAX_VISIBLE_DISTANCE+180)){safeDrop(g,l,s);resetLootScavenger(l,g);return false;}
  if(voidRealm&&s.cover&&!nearbyCover(g,s.origin).some(c=>c.key===s.cover)){safeDrop(g,l,s);resetLootScavenger(l,g);return false;}
  return true; // Exactly one authoritative drop is removed after the retreat.
 }
 return false;
}
function since(g,l){const t=worldTime(g);if(!Number.isFinite(l.scavengeSince)||l.scavengeSince>t||l.scavengeSince<0)l.scavengeSince=t;return t-l.scavengeSince;}
export function tickLootScavengers(g,dt){
 if(!scavengerSurface(g)||g.paused||!Array.isArray(g.loot))return 0;
 dt=clamp(Number(dt)||0,0,.1);const voidRealm=isVoid(g),realm=voidRealm?'void':'ordinary',age=SCAVENGER_AGE[realm],viewers=players(g),remove=new Set(),candidates=[];let active=0;
 for(const l of g.loot){
  if(!scavengerEligible(l)){
   if(l.scavenger){if(lootScavengerCarried(l)&&validState(l.scavenger,voidRealm))safeDrop(g,l,l.scavenger);resetLootScavenger(l,g);}
   continue;
  }
  const elapsed=since(g,l);
  if(l.scavenger&&!validState(l.scavenger,voidRealm)){resetLootScavenger(l,g);continue;}
  if(l.scavenger){if(l.scavenger.qty!==l.qty){if(lootScavengerCarried(l))safeDrop(g,l,l.scavenger);resetLootScavenger(l,g);continue;}
   active++;if(updateGroup(g,l,dt,voidRealm))remove.add(l);
  }else if(elapsed>=age)candidates.push(l);
 }
 let planBudget=3;
 for(const l of candidates){
  if(remove.has(l)||l.scavenger)continue;
  const visible=viewers.some(p=>distance(p,l)<=MAX_VISIBLE_DISTANCE);
  // A far-off abandoned drop can disappear without animating a swarm nobody
  // can see. Only ordinary items on open ground are considered for cleanup.
  if(!visible){if(since(g,l)>=age+(voidRealm?VOID_OFFSCREEN_GRACE:ORDINARY_GATHER))remove.add(l);continue;}
  if(active>=MAX_SCAVENGER_GROUPS||planBudget<=0||worldTime(g)<(retryPlans.get(l)||0))continue;
  planBudget--;
  if(validWalk(g,l)&&startScavenger(g,l,voidRealm))active++;else retryPlans.set(l,worldTime(g)+1.2);
 }
 if(remove.size){g.loot=removedLoot(g,g.loot,remove);g.persist?.();}return remove.size;
}
// Every inactive expedition room/realm has its own authoritative list.
const inactiveSweeps=new WeakMap();
export function tickInactiveLootScavengers(g){
 const t=g.trainTest;if(!t?.design?.wildLands||!t.expeditionRoomActors||!['play','won'].includes(g.phase)||g.paused)return 0;
 const now=worldTime(g),last=inactiveSweeps.get(g);if(last!==undefined&&now>=last&&now-last<1)return 0;inactiveSweeps.set(g,now);
 const occupied=new Set((g.players||[]).filter(activePlayer).map(p=>expeditionSceneFor(g,p)));let removed=0;
 for(const key of Object.keys(t.expeditionRoomActors)){const layer=t.expeditionRoomActors[key];if(!Array.isArray(layer?.loot)||occupied.has(key))continue;
  const ttl=key.startsWith('twilight:')?SCAVENGER_AGE.void+VOID_OFFSCREEN_GRACE:SCAVENGER_AGE.ordinary+ORDINARY_GATHER;
  const prior=layer.loot;
  const gone=new Set(prior.filter(l=>scavengerEligible(l)&&since(g,l)>=ttl));
  if(gone.size){layer.loot=removedLoot(g,prior,gone);removed+=gone.size;}
 }
 if(removed)g.persist?.();return removed;
}
export function lootScavengerRats(g,l){
 const s=l.scavenger;if(!validState(s,isVoid(g)))return [];
 const u=clamp(s.elapsed/s.duration,0,1),gather=s.phase==='gather',swarm=[];
 const carry=s.phase==='carry';const path=gather?[s.origin,s.home]:s.path;
 for(let index=0;index<3;index++){
  let q=routePoint(path,gather?0:clamp(u-index*.04,0,1)),alpha=1;
  const side=index===0?0:index===1?-1:1,tail=index===0?0:5+index*1.5;
  if(gather){const angle=(index*2.094)+(s.elapsed*.6);q={x:s.origin.x+Math.cos(angle)*(index?6:1),y:s.origin.y+Math.sin(angle)*(index?6:1),faceX:-Math.cos(angle),faceY:-Math.sin(angle)};}
  else {q.x+=-q.faceY*side*5-q.faceX*tail*Math.sin(Math.PI*u);q.y+=q.faceX*side*5-q.faceY*tail*Math.sin(Math.PI*u);}
  if(s.phase==='approach'&&u<.12)alpha=clamp(u/.12,0,1);
  if((s.phase==='carry'||s.phase==='flee')&&u>.88)alpha=clamp((1-u)/.12,0,1);
  swarm.push({...q,index,alpha,voidRealm:s.realm==='void',moving:!gather,burrowing:s.kind==='burrow'&&alpha<1,item:carry&&index===0?l:null,
   phase:s.elapsed+index*.17,scared:s.phase==='flee',seed:seed(l.id)*12+index});
 }
 return swarm;
}
export function lootScavengerSubjects(g,visible,viewIds){
 if(!scavengerSurface(g))return [];
 const out=[];for(const l of g.loot||[])if(l.scavenger){
  for(const r of lootScavengerRats(g,l))if(r.alpha>0&&(!visible||visible(r,26))&&scavengerRatVisible(g,r,viewIds))out.push(r);
 }
 return out;
}
export function lootScavengerHoles(g,visible,viewIds){
 if(!scavengerSurface(g)||isVoid(g))return [];
 const out=[];for(const l of g.loot||[]){const s=l.scavenger;if(!validState(s,false)||s.kind!=='burrow'||!scavengerRatVisible(g,s.home,viewIds)||visible&&!visible(s.home,20))continue;out.push({...s.home,seed:seed(l.id),phase:s.phase,elapsed:s.elapsed,duration:s.duration});}
 return out;
}
export function lootScavengerPresentation(g,l,viewIds){
 const s=l.scavenger;if(!scavengerSurface(g)||!validState(s,isVoid(g))||s.phase==='flee')return null;
 if(s.phase!=='carry')return {twinkle:true,alpha:1,sink:0,x:l.x,y:l.y};
 const lead=lootScavengerRats(g,l)[0];
 if(s.realm==='void'||lead&&scavengerRatVisible(g,lead,viewIds))return {hidden:true};
 // Unrevealed ordinary world: the same unseen action looks like an
 // abandoned item gently twinkling and sinking away, not a visible animal.
 const u=clamp(s.elapsed/s.duration,0,1);return {twinkle:true,alpha:1-u,sink:u*7,x:s.origin.x,y:s.origin.y};
}
