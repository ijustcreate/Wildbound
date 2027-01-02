import {aquariumPoint,NORTHERN_AQUARIUM,NORTH_RAIL_ROUTE,PEARLWATER_PORTAL,WEST_RAIL_PORTAL} from './northern-rail-layout.mjs';
import {NORTHERN_REEF_SCENERY} from './northern-reef-layout.mjs';
import {nearestTrainTrack,railwayWater,sampleTrainRoute,trainWorld,trainLocal} from './train-track.mjs';

export const NORTHERN_TUBE_HALF_WIDTH=73;
export const NORTHERN_SQUID_EXTENT=Object.freeze({body:19,assist:145,strike:96});

const tubeCache=new WeakMap(), meshCache=new WeakMap(), crossingCache=new WeakMap();
const cellSize=24;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const meshBounds={
 left:NORTHERN_AQUARIUM.left-168,right:NORTHERN_AQUARIUM.right+168,
 top:NORTHERN_AQUARIUM.top+16,bottom:NORTHERN_AQUARIUM.bottom+70,
};
const reefCrests=NORTHERN_REEF_SCENERY.filter(({kind})=>kind==='shelf'||kind==='boulder')
 .map(({kind,x,y,scale})=>({
  x,y:y-(kind==='shelf'?25:19)*scale,
  rx:(kind==='shelf'?42:25)*scale,ry:(kind==='shelf'?12:11)*scale,
 }));

export function northernAquariumRoute(t){
 return t.route?.id===NORTH_RAIL_ROUTE?t.route:t.otherRoutes?.find(route=>route.id===NORTH_RAIL_ROUTE);
}

export function northernAquariumTube(route){
 if(!route)return [];
 if(tubeCache.has(route))return tubeCache.get(route);
 const begin=nearestTrainTrack(route,WEST_RAIL_PORTAL.x,WEST_RAIL_PORTAL.y).s;
 const end=nearestTrainTrack(route,PEARLWATER_PORTAL.x,PEARLWATER_PORTAL.y).s;
 const tube=[];
 for(let s=begin;s<=end;s+=30){
  const point=sampleTrainRoute(route,s);
  tube.push(point);
 }
 tube.push(sampleTrainRoute(route,end));tubeCache.set(route,tube);
 return tube;
}

export function northernSquidCrossing(t){
 const route=northernAquariumRoute(t);
 if(!route)return null;
 if(crossingCache.has(route))return crossingCache.get(route);
 const center=nearestTrainTrack(route,7060,-4290);
 // Both mouths are in open water. The spring channel below this section
 // connects the two sides without giving surface bodies passage through glass.
 const crossing={center,mouths:[trainWorld(center,0,-120),trainWorld(center,0,120)]};
 crossingCache.set(route,crossing);
 return crossing;
}

function solidTubeAt(tube,x,y,radius){
 const clearance=NORTHERN_TUBE_HALF_WIDTH+radius, squared=clearance**2;
 for(let i=1;i<tube.length;i++){
  const a=tube[i-1],b=tube[i];
  if(x<Math.min(a.x,b.x)-clearance||x>Math.max(a.x,b.x)+clearance||
   y<Math.min(a.y,b.y)-clearance||y>Math.max(a.y,b.y)+clearance)continue;
  const dx=b.x-a.x,dy=b.y-a.y;
  const u=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy)));
  if((x-a.x-u*dx)**2+(y-a.y-u*dy)**2<squared)return true;
 }
 return false;
}

export function squidWaterBlocked(t,x,y,radius=NORTHERN_SQUID_EXTENT.body){
 const {left,right,top,bottom}=meshBounds;
 if(x-radius<left||x+radius>right||y-radius<top||y+radius>bottom||!railwayWater(t.design,x,y))return true;
 if(solidTubeAt(northernAquariumTube(northernAquariumRoute(t)),x,y,radius))return true;
 return reefCrests.some(crest=>((x-crest.x)/(crest.rx+radius))**2+((y-crest.y)/(crest.ry+radius))**2<1);
}

export function squidWaterClear(t,from,to,radius=NORTHERN_SQUID_EXTENT.body){
 const dx=to.x-from.x,dy=to.y-from.y,steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/10));
 for(let i=1;i<=steps;i++){
  const u=i/steps;
  if(squidWaterBlocked(t,from.x+dx*u,from.y+dy*u,radius))return false;
 }
 return true;
}

