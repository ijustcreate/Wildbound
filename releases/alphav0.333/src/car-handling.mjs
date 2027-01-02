import {pickup} from './car-surface.mjs';
import {CAR_SPEED_PER_MPH,TIME_CAR_MAX_SPEED,timeBarrierForce} from './car-time-speed.mjs';
import {MYSTERY_MACHINE_KEY} from './mystery-machine-items.mjs';

// World units per second squared. Grip limits lateral acceleration, while
// wheelbase still determines the parking-speed turning circle.
// World units/s and units/s². A light sedan launches briskly; loaded
// commercial vehicles need longer to gather and shed momentum. All share
// the same integration and rolling/air drag model, not per-frame multipliers.
const coupe={top:TIME_CAR_MAX_SPEED,drive:132,brake:186,rolling:6.8,engineDrag:.13,air:.000092,linear:.036,grip:178,response:8.8,reverse:175,reverseDrive:55};
const sedan={top:300,drive:94,brake:164,rolling:7.4,engineDrag:.14,air:.000108,linear:.052,grip:151,response:7.8,reverse:175,reverseDrive:49};
const truck={top:268,drive:80,brake:147,rolling:8.3,engineDrag:.145,air:.000133,linear:.058,grip:131,response:6.8,reverse:175,reverseDrive:55};
const van={top:250,drive:74,brake:139,rolling:8.6,engineDrag:.15,air:.00014,linear:.060,grip:120,response:6.2,reverse:165,reverseDrive:51};
const coach={top:222,drive:60,brake:117,rolling:9.2,engineDrag:.16,air:.00015,linear:.064,grip:106,response:5.5,reverse:63,reverseDrive:32};
// Hovercar remains its previous dynamics. Void skiff doesn't use this model.
const hovercar={drive:78,brake:82,grip:156,response:7};
export const roadVehicle=v=>!!v&&!v.hover&&!v.voidSkiff;
const actualRoadTelemetry=new WeakMap();
// The gauge follows committed world travel, never rejected drive-shaft motion.
export function recordRoadGroundSpeed(v,speed,dt=1/60){
 const actual=Number(speed)||0,prior=actualRoadTelemetry.get(v);
 let display=actual;
 // No stale momentum when blocked/stopped, changing direction, or just spawned.
 // The DeLorean's special 88 crossing remains a precise unsmoothed instrument.
 if(v.kind!=='time-machine'&&prior&&actual!==0&&Math.sign(prior.actual)===Math.sign(actual)){
  display=actual+(prior.actual-actual)*Math.exp(-Math.max(0,dt)/.12);
 }
 actualRoadTelemetry.set(v,{shaft:v.speed,actual:display});
}
export function roadGaugeSpeed(v){const t=actualRoadTelemetry.get(v);return t&&t.shaft===v.speed?t.actual:Number(v.speed)||0;}
export function handlingFor(v){
 if(v.kind==='time-machine')return coupe;
 if(v.kind==='rv')return coach;
 if(v.iceCream||v.carryItem===MYSTERY_MACHINE_KEY||v.kind==='ice-cream-truck'||v.kind==='van')return van;
 if(pickup(v)||v.kind==='truck')return truck;
 if(v.hover)return hovercar;
 return sedan;
}
export function roadSpeedLimit(v,profile=handlingFor(v),reverse=false){
 if(reverse){const custom=Number(v.reverseSpeed);return Number.isFinite(custom)&&custom>0&&custom!==105?Math.min(profile.reverse,custom):profile.reverse;}
 if(v.kind==='time-machine')return Math.max(TIME_CAR_MAX_SPEED,Number(v.maxSpeed)||0);
 // Legacy default 280 was stamped by the editor on every kind. Distinct
 // factory values apply there; genuinely custom limits remain honored.
 const custom=Number(v.maxSpeed);return Number.isFinite(custom)&&custom>0&&custom!==280?custom:profile.top;
}
function roadResistance(v,profile,speed){
 const scale=Math.max(.5,Math.min(1.8,(Number(v.coastDrag)||1.8)/1.8));
 return (profile.rolling*Math.min(1,speed/4)+profile.linear*speed+profile.air*speed*speed)*scale;
}
function roadDriveSpeed(v,profile,direction,pedal,brake,dt,wheelBase){
 let speed=Math.abs(Number(v.speed)||0),sign=Math.sign(v.speed)||direction;
 pedal=Math.max(0,Math.min(1,Number(pedal)||0));brake=Math.max(0,Math.min(1,Number(brake)||0));if(pedal<.035)pedal=0;
 if(pedal>0&&sign!==direction&&speed>0)brake=Math.max(brake,pedal);
 const braking=brake>0,reverse=direction<0,limit=roadSpeedLimit(v,profile,reverse),raw=Number(v.acceleration)||150,customAccel=Math.max(.5,Math.min(1.65,raw/150));
 const brakeScale=Math.max(.5,Math.min(1.8,(Number(v.brakePower)||270)/270));
 const reverseScale=Math.max(.5,Math.min(1.8,(Number(v.reverseAcceleration)||95)/95));
 let left=Math.min(.1,Math.max(0,Number(dt)||0));
 // Consistent at 30,60,120 Hz and fractional frame durations. No sign
 // change inside a braking step; opposite pedal engages next tick at rest.
 while(left>1e-8){const t=Math.min(left,1/120);left-=t;
  const engineBraking=v.engineOn===false?0:profile.engineDrag*speed*(braking?1:1-pedal)+5*Math.min(1,speed/4)*(braking?1:1-pedal);const resistance=roadResistance(v,profile,speed)+engineBraking,lateral=speed*speed*Math.abs(Math.tan(v.wheelAngle||0))/Math.max(1,wheelBase),scrub=6*Math.min(1,lateral/profile.grip)**2;
  if(braking||pedal===0){speed=Math.max(0,speed-(resistance+scrub+brake*profile.brake*brakeScale)*t);if(speed<.45)speed=0;}
  else{
   sign=direction;const ratio=Math.min(1,speed/Math.max(1,limit)),drive=(reverse?profile.reverseDrive*reverseScale:profile.drive*customAccel)*(1-.43*ratio**1.6)*(1+.14*(1-ratio)**2);
   let net=pedal*drive-resistance-scrub;
   // The special DeLorean still crosses precisely at real displayed 88.
   // Its barrier restricts positive reserve rather than ignoring drag.
   if(v.kind==='time-machine'&&!reverse&&net>0)net*=timeBarrierForce(speed);
   const before=speed;speed=Math.max(0,speed+net*t);
   if(speed>limit)speed=before>limit?Math.max(limit,before-resistance*t):limit;
  }
 }
 return sign*speed;
}

