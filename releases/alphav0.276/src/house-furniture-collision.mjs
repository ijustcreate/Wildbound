import {houseFurnitureProjection} from './furniture-art.mjs';
import {HOUSE_SOFA_CUSHION_HEIGHT,housePlantPotRadius,houseSofaBackAndArms} from './house-furniture-model.mjs';
import {sectionBlocked} from './structure-destruction.mjs';

const contains=(rect,x,y)=>x>=rect.x&&x<rect.x+rect.w&&y>=rect.y&&y<rect.y+rect.h;

export function houseSofaSurfaces(furniture){
 const {turn,w,d,scaleX,scaleY}=houseFurnitureProjection(furniture);
 const cos=[1,0,-1,0][turn],sin=[0,1,0,-1][turn];
 const cx=furniture.x+furniture.w/2,cy=furniture.y+furniture.h/2;
 const raised=houseSofaBackAndArms(w,d).map(part=>{
  const u=part.x+part.w/2-w/2,v=part.y+part.d/2-d/2;
  const width=(turn%2?part.d:part.w)*scaleX,depth=(turn%2?part.w:part.d)*scaleY;
  return {x:cx+(u*cos-v*sin)*scaleX-width/2,y:cy+(u*sin+v*cos)*scaleY-depth/2,
   w:width,h:depth,height:part.z*scaleY};
 });
 return [{x:furniture.x,y:furniture.y,w:furniture.w,h:furniture.h,height:HOUSE_SOFA_CUSHION_HEIGHT*scaleY},...raised];
}

export function houseSofaSupport(furniture,x,y){
 return houseSofaSurfaces(furniture).reduce((height,part)=>contains(part,x,y)?Math.max(height,part.height):height,0);
}

export function houseSofaActorDepth(house,actor,depth=actor.y){
 const elevation=(actor.groundHeight||0)+(actor.jumpHeight||0);
 if(elevation<=0)return depth;
 for(const sofa of house?.furniture||[]){
  if(sofa.kind!=='sofa'||sofa.lobbySurface||sofa.wallMounted||sofa.jumpable===false||
   !contains(sofa,actor.x,actor.y)||!sectionBlocked(sofa,actor.x,actor.y,.1))continue;
  if(elevation>=houseSofaSupport(sofa,actor.x,actor.y))depth=Math.max(depth,sofa.y+sofa.h+.01);
 }
 return depth;
}

export function indoorPlantBlocked(house,furniture,x,y,radius){
 const cx=furniture.x+furniture.w/2,cy=furniture.y+furniture.h/2;
 if(!house.floors?.some(f=>cx>=f.x&&cx<f.x+f.w&&cy>=f.y&&cy<f.y+f.h))return false;
 const {turn,w,d,scaleX,scaleY}=houseFurnitureProjection(furniture);
 const rim=housePlantPotRadius(w,d),halfWidth=rim*(turn%2?.87:1)*scaleX,halfDepth=rim*(turn%2?1:.87)*scaleY;
 return Math.hypot((x-cx)/(halfWidth+radius),(y-cy)/(halfDepth+radius))<1;
}
