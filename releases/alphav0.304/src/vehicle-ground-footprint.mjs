import {carProject} from './car-projection.mjs';
// Ground-plane body polygons follow the same projection as the visible shells.
export function vehicleGroundCorners(v,x=v.x,y=v.y){
 const pose={...v,x,y,sprung:false},w=(v.w||96)*.43,h=(v.h||144)*.44;
 return [[-w,-h],[w,-h],[w,h],[-w,h]].map(([a,b])=>carProject(pose,a,b));
}
// Signed distance to the same projected convex chassis used by car/car
// collision. Positive intrusion means the walking circle overlaps the body.
export function vehicleGroundIntrusion(v,x,y,r=0){
 if(!v||Math.abs(x-v.x)>(v.w||96)+(v.h||144)+r||Math.abs(y-v.y)>(v.w||96)+(v.h||144)+r)return 0;
 const pts=vehicleGroundCorners(v),inside=pts.every((a,i)=>{const b=pts[(i+1)%4];return (b.x-a.x)*(y-a.y)-(b.y-a.y)*(x-a.x)>=0;});
 let distance=Infinity;
 for(let i=0;i<4;i++){const a=pts[i],b=pts[(i+1)%4],dx=b.x-a.x,dy=b.y-a.y;
  const t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1)));
  distance=Math.min(distance,Math.hypot(x-a.x-dx*t,y-a.y-dy*t));}
 return Math.max(0,r+(inside?distance:-distance));
}
