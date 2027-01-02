// Bounded local encounter, persisted independently of cosmetic creep. Only
// the actual living original queen can authorize a new wall emergence.
import {actorRadius,segmentOpen} from './navigation.mjs';
import {MOONBLOSSOM_ROOM,MOONBLOSSOM_HEARTH,moonblossomBlocked} from './moonblossom-sanctum-layout.mjs';
import {HIVE_VENTS,HIVE_EXPANSION_SEEDS} from './moonblossom-hive-expansion-layout.mjs';
import {spawnMoonblossomAlien,MOONBLOSSOM_HIVE_KEY} from './moonblossom-hive-ai.mjs';
import {spawnMoonblossomBrood} from './moonblossom-hive-brood.mjs';
export const HIVE_ENCOUNTER_LIMIT=22,HIVE_WAVE_MOBILE_LIMIT=15;
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const active=g=>g.trainTest?.design?.activeRoom===MOONBLOSSOM_ROOM&&!g.trainTest.activeTwilightReality;
const queen=e=>e.kind==='xeno_queen'&&e.xenoSpawnId==='hive-queen';
const live=e=>e.hp>0&&!e.room&&!e.defeated&&e.faction!=='ally'&&e.allyOwner==null&&e.controlledBy==null;
const eligible=p=>p.hp>0&&!p.room&&!p.defeated&&!p.disconnected&&!p.lobbyDisconnected&&!p.spectator&&!p.unavailable&&p.fate!=='ghost'&&gap(p,MOONBLOSSOM_HEARTH.landing)>90;
const offsets=[[0,0],[16,0],[-16,0],[0,16],[0,-16],[20,16],[-20,16],[20,-16],[-20,-16]];
const runtime=new WeakMap();
function makeState(t){return t.moonblossomHiveExpansion??={version:1,seeded:[],serial:0,cursor:0,nextAt:t.time+10,queenDefeated:false};}
function markDead(g,s){if(!s.queenDefeated){s.queenDefeated=true;delete s.pending;}}
export function noteMoonblossomQueenDefeat(g,e){
 if(active(g)&&queen(e)&&e.hp<=0)markDead(g,makeState(g.trainTest));
}
function clear(g,xy,r,margin=36){
 return !moonblossomBlocked(xy.x,xy.y,r)&&gap(xy,MOONBLOSSOM_HEARTH.landing)>115&&
  !g.enemies.some(e=>live(e)&&gap(e,xy)<actorRadius(e)+r+4)&&!g.players.some(p=>p.hp>0&&!p.room&&gap(p,xy)<margin);
}
function spawnSeed(g,s,spec){
 if(s.seeded.includes(spec.key))return false;
 const r=spec.kind==='hive_skitterling'?4.5:10;
 const p=offsets.map(([dx,dy])=>({x:spec.x+dx,y:spec.y+dy})).find(p=>clear(g,p,r,30));
 if(!p)return false;
 if(spec.kind==='xeno_stalker')spawnMoonblossomAlien(g,{...spec,...p},0);
 else spawnMoonblossomBrood(g,{...spec,...p},spec.kind==='hive_brood_egg');
 s.seeded.push(spec.key);return true;
}
export function tickMoonblossomHiveExpansion(g,zone){
 if(!active(g)||zone?.room!==MOONBLOSSOM_ROOM)return;
 const t=g.trainTest;if(!t.gardenFlooSeeded?.[MOONBLOSSOM_HIVE_KEY])return;
 const s=makeState(t);
 // Old saves with completed original seed flag but no living queen are
 // already completed. Never silently resurrect the queen or new brood.
 const q=g.enemies.find(e=>queen(e)&&live(e));
 if(!q){markDead(g,s);return;}
 if(s.queenDefeated)return;
 const now=Number(t.time)||0,previous=runtime.get(t)??-Infinity;
 if(now<previous+.25&&now>=previous)return;
 runtime.set(t,now);
 s.seeded=Array.isArray(s.seeded)?s.seeded.filter(a=>HIVE_EXPANSION_SEEDS.some(v=>v.key===a)).slice(0,HIVE_EXPANSION_SEEDS.length):[];
 let count=g.enemies.filter(live).length;const limit=HIVE_ENCOUNTER_LIMIT-(g.enemies.some(e=>live(e)&&e.kind==="moonblossom_stalker")?0:1);
 if(s.seeded.length<HIVE_EXPANSION_SEEDS.length){
  // At most two authored additions per quarter-second, never a giant
  // initial-frame spawn or a retry that duplicates an existing durable ID.
  let added=0;for(const spec of HIVE_EXPANSION_SEEDS){if(count>=limit||added>=2)break;if(spawnSeed(g,s,spec)){count++;added++;}}
  if(added)g.persist?.();
 }
 const players=g.players.filter(eligible);if(!players.length){delete s.pending;s.nextAt=Math.max(Number(s.nextAt)||0,now+5);return;}
 const mobile=g.enemies.filter(e=>live(e)&&!e.stationary&&e.kind!=='hive_brood_egg').length;
 const canSpawn=count<limit&&mobile<HIVE_WAVE_MOBILE_LIMIT;
 if(s.pending){
  if(!canSpawn){delete s.pending;s.nextAt=now+3;return;}
  if(now<s.pending.due)return;
  const v=HIVE_VENTS.find(v=>v.id===s.pending.vent);
  delete s.pending;
  if(!v||!players.some(p=>gap(p,v.exit)<245)||!clear(g,v.spawn,10,56)||!clear(g,v.exit,10,44)||!segmentOpen(v.spawn,v.exit,(x,y)=>moonblossomBlocked(x,y,10),3,true)){s.nextAt=now+4;return;}
  const id='vent-'+v.id+'-'+(++s.serial);
  const e=spawnMoonblossomAlien(g,{key:id,kind:'xeno_stalker',...v.spawn},s.serial);
  e.homeX=v.exit.x;e.homeY=v.exit.y;e.hiveVentEmergence={to:{...v.exit},age:0,duration:.60};e.xenoCooldown=1.6;
  s.nextAt=now+11+Math.min(4,mobile*.25);
  g.onSound?.('magic',e);g.persist?.();return;
 }
 if(!canSpawn||now<(Number(s.nextAt)||0))return;
 for(let i=0;i<HIVE_VENTS.length;i++){
  const index=(Math.max(0,Number(s.cursor)||0)+i)%HIVE_VENTS.length,v=HIVE_VENTS[index];
  if(!players.some(p=>gap(p,v.exit)<245&&gap(p,v.spawn)>56)||!clear(g,v.spawn,10,56)||!clear(g,v.exit,10,44))continue;
  s.cursor=(index+1)%HIVE_VENTS.length;s.pending={vent:v.id,due:now+1.35};g.onSound?.('magic',v);return;
 }
 s.nextAt=now+2;
}
