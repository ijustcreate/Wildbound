import {startBouncerHop,bouncerContactRadius} from './bouncer-locomotion.mjs';
import {tagSkeletalWeaponProjectile} from './skeletal-weapon-muzzle.mjs';
import {isSkeletalArcherKind} from './skeleton-equipment.mjs';
import {bossContact} from "./boss-hit-feedback.mjs";
import {applyTimedStatus} from './timed-status.mjs';
import {hostileDamageScene} from './twilight-enemy-damage.mjs';
import {damageDebug,traceCircle,traceCone} from './damage-range-debug.mjs';
import {hornedPriestCanHeal,hornedPriestHealAmount} from './horned-king-phase.mjs';
import {boardTableSupport} from './board-table.mjs';
import {rangedFootwork} from './ranged-footwork.mjs';
import {requestEnemyGroupTurn,enemyGroupBusy,enemyGroupPosition} from './enemy-group-combat.mjs';
import {creatures,rules} from './definitions.mjs';
import {enemyArrowFlightVz} from './enemy-flight-combat.mjs';
import {chooseEnemyTarget,allyInAttackLane} from './enemy-systems.mjs';
import {navigateEnemy,clearShot,collisionOffset} from './navigation.mjs';
import {tickJump,startJump} from './jumping.mjs';
import {enemyQuiver,retrieveEnemyArrows} from './arrow-supplies.mjs';
import {nearbyEnemyTrap,triggerEnemyTrap} from './enemy-traps.mjs';
import {navigateKitchenMonkey,tickKitchenDisposition} from './kitchen-monkeys.mjs';
import {tickBananaAttack} from './enemy-banana.mjs';
import {chargeContactRadius,chargeRecoveryTime,openChargeCounter} from './counterattack.mjs';
import {scoutRushContactRadius} from './olthoi-scout-flight.mjs';
import {forgetHiddenTarget} from './enemy-sight.mjs';
import {patrolTickTock,TICK_TOCK_SCALE,tickTockTargets} from './tick-tock-crocodile.mjs';
import {BATWOOD_EDGE} from './halloween-town-layout.mjs';
import {holidayWorldPoint} from './holiday-size.mjs';
import {isWaterChannel,WATER_CHANNEL,waterChannelTick,wetElementalTrail,waterChannelReach} from './elemental-water-channel.mjs';
// Only the old shared-contact/charge routes are replaced. Bespoke bosses,
// wildlife, pack roles and user-edited AI retain their own controllers.
export const SPECIES_ATTACKS=Object.freeze({
 lion:{style:'rush',windup:.65,active:.46,recover:.9,range:165,speed:310,width:27},
 tiger:{style:'rush',windup:.72,active:.42,recover:1.05,range:175,speed:330,width:30},
 white_lion:{style:'rush',windup:.8,active:.55,recover:1.15,range:205,speed:300,width:30},
 boar:{style:'rush',windup:.56,active:.58,recover:1.15,range:210,speed:295,width:25},
 crocodile:{style:'rush',windup:.82,active:.28,recover:1.35,range:105,speed:260,width:31},
 snake:{style:'rush',windup:.88,active:.22,recover:.8,range:92,speed:300,width:19},
 bat:{style:'rush',windup:.46,active:.38,recover:.65,range:170,speed:290,width:22,fly:true},
 wasp:{style:'rush',windup:.52,active:.32,recover:.9,range:155,speed:345,width:24,fly:true},
 tsetse:{style:'rush',windup:.75,active:.24,recover:1.15,range:120,speed:330,width:24,fly:true},
 olthoi_classic_worker:{style:'melee',windup:.36,active:.176,recover:.688,range:38,arc:.48},
 olthoi_classic_soldier:{style:'melee',windup:.448,active:.20,recover:.72,range:47,arc:.4},
 olthoi_classic_guard:{style:'combo',windup:.592,active:.272,recover:.952,range:60,arc:.22},
 olthoi_classic_scout:{style:'rush',windup:.408,active:.288,recover:.76,range:120,speed:312.5,width:16},
 olthoi_classic_queen:{style:'combo',windup:.768,active:.272,recover:1.2,range:76,arc:.12},
 jumping_spider:{style:'rush',windup:.46,active:.42,recover:.75,range:105,speed:230,width:26},
 beetle:{style:'melee',windup:.56,active:.18,recover:.95,range:41,arc:.55},
 monkey:{style:'melee',windup:.44,active:.16,recover:.65,range:44,arc:.35},
 skeleton:{style:'combo',windup:.56,active:.2,recover:.72,range:57,arc:.2},
 skeleton_unarmed:{style:'combo',windup:.36,active:.16,recover:.55,range:39,arc:.3},
 skeleton_boss:{style:'combo',windup:.72,active:.26,recover:1.1,range:74,arc:.05},
 krampus:{style:'melee',windup:.78,active:.2,recover:1.05,range:100,arc:.7},
 archer:{style:'ranged',windup:.74,active:.12,recover:.75,range:350},
 skeleton_armored_archer:{style:'ranged',windup:.74,active:.12,recover:.75,range:350},
 fire_elemental:{style:'spell',windup:.65,active:.12,recover:.8,range:320},
 water_elemental:{style:'spell',windup:.95,active:.12,recover:1.1,range:285},
 skeleton_caster:{style:'support',windup:.65,active:.2,recover:1,range:65,arc:.3},
 necromancer:{style:'support',windup:.8,active:.2,recover:1.1,range:72,arc:.3},
 skeleton_wizard:{style:'support',windup:.8,active:.12,recover:.95,range:420,arc:.3},
});
const crocRush=SPECIES_ATTACKS.crocodile;
const batwoodLimit=holidayWorldPoint('holiday-halloween',{x:0,y:BATWOOD_EDGE}).y;
const TICK_TOCK_RUSH={...crocRush,windup:1.2,active:.56,recover:1.75,speed:390,
 range:crocRush.range*TICK_TOCK_SCALE,width:crocRush.width*TICK_TOCK_SCALE};
