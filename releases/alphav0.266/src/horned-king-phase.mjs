import {creatures} from './definitions.mjs';
import {clearShot,collisionOffset} from './navigation.mjs';

export const HORNED_KING_HEAL_CHARGES=3;
const SUMMON_DURATION=.85,ROLES=['guard-a','guard-b','priest'];
const hostile=a=>a.hp>0&&!['ally','neutral'].includes(a.faction)&&!a.controlledBy&&!a.hunterPet&&!a.pet;
const sameRoom=(a,b)=>(a.room??null)===(b.room??null);
const now=g=>Number(g.time)||0;
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));

function safeSummonSpot(g,boss,role){
 const facing=Math.atan2(boss.faceY||0,boss.faceX||1);
 // The two guards flank his shoulders; the priest prefers the rear.
 const angle=facing+({ 'guard-a':-Math.PI*.5,'guard-b':Math.PI*.5,priest:Math.PI }[role]||0);
 const probe={kind:role==='priest'?'skeleton_wizard':'skeleton',room:boss.room};
 for(const radius of [60,92,126,168,216]){
  for(let i=0;i<12;i++){
   const shift=i===0?0:Math.ceil(i/2)*(i%2?1:-1)*Math.PI/6;
   const x=boss.x+Math.cos(angle+shift)*radius,y=boss.y+Math.sin(angle+shift)*radius;
   if(!g.trainTest&&g.mapMode!=='boundless'&&(x<30||x>1570||y<30||y>1570))continue;
   if((g.players||[]).some(a=>sameRoom(a,boss)&&a.hp>0&&Math.hypot(a.x-x,a.y-y)<32))continue;
   if((g.enemies||[]).some(a=>sameRoom(a,boss)&&a.hp>0&&Math.hypot(a.x-x,a.y-y)<38))continue;
   if(g.blocked?.(x,y,11,false,false,false,collisionOffset(g,probe),0,false,probe))continue;
   if(g.projectileBlocked&&!clearShot(g,boss,{x,y},3))continue;
   return {x,y};
  }
 }
 return null;
}
function summonOne(g,boss,role,position,readyAt){
 const priest=role==='priest',kind=priest?'skeleton_wizard':'skeleton',cfg=creatures[kind];
 const factor=clamp((boss.maxHp||480)/480,.8,1.5),hp=Math.round((priest?108:84)*factor);
 const dx=boss.x-position.x,dy=boss.y-position.y,d=Math.hypot(dx,dy)||1;
 const equipment=priest?{head:'skeleton_skull',chest:'warlock_robe',pants:'warlock_trousers',cape:'nightcourt_cloak',hand1:'keeper_staff',hand2:null}:{hand1:'sword'};
 const unit={...cfg.stats,kind,skin:kind,id:g.nextId++,group:boss.group,
  name:priest?'Skeleton Priest':'Royal Skeleton Guard',summonedBy:boss.id,hornedKingOwner:boss.id,hornedKingRole:role,
  room:boss.room,x:position.x,y:position.y,hp,maxHp:hp,faction:'enemy',speed:priest?48:64,damage:Math.round((priest?16:13)*factor),
  state:'hunt',cooldown:1,attack:0,flash:0,step:0,dx:0,dy:0,faceX:dx/d,faceY:dy/d,moving:false,
  spawnReadyAt:readyAt,equipment,summonFootprint:true};
 if(priest){
  unit.hornedKingPriest=true;unit.priestHealCharges=HORNED_KING_HEAL_CHARGES;
  unit.mana=unit.maxMana=70;unit.manaRegen=2;unit.healCooldown=1.5;
 }
 // Preserve the real expedition room/layer so these are not orphan spawns.
 for(const field of ['worldLayer','expeditionLayer','expeditionReality','realm','activeRoom','mapleWest'])if(boss[field]!==undefined)unit[field]=boss[field];
 g.configureCreature?.(unit,false);
 g.enemies.push(unit);
 return unit.id;
}
function fillSlots(g,boss,phase){
 let changed=false;
 for(const role of ROLES){
  if(phase.slots[role]!=null)continue;
  const spot=safeSummonSpot(g,boss,role);
  if(!spot)continue;
  phase.slots[role]=summonOne(g,boss,role,spot,Math.max(phase.readyAt,now(g)+.35));changed=true;
 }
 return changed;
}
// Called once per living boss's combat tick, before stun/flinch/legacy AI.
// Saved actor fields are the durable ledger: defeated/removed summons are
// never recreated and healing back across half health never retriggers it.
export function tickHornedKingPhase(g,boss,dt,setPhase){
 if(boss?.kind!=='skeleton_boss'||boss.practiceTarget||!hostile(boss)||boss.defeated||!Number.isFinite(boss.maxHp)||boss.maxHp<=0)return false;
 const time=now(g);
 let phase=boss.hornedKingPhase;
 if(!phase){
  if(boss.hp>boss.maxHp*.5||boss.spawnReadyAt>time)return false;
  if(boss.group==null)boss.group=g.nextId++;
  phase=boss.hornedKingPhase={triggeredAt:time,readyAt:time+SUMMON_DURATION,slots:{},attempts:1,nextTry:time+.4,casting:true};
  boss.attack=0;boss.moving=false;boss.summonPulse=SUMMON_DURATION;
  setPhase?.(boss,'recover',SUMMON_DURATION);
  g.effects?.push({x:boss.x,y:boss.y-44,text:'RISE, MY GUARD!',color:'#c5a5ef',life:2});
  g.message?.('The Horned King calls his royal guard and Skeleton Priest!');
  g.onSound?.('magic',boss);
  fillSlots(g,boss,phase);
  g.persist?.();
 }else if(phase.attempts<12&&ROLES.some(role=>phase.slots?.[role]==null)&&time>=phase.nextTry){
  const changed=fillSlots(g,boss,phase);phase.attempts++;phase.nextTry=time+.4;
  if(changed)g.persist?.();
 }
 if(phase.casting&&time<phase.readyAt){
  boss.summonPulse=Math.max(0,phase.readyAt-time);
  boss.animationAction='cast';boss.poseTime=Math.max(0,time-phase.triggeredAt);boss.moving=false;boss.attack=0;
  return true;
 }
 if(phase.casting){
  phase.casting=false;boss.summonPulse=0;
  if(boss.animationAction==='cast'){delete boss.animationAction;delete boss.poseTime;}
 }
 return false;
}
export function hornedPriestTarget(priest,target){
 return !!target&&hostile(target)&&sameRoom(priest,target)&&
  (target.id===priest.hornedKingOwner&&target.kind==='skeleton_boss'||target.hornedKingOwner===priest.hornedKingOwner&&target!==priest);
}
export const hornedPriestCanHeal=(priest,target)=>!priest.hornedKingPriest||
  (priest.priestHealCharges>0&&hornedPriestTarget(priest,target));
export const hornedPriestHealAmount=target=>Math.min(38,Math.max(16,Math.round(target.maxHp*.1)));
