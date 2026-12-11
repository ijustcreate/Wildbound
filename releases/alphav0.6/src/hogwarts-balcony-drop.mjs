import {CASTLE_SCALE,HOGWARTS_CASTLE_PLANS} from './hogwarts-castle-plans.mjs';
import {hogwartsCastleBlocked,hogwartsCastleRoomAt} from './hogwarts-castle.mjs';
import {hogwartsLocalPoint,hogwartsWorldPoint} from './hogwarts-coordinates.mjs';

const upper='hogwarts-floor-2',lower='hogwarts-floor-1';
const landings={
 'Main Hall, open below':['Main Entry'],
 'Library, open below':['Library','Library Corridor'],
};
const railReach=34;
const landingSearch=104;
const collisionCell=4;

function outline(shape){
 const {x1,y1,x2,y2}=shape;
 return (shape.points||[[x1,y1],[x2,y1],[x2,y2],[x1,y2]])
  .map(([x,y])=>({x:x*CASTLE_SCALE,y:y*CASTLE_SCALE}));
}

export const HOGWARTS_BALCONY_DROPS=Object.freeze(HOGWARTS_CASTLE_PLANS[upper].voids
 .filter(opening=>opening.feature==='overlook'&&landings[opening.name])
 .map(({name,shape})=>Object.freeze({name,from:upper,to:lower,rooms:landings[name],shape,vertices:outline(shape)})));

function nearestRail(opening,point){
 let rail=null,best=Infinity;
 const {vertices}=opening;
 for(let i=0;i<vertices.length;i++){
  const a=vertices[i],b=vertices[(i+1)%vertices.length];
  const dx=b.x-a.x,dy=b.y-a.y,span=dx*dx+dy*dy;
  const u=Math.min(1,Math.max(0,((point.x-a.x)*dx+(point.y-a.y)*dy)/span));
  const x=a.x+dx*u,y=a.y+dy*u,dist=(point.x-x)**2+(point.y-y)**2;
  if(dist<best){best=dist;rail={x,y};}
 }
 return rail;
}

function clearApproach(opening,point,rail,distance){
 const {shape}=opening;
 const west=shape.x1*CASTLE_SCALE,east=shape.x2*CASTLE_SCALE;
 const room=hogwartsCastleRoomAt(opening.from,point.x,point.y);
 const besideMainHall=opening.name==='Main Hall, open below'&&
  (rail.x===west&&room==='West Balcony'||rail.x===east&&room==='East Balcony');
 // The side balconies are separately authored floors. Their joints leave
 // narrow masonry seams alongside the jumpable rails.
 const allowedSeam=besideMainHall?10:0;
 let solid=0;
 for(let step=2;step<distance-4;step+=2){
  const fraction=step/distance;
  const x=point.x+(rail.x-point.x)*fraction,y=point.y+(rail.y-point.y)*fraction;
  if(hogwartsCastleBlocked(opening.from,x,y)&&(solid+=2)>allowedSeam)return false;
 }
 return true;
}

function facesOpening(opening,point,direction){
 for(let distance=4;distance<=80;distance+=4){
  if(hogwartsCastleRoomAt(opening.from,point.x+direction.x*distance,point.y+direction.y*distance)===opening.name)return true;
 }
 return false;
}

function balconyLanding(opening,point,rail,direction,radius,canLand){
 const {shape,to}=opening;
 const dx=rail.x-point.x,dy=rail.y-point.y,length=Math.hypot(dx,dy);
 const x=rail.x+dx/length*22, y=rail.y+dy/length*22;
 const left=Math.max(shape.x1*CASTLE_SCALE,x-landingSearch);
 const right=Math.min(shape.x2*CASTLE_SCALE,x+landingSearch);
 const top=Math.max(shape.y1*CASTLE_SCALE,y-landingSearch);
 const bottom=Math.min(shape.y2*CASTLE_SCALE,y+landingSearch);
 let landing=null,best=landingSearch**2;
 // Sample collision-cell centers so thin bookcase aisles are not lost to grid alignment.
 const start=value=>Math.ceil((value-collisionCell/2)/collisionCell)*collisionCell+collisionCell/2;
 for(let sy=start(top);sy<=bottom;sy+=collisionCell){
  for(let sx=start(left);sx<=right;sx+=collisionCell){
   const score=(sx-x)**2+(sy-y)**2;
   if(score>=best||(sx-point.x)*direction.x+(sy-point.y)*direction.y<radius)continue;
   if(hogwartsCastleRoomAt(opening.from,sx,sy)!==opening.name||!opening.rooms.includes(hogwartsCastleRoomAt(to,sx,sy)))continue;
   const edge=nearestRail(opening,{x:sx,y:sy});
   if((sx-edge.x)**2+(sy-edge.y)**2<radius**2||hogwartsCastleBlocked(to,sx,sy,radius))continue;
   const world=hogwartsWorldPoint({x:sx,y:sy});
   if(canLand&&!canLand(world))continue;
   landing=world;best=score;
  }
 }
 return landing;
}

export function hogwartsBalconyDrop(room,player,dx=0,dy=0,radius=8,canLand){
 if(room!==upper)return null;
 const point=hogwartsLocalPoint(player);
 if(hogwartsCastleBlocked(room,point.x,point.y,radius))return null;
 if(Math.hypot(dx,dy)<.25){dx=player.faceX||0;dy=player.faceY||0;}
 const length=Math.hypot(dx,dy);
 if(!length)return null;
 const direction={x:dx/length,y:dy/length};
 for(const opening of HOGWARTS_BALCONY_DROPS){
  const rail=nearestRail(opening,point);
  const edgeX=rail.x-point.x,edgeY=rail.y-point.y,distance=Math.hypot(edgeX,edgeY);
  if(distance<1||distance>railReach||edgeX*direction.x+edgeY*direction.y<distance*.44)continue;
  if(!facesOpening(opening,point,direction)||!clearApproach(opening,point,rail,distance))continue;
  const landing=balconyLanding(opening,point,rail,direction,Math.max(9,radius),canLand);
  if(!landing)continue;
  return {to:opening.to,start:{x:player.x,y:player.y},over:landing,landing,faceX:edgeX/distance,faceY:edgeY/distance,name:opening.name};
 }
 return null;
}
