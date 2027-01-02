import {isSkeletalArcherKind} from './skeleton-equipment.mjs';
import {spawnParticleEffect} from './particles.mjs';
import {startDragonAttack,tickDragonAttack,dragonSelectControlledAttack,dragonControlledTargets} from './dragon-combat.mjs';
import {damageDebug,traceCircle,traceHalfDisk} from './damage-range-debug.mjs';
import {damageEnemy} from './enemy-damage.mjs';
import {applyTimedStatus} from './timed-status.mjs';
import {clearShot} from './navigation.mjs';
import {harvestGravestone} from './graveyard-world.mjs';
import {harvest} from './environment.mjs';
import {damageStructureMelee} from './structure-destruction.mjs';
import {strikeTallGrass} from './tall-grass.mjs';
import {PEACEFUL_FAUNA_KINDS} from './wild-fauna-data.mjs';
import {ITEMS,itemKind} from './items.mjs';
import {FELINE_CONTROL_KINDS} from './follower-control.mjs';
import {samePirateCombatFloor} from './pirate-combat-floor.mjs';
import {scoobySnackDamage} from './scooby-pet.mjs';
import {FOX_ATTACKS,isFox,foxAttackKind} from './fox-attack-motion.mjs';
import {isControlledNativeStrike,startControlledNativeStrike,tickControlledNativeStrike} from './controlled-native-unit-attacks.mjs';

const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const controllableBird=e=>['bat','crow','raven'].includes(e?.kind);
const controlledCat=e=>FELINE_CONTROL_KINDS.has(e?.kind);
const captainRig=e=>e?.kind==='oathless_captain'||e?.villagerId==='april';
const scoobyBiteContact = .52, groundStrikeRecovery = .24;

function targetsFor(game,follower,owner){
 return (game.enemies||[]).filter(e=>e!==follower&&e.hp>0&&!e.defeated&&!e.practiceTarget&&!e.smokeMonsterRole&&
  e.faction!=='ally'&&(e.faction!=='neutral'||PEACEFUL_FAUNA_KINDS.includes(e.kind))&&owner?.id!==e.id&&
  (follower.kind!=='scooby_doo'||samePirateCombatFloor(owner||follower,e)));
}
function hitTarget(game,follower,owner,target,damage=follower.damage||9){
 if(!target||target.hp<=0||!clearShot(game,follower,target))return false;
 const amount=Math.max(1,follower.kind==='scooby_doo'?scoobySnackDamage(follower,game.time,damage):damage);
 target.killedBy=owner?.id??follower.allyOwner;
 damageEnemy(target,amount,'physical',{g:game,p:owner});
 target.aggro=true;
 game.effects.push({x:target.x,y:target.y-24,text:String(Math.round(amount)),color:'#ffe8ad',life:.5});
 return true;
}

// Direct control/lab entry for a skeletal archer whose owner is elsewhere.
// Reuse Game.fireArrow, inventory, launch origin, damage and projectile physics.
// The ephemeral shooter view carries attribution only; no owner relocation.
export function fireControlledSkeletalArcher(game,owner,follower,charge=.65){
 if(!owner||!follower||!isSkeletalArcherKind(follower.kind)||follower.controlledBy!==owner.id||follower.hp<=0||follower.attack>0||follower.frozen>0||itemKind(follower.equipment?.hand1)!=='bow'||!Array.isArray(follower.inventory))return false;
 const shooter={...follower,id:owner.id,directArcherSourceId:follower.id,inventory:follower.inventory,equipment:follower.equipment};
 if(!game.fireArrow(shooter,Math.max(0,Math.min(1.2,Number(charge)||0))))return false;
 follower.attack=follower.attackDuration=.34;follower.attackClip='ranged';follower.animationAction='ranged';follower.poseTime=null;delete follower.playerFrame;
 return true;
}

