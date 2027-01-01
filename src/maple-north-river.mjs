import {WILD_HOMESTEAD as home} from './overlook-maze-layout.mjs';
import {wildLandsRiverDistance,sketchSurfaceAt,WILD_BRIDGES} from './wild-lands-geography.mjs';
const X=u=>home.x+(u-141)*14,Y=v=>home.y+854+(v-64)*14;
// A real stretch of the Wilds river, rather than a duplicate painted pond.
// The alternate town stops its southwest branch with a rounded shallower
// cove before the paved main road. The main visible channel is identical.
export const MAPLE_NORTH_RIVER={left:X(118),top:Y(1),right:X(320),bottom:Y(54)};
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
export function mapleRiverSurface(x,y){
 const b=MAPLE_NORTH_RIVER;
 if(x<b.left||x>b.right||y<b.top||y>=b.bottom)return 'grass';
 const taper=smooth((b.bottom-y)/(Y(54)-Y(45)));
 const distance=wildLandsRiverDistance(x,y);
 // The village has its own smaller watercourse, retaining the centerline,
 // native shallow banks and existing footbridge. The Wilds river is unchanged.
 const width=74+9*Math.sin(y/60)+6*Math.sin(y/27);
 if(distance>=width*taper)return 'grass';
 const native=sketchSurfaceAt(x,y);
 if(native==='grass')return 'grass';
 return distance<Math.max(24,width*.48)*taper&&native==='water'?'water':'shallow';
}
const south=WILD_BRIDGES.find(b=>b.id==='south');
export const MAPLE_RIVER_BRIDGE={x:south.x,y:Y(39),w:south.w,h:28*14};
export function mapleRiverBridgeAt(x,y){
 const b=MAPLE_RIVER_BRIDGE;
 return Math.abs(x-b.x)<=b.w/2&&Math.abs(y-b.y)<=b.h/2;
}
