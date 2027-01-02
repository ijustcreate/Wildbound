import {WILD_HOMESTEAD as home} from './overlook-maze-layout.mjs';
const X=u=>home.x+(u-141)*14,Y=v=>home.y+854+(v-64)*14;
// Local ornamental pond at the west end of the old canal. Wilds geography
// outside Maple Court is untouched. Bounds are tight enough for cached banks.
export const MAPLE_NORTH_RIVER={left:X(158),top:Y(36),right:X(180),bottom:Y(51)};
export function mapleRiverSurface(x,y){
 const b=MAPLE_NORTH_RIVER;if(x<b.left||x>b.right||y<b.top||y>b.bottom)return 'grass';
 const u=(x-X(168.5))/(8.8*14),v=(y-Y(43.5))/(4.8*14),angle=Math.atan2(v,u);
 const radius=Math.hypot(u,v),rim=1+.09*Math.sin(angle*3+.7)+.045*Math.cos(angle*5-1);
 if(radius>=rim)return 'grass';return radius<rim*.61?'water':'shallow';
}
// Compatibility for callers checking a bridge surface: the north bridge is gone.
export const MAPLE_RIVER_BRIDGE=null;
export function mapleRiverBridgeAt(){return false;}
