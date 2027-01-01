// Original, authored Floo-only violet grove.
import {HIVE_EXPANDED_BOUNDS,HIVE_EXPANDED_EAST_EDGE,HIVE_EXPANSION_FIXTURES,hiveVentBlocked} from './moonblossom-hive-expansion-layout.mjs';
import {hearthBlocks} from './floo-footprint.mjs';
import {stalkerWallBlocked} from './moonblossom-stalker-holes.mjs';
export const MOONBLOSSOM_ROOM='moonblossom-sanctum';
export const MOONBLOSSOM_NAME='Moonblossom Sanctum';
export const MOONBLOSSOM_BOUNDS=HIVE_EXPANDED_BOUNDS;
export const MOONBLOSSOM_HEARTH=Object.freeze({id:MOONBLOSSOM_ROOM,room:MOONBLOSSOM_ROOM,name:MOONBLOSSOM_NAME,x:280,y:435,lit:true,
 footprint:{halfWidth:25,back:18,front:3},approach:{x:280,y:449},landing:{x:280,y:454}});
// Distinct silhouette: stone esplanade ringed by deep-blue woodland. All
// vertices in floor coordinates; no visible foreground foliage is a fake wall.
export const SANCTUM_FLOOR=Object.freeze([[75,147],[115,104],[183,78],[377,78],[445,104],[485,147],...HIVE_EXPANDED_EAST_EDGE,[469,460],[394,489],[166,489],[91,460],[42,401],[42,219]]);
export const SANCTUM_RUNE=Object.freeze({x:280,y:269,rx:73,ry:47});
export const SANCTUM_FIXTURES=Object.freeze([
 {kind:'statue',x:280,y:157,rx:42,ry:13,seed:34},
 {kind:'column',x:198,y:173,rx:13,ry:10,seed:11},
 {kind:'column',x:362,y:173,rx:13,ry:10,seed:15},
 {kind:'column',x:135,y:215,rx:11,ry:9,seed:12},
 {kind:'column',x:425,y:215,rx:11,ry:9,seed:19},
 {kind:'column',x:184,y:376,rx:12,ry:9,seed:28},
 {kind:'column',x:376,y:376,rx:12,ry:9,seed:29},
 {kind:'banner',x:164,y:179,rx:5,ry:5,seed:5},
 {kind:'banner',x:396,y:179,rx:5,ry:5,seed:8},
 {kind:'banner',x:136,y:396,rx:5,ry:5,seed:6},
 {kind:'banner',x:424,y:396,rx:5,ry:5,seed:9},
 {kind:'lantern',x:169,y:248,rx:8,ry:6,seed:12},
 {kind:'lantern',x:391,y:248,rx:8,ry:6,seed:13},
 {kind:'lantern',x:213,y:402,rx:8,ry:6,seed:14},
 {kind:'lantern',x:347,y:402,rx:8,ry:6,seed:15},
 {kind:'lantern',x:280,y:173,rx:6,ry:4,seed:16},
 {kind:'offering',x:96,y:307,rx:16,ry:10,seed:1},
 {kind:'offering',x:464,y:307,rx:16,ry:10,seed:2},
 {kind:'tree',x:103,y:146,rx:15,ry:9,seed:5,scale:1.02},
 {kind:'tree',x:454,y:153,rx:15,ry:9,seed:17,scale:1.07},
 {kind:'tree',x:63,y:257,rx:13,ry:9,seed:26,scale:.89},
 {kind:'tree',x:496,y:255,rx:13,ry:9,seed:30,scale:.86},
 {kind:'tree',x:67,y:419,rx:15,ry:10,seed:45,scale:1.04},
 {kind:'tree',x:489,y:425,rx:14,ry:10,seed:53,scale:1.05},
 {kind:'tree',x:160,y:473,rx:12,ry:8,seed:61,scale:.83},
 {kind:'tree',x:399,y:475,rx:13,ry:8,seed:73,scale:.85},
 {kind:'low-wall',x:111,y:355,rx:21,ry:8,seed:2},
 {kind:'low-wall',x:449,y:355,rx:21,ry:8,seed:3},
 ...HIVE_EXPANSION_FIXTURES,
]);
export const MOONBLOSSOM_SPAWNS=Object.freeze([
 {kind:'ghost',x:111,y:236},{kind:'bat',x:446,y:201},{kind:'skeleton',x:429,y:329}
]);
function segmentDistance(x,y,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy)));return Math.hypot(x-a[0]-dx*t,y-a[1]-dy*t);}
export function insideSanctum(x,y,r=0){
 if(!Number.isFinite(x+y))return false;
 let inside=false;
 for(let i=0,j=SANCTUM_FLOOR.length-1;i<SANCTUM_FLOOR.length;j=i++){
  const a=SANCTUM_FLOOR[i],b=SANCTUM_FLOOR[j];
  if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])inside=!inside;
  if(r>0&&segmentDistance(x,y,a,b)<r)return false;
 }
 return inside;
}
function fixtureHit(f,x,y,r){const dx=Math.abs(x-f.x),dy=Math.abs(y-f.y);
 if(f.kind==='tree'||f.kind==='lantern'||f.kind==='column'||f.kind==='hive-rock')return Math.hypot(dx/(f.rx+r),dy/(f.ry+r))<1;
 return dx<f.rx+r&&dy<f.ry+r;
}
export function moonblossomBlocked(x,y,r=0,from=null){
 if(!insideSanctum(x,y,r)||hearthBlocks(MOONBLOSSOM_HEARTH,x,y,r,from)||stalkerWallBlocked(x,y,r)||hiveVentBlocked(x,y,r))return true;
 return SANCTUM_FIXTURES.some(f=>fixtureHit(f,x,y,r));
}
