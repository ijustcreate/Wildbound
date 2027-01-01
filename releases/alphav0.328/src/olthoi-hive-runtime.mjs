import {OLTHOI_HIVE_ROOM,OLTHOI_HIVE_ENTRANCES,HIVE_SPAWNS,HIVE_LORE,olthoiHiveBlocked,hiveRoom,hiveSurface,hiveSafePoint} from './olthoi-hive-layout.mjs';
import {creatures} from './definitions.mjs';
import {expeditionPlayers,expeditionRoom,expeditionReality,enableExpeditionLayers,withExpeditionTravellers,switchPartitionedExpeditionLayer} from './expedition-player-layers.mjs';
import {requestPartyTravel} from './party-travel.mjs';
import {spellTransition} from './portal-transition.mjs';
import {clearShot,navigateEnemy} from './navigation.mjs';
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const limits={worker:{range:99,leash:118},scout:{range:165,leash:190},soldier:{range:129,leash:182},guard:{range:150,leash:180},queen:{range:175,leash:150}};
export function nearbyOlthoiHiveGate(g,p){
 const t=g.trainTest;if(!t?.design?.wildLands||!p||p.hp<=0||p.room||p.trainRide||p.pirateRide||p.vehicleId||p.broomMount||p.swimming||expeditionReality(g,p))return null;
 const room=expeditionRoom(g,p);if(room&&!hiveRoom(room))return null;
 const inside=hiveRoom(room),key=inside?'inside':'surface';
 // Gate markers are at walkable feet, not the blocked rock mouth.
 const gate=OLTHOI_HIVE_ENTRANCES.find(e=>distance(p,e[key])<=(inside?48:62));
 return gate?{gate,inside}:null;
}
const loreCards=new WeakMap();
function nearestHiveLore(g,p){
 if(!p||p.hp<=0||p.room||p.swimming||!hiveRoom(expeditionRoom(g,p))||expeditionReality(g,p))return null;
 return HIVE_LORE.find(q=>distance(p,q)<=45)||null;
}
export function hiveLoreView(g,p){const a=loreCards.get(p);return a&&hiveRoom(expeditionRoom(g,p))&&distance(p,a)<=112&&(g.trainTest?.time||0)<a.until?a:null;}
export function olthoiHivePrompt(g,p){
 const q=nearbyOlthoiHiveGate(g,p);if(q)return q.inside?'CLIMB TO '+q.gate.name.toUpperCase():'DESCEND INTO SHELLREEF HIVE';
 const lore=nearestHiveLore(g,p);return lore?'EXAMINE '+lore.name.toUpperCase():'';
}
function placeTraveller(q,at,i){
 Object.assign(q,{x:at.x,y:at.y+(i===0?0:i%2?15:-15),swimming:false,underBridge:false,trainDeck:false,trainGround:0,trainVisualLift:0,jumpHeight:0,jumpVelocity:0,groundHeight:0,moving:false,dashTime:0,dashRecovery:0,slideX:0,slideY:0,attack:0,charge:0,consumeInput:true});
 delete q.floatingPlatformId;delete q.lagoonHop;
}
export function interactOlthoiHive(g,p,agreed=false,chosen=null){
 const q=chosen||nearbyOlthoiHiveGate(g,p);
 if(!q){
  const lore=nearestHiveLore(g,p);if(!lore)return false;
  const t=g.trainTest,explore=t.wildExploration??={chests:{},opened:new Set(),discovered:new Set(),nextCheck:0};explore.discovered??=new Set();const discovery='shellreef-lore:'+lore.id,known=explore.discovered.has(discovery);
  t.wildExploration?.discovered?.add?.(discovery);const count=HIVE_LORE.filter(q=>t.wildExploration?.discovered?.has?.('shellreef-lore:'+q.id)).length;
  loreCards.set(p,{...lore,until:t.time+14,count,total:HIVE_LORE.length});
  p.consumeInput=true;p.moving=false;p.charge=0;g.onSound?.('menuMove',p);if(!known)g.persist?.();return true;
 }
 const {gate,inside}=q,source=inside?OLTHOI_HIVE_ROOM:null;
 if(!agreed&&requestPartyTravel(g,p,'shellreef-hive:'+gate.id+':'+inside,inside?'climb to '+gate.name:'descend into the Shellreef Hive',()=>interactOlthoiHive(g,p,true,q)))return true;
 const players=[...expeditionPlayers(g)].filter(a=>expeditionRoom(g,a)===source&&!expeditionReality(g,a)&&a.hp>0&&!a.room);
 const party=agreed?players:players.filter(a=>a===p||!a.ui&&nearbyOlthoiHiveGate(g,a)?.gate.id===gate.id);
 if(!party.includes(p))return false;
 enableExpeditionLayers(g);
 for(const a of expeditionPlayers(g))if(a.wildLandsRoom===undefined)a.wildLandsRoom=source;
 withExpeditionTravellers(g,party,()=>switchPartitionedExpeditionLayer(g,inside?null:OLTHOI_HIVE_ROOM));
 const at=inside?gate.surface:gate.landing;
 party.forEach((a,i)=>placeTraveller(a,at,i));
 if(!inside){seedOlthoiHive(g);const explore=g.trainTest.wildExploration??={chests:{},opened:new Set(),discovered:new Set(),nextCheck:0};(explore.discovered??=new Set()).add('shellreef-hive');}
 spellTransition(g,party,{sound:inside?'stairsUp':'stairsDown'});g.persist?.();return true;
}
export function seedOlthoiHive(g){
 const t=g.trainTest;if(!hiveRoom(t?.design?.activeRoom)||t.olthoiHiveSeeded)return false;
 // Do not mark a partly available source fixture as populated. Every classic
 // kind must be present before this one-shot expedition population is seeded.
 if(!HIVE_SPAWNS.every(q=>creatures[q.kind]?.stats))return false;
 const next=[];
 for(const [i,q] of HIVE_SPAWNS.entries()){
  const cfg=creatures[q.kind].stats,r=q.role==='queen'?19:q.role==='guard'?14:q.role==='soldier'?11:q.role==='scout'?8:9;
  if(olthoiHiveBlocked(q.x,q.y,r))throw Error('Invalid Shellreef hive spawn '+q.key);
  const e={id:g.nextId++,kind:q.kind,skin:q.kind,x:q.x,y:q.y,homeX:q.x,homeY:q.y,group:'shellreef-hive:'+q.group,hiveKey:q.key,hiveRole:q.role,hiveGroup:q.group,
   hp:cfg.hp,maxHp:cfg.hp,damage:cfg.damage,speed:cfg.speed,state:'hunt',faceX:0,faceY:1,step:0,attack:0,cooldown:1.0+(i%4)*.13,flash:0,dx:0,dy:0,timer:1,tacticTime:1.5,orbit:i%2?1:-1,temperament:'patient'};
  g.configureCreature(e,false);next.push(e);
 }
 g.enemies.push(...next);t.olthoiHiveSeeded=true;return true;
}
const caches=new WeakMap();const home=e=>({x:e.homeX,y:e.homeY});
function actors(g){return (g.enemies||[]).filter(e=>e.hp>0&&e.hiveKey&&e.hiveRole);}
export function tickOlthoiHiveColony(g,dt){
 const t=g.trainTest;if(!hiveRoom(t?.design?.activeRoom))return;
 seedOlthoiHive(g);
 let memo=caches.get(t);if(!memo){memo={next:0,targets:new Map(),alarm:new Map()};caches.set(t,memo);}
 // An older expedition may restore a foot point that was excavated before
 // the contour revision. Rescue only embedded actors; keep ID, HP, home
 // identity and all equipment/combat state. Never repopulate a saved hive.
 if(!memo.repaired){
  memo.repaired=true;
  for(const a of [...g.players,...actors(g)]){
   if(a.room||a.hp<=0)continue;
   const r=a.hiveRole==='queen'?19:a.hiveRole==='guard'?14:a.hiveRole==='soldier'?11:10;
   const dry=!!a.hiveKey&&a.hiveRole!=='scout';
   if(olthoiHiveBlocked(a.x,a.y,r)||dry&&hiveSurface(a.x,a.y)==='water'){
    const safe=hiveSafePoint(a.x,a.y,r,dry);if(safe){a.x=safe.x;a.y=safe.y;}
   }
  }
 }
 const now=t.time||0;if(now<memo.next)return;memo.next=now+.22;
 const list=actors(g),party=g.players.filter(p=>p.hp>0&&!p.room&&!p.hidden);
 const visible=new Map();
 for(const e of list){
  const spec=limits[e.hiveRole];if(!spec)continue;
  const near=party.filter(p=>distance(home(e),p)<=spec.leash&&distance(e,p)<=spec.range&&(e.hiveRole==='scout'||e.hiveRole==='soldier'||hiveSurface(p.x,p.y)!=='water')&&clearShot(g,e,p,2));
  visible.set(e.id,near);
  // Scouts communicate a short-lived alarm, and damaged defenders may signal
  // peers in the same gallery. Alarm never summons replacement enemies.
  if(near.length&&(e.hiveRole==='scout'||e.hp<e.maxHp&&e.flash>0)){
   for(const p of near)memo.alarm.set(e.hiveGroup+':'+p.id,{until:now+5,target:p.id,x:e.x,y:e.y,group:e.hiveGroup});
  }
 }
 for(const [k,v] of memo.alarm)if(v.until<=now||!party.some(p=>p.id===v.target))memo.alarm.delete(k);
 memo.targets.clear();
 for(const e of list){
  const spec=limits[e.hiveRole];if(!spec)continue;
  const allowed=party.filter(p=>{
   if(distance(home(e),p)>spec.leash||e.hiveRole!=='scout'&&e.hiveRole!=='soldier'&&hiveSurface(p.x,p.y)==='water')return false;
   if(visible.get(e.id)?.includes(p))return true;
   if(e.hiveRole==='queen')return false;
   return [...memo.alarm.values()].some(a=>a.target===p.id&&(a.group===e.hiveGroup||distance(e,a)<142)&&distance(e,p)<=spec.range+55);
  });
  memo.targets.set(e.id,allowed.map(p=>p.id));
  e.hiveAlert=allowed.length>0;e.hiveScoutSignal=e.hiveRole==='scout'&&allowed.length>0&&[...memo.alarm.values()].some(a=>a.group===e.hiveGroup&&a.until>now);
  // Existing species fighting remains authoritative; the room only limits
  // who can be detected, and lets idle actors regroup at their own nests.
  e.wildAwareOf=allowed.map(p=>p.id);
 }
}
export function olthoiHiveTargets(g,e,targets){
 if(!e.hiveKey||!hiveRoom(g.trainTest?.design?.activeRoom))return targets;
 const memo=caches.get(g.trainTest),ids=memo?.targets.get(e.id)||[];
 return targets.filter(p=>ids.includes(p.id));
}
export function patrolOlthoiHive(g,dt){
 const t=g.trainTest;if(!hiveRoom(t?.design?.activeRoom))return;
 const memo=caches.get(t);
 for(const e of actors(g)){
  if(e.stun>0||e.frozen>0||e.sleeping>0||e.state==='snared'||memo?.targets.get(e.id)?.length||['windup','active','recover'].includes(e.speciesCombat?.phase))continue;
  const at=home(e),radius=e.hiveRole==='queen'?0:e.hiveRole==='guard'?13:e.hiveRole==='scout'?28:21;
  const offset=(Math.floor((t.time||0)/3+e.id*.17)%4)*Math.PI/2,goal={x:at.x+Math.cos(offset)*radius,y:at.y+Math.sin(offset)*radius};
  const target=olthoiHiveBlocked(goal.x,goal.y,e.hiveRole==='guard'?14:10)||e.hiveRole!=='scout'&&hiveSurface(goal.x,goal.y)==='water'?at:goal;
  if(distance(e,target)>6){const speed=e.speed;e.speed*=.48;try{navigateEnemy(g,e,target,dt);}finally{e.speed=speed;}}
 }
}