export function driveSpeed(v,profile,direction,pedal,brake,dt,wheelBase){
 if(roadVehicle(v))return roadDriveSpeed(v,profile,direction,pedal,brake,dt,wheelBase);
 const speed=Math.abs(v.speed);
 // Tire scrub uses the actual wheel angle, not the requested steering input.
 const lateral=speed*speed*Math.abs(Math.tan(v.wheelAngle))/wheelBase;
 const scrub=v.hover?0:8*Math.min(1,lateral/profile.grip)**2;
 // Existing custom vehicle values are relative to the original sedan.
 const resistance=(9+.00025*speed*speed)*(v.coastDrag||1.8)/1.8;
 if(brake||!pedal){
  const deceleration=resistance+scrub+brake*profile.brake*(v.brakePower||270)/270;
  return Math.sign(v.speed)*Math.max(0,speed-deceleration*dt);
 }
 const reverse=direction<0;
 const limit=reverse?Math.min(v.reverseSpeed||105,65)*1.30:v.kind==='time-machine'?Math.max(v.maxSpeed||0,TIME_CAR_MAX_SPEED):v.maxSpeed||280;
 const drive=reverse?Math.min(23,profile.drive*.7)*(v.reverseAcceleration||95)/95:profile.drive*(v.acceleration||150)/150;
 // Less tractive force at high speed. Feathering the throttle can hold
 // a cruising speed instead of accelerating indefinitely.
 const launch=v.kind==='time-machine'?1:1+.45*Math.max(0,1-speed/150)**2;
 // The previous full 0-60 sprint is now approximately the 0-30 sprint.
 // Blend smoothly back to the original power by 60 physical mph.
 // Only the DeLorean gains exceptional high-speed power; its initial
 // launch force remains the original coupe's 54 * .475.
 const mph=speed/CAR_SPEED_PER_MPH;
 const low=v.kind==='time-machine'?54*.475/100:.425;
 const u=Math.max(0,Math.min(1,(mph-30)/30));
 const lowSpeedDrive=reverse?1:low+(1-low)*u*u*(3-2*u);
 const force=drive*(1-.68*(speed/limit)**2)*launch*lowSpeedDrive*(v.kind==='time-machine'&&!reverse?timeBarrierForce(speed):1);
 const acceleration=pedal*force-(1-pedal)*Math.min(resistance,speed*2)-scrub;
 return direction*Math.min(limit,Math.max(0,speed+acceleration*dt));
}

export function steerCar(v,profile,wheelBase,steer,dt){
 const baseLock=v.maxSteer??.58;
 // More steering lock only in slow full-input parking maneuvers.
 // Above 80 world units/s the existing high-speed steering curve is identical.
 const low=roadVehicle(v)?Math.max(0,1-Math.abs(v.speed)/80):0;
 const lock=baseLock*(1+.12*low*low*Math.abs(steer));
 const demand=v.speed*v.speed*Math.tan(lock)/(profile.grip*wheelBase);
 const limit=Math.atan(Math.tan(lock)/Math.hypot(1,demand));
 const rate=(v.steeringResponse||profile.response)*(steer===0?1.45:1);
 const target=steer*limit;
 const angle=target+(v.wheelAngle-target)*Math.exp(-rate*dt);
 return Math.max(-limit,Math.min(limit,angle));
}
