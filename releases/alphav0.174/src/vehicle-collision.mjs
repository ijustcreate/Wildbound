import {carProject} from './car-projection.mjs';
import {sameCarEra} from './car-time.mjs';
import {currentTruck} from './maple-visits.mjs';

// Ground-plane body polygons follow the same projection as the visible shells.
function corners(v,x=v.x,y=v.y){
 const pose={...v,x,y},w=(v.w||96)*.43,h=(v.h||144)*.44;
 return [[-w,-h],[w,-h],[w,h],[-w,h]].map(([a,b])=>carProject(pose,a,b));
}
function penetration(a,b){
 let depth=Infinity;
 for(const shape of [a,b])for(let i=0;i<2;i++){
  const p=shape[i],q=shape[i+1],nx=-(q.y-p.y),ny=q.x-p.x,len=Math.hypot(nx,ny)||1;
  const project=points=>points.map(v=>(v.x*nx+v.y*ny)/len);
  const pa=project(a),pb=project(b);
  const overlap=Math.min(Math.max(...pa)-Math.min(...pb),Math.max(...pb)-Math.min(...pa));
  if(overlap<=0)return 0;
  depth=Math.min(depth,overlap);
 }
 return depth;
}
export function vehicleBodyBlocked(g,v,actor,x,y){
 const vehicles=g.house?.vehicles||[],t=g.trainTest;
 const scheduled=t?.finalGame?.neighborhood&&!t.finalGame.opened&&!t.design?.activeRoom&&
  !(actor.mapleWest??t.finalGame.western)&&!t.finalGame.playerTruck?currentTruck(t):null;
 const others=scheduled&&!vehicles.some(car=>car.id===scheduled.id)?[...vehicles,scheduled]:vehicles;
 for(const other of others){
  if(other===v||other.id===v.id||other.sink>=1||!sameCarEra(g,actor,other))continue;
  const reach=((v.h||144)+(other.h||144))*.6+((v.w||96)+(other.w||96))*.5;
  if(Math.abs(x-other.x)>reach||Math.abs(y-other.y)>reach)continue;
  const body=corners(other),next=penetration(corners(v,x,y),body);
  if(!next)continue;
  // Restored or spawned overlapping cars must be able to separate.
  if(next<penetration(corners(v,actor.x,actor.y),body)-.0001)continue;
  return true;
 }
 return false;
}
