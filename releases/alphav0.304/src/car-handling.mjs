import {pickup} from './car-surface.mjs';
import {CAR_SPEED_PER_MPH,TIME_CAR_MAX_SPEED,timeBarrierForce} from './car-time-speed.mjs';
import {MYSTERY_MACHINE_KEY} from './mystery-machine-items.mjs';

// World units per second squared. Grip limits lateral acceleration, while
// wheelbase still determines the parking-speed turning circle.
const coupe={drive:100,brake:72,grip:165,response:8};
const sedan={drive:30,brake:61,grip:139,response:7};
const truck={drive:26,brake:55,grip:122,response:6};
const van={drive:23,brake:50,grip:113,response:5.6};
const coach={drive:19,brake:44,grip:98,response:5};
const hovercar={drive:78,brake:82,grip:156,response:7};
export function handlingFor(v){
 if(v.kind==='time-machine')return coupe;
 if(v.kind==='rv')return coach;
 if(v.iceCream||v.carryItem===MYSTERY_MACHINE_KEY)return van;
 if(pickup(v))return truck;
 if(v.hover)return hovercar;
 return sedan;
}

export function driveSpeed(v,profile,direction,pedal,brake,dt,wheelBase){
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
 const low=v.kind==='time-machine'?54*.475/coupe.drive:.425;
 const u=Math.max(0,Math.min(1,(mph-30)/30));
 const lowSpeedDrive=reverse?1:low+(1-low)*u*u*(3-2*u);
 const force=drive*(1-.68*(speed/limit)**2)*launch*lowSpeedDrive*(v.kind==='time-machine'&&!reverse?timeBarrierForce(speed):1);
 const acceleration=pedal*force-(1-pedal)*Math.min(resistance,speed*2)-scrub;
 return direction*Math.min(limit,Math.max(0,speed+acceleration*dt));
}

export function steerCar(v,profile,wheelBase,steer,dt){
 const lock=v.maxSteer??.58;
 const demand=v.speed*v.speed*Math.tan(lock)/(profile.grip*wheelBase);
 const limit=Math.atan(Math.tan(lock)/Math.hypot(1,demand));
 const rate=(v.steeringResponse||profile.response)*(steer===0?1.45:1);
 const target=steer*limit;
 const angle=target+(v.wheelAngle-target)*Math.exp(-rate*dt);
 return Math.max(-limit,Math.min(limit,angle));
}
