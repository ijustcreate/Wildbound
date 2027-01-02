// Fixed terrain basins, safely inland and away from rail, paths and landmarks.
// Derive the footprint from the map, not saves, so old characters see the same pits.
export const WILD_DESERT_QUICKSAND=Object.freeze([
 {id:'west-dune',x:8250,y:-630,rx:115,ry:75,phase:1.4},
 {id:'north-basin',x:8550,y:-1370,rx:165,ry:88,phase:3.1},
 {id:'east-dune',x:9700,y:-1330,rx:148,ry:92,phase:4.7},
 {id:'south-basin',x:9650,y:-250,rx:110,ry:70,phase:5.7},
].map(Object.freeze));
export function wildQuicksandRadius(p,x,y){
 const dx=(x-p.x)/p.rx,dy=(y-p.y)/p.ry;
 const a=Math.atan2(dy,dx),edge=1+.095*Math.sin(a*3+p.phase)+.05*Math.cos(a*5-p.phase);
 return Math.hypot(dx,dy)/edge;
}
export function wildDesertQuicksandAt(x,y){
 if(x<8040||x>9910||y< -1520||y> -145)return false;
 return WILD_DESERT_QUICKSAND.some(p=>Math.abs(x-p.x)<p.rx*1.15&&Math.abs(y-p.y)<p.ry*1.15&&wildQuicksandRadius(p,x,y)<1);
}
