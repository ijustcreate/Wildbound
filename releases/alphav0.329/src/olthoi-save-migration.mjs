// The original crab-like Olthoi are retired. This is a one-way save-data
// compatibility map, not a creature definition or a spawn catalog.
import {OLTHOI_FIELDS,OLTHOI_RETIRED_CASTES,OLTHOI_RETIRED_HOME_KEYS,isRetiredOlthoiKind} from './olthoi-island-layout.mjs';
const homeInfo=k=>OLTHOI_RETIRED_HOME_KEYS[k];
export function normalizeOlthoiSaves(g){
 const t=g.trainTest,groups=[g,...Object.values(g.houseWorlds?.worlds||{}),...Object.values(t?.expeditionRoomActors||{}),...Object.values(t?.wildBiomeRoomActors||{}),t?.alleyActors,t?.hollowActors,t?.hollowSurfaceActors];
 const seen=new Set(),actors=new Set();
 for(const layer of groups){
  if(!layer||seen.has(layer)||!Array.isArray(layer.enemies))continue;seen.add(layer);
  if(!layer.enemies.some(e=>isRetiredOlthoiKind(e?.kind)))continue;
  layer.enemies=layer.enemies.filter(e=>{
   if(!isRetiredOlthoiKind(e?.kind))return true;
   const src=e.kind,info=OLTHOI_RETIRED_CASTES[src];
   if(!info.replacement)return false; // retired surface queen, no reward/respawn
   if(actors.has(e))return true;actors.add(e);
   const v=OLTHOI_FIELDS[info.replacement],ratio=Number.isFinite(e.hp)?e.hp/Math.max(1,e.maxHp||info.hp):1;
   Object.assign(e,{kind:info.replacement,skin:info.replacement,name:v.name,displayName:v.name,aiKind:info.replacement,hp:ratio<=0?0:Math.max(1,Math.min(v.hp,Math.round(v.hp*ratio))),maxHp:v.hp,speed:v.speed,damage:v.damage});
   // Old species-specific windups cannot safely continue as a new caste.
   delete e.speciesCombat;delete e.animationAction;delete e.rigOverride;delete e.sprite;
   e.attack=0;e.cooldown=Math.max(.8,Number(e.cooldown)||0);
   if(['windup','active','recover','charge','attack'].includes(e.state))e.state='hunt';
   return true;
  });
 }
 // Dormant ordinary/alternate realm health is migrated exactly once.
 const records=[t?.wildBiomeSpawns,...Object.values(t?.expeditionRealityProgress||{}).map(p=>p?.wildBiomeSpawns)];
 for(const saved of new Set(records.filter(Boolean)))for(const [key,rec] of Object.entries(saved)){
  const info=homeInfo(key);if(!info||!rec||!info.replacement||rec.olthoiClassic)continue;
  if(Number.isFinite(rec.hp)){const v=OLTHOI_FIELDS[info.replacement];rec.hp=Math.max(1,Math.min(v.hp,Math.round(v.hp*rec.hp/info.hp)));}
  rec.olthoiClassic=true;
 }
}
// Every subsequent hibernation uses the new caste's HP scale. Kept separate
// from defeated timestamps and all unrelated records.
export function olthoiHibernationMarker(key){return homeInfo(key)?.replacement?{olthoiClassic:true}:{};}
