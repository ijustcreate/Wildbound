import {onCourt,cottages,businesses} from './maple-court.mjs';
import {groundVehicleSurface} from './vehicle-water.mjs';

export function mapleVehicleScene(g){
 return onCourt(g.trainTest);
}
export function mapleOutdoor(g,x,y,padding=0){
 if(!mapleVehicleScene(g))return true;
 const houses=g.trainTest.finalGame.western?businesses:cottages;
 if(houses.some(b=>x>b.left-padding&&x<b.right+padding&&y>b.top-padding&&y<b.front+padding))return false;
 return !g.house?.floors?.some(b=>x>b.x-padding&&x<b.x+b.w+padding&&y>b.y-padding&&y<b.y+b.h+padding);
}
export function portableSpawnPoints(g,p,heading,radii,turns){
 return radii.flatMap(radius=>turns.map(turn=>{
  const angle=heading+turn;
  return {x:p.x+Math.sin(angle)*radius,y:p.y-Math.cos(angle)*radius};
 }));
}
// Include the full vehicle body rather than merely checking its center.
export function mapleVehicleFree(g,p,point,heading,w,h){
 if(!mapleVehicleScene(g))return true;
 const sine=Math.sin(heading),cosine=Math.cos(heading);
 for(const along of [-h*.43,0,h*.43])for(const across of [-w*.38,0,w*.38]){
  const x=point.x+across*cosine-along*sine,y=point.y+across*sine+along*cosine;
  if(!mapleOutdoor(g,x,y,9)||['water','shallow'].includes(groundVehicleSurface(g,x,y))||g.blocked(x,y,9,false,true,false,0,0,false,p))return false;
 }
 return true;
}
