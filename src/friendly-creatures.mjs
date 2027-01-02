import {trainCombatSheltered} from './train-combat-shelter.mjs';
import {damageDebug,traceCircle} from './damage-range-debug.mjs';
import {creatures} from './definitions.mjs';
import {damageEnemy} from './enemy-damage.mjs';
import {clearShot,navigateEnemy,flies} from './navigation.mjs';
import {companionMovement} from './companion-locomotion.mjs';
import {FOX_ATTACKS,FOX_BITE_COOLDOWN,isFox} from './fox-attack-motion.mjs';
import {stationaryCreature,creatureEgg} from './stationary-creatures.mjs';
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

export function befriendCreature(actor,owner,source='regular'){
 if(!actor||actor.kind==='moonblossom_stalker'||actor.hp<=0||actor.allyOwner!=null||actor.practiceTarget||actor.wildSlimeRole||actor.smokeMonsterRole||actor.runeboundCat||actor.kind==='bee_hive'||creatureEgg(actor))return false;
 Object.assign(actor,{faction:'ally',allyOwner:owner,petCharmSource:source,aggro:false,state:'idle',timer:0,moving:false,attack:0,animationAction:null,poseTime:null,motionDuration:null});
 if(['succubus','succubus_humanoid'].includes(actor.kind))Object.assign(actor,{succubusAttack:null,succubusWindup:0,succubusFlightHeight:0,succubusFlying:false});
 if(actor.kind==='imp')Object.assign(actor,{impWindup:0,impAim:null});
 if(actor.kind==='zombie')Object.assign(actor,{zombieWindup:0,zombieAim:null,zombieTarget:null});
 if(['succubus','succubus_humanoid','imp','zombie'].includes(actor.kind))actor.humanoidTrapRecovery=false;
 for(const key of ['playerFrame','animationProgress','animationTime','stateAge','night','stampeding','pounce','vx','vy','foxAllyAttack','foxWildAttack','foxBiteCooldown'])delete actor[key];
 actor.step=Number.isFinite(actor.step)?actor.step:0;
 return true;
}

