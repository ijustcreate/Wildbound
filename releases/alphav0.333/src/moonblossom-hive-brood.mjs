// Original Moonblossom brood encounter. Like the established spider eggs,
// one stationary actor becomes one juvenile, retaining identity across saves.
// Unlike a timed ambient egg, this pod requires nearby sustained attention.
import {creatures} from './definitions.mjs';
import {clearShot,actorRadius,segmentOpen} from './navigation.mjs';
import {moveMoonblossomSkitter} from './moonblossom-hive-ai.mjs';
import {enemyAirContactCanReach} from './enemy-flight-combat.mjs';
import {requestEnemyGroupTurn} from './enemy-group-combat.mjs';
import {nearbyEnemyTrap,triggerEnemyTrap} from './enemy-traps.mjs';
import {trainOutsideCombatBlocked} from './train-combat-shelter.mjs';
import {isCharmed} from './succubus-charm.mjs';
import {MOONBLOSSOM_ROOM,MOONBLOSSOM_HEARTH,moonblossomBlocked} from './moonblossom-sanctum-layout.mjs';

export const HIVE_EGG_KIND='hive_brood_egg',HIVE_SKITTER_KIND='hive_skitterling';
export const HIVE_BROOD_SPAWNS=Object.freeze([
 {key:'brood-west',x:89,y:202},{key:'brood-east',x:472,y:394},{key:'brood-court',x:220,y:290},
].map(Object.freeze));
export const HIVE_BROOD_KEY=MOONBLOSSOM_ROOM+':brood-v1';
export const BROOD_LINGER=2.8,BROOD_PEEL=.72,BROOD_POP=.52;
const WAKE=66,SAFE=76,LEASH=214,ATTACK=22,WINDUP=.34,SWIPE=.22,RECOVERY=.72;
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const home=e=>({x:e.homeX,y:e.homeY});
const inRoom=g=>g.trainTest?.design?.activeRoom===MOONBLOSSOM_ROOM&&!g.trainTest.activeTwilightReality;
export const hiveBroodKind=k=>k===HIVE_EGG_KIND||k===HIVE_SKITTER_KIND;
const legal=(g,e,p)=>p&&p.hp>0&&!p.room&&!p.defeated&&!p.disconnected&&!p.lobbyDisconnected&&!p.spectator&&!p.unavailable&&!p.controlledBy&&p.fate!=='ghost'&&!isCharmed(p)&&gap(p,MOONBLOSSOM_HEARTH.landing)>=SAFE&&!trainOutsideCombatBlocked(g,e,p);
const face=(e,p)=>{const d=gap(e,p)||1;e.faceX=(p.x-e.x)/d;e.faceY=(p.y-e.y)/d;return d;};
const align=(e,state,duration=0)=>{if(e.broodPhase===state&&e.broodDuration===duration)return;e.broodPhase=state;e.broodAge=0;e.broodDuration=duration;};
const put=(g,e,label,color='#d8c497')=>g.effects?.push({x:e.x,y:e.y-19,text:label,color,life:.7});
const look=(g,e,r=WAKE)=>g.players.filter(p=>legal(g,e,p)&&gap(e,p)<=r&&clearShot(g,e,p)).sort((a,b)=>gap(e,a)-gap(e,b))[0]||null;
const rings=[[0,0],[16,0],[-16,0],[0,16],[0,-16],[20,17],[-20,17],[20,-17],[-20,-17]];
function clearPlacement(g,zone,xy,placed,r=10,playerMargin=26){
 if(zone.blocked(xy.x,xy.y,r)||gap(xy,MOONBLOSSOM_HEARTH.landing)<SAFE+38)return false;
 return ![...g.enemies.filter(e=>e.hp>0),...placed].some(e=>gap(e,xy)<actorRadius(e)+r+3)&&!g.players.some(p=>p.hp>0&&gap(p,xy)<playerMargin);
}
export function seedHiveBrood(g,zone){
 if(zone?.room!==MOONBLOSSOM_ROOM||!inRoom(g))return false;
 const t=g.trainTest,seeds=t.gardenFlooSeeded??={};
 if(seeds[HIVE_BROOD_KEY]||(t.broodRetryAt||0)>t.time)return false;
 const placed=[];
 for(const spec of HIVE_BROOD_SPAWNS){
  const spot=rings.map(([dx,dy])=>({x:spec.x+dx,y:spec.y+dy})).find(p=>clearPlacement(g,zone,p,placed));
  if(!spot){t.broodRetryAt=t.time+.5;return false;}
  placed.push({...spot,kind:HIVE_EGG_KIND,broodEggKey:spec.key});
 }
 for(const spec of placed)spawnMoonblossomBrood(g,spec,true);
 seeds[HIVE_BROOD_KEY]=true;delete t.broodRetryAt;return true;
}
export function spawnMoonblossomBrood(g,spec,egg=true){
 const kind=egg?HIVE_EGG_KIND:HIVE_SKITTER_KIND,stats=creatures[kind].stats,key=spec.broodEggKey??spec.key;
 const e={...spec,id:g.nextId++,kind,skin:kind,broodEggKey:key,group:'moonblossom-'+key,gardenZone:MOONBLOSSOM_ROOM,
 homeX:spec.x,homeY:spec.y,hp:stats.hp,maxHp:stats.hp,damage:egg?0:stats.damage,speed:egg?0:stats.speed,stationary:egg,egg,state:egg?'idle':'hunt',
 faceX:0,faceY:1,step:0,attack:0,cooldown:0,flash:0,broodPhase:egg?'closed':'idle',broodAge:0,broodDuration:0,broodLinger:0};
 g.configureCreature(e,false);g.enemies.push(e);return e;
}
export function hiveBroodShells(g){return inRoom(g)?Object.values(g.trainTest.hiveBroodShells||{}):[];}
function landing(g,e,p){
 const fx=p?(p.x-e.x)/Math.max(1,gap(e,p)):0,fy=p?(p.y-e.y)/Math.max(1,gap(e,p)):1;
 const a=Math.atan2(fy,fx),steps=[];
 for(const radius of [22,16,30,36])for(const offset of [0,Math.PI/2,-Math.PI/2,Math.PI,Math.PI/4,-Math.PI/4,Math.PI*3/4,-Math.PI*3/4])steps.push([Math.cos(a+offset)*radius,Math.sin(a+offset)*radius]);
 const blocked=(x,y)=>moonblossomBlocked(x,y,4.5);
 return steps.map(([dx,dy])=>({x:e.x+dx,y:e.y+dy})).find(q=>!blocked(q.x,q.y)&&segmentOpen(e,q,blocked,3,true)&&gap(q,MOONBLOSSOM_HEARTH.landing)>SAFE&&
   !g.enemies.some(a=>a!==e&&a.hp>0&&gap(a,q)<actorRadius(a)+5)&&!g.players.some(a=>a.hp>0&&gap(a,q)<14))||{x:e.x,y:e.y};
}
function hatch(g,e,target){
 const t=g.trainTest,shells=t.hiveBroodShells??={};
 // No separate actor ID: normal room actor snapshot and seed flag prevent
 // a saved, departed or divided party from hatching the same pod twice.
 shells[e.broodEggKey]??={key:e.broodEggKey,x:e.x,y:e.y};
 const to=landing(g,e,target),stats=creatures[HIVE_SKITTER_KIND].stats;
 const from={x:e.x,y:e.y};if(gap(from,to)>.1)face(e,to);
 Object.assign(e,{kind:HIVE_SKITTER_KIND,skin:HIVE_SKITTER_KIND,stationary:false,egg:false,hp:stats.hp,maxHp:stats.hp,speed:stats.speed,damage:stats.damage,
  state:'hunt',attack:0,cooldown:1.1,flash:0,broodPhase:'pop',broodAge:0,broodDuration:BROOD_POP,broodFrom:from,broodTo:to,broodLift:0,born:true});
 delete e.sprite;delete e.hatchSprite;delete e.broodLinger;delete e.broodTargetId;delete e.rooted;delete e.stun;delete e.frozen;
 g.configureCreature(e,false);g.onSound?.('magic',e);put(g,e,'!', '#cbd9b0');
}
function tickEgg(g,e,dt){
 e.moving=false;e.attack=0;e.flash=Math.max(0,(e.flash||0)-dt);e.hit=Math.max(0,(e.hit||0)-dt);
 if(e.hp<=0)return true;
 const target=look(g,e);
 if(e.broodPhase==='peel'){
  e.broodAge=Math.min(BROOD_PEEL,(e.broodAge||0)+dt);
  if(e.broodAge>=BROOD_PEEL)hatch(g,e,target);
  return true;
 }
 // A player outside LOS or range resets the linger rather than quietly
 // qualifying from across a wall or resuming a nearly-complete timer.
 if(!target){e.broodLinger=0;align(e,'closed');return true;}
 if(e.broodPhase!=='wiggle'){align(e,'wiggle');e.broodLinger=0;put(g,e,'…','#d8d8a0');}
 e.broodAge=(e.broodAge||0)+dt;e.broodLinger=Math.min(BROOD_LINGER,(e.broodLinger||0)+dt);
 if(e.broodLinger>=BROOD_LINGER){align(e,'peel',BROOD_PEEL);g.onSound?.('magic',e);}
 return true;
}
function move(g,e,target,dt,speed=1){
 const dist=face(e,target);if(dist<.5||e.rooted>0)return false;
 const pace=e.speed;e.speed=pace*speed;
 let moved=0;
 try{
  // Keep a body-aware local route around the actual fixtures rather than
  // alternating a projectile ray with incompatible navigation waypoints.
  moved=moveMoonblossomSkitter(g,e,target,dt,speed!==1);
 }finally{e.speed=pace;}
 return !!moved;
}
function recover(e){
 align(e,'recover',RECOVERY);e.attack=0;e.state='recover';e.cooldown=RECOVERY+.25;delete e.broodTargetId;delete e.broodAimX;delete e.broodAimY;
}
function tickSkitter(g,e,dt,targets){
 if(e.hp<=0){align(e,'death',.55);e.moving=false;e.attack=0;return true;}
 if(e.faction==='ally'||e.allyOwner!=null||e.controlledBy!=null)return false;
 for(const k of ['flash','hit','stun','frozen','sleeping','rooted','cooldown','attack'])e[k]=Math.max(0,(e[k]||0)-dt);
 e.broodAge=(e.broodAge||0)+dt;e.moving=false;
 if(e.broodPhase==='pop'){
  const u=Math.min(1,e.broodAge/BROOD_POP);e.broodLift=Math.sin(u*Math.PI)*9;
  const to=e.broodTo,from=e.broodFrom;if(to&&from){
   const goal={x:from.x+(to.x-from.x)*u,y:from.y+(to.y-from.y)*u};
   const d=gap(e,goal);if(d>.05){face(e,goal);g.moveActor(e,e.faceX*d,e.faceY*d);}
  }
  if(u>=1){align(e,'idle');delete e.broodLift;delete e.broodTo;delete e.broodFrom;}
  return true;
 }
 if(e.state==='snared'){e.timer-=dt;if(e.timer<=0)e.hp=0;return true;}
 if(e.stun>0||e.frozen>0||e.sleeping>0){if(['windup','swipe'].includes(e.broodPhase))recover(e);return true;}
 if(e.rooted<=0){const trap=nearbyEnemyTrap(g,e);if(trap&&trap.variant!=='slow'){triggerEnemyTrap(g,e,trap);return true;}}
 const valid=targets.filter(p=>legal(g,e,p)&&gap(home(e),p)<LEASH&&gap(e,p)<(p.id===e.broodChaseId?185:150));
 const chosen=valid.sort((a,b)=>gap(e,a)-gap(e,b))[0];
 if(chosen)e.broodChaseId=chosen.id;else delete e.broodChaseId;
 if(e.broodPhase==='windup'){
  e.state='windup';e.faceX=e.broodAimX;e.faceY=e.broodAimY;
  const victim=valid.find(p=>p.id===e.broodTargetId);
  if(!victim){recover(e);return true;}
  if(e.broodAge>=WINDUP){
   align(e,'swipe',SWIPE);e.state='attack';e.attack=SWIPE;
   const d=gap(e,victim)||1,dot=((victim.x-e.x)*e.faceX+(victim.y-e.y)*e.faceY)/d;
   if(d<=ATTACK&&dot>=.48&&enemyAirContactCanReach(e,victim)&&clearShot(g,e,victim))g.hurt(victim,e.damage,e);
  }
  return true;
 }
 if(e.broodPhase==='swipe'){if(e.broodAge>=SWIPE)recover(e);return true;}
 if(e.broodPhase==='recover'&&e.broodAge<RECOVERY)return true;
 e.state='hunt';
 if(chosen){
  const d=face(e,chosen);
  if(d<=ATTACK-1&&e.cooldown<=0&&clearShot(g,e,chosen)&&requestEnemyGroupTurn(g,e,chosen)){
   align(e,'windup',WINDUP);e.broodTargetId=chosen.id;e.broodAimX=e.faceX;e.broodAimY=e.faceY;return true;
  }
  if((d>ATTACK-1||!clearShot(g,e,chosen))&&move(g,e,chosen,dt)){align(e,'run');e.moving=true;return true;}
 }else if(gap(e,home(e))>16&&move(g,e,home(e),dt,.55)){align(e,'walk');e.moving=true;return true;}
 align(e,'idle');return true;
}
export function tickHiveBrood(g,e,dt,targets=g.players){
 if(!hiveBroodKind(e.kind))return false;
 if(!inRoom(g)){e.moving=false;return true;}
 return e.kind===HIVE_EGG_KIND?tickEgg(g,e,dt):tickSkitter(g,e,dt,targets);
}