/** Start the creature's own attack instead of applying the player's weapon. */
export function startFollowerAttack(game,owner,follower,charge=0){
 if(follower.kind==='dragon'){startDragonAttack(game,follower,null,dragonSelectControlledAttack(follower,charge),owner);return true;}
 if(isControlledNativeStrike(follower))return startControlledNativeStrike(game,owner,follower,charge);
 // Humanoid archers use the same bow, inventory ammunition, charge and aimed
 // projectile path as their owner. The creature melee branch consumes input.
 if(isSkeletalArcherKind(follower.kind)&&itemKind(owner.equipment?.hand1)==='bow')return false;
 const scooby=follower.kind==='scooby_doo',april=follower.villagerId==='april';
 if(follower.hp<=0||follower.frozen>0||follower.cooldown>0||(scooby||april||isFox(follower))&&follower.controlledAttack)return true;
 const rawX=Number.isFinite(owner.faceX)?owner.faceX:(follower.faceX??0),rawY=Number.isFinite(owner.faceY)?owner.faceY:(follower.faceY??1),faceLength=Math.hypot(rawX,rawY)||1;
 const aimX=rawX/faceLength,aimY=rawY/faceLength;
 if(follower.kind==='vine'){
  if(follower.controlledAttack||follower.stun>0)return true;
  const windup=.65;Object.assign(follower,{faceX:aimX,faceY:aimY,moving:false,state:'windup',animationAction:'windup',poseTime:0,attack:windup,controlledAttack:{vineBite:true,phase:'windup',timer:windup,aimX,aimY}});delete follower.playerFrame;game.onSound?.('attack',follower);return true;
 }
 if(follower.kind==='enchanted_book'){
  if(follower.controlledAttack)return true;
  const windup=.78,recovery=1.2;
  Object.assign(follower,{faceX:aimX,faceY:aimY,moving:false,state:'windup',animationAction:'windup',poseTime:0,attack:windup,
   controlledAttack:{bookSnap:true,phase:'windup',timer:windup,windup,recovery,aimX,aimY,hit:false}});
  // Existing page volley remains the ranged alternative; choose actual
  // nearby melee target for snapping rather than spending a magic volley.
  const inCone=(q,r)=>distance(q,follower)<=r&&((q.x-follower.x)*aimX+(q.y-follower.y)*aimY)/Math.max(1,distance(q,follower))>.2;
  const targets=targetsFor(game,follower,owner),near=targets.some(q=>inCone(q,56)&&clearShot(game,follower,q));
  follower.controlledAttack.ranged=!near&&targets.some(q=>inCone(q,Number(follower.attackRange)||185)&&clearShot(game,follower,q));
  if(follower.controlledAttack.ranged)follower.animationAction='special';
  delete follower.playerFrame;game.onSound?.('castRise',follower);return true;
 }
 if(follower.kind==='evil_hand'){
  if(follower.controlledAttack)return true;
  const windup=.54,duration=.3,recovery=.8;
  Object.assign(follower,{faceX:aimX,faceY:aimY,moving:false,state:'windup',animationAction:'windup',poseTime:0,attack:windup,
   controlledAttack:{handGrab:true,phase:'windup',timer:windup,windup,duration,recovery,aimX,aimY,hit:false}});
  delete follower.playerFrame;game.onSound?.('castRise',follower);return true;
 }
 if(follower.kind==='butterfly_dragon'){
  if(follower.controlledAttack)return true;
  const windup=.84,recovery=1.15;
  Object.assign(follower,{faceX:aimX,faceY:aimY,moving:false,state:'windup',animationAction:'breath',poseTime:0,attack:windup,
   controlledAttack:{butterflyBreath:true,phase:'windup',timer:windup,windup,recovery,aimX,aimY}});
  delete follower.playerFrame;game.onSound?.('castRise',follower);return true;
 }
 if(follower.kind==='mindflayer'){
  if(follower.controlledAttack)return true;
  const windup=.88,recovery=1.25;
  Object.assign(follower,{faceX:aimX,faceY:aimY,moving:false,state:'windup',animationAction:'mindblast',poseTime:0,attack:windup,
   controlledAttack:{mindBlast:true,phase:'windup',timer:windup,windup,recovery,aimX,aimY,hit:false}});
  game.onSound?.('castRise',follower);return true;
 }
 if(isFox(follower)){
  const nativeAction=foxAttackKind(charge),timing=FOX_ATTACKS[nativeAction];
  const duration=nativeAction==='bite'?1.05:timing.duration;
  Object.assign(follower,{faceX:aimX,faceY:aimY,moving:false,state:'attack',animationAction:nativeAction,poseTime:0,attack:duration,
   controlledAttack:{phase:'windup',timer:duration*timing.contact,windup:duration*timing.contact,aimX,aimY,nativeAction,hit:false,fox:true,recovery:duration*(1-timing.contact),contact:timing.contact}});
  delete follower.playerFrame;delete follower.animationProgress;delete follower.night;
  game.onSound?.('attack',follower);return true;
 }
 if(controlledCat(follower)&&owner.pounceAimActive&&charge>=.18){
  const power=Math.max(0,Math.min(1,charge/1.2)),distance=55+power*125,duration=.38+power*.22;
  const target={x:follower.x+aimX*distance,y:follower.y+aimY*distance};
  Object.assign(follower,{faceX:aimX,faceY:aimY,moving:true,walking:false,state:'charge',animationAction:'pounce',timer:duration,motionDuration:duration,poseTime:0,
   controlledAttack:{phase:'pounce',timer:duration,duration,distance,startX:follower.x,startY:follower.y,aimX,aimY,target}});
  follower.pounceAim=target;follower.cooldown=Math.max(follower.cooldown||0,.45);game.onSound?.('attack',follower);return true;
 }
 if(follower.kind==='golem'){
  follower.faceX=aimX;follower.faceY=aimY;follower.moving=false;follower.rockGrabCharge=0;
  if(charge>=.52){
   const power=Math.max(0,Math.min(1,(charge-.52)/.68));
   game.arrows.push({id:game.nextId++,x:follower.x+aimX*17,y:follower.y+aimY*17,z:24,vx:aimX*(145+power*75),vy:aimY*(145+power*75),vz:45+power*35,damage:16+Math.round(power*18),hostile:false,owner:owner.id,rock:true});
   Object.assign(follower,{state:'throw',animationAction:'throw',throwTime:.48,attack:.48,poseTime:null,cooldown:.35,controlledAttack:{phase:'recover',timer:.48,aimX,aimY}});
   game.onSound?.('attack',follower);return true;
  }
  Object.assign(follower,{state:'attack',animationAction:'slam',poseTime:0,attack:.18,cooldown:.42,controlledAttack:{phase:'windup',timer:.1,windup:.1,aimX,aimY,nativeAction:'slam',hit:false}});
  game.onSound?.('attack',follower);return true;
 }
 if(follower.kind==='imp'&&charge>=1.1){
  const power=Math.max(0,Math.min(1,(charge-1.1)/.1)),speed=185+power*45;
  follower.faceX=aimX;follower.faceY=aimY;follower.moving=false;follower.fireballsAttack=.48;
  game.fireballs||=[];game.fireballs.push({x:follower.x+aimX*13,y:follower.y+aimY*13,vx:aimX*speed,vy:aimY*speed,
   life:2.8,trail:0,damage:Math.max(12,(follower.damage||12)+Math.round(power*8)),burnDamage:4+Math.round(power*3),
   friendly:true,owner:follower.id,controllerOwner:owner.id});
  Object.assign(follower,{state:'attack',animationAction:'cast',poseTime:0,cooldown:.45,controlledAttack:{phase:'recover',timer:.45,nativeAction:'cast',aimX,aimY}});
  game.onSound?.('attack',follower);return true;
 }
 if(['fire_elemental','water_elemental'].includes(follower.kind)&&charge>=1.18){
  const ice=follower.kind==='water_elemental',power=Math.max(0,Math.min(1,(charge-1.18)/.02)),speed=205+power*35;
  follower.faceX=aimX;follower.faceY=aimY;follower.moving=false;follower.fireballsAttack=.5;
  game.fireballs||=[];game.fireballs.push({x:follower.x+aimX*16,y:follower.y+aimY*16,vx:aimX*speed,vy:aimY*speed,
   life:2.8,trail:0,damage:Math.max(18,(follower.damage||18)+Math.round(power*8)),burnDamage:ice?0:5,
   friendly:true,ice,water:ice,owner:follower.id,controllerOwner:owner.id});
  Object.assign(follower,{state:'attack',animationAction:'cast',poseTime:0,cooldown:.5,controlledAttack:{phase:'recover',timer:.5,nativeAction:'cast',aimX,aimY}});
  game.onSound?.('attack',follower);return true;
 }
 const bird=controllableBird(follower),windup=follower.kind==='bat' ? .18 : bird ? .24 : .16;
 let nativeAction=scooby?'bite':'attack';
 if(scooby||april)delete follower.playerFrame;
 if(follower.kind==='imp')nativeAction='attack';
 if(follower.kind==='restless_wraith')nativeAction='claw';
 if(['succubus','succubus_humanoid'].includes(follower.kind))nativeAction='whip';
 if(follower.kind==='werewolf')nativeAction='pounce';
 if(captainRig(follower)){
  follower.captainCombo=(follower.captainCombo||0)+1;
  nativeAction=follower.villagerId==='april'?'jump_slash':follower.captainCombo%2?'slash':'thrust';
 }
 Object.assign(follower,{faceX:aimX,faceY:aimY,moving:false,controlledAttack:{phase:'windup',timer:windup,windup,aimX,aimY,nativeAction,hit:false},animationAction:bird?null:nativeAction,poseTime:0});
 if(follower.kind==='bat'){
  follower.state='windup';follower.timer=.18;follower.motionDuration=.18;
 }else{
  follower.state='attack';follower.attack=windup;
  if(follower.raven){follower.raven.phase='attack';follower.raven.phaseTime=0;}
 }
 game.onSound?.('attack',follower);
 return true;
}

