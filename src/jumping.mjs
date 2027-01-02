import {DIAGON_ARENA_ROOM,arenaFloorHeight} from './diagon-arena-layout.mjs';
import {waterAt} from './environment.mjs';
import {beginIceSpinJump,finishIceSpinJump} from './ice-skating.mjs';
import {nativeIceAt} from './wild-native-biomes.mjs';
import {classicIceAt} from './ice-world.mjs';
import {miniSupport} from './miniature-railway.mjs';
import {carSupport} from './car-surface.mjs';
import {emitGameplayFx} from './gameplay-fx.mjs';
import {CONTACT_TIME,landingStrength} from './landing.mjs';
import {furnitureHeight,contains} from './house-design.mjs';
import {sectionBlocked} from './structure-destruction.mjs';
import {boardTableSupport} from './board-table.mjs';
import {terrainSupport} from './terrain-support.mjs';
import {playgroundSupport} from './playground-geometry.mjs';
import {trainSupportHeight} from './train-surfaces.mjs';
import {houseSofaSupport,houseChairSupport} from './house-furniture-collision.mjs';
import {courtYardSupport} from './maple-court.mjs';
import {wildHomestead,wildHomesteadAt,wildHomesteadYardAt} from './wild-homestead-layout.mjs';
import {floatingSupport,syncFloatingPlatform,landOnFloatingPlatform} from './floating-platforms.mjs';
import {lagoonShelfSupport} from './lagoon-traversal.mjs';
export const CHICKEN_GLIDE_FALL_SPEED=32;
export const chickenGliding=a=>!!a.heldChickenId&&a.hp>0&&a.jumpHeight>0&&a.jumpVelocity<=0&&!a.swimming&&!a.wingHover&&!a.broomMount&&!a.vehicleId&&!a.room;
function houseFurnitureSupport(house,x,y){
 let support=0;
 for(const f of house?.furniture||[]){
  if(f.wallMounted||f.solid===false||!contains(f,x,y)||!sectionBlocked(f,x,y,.1))continue;
  const height=furnitureHeight(f);
  const top=height&&!f.lobbySurface?(f.kind==='sofa'?houseSofaSupport(f,x,y):f.kind==='chair'?houseChairSupport(f,x,y):height):height;
  support=Math.max(support,top);
 }
 return support;
}
export function supportHeight(g,a,offset=0){
 if(a.room)return 0;
 if(g?.trainTest){
  if(g.trainTest.design?.activeRoom===DIAGON_ARENA_ROOM)return arenaFloorHeight(a.x,a.y);
  const rail=Math.max(trainSupportHeight(g,a),carSupport(g,a),miniSupport(g,a),floatingSupport(g,a)?.height||0,lagoonShelfSupport(g.trainTest,a),courtYardSupport(g,a.x,a.y+offset));
  if(a.trainRide||!(wildHomesteadAt(g.trainTest.design,a.x,a.y)||wildHomesteadYardAt(g.trainTest.design,a.x,a.y)))return rail;
  return Math.max(rail,boardTableSupport(g,a.x,a.y),houseFurnitureSupport(wildHomestead(g.trainTest.design),a.x,a.y+offset));
 }
 return Math.max(miniSupport(g,a),carSupport(g,a),playgroundSupport(g,a,offset),boardTableSupport(g,a.x,a.y),terrainSupport(g,a,offset),houseFurnitureSupport(g?.house,a.x,a.y+offset));
}
export function startJump(a){
 // Jumping is gated by contact with the ground/support, never by a timer.
 // jumpHeight > 0 is the single airborne guard, so a second jump cannot fire.
 if(a.hp<=0||a.underWildIce||a.jumpHeight>0||a.state==='snared'||a.rooted>0||a.stun>0)return false;
 beginIceSpinJump(a);
 const jumpRank = a.field?.skills?.long_jump || 0;
 delete a.floatingPlatformId;
 if(!a.kind&&!a.groundHeight)a.trackImpulse={x:a.x,y:a.y,kind:'takeoff'};
 a.jumpHeight=(a.groundHeight||0)+.01;a.jumpLaunchHeight=a.jumpHeight;a.groundHeight=0;a.jumpVelocity=(a.jumpImpulse||125)*(1+jumpRank*.15)*(a.heldChickenId ? .72 : 1);a.jumpLaunchVelocity=a.jumpVelocity;a.jumpAge=0;a.jumpHoldTime=0;a.jumpCut=false;a.jumpReleaseBlend=0;a.jumpFallAge=0;a.jumpPeakHeight=a.jumpHeight;a.jumpMoveInitialized=false;
 // Retained as telemetry for UI/debugging; startJump deliberately does not
 // consult it, so landing is the only gameplay gate.
 delete a.jumpAirStartVelocity;
 a.jumpCooldown=1.2;a.landTime=0;return true;
}
export function releaseJump(a){
 if(!a||a.jumpHeld!==true)return false;
 if(a.jumpHeight>0&&a.jumpVelocity>0&&!a.jumpCut)a.jumpCut=true;
 a.jumpHeld=false;return true;
}
export function tickJump(a,dt,g=null,offset=0){
 a.jumpCooldown=Math.max(0,(a.jumpCooldown||0)-dt);a.landTime=Math.max(0,(a.landTime||0)-dt);
 if(a.iceSpinSparkle>0)a.iceSpinSparkle=Math.max(0,a.iceSpinSparkle-dt);
 if(a.hp<=0){a.iceSpinJump=false;a.iceSpinSparkle=0;a.jumpHeight=0;a.groundHeight=0;a.jumpVelocity=0;return;}
 if(a.floatingPlatformId&&g?.trainTest)syncFloatingPlatform(g,a);
 const support=supportHeight(g,a,offset);
 a.jumpSupportHeight=support;
 if(!(a.jumpHeight>0)){
  if(a.groundHeight>support){
   a.jumpHeight=a.jumpPeakHeight=a.groundHeight;a.groundHeight=0;a.jumpVelocity=0;a.jumpAge=.1;
   a.jumpMoveInitialized=false;a.jumpFallAge=0;a.landTime=0;
  }
  else return;
 }
 const previous=a.jumpHeight,gravity=a.jumpGravity||360;
 // Small integration steps make short taps and apex transitions consistent.
 const steps=Math.max(1,Math.ceil(dt/(1/120))),step=dt/steps;
 for(let i=0;i<steps;i++){
  a.jumpAge=(a.jumpAge||0)+step;
  const rising=a.jumpVelocity>0;
  a.jumpHoldTime=(a.jumpHoldTime||0)+(rising&&a.jumpHeld&&!a.jumpCut?step:0);
  a.jumpReleaseBlend=(a.jumpReleaseBlend||0)+((a.jumpCut?1:0)-(a.jumpReleaseBlend||0))*(1-Math.exp(-24*step));
  const t=Math.min(1,(a.jumpHoldTime||0)/.18),fade=t*t*(3-2*t);
  const lift=rising&&a.jumpHeld&&!a.jumpCut?1-.55*(1-fade):1;
  const gliding=chickenGliding(a);
  if(gliding)a.jumpVelocity=Math.max(-CHICKEN_GLIDE_FALL_SPEED,a.jumpVelocity);
  const acceleration=gliding?180:gravity*(rising?lift+1.4*a.jumpReleaseBlend:1.25);
  const nextVelocity=gliding?Math.max(-CHICKEN_GLIDE_FALL_SPEED,a.jumpVelocity-acceleration*step):a.jumpVelocity-acceleration*step;
  if(a.jumpAge>=.1&&a.jumpAirStartVelocity===undefined)a.jumpAirStartVelocity=Math.max(1,a.jumpVelocity);
  a.jumpHeight=Math.max(0,a.jumpHeight+(a.jumpVelocity+nextVelocity)*.5*step);a.jumpVelocity=nextVelocity;
  a.jumpPeakHeight=Math.max(a.jumpPeakHeight||0,a.jumpHeight);
  if(!rising)a.jumpFallAge=(a.jumpFallAge||0)+step;
  // Don't accumulate extra impact speed for the rest of the frame after contact.
  if(a.jumpVelocity<=0&&previous>=support&&a.jumpHeight<=support)break;
 }
 const landed=a.jumpVelocity<=0&&previous>=support&&a.jumpHeight<=support;
 if(landed||!a.jumpHeight){
  if(a.bouncerHopActive){if(a.bouncerPreviousGravity==null)delete a.jumpGravity;else a.jumpGravity=a.bouncerPreviousGravity;delete a.bouncerPreviousGravity;a.bouncerHopActive=false;}
  if(a.iceSpinJump)finishIceSpinJump(a,landed&&support===0&&g&&!a.swimming&&(g.trainTest?nativeIceAt(g.trainTest,a.x,a.y):classicIceAt(g,a.x,a.y)));
  const landedFloat=landed&&g?.trainTest&&landOnFloatingPlatform(g,a,support);
  // Normalize impact speed across authored gravity settings. The native short
  // and held arcs arrive around 260 and 315 respectively at gravity 1200.
  const impactSpeed=-a.jumpVelocity*Math.sqrt(1200/gravity);
  a.landingWeight=Math.max(0,Math.min(1,(impactSpeed-150)/220));
  if(g&&!a.kind&&!a.room&&!a.trainRide&&!a.vehicleId&&!a.broomMount){
   const weight=a.landingWeight;
   const point={x:a.x,y:a.y-(landed?support:0),id:a.id};
   if(landedFloat)emitGameplayFx(g,'splash',{x:a.x,y:a.y,id:a.id},{scale:.07+.1*weight,life:.2+.12*weight});
   else if(!a.swimming&&((support>0)||(!g.terrain&&!g.trainTest?.design)||!['water','shallow'].includes(waterAt(g,a.x,a.y))))emitGameplayFx(g,'debris',point,{landingDust:weight,life:.18+.1*weight});
  }
  delete a.lagoonHop;
  a.groundHeight=landed?support:0;a.jumpHeight=0;a.jumpVelocity=0;a.jumpHoldTime=0;a.jumpCut=false;
  a.landTime=CONTACT_TIME;
  const carry=a.jumpMoveInitialized&&landingStrength(a)>0;
  a.jumpLandingVX=carry?a.jumpAirVX:undefined;a.jumpLandingVY=carry?a.jumpAirVY:undefined;
  if(!a.kind&&!a.groundHeight)a.trackImpulse={x:a.x,y:a.y,kind:'landing'};
 }
}