function navigationMesh(t,route){
 const cached=meshCache.get(route);
 if(cached?.design===t.design)return cached;
 const cols=Math.floor((meshBounds.right-meshBounds.left)/cellSize)+1;
 const rows=Math.floor((meshBounds.bottom-meshBounds.top)/cellSize)+1;
 const cells=Array.from({length:cols*rows},(_,index)=>{
  const x=meshBounds.left+index%cols*cellSize,y=meshBounds.top+Math.floor(index/cols)*cellSize;
  return squidWaterBlocked(t,x,y)?null:{x,y,links:[]};
 });
 for(const [index,cell] of cells.entries()){
  if(!cell)continue;
  for(const [dx,dy] of [[1,0],[0,1],[1,1],[-1,1]]){
   const col=index%cols+dx,row=Math.floor(index/cols)+dy;
   if(col<0||col>=cols||row>=rows)continue;
   const neighbor=row*cols+col,other=cells[neighbor];
   if(other&&squidWaterClear(t,cell,other)){
    cell.links.push(neighbor);
    other.links.push(index);
   }
  }
 }
 const mesh={design:t.design,cells};
 meshCache.set(route,mesh);
 return mesh;
}

export function squidWaterPath(t,from,goal){
 if(squidWaterClear(t,from,goal))return [goal];
 const route=northernAquariumRoute(t);
 if(!route)return [];
 const {cells}=navigationMesh(t,route);
 let start=-1,bestStart=Infinity;
 for(const [index,cell] of cells.entries()){
  if(!cell)continue;
  const squared=(from.x-cell.x)**2+(from.y-cell.y)**2;
  if(squared<bestStart&&squidWaterClear(t,from,cell)){
   start=index;bestStart=squared;
  }
 }
 if(start<0)return [];

 const trail=new Int32Array(cells.length).fill(-1),steps=new Uint16Array(cells.length);
 const queue=[start];
 let nearest=start,best=Infinity,connected=false;
 trail[start]=start;
 for(let i=0;i<queue.length;i++){
  const index=queue[i],cell=cells[index];
  const distance=Math.hypot(goal.x-cell.x,goal.y-cell.y);
  const score=distance+steps[index]*2;
  if(score<best){nearest=index;best=score;}
  if(distance<cellSize*1.5&&squidWaterClear(t,cell,goal)){nearest=index;connected=true;break;}
  for(const next of cell.links){
   if(trail[next]>=0)continue;
   trail[next]=index;steps[next]=steps[index]+1;queue.push(next);
  }
 }
 const path=connected?[goal]:[];
 for(let i=nearest;;i=trail[i]){
  path.push(cells[i]);
  if(i===start)break;
 }
 return path.reverse();
}

// Locate the exact nearest point on the same polyline used to draw the rails
// and glass. No full-world track scan, and only while traversing the tunnel.
export function tunnelProjection(t,x,y){
 const tube=northernAquariumTube(northernAquariumRoute(t));let best=null;
 for(let i=1;i<tube.length;i++){
  const a=tube[i-1],b=tube[i],dx=b.x-a.x,dy=b.y-a.y,d2=dx*dx+dy*dy;if(!d2)continue;
  const u=clamp(((x-a.x)*dx+(y-a.y)*dy)/d2,0,1),px=a.x+dx*u,py=a.y+dy*u,distance=Math.hypot(x-px,y-py);
  if(!best||distance<best.distance)best={x:px,y:py,z:a.z+(b.z-a.z)*u,a:Math.atan2(dy,dx),distance,segment:i};
 }
 return best;
}
// Land on the dry catwalk beside the *actual* carriage inside the same tube.
// Both the tube boundary and carriage footprint must allow the landing.
export function aquariumTrainLanding(t,car,localX,side){
 if(!t?.design?.wildLands||t.design.activeRoom||t.activeTwilightReality||!car||!aquariumPoint(car))return null;
 for(const dx of [0,12,-12,24,-24,36,-36]){
  const x=clamp(localX+dx,-car.length/2+4,car.length/2-4);
  const trial=trainWorld(car,x,(side||1)*(car.width/2+7)),q=tunnelProjection(t,trial.x,trial.y);
  if(!q||q.distance>100)continue;
  const n={x:-Math.sin(q.a),y:Math.cos(q.a)},sign=Math.sign((trial.x-q.x)*n.x+(trial.y-q.y)*n.y)||side||1;
  for(const offset of [Math.min(q.distance,NORTHERN_TUBE_HALF_WIDTH-13),NORTHERN_TUBE_HALF_WIDTH-13,NORTHERN_TUBE_HALF_WIDTH-16]){
   const point={x:q.x+n.x*sign*offset,y:q.y+n.y*sign*offset},projected=tunnelProjection(t,point.x,point.y),rel=trainLocal(car,point);
   if(projected?.distance<=NORTHERN_TUBE_HALF_WIDTH-12&&Math.abs(rel.y)>=car.width/2+3&&Math.sign(rel.y)===(side||1))return {...point,z:projected.z};
  }
 }
 return null;
}

export function resetFooting(p){
 Object.assign(p,{jumpHeight:0,jumpVelocity:0,groundHeight:0,trainGround:0,trainVisualLift:0,trainDeck:false,underBridge:false,charge:0,moving:false,walking:false});
 p.slideX=p.slideY=p.dashTime=p.dashRecovery=0;
 delete p.underWildIce;delete p.northernSquidLift;delete p.queuedAttack;delete p.swordStrike;delete p.swordFacing;
}