/** Advance native creature attack phases for a controlled companion. */
export function tickFollowerAttack(game,follower,dt){
 if(follower.kind==='dragon'){const owner=game.players?.find(p=>p.id===follower.controlledBy||p.id===follower.allyOwner);return tickDragonAttack(game,follower,dragonControlledTargets(game,follower,owner),dt,owner);}
 if(follower.controlledAttack?.nativeUnit)return tickControlledNativeStrike(game,follower,dt);
 const action=follower.controlledAttack;if(!action)return false;
 if(action.vineBite){
  const finish=()=>{delete follower.controlledAttack;delete follower.playerFrame;follower.animationAction=null;follower.poseTime=null;follower.attack=0;follower.state='idle';};
  if(follower.hp<=0||follower.frozen>0||follower.stun>0){finish();return true;}
  follower.moving=false;follower.faceX=action.aimX;follower.faceY=action.aimY;action.timer=Math.max(0,action.timer-dt);
  if(action.phase==='windup'){follower.poseTime=1-action.timer/.65;follower.attack=action.timer;if(action.timer<=0){action.phase='bite';action.timer=.34;follower.state='attack';follower.animationAction='bite';follower.poseTime=0;}return true;}
  if(action.phase==='bite'){follower.poseTime=1-action.timer/.34;if(!action.hit&&follower.poseTime>=.55){action.hit=true;const owner=game.players.find(p=>p.id===(follower.allyOwner??follower.controlledBy));for(const e of targetsFor(game,follower,owner)){const x=e.x-follower.x,y=e.y-follower.y,d=Math.hypot(x,y);if(d<120&&(x*action.aimX+y*action.aimY)/Math.max(1,d)>.65&&clearShot(game,follower,e)&&hitTarget(game,follower,owner,e))applyTimedStatus(e,'rooted',1.5,true);}}if(action.timer<=0){action.phase='recover';action.timer=.8;follower.animationAction='recover';follower.state='recover';follower.attack=0;}return true;}
  follower.poseTime=1-action.timer/.8;if(action.timer<=0){follower.cooldown=2;finish();}return true;
 }
 if(follower.hp<=0||follower.frozen>0||(action.fox||action.mindBlast||action.butterflyBreath||action.handGrab||action.bookSnap)&&follower.stun>0){
  delete follower.controlledAttack;
  if(action.fox||action.mindBlast||action.butterflyBreath||action.handGrab||action.bookSnap){follower.animationAction=null;follower.poseTime=null;follower.attack=0;if(follower.hp>0)follower.state='idle';}
  return true;
 }
 if(action.bookSnap){
  const owner=game.players.find(p=>p.id===(follower.allyOwner??follower.controlledBy));
  action.timer=Math.max(0,action.timer-dt);follower.faceX=action.aimX;follower.faceY=action.aimY;follower.moving=false;
  if(action.phase==='windup'){follower.poseTime=1-action.timer/action.windup;follower.attack=action.timer;
   if(action.timer<=0){action.phase='strike';action.timer=.22;follower.state='attack';follower.animationAction=action.ranged?'special':'snap';follower.poseTime=0;game.onSound?.('endCastRise',follower);}
  }else if(action.phase==='strike'){
   const progress=1-action.timer/.22;follower.poseTime=progress;
   if(!action.hit&&progress>=.56){action.hit=true;const r=action.ranged?(Number(follower.attackRange)||185):56;const q=targetsFor(game,follower,owner).filter(e=>distance(e,follower)<=r&&((e.x-follower.x)*action.aimX+(e.y-follower.y)*action.aimY)/Math.max(1,distance(e,follower))>.2&&clearShot(game,follower,e)).sort((a,b)=>distance(a,follower)-distance(b,follower))[0];
    if(q&&!action.ranged)hitTarget(game,follower,owner,q,Number(follower.damage)||11);
    if(q&&action.ranged){game.fireballs||=[];for(let i=-1;i<=1;i++){const a=Math.atan2(q.y-follower.y,q.x-follower.x)+i*.08;game.fireballs.push({x:follower.x,y:follower.y-10,vx:Math.cos(a)*205,vy:Math.sin(a)*205,life:2.4,trail:.02,damage:Math.max(4,(Number(follower.damage)||11)-2),burnDamage:0,friendly:true,owner:follower.id,controllerOwner:owner?.id,constructKind:'pageVolley',room:follower.room||null});}}
    if(!action.ranged)spawnParticleEffect(game,'purple-aura',follower.x+action.aimX*12,follower.y+action.aimY*12,follower.id||0);
   }
   if(action.timer<=0){action.phase='recover';action.timer=action.recovery;follower.animationAction='recover';follower.state='recover';follower.poseTime=0;follower.cooldown=1.4;follower.attack=0;}
  }else{follower.poseTime=1-action.timer/action.recovery;if(action.timer<=0){delete follower.controlledAttack;follower.state='idle';follower.animationAction=null;follower.poseTime=null;follower.attack=0;}}
  return true;
 }
 if(action.handGrab){
  const owner=game.players.find(p=>p.id===(follower.allyOwner??follower.controlledBy));
  const elapsed=Math.min(dt,action.timer);action.timer=Math.max(0,action.timer-dt);follower.faceX=action.aimX;follower.faceY=action.aimY;
  if(action.phase==='windup'){follower.moving=false;follower.poseTime=1-action.timer/action.windup;
   if(action.timer<=0){action.phase='grab';action.timer=action.duration;follower.state='attack';follower.animationAction='grab';follower.poseTime=0;game.onSound?.('endCastRise',follower);}
  }else if(action.phase==='grab'){
   const step=210*elapsed,n=Math.max(1,Math.ceil(step/4));
   for(let i=0;i<n;i++){const x=follower.x,y=follower.y;game.moveActor(follower,action.aimX*step/n,action.aimY*step/n,false);
    if(!action.hit){const target=targetsFor(game,follower,owner).filter(e=>distance(e,follower)<=21&&((e.x-follower.x)*action.aimX+(e.y-follower.y)*action.aimY)>=-3&&clearShot(game,follower,e)).sort((a,b)=>distance(a,follower)-distance(b,follower))[0];if(target)action.hit=hitTarget(game,follower,owner,target,Number(follower.damage)||11);}
    if(Math.hypot(follower.x-x,follower.y-y)<step/n*.3){action.timer=0;break;}
   }
   follower.moving=true;follower.poseTime=1-action.timer/action.duration;
   if(action.timer<=0){action.phase='recover';action.timer=action.recovery;follower.moving=false;follower.state='recover';follower.animationAction='recover';follower.poseTime=0;follower.cooldown=2.4;follower.attack=0;}
  }else{follower.poseTime=1-action.timer/action.recovery;if(action.timer<=0){delete follower.controlledAttack;follower.state='idle';follower.animationAction=null;follower.poseTime=null;follower.attack=0;}}
  return true;
 }
 if(action.butterflyBreath){
  const owner=game.players.find(p=>p.id===(follower.allyOwner??follower.controlledBy));
  action.timer=Math.max(0,action.timer-dt);follower.faceX=action.aimX;follower.faceY=action.aimY;follower.moving=false;
  if(action.phase==='windup'){
   follower.state='windup';follower.animationAction='breath';follower.poseTime=(1-action.timer/action.windup)*.38;follower.attack=action.timer;
   if(action.timer<=0){action.phase='strike';action.timer=.24;action.hit=false;game.onSound?.('endCastRise',follower);}
  }else if(action.phase==='strike'){
   const progress=1-action.timer/.24;follower.state='attack';follower.poseTime=.38+.62*progress;
   if(!action.hit&&progress>=.35){action.hit=true;const range=Number(follower.attackRange)||230;
    for(const target of targetsFor(game,follower,owner)){const dist=distance(follower,target);if(dist<=range&&((target.x-follower.x)*action.aimX+(target.y-follower.y)*action.aimY)/Math.max(1,dist)>.78)hitTarget(game,follower,owner,target,Number(follower.damage)||15);}
    for(let i=1;i<=9;i++){const a=Math.atan2(action.aimY,action.aimX)+(i%3-1)*.24,r=range*Math.ceil(i/3)/4;spawnParticleEffect(game,'cinder-trail',follower.x+Math.cos(a)*r,follower.y+Math.sin(a)*r,(follower.id||0)+i);}
   }
   if(action.timer<=0){action.phase='recover';action.timer=action.recovery;follower.animationAction='recover';follower.poseTime=0;follower.state='recover';follower.attack=0;follower.cooldown=3.8;}
  }else{follower.poseTime=1-action.timer/action.recovery;if(action.timer<=0){delete follower.controlledAttack;follower.state='idle';follower.animationAction=null;follower.poseTime=null;follower.attack=0;}}
  return true;
 }
 if(action.mindBlast){
  action.timer=Math.max(0,action.timer-dt);follower.faceX=action.aimX;follower.faceY=action.aimY;follower.moving=false;
  const owner=game.players.find(p=>p.id===(follower.allyOwner??follower.controlledBy));
  if(action.phase==='windup'){
   follower.state='windup';follower.animationAction='mindblast';follower.poseTime=Math.min(.68,(1-action.timer/action.windup)*.68);follower.attack=action.timer;
   if(action.timer<=0){
    const targets=targetsFor(game,follower,owner),damage=Number(follower.damage)||16;
    let hits=0;for(const e of targets)if(distance(e,follower)<=145&&clearShot(game,follower,e)&&hitTarget(game,follower,owner,e,damage))hits++;
    if(!hits){const range=Number(follower.attackRange)||205,target=targets.filter(e=>distance(e,follower)<=range&&((e.x-follower.x)*action.aimX+(e.y-follower.y)*action.aimY)/Math.max(1,distance(e,follower))>.45&&clearShot(game,follower,e)).sort((a,b)=>distance(a,follower)-distance(b,follower))[0];
     if(target){const dx=target.x-follower.x,dy=target.y-follower.y,len=Math.hypot(dx,dy)||1;game.fireballs||=[];game.fireballs.push({x:follower.x,y:follower.y-10,vx:dx/len*205,vy:dy/len*205,life:2.4,trail:.02,damage,burnDamage:0,ice:false,friendly:true,owner:follower.id,controllerOwner:owner?.id??follower.allyOwner,constructKind:'psionicPulse',room:follower.room||null});}
    }
    spawnParticleEffect(game,'purple-aura',follower.x,follower.y,follower.id||0);game.effects||=[];for(let i=0;i<16;i++){const angle=i*Math.PI/8;game.effects.push({x:follower.x+Math.cos(angle)*145,y:follower.y+Math.sin(angle)*145,text:'·',color:'#c2a3e2',life:.22});}
    game.onSound?.('endCastRise',follower);action.hit=true;action.phase='recover';action.timer=action.recovery;follower.animationAction='recover';follower.state='recover';follower.poseTime=0;follower.cooldown=3.4;follower.attack=0;
   }
  }else{follower.state='recover';follower.animationAction='recover';follower.poseTime=1-action.timer/action.recovery;if(action.timer<=0){delete follower.controlledAttack;follower.state='idle';follower.animationAction=null;follower.poseTime=null;follower.attack=0;}}
  return true;
 }
 if(action.fox){follower.faceX=action.aimX;follower.faceY=action.aimY;follower.moving=false;}
 if(action.phase==='pounce'){
  const elapsed=Math.min(dt,action.timer);
  action.timer-=elapsed;
  const progress=1-action.timer/action.duration,step=action.distance/action.duration*elapsed;
  const moved=game.moveActor(follower,action.aimX*step,action.aimY*step,false);
  follower.jumpHeight=Math.sin(Math.min(1,progress)*Math.PI)*20;
  follower.state='charge';follower.animationAction='pounce';follower.moving=moved>.01;follower.walking=false;follower.timer=action.timer;
  if(action.timer<=0||moved<step*.5){follower.jumpHeight=0;action.phase='recover';action.timer=.22;follower.state='recover';follower.animationAction=null;follower.poseTime=0;follower.cooldown=.65;}
  return true;
 }
 if(follower.kind==='golem'&&action.phase==='recover'){
  action.timer=Math.max(0,action.timer-dt);follower.throwTime=Math.max(0,(follower.throwTime||0)-dt);follower.attack=Math.max(0,(follower.attack||0)-dt);
  follower.state=action.nativeAction==='slam'?'recover':'throw';
  if(action.timer<=0){delete follower.controlledAttack;follower.state='idle';follower.animationAction=null;follower.poseTime=null;follower.attack=0;follower.throwTime=0;}
  return true;
 }
 if((follower.kind==='imp'||['fire_elemental','water_elemental'].includes(follower.kind))&&action.phase==='recover'){
  action.timer=Math.max(0,action.timer-dt);follower.fireballsAttack=Math.max(0,(follower.fireballsAttack||0)-dt);
  follower.attack=action.timer;follower.state='attack';
  if(action.timer<=0){delete follower.controlledAttack;follower.state='idle';follower.animationAction=null;follower.poseTime=null;follower.attack=0;}
  return true;
 }
 action.timer=Math.max(0,action.timer-dt);
 if(action.phase==='windup'){
 if(action.timer>0){
  follower.state=controllableBird(follower)?(follower.kind==='bat'?'windup':'attack'):'attack';follower.timer=action.timer;follower.attack=action.timer;
  if(captainRig(follower))follower.poseTime=Math.min(.48,(1-action.timer/action.windup)*.48);
  if(action.fox)follower.poseTime=(1-action.timer/action.windup)*action.contact;
  else if(action.nativeAction==='bite')follower.poseTime=(1-action.timer/action.windup)*scoobyBiteContact;
  else if(action.nativeAction==='whip')follower.poseTime=(1-action.timer/action.windup)*.28;
  return true;
 }
  action.phase=follower.kind==='bat'?'charge':'strike';
  action.timer=follower.kind==='bat'?.24:.12;
  follower.state=follower.kind==='bat'?'charge':'attack';
  follower.timer=action.timer;follower.motionDuration=action.timer;
  if(follower.kind==='bat')follower.attack=.24;
 }
 if(action.phase==='charge'){
  const travel=game.moveActor(follower,action.aimX*260*dt,action.aimY*260*dt,true);
  if(damageDebug.player)traceCircle(game,'player',follower.x,follower.y,30,'Controlled bat charge',follower,'sample');
  const target=targetsFor(game,follower,game.players.find(p=>p.id===follower.allyOwner))
   .filter(e=>distance(e,follower)<30&&clearShot(game,follower,e))
   .sort((a,b)=>distance(a,follower)-distance(b,follower))[0];
  if(target){hitTarget(game,follower,game.players.find(p=>p.id===follower.allyOwner),target);action.phase='recover';action.timer=.3;follower.cooldown=.9;}
  else if(action.timer<=0||travel<dt*60){action.phase='recover';action.timer=.3;follower.cooldown=.65;}
  follower.state='charge';follower.timer=Math.max(0,action.timer);follower.motionDuration=.24;
  if(action.phase==='recover'){follower.state='recover';follower.timer=action.timer;}
  return true;
 }
 if(action.phase==='strike'){
  const ownerId=follower.allyOwner??(follower.villagerId==='april'?follower.controlledBy:action.nativeAction==='bite'?follower.owner:undefined);
  const owner=game.players.find(p=>p.id===ownerId),reach=follower.kind==='bat'?34:controllableBird(follower)?38:captainRig(follower)?72:Math.max(30,follower.attackRange||34);
  // Native follower attacks bypass Game.attack's normal melee harvesting path.
  // Let their basic strike damage nearby tombstones just like a hero's melee.
  // Route the native strike through the same world targets as a hero melee
  // hit. Controlled followers should be able to gather wood and break house
  // structures without losing their rig-specific attack animation.
  const damage=action.fox?Math.max(1,Math.round((follower.damage||9)*FOX_ATTACKS[action.nativeAction].multiplier)):follower.kind==='golem'?Math.max(22,follower.damage||0):follower.damage||9;
  const weaponIds=[follower.equipment?.hand1,follower.equipment?.hand2].filter(Boolean);
  const blade=weaponIds.some(id=>itemKind(id)==='sword'||ITEMS[id]?.base==='sword');
  const grassHit=strikeTallGrass(game,follower,reach,{blade});
  const structureHit=damageStructureMelee(game,follower,damage,reach);
  const gravestoneHit=harvestGravestone(game,follower,damage,reach);
  const sceneryHit=harvest(game,follower,damage,reach);
  if(grassHit||structureHit||gravestoneHit||sceneryHit)game.persist?.();
  const target=targetsFor(game,follower,owner).filter(e=>distance(e,follower)<=reach&&
   ((e.x-follower.x)*action.aimX+(e.y-follower.y)*action.aimY)>=-2&&clearShot(game,follower,e))
   .sort((a,b)=>distance(a,follower)-distance(b,follower))[0];
  if(damageDebug.player)traceHalfDisk(game,'player',follower.x,follower.y,reach,action.aimX,action.aimY,-2,'Follower strike • center test',follower);
  if(target)hitTarget(game,follower,owner,target,follower.kind==='golem'||action.fox?damage:undefined);
  follower.attack=action.timer;follower.state='attack';follower.timer=action.timer;follower.animationAction=action.nativeAction;
  follower.poseTime=action.fox?action.contact:action.nativeAction==='bite'?scoobyBiteContact:action.nativeAction==='whip'?.55:captainRig(follower)?.72:null;
  if(follower.raven){follower.raven.phase='recover';follower.raven.phaseTime=0;}
  action.phase='recover';action.timer=action.fox?action.recovery:follower.kind==='bat'?.3:groundStrikeRecovery;
  if(follower.kind==='golem')follower.cooldown=.42;return true;
 }
 if(action.phase==='recover'){
  follower.state='recover';follower.timer=action.timer;follower.attack=0;
  if(action.fox)follower.poseTime=1-action.timer/action.recovery*(1-action.contact);
  else if(action.nativeAction==='bite')follower.poseTime=1-action.timer/groundStrikeRecovery*(1-scoobyBiteContact);
  else if(action.nativeAction==='whip')follower.poseTime=.55+(1-action.timer/groundStrikeRecovery)*.45;
  if(follower.villagerId==='april')follower.poseTime=1-action.timer/groundStrikeRecovery*.28;
  if(action.timer<=0){delete follower.controlledAttack;follower.state='idle';follower.animationAction=null;follower.poseTime=null;follower.attack=0;if(captainRig(follower))follower.captainAction=null;if(follower.raven)follower.raven.phase='perch';}
  return true;
 }
 return false;
}
