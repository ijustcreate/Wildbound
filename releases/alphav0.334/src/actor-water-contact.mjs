import {waterAt} from './environment.mjs';
import {reindeerFrostAt} from './reindeer-frost.mjs';

// Wetness is a physical state, not a planar shoreline proximity or a stale
// swimming flag. Native elevations and mounted/airborne poses own the feet.
export function actorCanTouchWater(a){
 return !a.trainRide&&!a.trainDeck&&!a.vehicleId&&!a.pirateRide&&!a.broomMount&&!a.wingHover&&
  !a.playLogId&&!a.flying&&!(a.flightHeight>0)&&!(a.roostHeight>0)&&!(a.impFlightHeight>0)&&
  !(a.succubusFlightHeight>0)&&!(a.jumpHeight>0)&&!(a.groundHeight>0)&&!(a.trainGround>0);
}
export function waterContactAt(g,x,y){
 if(!Number.isFinite(x)||!Number.isFinite(y)||reindeerFrostAt(g.trainTest||g,x,y))return false;
 const tile=waterAt(g,x,y);return tile==='water'||tile==='shallow';
}
export function actorWaterContact(g,a){
 if(!actorCanTouchWater(a))return false;
 // The movement system explicitly marks a swimmer beneath the bridge or ice
 // even though the surface classifier reports the solid cover above them.
 if(a.swimming&&(a.underWildIce||a.underBridge||a.room))return true;
 if(a.room)return false;
 return waterContactAt(g,a.x,a.y);
}