// A small, hold-independent range boost preserves the arc and gentle steering.
export function jumpMotion(a,mx,my,speed,dt){
 const vx=mx*speed,vy=my*speed;
 if(a.jumpHeight>0&&!a.wingHover){
  const reach=(a.lagoonHop?1.55:1.15)*(a.heldChickenId ? .78 : 1);
  if(!a.jumpMoveInitialized){
   const moving=Math.hypot(a.jumpGroundVX||0,a.jumpGroundVY||0)>1;
   a.jumpAirVX=(moving?a.jumpGroundVX:vx)*reach;a.jumpAirVY=(moving?a.jumpGroundVY:vy)*reach;a.jumpMoveInitialized=true;
  }
  const steer=1-Math.exp(-5*dt);
  a.jumpAirVX+=(vx*reach-a.jumpAirVX)*steer;a.jumpAirVY+=(vy*reach-a.jumpAirVY)*steer;
  return {dx:a.jumpAirVX*dt,dy:a.jumpAirVY*dt};
 }
 a.jumpGroundVX=vx;a.jumpGroundVY=vy;
 if(a.landTime>0&&Number.isFinite(a.jumpLandingVX)){
  const settle=1-Math.exp(-22*dt);
  a.jumpLandingVX+=(vx-a.jumpLandingVX)*settle;a.jumpLandingVY+=(vy-(a.jumpLandingVY||0))*settle;
  return {dx:a.jumpLandingVX*dt,dy:a.jumpLandingVY*dt};
 }
 return null;
}