// Allies need the same transient-state upkeep as hostiles. Skipping it used to
// leave friendship-wand cats permanently flashing, biting or mid-pounce.
export function tickFriendlyCreature(g,e,dt,cfg=creatures[e.kind]){
 if(creatureEgg(e)){e.faction=cfg?.faction||'enemy';delete e.allyOwner;delete e.controlledBy;e.moving=false;return;}
 if(e.controlledBy)return;
 const finish=companionMovement(e,dt);
 try{return tickFriendly(g,e,dt,cfg);}finally{finish();}
}
function tickFriendly(g,e,dt,cfg){
 e.moving=false;
 for(const key of ['flash','hit','attack','summonPulse','healEffect','frozen','throwTime','cooldown','invuln','stun'])e[key]=Math.max(0,(e[key]||0)-dt);
 const owned=e.allyOwner!==undefined&&e.allyOwner!==null;
 const owner=owned?g.players.find(p=>p.id===e.allyOwner&&p.hp>0&&!p.room):null;
 e.state=e.attack>0?'attack':'idle';e.animationAction=null;e.poseTime=null;
 // Also migrate already-charmed actors from older saved sessions.
 for(const key of ['playerFrame','animationProgress','animationTime','night'])delete e[key];
 if(owner&&trainCombatSheltered(g,owner)){delete e.foxAllyAttack;e.attack=0;e.state='idle';e.animationAction=null;e.poseTime=null;return;}
 if(isFox(e)){
  e.foxBiteCooldown=Math.max(0,(e.foxBiteCooldown||0)-dt);
  const a=e.foxAllyAttack;
  if(a){
   if(e.frozen>0||e.stun>0||owned&&!owner){delete e.foxAllyAttack;e.attack=0;return;}
   const spec=FOX_ATTACKS[a.action];
   a.elapsed=Math.min(spec.duration,a.elapsed+dt);
   Object.assign(e,{faceX:a.faceX,faceY:a.faceY,moving:false,state:'attack',animationAction:a.action,poseTime:a.elapsed/spec.duration,attack:spec.duration-a.elapsed});
   if(!a.hit&&a.elapsed>=spec.duration*spec.contact){
    a.hit=true;const target=g.enemies.find(q=>q.id===a.targetId&&q.hp>0&&!q.defeated&&q.faction!=='ally');
    if(damageDebug.player)traceCircle(g,'player',e.x,e.y,a.range,'Fox ally '+a.action,e);
    if(target&&distance(e,target)<=a.range&&clearShot(g,e,target)){damageEnemy(target,a.action==='bite'?(e.damage||10):Math.max(1,Math.round((e.damage||10)*.78)));target.killedBy=e.allyOwner;}
   }
   if(a.elapsed>=spec.duration){delete e.foxAllyAttack;e.attack=0;e.cooldown=spec.settle;e.state='idle';e.animationAction=null;e.poseTime=null;}
   return;
  }
 }
 if(e.frozen>0||owned&&!owner)return;
 const beh=cfg?.behaviors||{};
 let target=null,nearest=Infinity;
 if(!e.holidayReindeer&&(!owner||distance(e,owner)<280))for(const q of g.enemies){
  if(q===e||q.hp<=0||q.defeated||q.practiceTarget||q.smokeMonsterRole||['ally','neutral'].includes(q.faction)||['ally','neutral'].includes(creatures[q.kind]?.faction))continue;
  if(owner&&distance(owner,q)>220)continue;
  const d=distance(e,q);if(d<nearest){nearest=d;target=q;}
 }
 if(e.holidayReindeer){e.attack=0;e.state='idle';e.swimming=false;delete e.reindeerTargetId;}
 const goal=target||owner;
 if(!goal)return;
 const d=distance(e,goal),stop=e.holidayReindeer?32:target?(isFox(e)?28:38):65;
 // Owned creatures follow even when their wild species is non-hunting (for
 // example fox kits, penguins and other peaceful wildlife). Only pursue a
 // separate target when that species has its hunt behavior.
 if(d>stop&&((owned&&!target)||beh.hunt)&&!stationaryCreature(e)){
  const oldX=e.x,oldY=e.y;
  if(!flies(e)&&(g.house||(e.followRouteUntil||0)>(g.time||0)))navigateEnemy(g,e,goal,dt);
  else {const step=Math.min(d-stop,(e.speed||60)*dt),moved=g.moveActor(e,(goal.x-e.x)/(d||1)*step,(goal.y-e.y)/(d||1)*step,flies(e));if(!flies(e)&&moved<step*.3)e.followRouteUntil=(g.time||0)+1.5;}
  // Face actual travel; idle actors keep their last facing instead of jittering.
  if(e.moving){const travelled=Math.hypot(e.x-oldX,e.y-oldY)||1;e.faceX=(e.x-oldX)/travelled;e.faceY=(e.y-oldY)/travelled;e.state='hunt';}
 }
  if(target&&distance(e,target)<(isFox(e)?35:65)&&e.cooldown<=0&&beh.melee&&clearShot(g,e,target)){
  if(isFox(e)){
   const d=distance(e,target)||1,action=e.foxBiteCooldown<=0?'bite':'swipe';
   e.foxAllyAttack={action,elapsed:0,hit:false,range:35,faceX:(target.x-e.x)/d,faceY:(target.y-e.y)/d,targetId:target.id};
   if(action==='bite')e.foxBiteCooldown=FOX_BITE_COOLDOWN;
   Object.assign(e,{faceX:e.foxAllyAttack.faceX,faceY:e.foxAllyAttack.faceY,moving:false,state:'attack',animationAction:action,poseTime:0,attack:FOX_ATTACKS[action].duration});
   g.onSound?.('attack',e);return;
  }
  const range=distance(e,target)||1;e.faceX=(target.x-e.x)/range;e.faceY=(target.y-e.y)/range;
  if(damageDebug.player)traceCircle(g,'player',e.x,e.y,65,'Charmed ally strike',e);
  damageEnemy(target,e.damage||10);target.killedBy=e.allyOwner;
  e.cooldown=1;e.attack=.34;e.state='attack';
 }
}
