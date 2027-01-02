import {onCourt,court} from './maple-court.mjs';
import {TWILIGHT_MAP_BOUNDS} from './wildbound-twilight-edge.mjs';
export const chargedProjectileRange=(charge,scale=1)=>(280+280*Math.max(0,Math.min(1,(charge||0)/1.2)))*scale;
export const chargedSpellDiameter=strength=>6+Math.round(strength*8);
export function arrowBeyondWorld(world,x,y){
 if(onCourt(world.trainTest))return x<court.left||x>court.right||y<court.top||y>court.bottom;
 const design=world.trainTest?.design;
 // Surface Wilds include northern land at negative y and the extended coast.
 // Match trainWorldBlocked's actual surface boundary, not the original
 // nonnegative railway/base-map rectangle. The bow guide uses this same test.
 if(design?.wildLands&&!design.activeRoom){
  const b=TWILIGHT_MAP_BOUNDS;
  return x<b.left+1||y<b.top+1||x>b.right-1||y>b.bottom-1;
 }
 return x<10||y<10||x>(design?.width||1600)-10||y>(design?.height||1600)-10;
}
export function arrowFlightGravity(speed,charge,z=18,deck=false,scale=1){
 const t=chargedProjectileRange(charge,scale)/speed,vz=deck?20:20+70*Math.max(0,Math.min(1,(charge||0)/1.2));
 return 2*(z+vz*t)/(t*t);
}