import {tickWarden} from './vigil-fight.mjs';
export function speciesPhase(e,phase,duration){
 const old=e.speciesCombat||{};
 e.speciesCombat={phase,remaining:duration,duration,index:old.index||0,bowBash:old.bowBash,targetId:old.targetId,dx:e.faceX??0,dy:e.faceY??1,hits:[],interruptedUntil:old.interruptedUntil||0};
 e.state=phase==='active'?'charge':phase==='approach'?'hunt':phase;e.timer=e.motionDuration=duration;e.moving=false;
 return e.speciesCombat;
}
import {approachDelta} from './crowd-grid.mjs';
import {decision} from './simulation-cadence.mjs';
export function regularSkeletonAttack(base,e){
 const weapon=e.equipment?.hand1;
 if(weapon==='skeleton_long_axe')return {...base,windup:.79,active:.25,recover:1.04,range:74,arc:.05,damageScale:1.15};
 if(weapon==='stick')return {...base,windup:.42,active:.18,recover:.59,range:45,arc:.32,damageScale:.78};
 return base;
}
export function tickSpeciesCombat(g,e,dt,targets){
 let base=SPECIES_ATTACKS[e.kind]||(['beetle_amber','beetle_amethyst'].includes(e.kind)?SPECIES_ATTACKS.beetle:null);const cfg=creatures[e.kind];
 if(!base||e.combatRole||cfg?.edited&&!e.tickTockCrocodile&&!e.hornedKingPriest||e.faction==='ally'||e.controlledBy||e.hunterPet||e.pet)return false;
 if(e.hp<=0)return true;
 if(e.kind==='olthoi_classic_soldier'){
  e.classicSpitCooldown=Math.max(0,(e.classicSpitCooldown||0)-dt);
  const phase=e.speciesCombat?.phase,casting=phase==='windup'&&e.speciesCombat?.style==='ranged';
  const distance=Math.min(...targets.filter(p=>p.hp>0&&!p.room).map(p=>Math.hypot(p.x-e.x,p.y-e.y)));
  if(casting||(!phase||phase==='approach')&&distance>=78&&distance<176&&e.classicSpitCooldown<=0)
   base={style:'spell',windup:.608,active:.12,recover:.896,range:176};
 }
 if(e.kind==='skeleton')base=regularSkeletonAttack(base,e);
 if(e.kind==='snake'&&e.snakeVariant==='rattlesnake')base={...base,windup:1.08,active:.19,recover:1.16,range:78,speed:295,width:22};
 if(e.kind==='snake'&&e.snakeVariant==='kingsnake')base={...base,windup:.72,active:.18,recover:1,range:65,speed:270};
 if(isWaterChannel(e))base={...base,...WATER_CHANNEL};
 if(e.tickTockCrocodile){
  if(e.tickTockSleeping||!g.trainTest?.design.wildLands||g.trainTest.design.activeRoom)return true;
  base=TICK_TOCK_RUSH;targets=tickTockTargets(g,e,targets);
 }
 if(e.pianoPerch){
  const perch=e.pianoPerch;
  if(g.trainTest?.homesteadBoard?.roll)return true;
  perch.age+=dt;
  if(perch.age<.32)return true;
  const u=Math.min(1,(perch.age-.32)/.4);
  e.x=perch.x+(perch.landing.x-perch.x)*u;
  e.y=perch.y+(perch.landing.y-perch.y)*u;
  e.groundHeight=0;e.jumpHeight=(1-u)*(32+50*u);e.jumpVelocity=(18-100*u)/.4;
  if(u===1){delete e.pianoPerch;e.jumpVelocity=0;}
  return true;
 }
 // A rush or knockback can leave a lion inside the tabletop footprint.
 if(e.kind==='lion'&&e.fromWildboundBoard){
  const top=boardTableSupport(g,e.x,e.y);
  if(top>(e.jumpHeight||e.groundHeight||0)){
   e.groundHeight=top;e.jumpHeight=e.jumpVelocity=0;
  }
 }
 tickJump(e,dt,g,collisionOffset(g,e));
 // Existing restraint and disable behavior remains authoritative.
 if(e.state==='snared'){e.timer-=dt;if(e.timer<=0)e.hp=0;return true;}
 let disabled=false;for(const name of ['stun','frozen','sleeping'])if(e[name]>0){e[name]=Math.max(0,e[name]-dt);disabled=true;}
 const wasMoving=e.moving;
 e.flash=Math.max(0,(e.flash||0)-dt);e.attack=Math.max(0,(e.attack||0)-dt);e.cooldown=Math.max(0,(e.cooldown||0)-dt);e.moving=false;
 e.tacticTime=Math.max(0,(e.tacticTime||0)-dt);
 e.spitTime=Math.max(0,(e.spitTime||0)-dt);
 e.fireballsAttack=Math.max(0,(e.fireballsAttack||0)-dt);e.healEffect=Math.max(0,(e.healEffect||0)-dt);e.guardFlash=Math.max(0,(e.guardFlash||0)-dt);
 if(e.maxMana)e.mana=Math.min(e.maxMana,(e.mana??e.maxMana)+dt*(e.manaRegen??5));
 e.healCooldown=Math.max(0,(e.healCooldown??2)-dt);e.summonCooldown=Math.max(0,(e.summonCooldown??2)-dt);
 if(disabled){if(['windup','active'].includes(e.speciesCombat?.phase))speciesPhase(e,'recover',.8);e.pendingBanana=null;e.throwTime=0;return true;}
 const trap=nearbyEnemyTrap(g,e);
 if(trap){
  if(triggerEnemyTrap(g,e,trap))speciesPhase(e,'recover',e.timer);
  e.pendingBanana=null;e.throwTime=0;
  return true;
 }
 if(e.spawnReadyAt>g.time)return true;
 if(e.kind==='snake'&&e.snakeVariant==='kingsnake'&&!e.snakeProvoked){
  if(e.flash>0||e.hp<e.maxHp)e.snakeProvoked=true;
  else{const p=chooseEnemyTarget(g,e,targets);if(p){const dx=e.x-p.x,dy=e.y-p.y,d=Math.hypot(dx,dy)||1;if(d<105){const stride=Math.min(d,e.speed*.78*dt);const x=e.x,y=e.y;g.moveActor(e,dx/d*stride,dy/d*stride);e.faceX=dx/d;e.faceY=dy/d;e.moving=Math.hypot(e.x-x,e.y-y)>.01;e.state='hunt';}else e.state='idle';}else e.state='idle';return true;}
 }
 if(tickKitchenDisposition(g,e,dt))return true;
 if(e.kind==='bat'&&e.holidayTown==='holiday-halloween'){
  targets=targets.filter(target=>target.y<batwoodLimit);
  // The belfry garden is a refuge. Keep the existing rush and windup in the woods.
  if(e.y>batwoodLimit+16||!targets.length){
   if(e.speciesCombat?.phase!=='approach')speciesPhase(e,'approach',0);
   const dx=e.homeX-e.x,dy=e.homeY-e.y,distance=Math.hypot(dx,dy);
   if(distance>5){
    const stride=Math.min(distance,76*dt),x=e.x,y=e.y;
    g.moveActor(e,dx/distance*stride,dy/distance*stride,true);
    e.faceX=dx/distance;e.faceY=dy/distance;e.moving=e.x!==x||e.y!==y;
   }
   return true;
  }
 }
 // Preserve saved/externally interrupted legacy attacks on first adoption.
 if(!e.speciesCombat){
  const oldState=e.state,remaining=e.timer,faceX=e.faceX,faceY=e.faceY;
  const phase=oldState==='charge'?'active':['windup','recover'].includes(oldState)?oldState:'approach';
  const initial=speciesPhase(e,phase,phase==='approach'?0:Math.max(.05,Number(remaining)||base.windup));
  if(Number.isFinite(faceX))initial.dx=faceX;if(Number.isFinite(faceY))initial.dy=faceY;
  initial.style=base.style;initial.reach=base.range;initial.width=(base.width||13)*2;
 }
 if(isSkeletalArcherKind(e.kind)&&base.style==='ranged'&&enemyQuiver(e)<=0){
  const nearest=targets.filter(p=>p.hp>0&&!p.room).sort((a,b)=>Math.hypot(a.x-e.x,a.y-e.y)-Math.hypot(b.x-e.x,b.y-e.y))[0];
  if((!e.speciesCombat||e.speciesCombat.phase==='approach')&&nearest&&retrieveEnemyArrows(g,e,dt,{target:nearest}))return true;
  if(enemyQuiver(e)<=0)base={...base,style:'melee',windup:.55,active:.18,recover:.95,range:48,arc:.45};
 }
 const s=e.speciesCombat;
 if(e.vigilRole==='warden'&&tickWarden(g,e,dt,targets,speciesPhase))return true;
 // A snake abandons its bite when the target disappears beneath the surface.
 if(e.kind==='snake'&&(!targets.length||
   (s.phase==='windup'||s.phase==='active')&&s.targetId!=null&&!targets.some(p=>p.id===s.targetId))){
  forgetHiddenTarget(e);
  speciesPhase(e,'approach',0).targetId=undefined;
  e.dx=e.dy=0;
  return true;
 }
 if(s.phase==='recover'){
  s.remaining-=dt;e.timer=s.remaining;
  if(s.remaining<=0){const next=speciesPhase(e,'approach',0);next.index=(s.index+1)%3;e.cooldown=Math.max(e.cooldown||0,.28);}
  return true;
 }
 const locked=s.phase==='windup'||s.phase==='active'||!!e.pendingBanana;
 const targetId=e.pendingBanana?.targetId??s.targetId;
 const p=locked&&targetId!=null?targets.find(t=>t.id===targetId&&t.hp>0&&!t.room):chooseEnemyTarget(g,e,targets);
 if(!p){
  if(e.kind==='boar')delete e.boarAlerted;
  speciesPhase(e,locked?'recover':'approach',locked?base.recover:0);
  if(e.tickTockCrocodile&&!locked)patrolTickTock(g,e,dt);
  e.pendingBanana=null;e.throwTime=0;
  return true;
 }
 const d=Math.hypot(p.x-e.x,p.y-e.y)||1,dx=(p.x-e.x)/d,dy=(p.y-e.y)/d,beh=cfg?.behaviors||{};
 if(e.kind==='snake'&&e.snakeVariant==='rattlesnake'&&!locked&&d>130){e.state='idle';e.faceX=dx;e.faceY=dy;return true;}
 if(e.kind==='boar'&&!e.boarAlerted&&clearShot(g,e,p)){e.boarAlerted=true;g.onSound?.('boarSpot',e);}
 const finisher=base.style==='combo'&&s.index%3===2,attack={...base,windup:base.windup*(finisher?1.4:1),recover:base.recover*(finisher?1.35:1),range:base.range*(finisher?1.18:1)};
 if(beh.banana&&tickBananaAttack(g,e,p,dt,s.phase==='approach',cfg.stats))return true;
 if(s.phase==='retreat'){
  if(beh.hunt!==false){g.moveActor(e,-s.dx*e.speed*dt,-s.dy*e.speed*dt,base.fly);e.moving=true;}
  s.remaining-=dt;e.timer=s.remaining;if(s.remaining<=0)speciesPhase(e,'recover',.5);return true;
 }
 if(s.phase==='windup'){
  if(s.remaining>s.duration*.5){e.faceX=s.dx=dx;e.faceY=s.dy=dy;}
  if(isWaterChannel(e)){s.channel=true;s.reach=waterChannelReach(g,e,s);s.width=WATER_CHANNEL.width;}
  s.remaining-=dt;e.timer=s.remaining;
  if(s.remaining<=0){
   if(s.support){
    if(s.support==='heal'){
     const ally=g.enemies.find(a=>a.id===s.supportTarget&&a.hp>0&&a.group===e.group);
     if(ally&&hornedPriestCanHeal(e,ally)&&Math.hypot(ally.x-e.x,ally.y-e.y)<390&&clearShot(g,e,ally)&&(e.mana??12)>=12){
      const heal=e.hornedKingPriest?hornedPriestHealAmount(ally):e.kind==='skeleton_wizard'?Math.max(18,ally.maxHp*.28):e.kind==='necromancer'?34:22;
      const before=ally.hp;ally.hp=Math.min(ally.maxHp,ally.hp+heal);if(e.maxMana)e.mana-=12;
      if(e.hornedKingPriest&&ally.hp>before){e.priestHealCharges--;g.onSound?.('heal',e);}
      e.healCooldown=e.hornedKingPriest?7:e.kind==='skeleton_wizard'?20:6;e.healEffect=.8;
      g.effects?.push({x:ally.x,y:ally.y-28,text:'+',color:'#d4edaf',life:.6});
     }
    }else if(s.support==='summon'){g.summonNecromancerMinions?.(e);e.summonCooldown=Math.max(e.summonCooldown||0,4);}
    else if(s.support==='bolt'&&clearShot(g,e,{x:e.x+s.dx*d,y:e.y+s.dy*d})){
     g.arrows.push(tagSkeletalWeaponProjectile({id:g.nextId++,x:e.x,y:e.y,z:20,vx:s.dx*210,vy:s.dy*210,vz:enemyArrowFlightVz(p,d,210,0,rules.arrowGravity),damage:Math.max(1,e.damage-4),hostile:true,enemyDamageScene:hostileDamageScene(g,e),ice:true,...(e.duellingClubMatch&&{owner:e.id})},e,g.time,1));e.cooldown=2.8;
    }
    speciesPhase(e,'recover',base.recover);
   }else if(base.style==='spell'&&isWaterChannel(e)){
    const active=speciesPhase(e,'active',base.active);active.dx=s.dx;active.dy=s.dy;active.targetId=s.targetId;active.channel=true;active.width=base.width;active.reach=waterChannelReach(g,e,active);
    e.cooldown=cfg.stats.fireCooldown||2.4;
   }else if(base.style==='spell'&&e.kind==='olthoi_classic_soldier'){
    const lane={x:e.x+s.dx*d,y:e.y+s.dy*d};
    if(d<attack.range&&clearShot(g,e,p)&&clearShot(g,e,lane)&&!allyInAttackLane(g,e,s.dx,s.dy,d,15)){
     g.poisonShots??=[];g.poisonShots.push({x:e.x,y:e.y,vx:s.dx*178,vy:s.dy*178,life:1.45,damage:cfg.stats.poisonDamage,duration:cfg.stats.poisonDuration,enemyDamageScene:hostileDamageScene(g,e)});
     e.spitTime=.48;
    }
    speciesPhase(e,'recover',base.recover);e.cooldown=3.6;if(e.kind==='olthoi_classic_soldier')e.classicSpitCooldown=4.5;
   }else if(base.style==='spell'){
    if(clearShot(g,e,{x:e.x+s.dx*d,y:e.y+s.dy*d})){
     const water=e.kind==='water_elemental',angles=water?[-.2,0,.2]:[0],angle=Math.atan2(s.dy,s.dx);g.fireballs??=[];
     for(const offset of angles)g.fireballs.push({x:e.x,y:e.y,vx:Math.cos(angle+offset)*(water?150:190),vy:Math.sin(angle+offset)*(water?150:190),life:3.1,trail:0,damage:e.damage,burnDamage:cfg.stats.burnDamage,enemyDamageScene:hostileDamageScene(g,e),water,ice:water,...(e.duellingClubMatch&&{owner:e.id})});
     e.fireballsAttack=.45;
    }
    speciesPhase(e,'recover',base.recover);e.cooldown=cfg.stats.fireCooldown||2.4;
   }else if(base.style==='ranged'){
    const lane={x:e.x+s.dx*d,y:e.y+s.dy*d};
    if(enemyQuiver(e)>0&&d<attack.range&&clearShot(g,e,p)&&clearShot(g,e,lane)&&!allyInAttackLane(g,e,s.dx,s.dy,d,16)){
     g.arrows.push({id:g.nextId++,ammoType:'arrow',shaftLength:24,x:e.x,y:e.y,z:20,vx:s.dx*270,vy:s.dy*270,vz:enemyArrowFlightVz(p,d,270,45,rules.arrowGravity),damage:e.damage,hostile:true,enemyDamageScene:hostileDamageScene(g,e)});e.arrowsLeft--;e.attack=.3;
    }
    speciesPhase(e,'recover',base.recover);
   }else{const active=speciesPhase(e,'active',base.active);active.rushContact=false;if(e.kind==='boar')g.onSound?.('boarCharge',e);if(beh.jump&&base.style==='rush'&&!e.tickTockCrocodile){if(e.kind==='jumping_spider')startBouncerHop(e,true);else startJump(e);}}
  }return true;
 }
 if(s.phase==='active'){
  if(isWaterChannel(e)&&s.channel){waterChannelTick(g,e,s,dt,targets);s.remaining-=dt;e.timer=s.remaining;if(s.remaining<=0)speciesPhase(e,'recover',base.recover);return true;}
  let blocker;
  if(base.style==='rush'){
   const distance=base.speed*dt,steps=Math.max(1,Math.ceil(distance/4));let wall=false;
   s.rushContact??=s.hits.length>0;
   for(let k=0;k<steps&&!blocker;k++){
    const x=e.x,y=e.y;g.moveActor(e,s.dx*distance/steps,s.dy*distance/steps,base.fly);
    const stopped=Math.hypot(e.x-x,e.y-y)<distance/steps*.3;
    if(damageDebug.enemy)traceCircle(g,'enemy',e.x,e.y,e.kind==='snake'?Math.max(base.width,26):base.width,'Rush center • shield +8',e,'sample');
    for(const q of targets)if(!s.hits.includes(q.id)&&Math.hypot(q.x-e.x,q.y-e.y)<chargeContactRadius(e,q,e.kind==='snake'?Math.max(base.width,26):e.kind==='olthoi_classic_scout'?scoutRushContactRadius(e,q,base.width):e.kind==='jumping_spider'?bouncerContactRadius(e,q,base.width):base.width)&&clearShot(g,e,q)){
     if(damageDebug.enemy)traceCircle(g,'enemy',e.x,e.y,chargeContactRadius(e,q,e.kind==='snake'?Math.max(base.width,26):base.width),'Rush • resolved contact radius',e,'sample');
     s.hits.push(q.id);const hp=q.hp,impact=g.hurt(q,e.damage,e,{charge:true});
     if(impact==='caught'){blocker=q;break;}
     if(impact==='hit'||impact==='blocked')s.rushContact=true;
     if(e.kind==='tsetse'&&q.hp<hp&&q.hp>0)applyTimedStatus(q,'sleeping',2);
    }
    // Solid bodies can stop a rush on the same step that makes contact.
    if(stopped){wall=!s.rushContact&&!(beh.jump&&e.jumpHeight>0&&e.jumpVelocity>0);break;}
   }
   e.moving=true;if(wall)s.remaining=0;
   if(wall)e.speciesWallMiss=true;
  }else if(!s.struck&&1-s.remaining/Math.max(.01,s.duration)>=.3){
   s.struck=true;e.attack=base.active;
   if(damageDebug.enemy)traceCone(g,'enemy',e.x,e.y,attack.range,s.dx,s.dy,base.arc??.3,'Species melee • center test',e);
   for(const q of targets){const x=q.x-e.x,y=q.y-e.y,r=Math.hypot(x,y);if(r>attack.range||(x*s.dx+y*s.dy)/Math.max(1,r)<(base.arc??.3)||!clearShot(g,e,q))continue;
    const hp=q.hp,power=e.damage*(base.damageScale??1)*(finisher?1.25:1);if(e.kind==='olthoi_classic_queen')bossContact(g,e,q,power);else g.hurt(q,power,e);
    if(e.kind==='monkey'&&beh.steal!==false&&q.hp<hp&&q.traps>0){q.traps--;e.speciesStolen=true;}
   }
  }
  s.remaining-=dt;e.timer=s.remaining;
  if(s.remaining<=0||blocker){
   const opening=blocker?'caught':base.style==='rush'&&!s.rushContact?'missed':null;
   const recovery=attack.recover+(e.speciesWallMiss?.35:0);
   speciesPhase(e,e.speciesStolen?'retreat':'recover',e.speciesStolen?.75:chargeRecoveryTime(opening,recovery));
   if(opening)openChargeCounter(g,e,blocker||p,opening);
   e.speciesWallMiss=false;e.speciesStolen=false;if(beh.circle)e.tacticTime=1.2;
  }
  return true;
 }
 // Stagger approach decisions only. Trap, jump, cooldown, attack and
 // recovery timers above still use each fixed tick. Movement keeps its
 // elapsed time and moveActor checks every collision substep.
 if(g.enemies.length>=24&&s.phase==='approach'&&d>80&&!e.tickTockCrocodile&&
    !e.jumpHeight&&!e.attack&&!e.flash&&dt>0&&dt<=1/30&&Number.isFinite(g.time)){
  dt=approachDelta(g,e,dt);
  if(!dt){e.moving=wasMoving;return true;}
 }
 e.faceX=dx;e.faceY=dy;
 if(beh.jump&&base.style!=='rush'&&d>65&&d<180&&!e.jumpHeight)startJump(e);
 if(base.style==='support'){
  const ally=g.enemies.filter(a=>a!==e&&a.hp>0&&a.group===e.group&&a.hp<a.maxHp&&hornedPriestCanHeal(e,a)&&Math.hypot(a.x-e.x,a.y-e.y)<390).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0];
  const support=ally&&e.healCooldown<=0&&(e.mana??12)>=12?'heal':e.kind==='necromancer'&&e.summonCooldown<=0?'summon':e.kind==='skeleton_wizard'&&d<420&&e.cooldown<=0?'bolt':null;
  if(support&&(support==='summon'||clearShot(g,e,support==='heal'?ally:p))&&requestEnemyGroupTurn(g,e,p,{mode:support==='bolt'?'attack':'support',flightSpeed:support==='bolt'?210:0})){
   const next=speciesPhase(e,'windup',support==='summon'?1:base.windup);next.targetId=p.id;next.support=support;next.supportTarget=ally?.id;next.style='ranged';return true;
  }
 }
 if(base.style==='ranged'){
  const arrows=enemyQuiver(e);
  if(beh.hunt!==false&&(arrows<=0||d>=105)&&retrieveEnemyArrows(g,e,dt,{target:p}))return true;
  if(arrows<=0)return true;
 }
 const enabled=e.tickTockCrocodile||(base.style==='ranged'?beh.ranged!==false:base.style==='spell'?beh.fireball!==false:base.style==='rush'?beh.dash!==false:beh.melee!==false);
 // A healer without an escort has no long-range attack. Stop using the caster
 // retreat band once its group is gone, so cleanup becomes a fair staff duel.
 const backline=['ranged','spell'].includes(base.style)||base.style==='support'&&(e.kind!=='skeleton_caster'||g.enemies.some(a=>a!==e&&a.hp>0&&a.group===e.group));
 // Only movement uses this plan. Turn admission checks live state below.
 const {occupied,footwork}=decision(g,e,'formation',d,()=>({
  target:p,backline,occupied:enemyGroupBusy(g,e,p),footwork:backline?rangedFootwork(g,e,p):null
 }),plan=>plan.target===p&&plan.backline===backline);
 const circling=base.style==='rush'&&beh.circle&&d<220&&e.tacticTime>0;
 let targetVisible;
 // A queued attacker already checked its ray on entry. While the shared
 // attack slot is still occupied, avoid tracing that ray every tick. Once
 // available, visibility and turn admission are both checked immediately.
 const waiting=g.enemies?.length>=24&&occupied&&e.groupWait?.targetId===p.id&&
   e.groupWait?.mode==='attack'&&!e.groupTurn&&g.time<e.groupWaitingUntil;
 if(enabled&&!circling&&e.cooldown<=0&&d<(base.style==='support'?65:attack.range)&&
    (!waiting||!enemyGroupBusy(g,e,p))&&(targetVisible??=clearShot(g,e,p))&&requestEnemyGroupTurn(g,e,p,{rush:base.style==='rush',flightSpeed:base.style==='ranged'?270:base.style==='spell'?(e.kind==='water_elemental'?150:190):0})){
  const next=speciesPhase(e,'windup',attack.windup);next.targetId=p.id;next.bowBash=isSkeletalArcherKind(e.kind)&&base.style==='melee';next.channel=isWaterChannel(e);next.style=base.style==='spell'?'ranged':base.style;next.reach=base.style==='rush'?base.speed*base.active+(base.width||0):attack.range;next.width=isWaterChannel(e)?WATER_CHANNEL.width:(base.width||13)*2;next.arc=Math.acos(base.arc??.3);return true;
 }
 if(e.tickTockCrocodile){
  if(d>attack.range*.65&&!g.moveActor(e,dx*e.speed*dt,dy*e.speed*dt))patrolTickTock(g,e,dt);
  return true;
 }
 const before={x:e.x,y:e.y};if(beh.hunt!==false){
  if(e.kind==='lion'&&e.fromWildboundBoard&&e.groundHeight){
   g.moveActor(e,dx*e.speed*dt,dy*e.speed*dt);
  }
  else if((backline||e.kind==='lion')&&!(targetVisible??decision(g,e,'rangedSight',d,
    ()=>({target:p,visible:clearShot(g,e,p)}),hint=>hint.target===p).visible))navigateEnemy(g,e,p,dt);
  else if(occupied){if(!backline||d>180){if(e.kitchenMonkey)navigateKitchenMonkey(g,e,p,dt);else navigateEnemy(g,e,enemyGroupPosition(g,e,p,{backline,range:attack.range}),dt);}}
  else if(circling){
   const side=e.orbit||((Number(e.id)||0)%2?1:-1),radial=d<100?-.65:d>155?.5:0;
   const mx=dx*radial-dy*side,my=dy*radial+dx*side,length=Math.hypot(mx,my)||1;
   g.moveActor(e,mx/length*e.speed*dt,my/length*e.speed*dt,base.fly);
   e.moving=Math.hypot(e.x-before.x,e.y-before.y)>.01;
   if(!e.moving)navigateEnemy(g,e,p,dt);
  }
  else if(backline&&!footwork.plant&&(d<145||allyInAttackLane(g,e,dx,dy,d,16))){const side=(Number(e.id)||0)%2?1:-1;navigateEnemy(g,e,{x:e.x-dx*55-dy*side*60,y:e.y-dy*55+dx*side*60},dt);}
  else if(d>(backline?260:occupied?80:attack.range*.8)){if(e.kitchenMonkey)navigateKitchenMonkey(g,e,p,dt);else navigateEnemy(g,e,p,dt);}
 }
 if(isWaterChannel(e)&&Math.hypot(e.x-before.x,e.y-before.y)>.01)wetElementalTrail(g,e);
 if(e.kind==='fire_elemental'&&beh.fireTrail&&Math.hypot(e.x-before.x,e.y-before.y)>.01&&g.time>=(e.speciesTrailAt||0)){
  g.firePatches??=[];if(g.firePatches.length<60)g.firePatches.push({x:Math.floor(e.x/32)*32,y:Math.floor(e.y/32)*32,life:1.6,damage:cfg.stats.burnDamage||3,tick:0});e.speciesTrailAt=g.time+.44;
 }
 return true;
}
