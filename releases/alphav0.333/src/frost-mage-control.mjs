import {skeletalCasterMuzzle} from './skeletal-weapon-muzzle.mjs';
import {attachProjectileMuzzle} from './projectile-muzzle-visual.mjs';
import {clearShot} from './navigation.mjs';
// Distinct roster variant without renaming the persistent world creature.
export function makeFrostMageVariant(e,role='acolyte'){
 if(e?.kind!=='frost_skeleton_mage'||!['acolyte','boss'].includes(role))return e;
 if(e.frostMageRole===role)return e;
 e.frostMageRole=role;e.name=role==='boss'?'Frost Archmage':'Frost Acolyte';
 if(role==='boss'){e.maxHp=260;e.hp=260;e.damage=24;e.speed=34;e.boss=true;}
 return e;
}
export function beginControlledFrostMageCast(g,e,target){
 if(e?.kind!=='frost_skeleton_mage'||e.controlledBy==null||e.hp<=0||e.cooldown>0||e.controlledFrostMageCast||!target||target.hp<=0)return false;
 const dx=target.x-e.x,dy=target.y-e.y,d=Math.hypot(dx,dy)||1;if(d>320||!clearShot(g,e,target))return false;
 const boss=e.frostMageRole==='boss',duration=boss?.92:.68;
 e.controlledFrostMageCast={phase:'windup',timer:duration,duration,dx:dx/d,dy:dy/d,boss};
 e.faceX=dx/d;e.faceY=dy/d;e.moving=false;e.animationAction='cast';e.state='windup';e.poseTime=0;g.onSound?.('castRise',e);return true;
}
export function tickControlledFrostMageCast(g,e,dt,targets=[]){
 if(e?.kind!=='frost_skeleton_mage'||e.controlledBy==null)return false;
 e.cooldown=Math.max(0,(e.cooldown||0)-dt);const s=e.controlledFrostMageCast;if(!s)return false;
 if(e.hp<=0||e.stun>0||e.frozen>0){delete e.controlledFrostMageCast;delete e.animationAction;delete e.poseTime;return false;}
 e.moving=false;e.faceX=s.dx;e.faceY=s.dy;s.timer=Math.max(0,s.timer-dt);
 if(s.phase==='windup'){
  e.poseTime=.62*(1-s.timer/s.duration);
  if(s.timer===0){g.fireballs??=[];const angle=Math.atan2(s.dy,s.dx),tip=skeletalCasterMuzzle(e,g.time,.62);
   for(const offset of s.boss?[-.15,0,.15]:[0])g.fireballs.push(attachProjectileMuzzle({x:e.x+s.dx*12,y:e.y+s.dy*12,vx:Math.cos(angle+offset)*205,vy:Math.sin(angle+offset)*205,life:2.4,trail:0,damage:s.boss?Math.round((e.damage||24)*.62):e.damage||16,ice:true,water:true,friendly:true,owner:e.id,controllerOwner:e.controlledBy,frostMageCast:s.boss?1.2:.85,room:e.room||null},tip));
   s.phase='recover';s.timer=s.duration=s.boss?.82:.62;e.state='attack';e.poseTime=.62;g.onSound?.('endCastRise',e);
  }
 }else{
  e.poseTime=.62+.38*(1-s.timer/s.duration);
  if(s.timer===0){delete e.controlledFrostMageCast;delete e.animationAction;delete e.poseTime;e.state='idle';e.cooldown=s.boss?1.2:.8;}
 }
 return true;
}
