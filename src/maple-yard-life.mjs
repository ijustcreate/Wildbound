import {sharedGoal} from './maple-yard-play.mjs';
import {lots} from './maple-court.mjs';
import {lotBlocked} from './maple-court-lots.mjs';
import {walkToward} from './maple-court-walk.mjs';
import {activeHouseSeat} from './house-chair-seating.mjs';

export const returnSpeed=108;
const ends=[232,218,234,227,254,229,251,212];
const cache=new WeakMap();
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
// The resident already follows this fixed ellipse. Integrate its exact
// authored positional route once into a tiny arc-length lookup so native
// pedal phase follows traveled distance, including the return leg.
const bikeArc=(()=>{const n=96,step=Math.PI*2/n,a=[0];for(let i=0;i<n;i++){
 const t=(i+.5)*step;a.push(a[i]+Math.hypot(93*Math.sin(t),34*Math.cos(t))*step);
}return a;})();
function residentBikeDistance(angle){
 const turn=Math.floor(Math.max(0,angle)/(Math.PI*2)),p=(Math.max(0,angle)%(Math.PI*2))/(Math.PI*2)*96,k=Math.floor(p);
 return turn*bikeArc[96]+bikeArc[k]+(bikeArc[k+1]-bikeArc[k])*(p-k);
}

// Find a route down a real side passage, keeping the cottage and fenced
// equipment solid. Search once per resident and reuse the route in reverse.
function trip(n){
 if(cache.has(n))return cache.get(n);
 const b=n.home,l=lots[n.lot],job=l.jobs[n.slot],start=n.route[0];
 const blocked=(x,y)=>x<l.left+7||x>l.right-7||y<l.top+7||y>l.bottom-7||
  x>b.left-8&&x<b.right+8&&y>b.top-8&&y<b.front+8||
  b.furniture.some(f=>f.y>=b.front&&x>f.x-8&&x<f.x+f.w+8&&y>f.y-8&&y<f.y+f.h+8)||
  lotBlocked(l,x,y,7.5);
 const queue=[start],seen=new Set(),route=[job];
 for(const p of queue){
  if(distance(p,job)<8){
   for(let q=p;q;q=q.prev){
    const [a,d]=route;
    if(d&&(d.x===a.x&&a.x===q.x||d.y===a.y&&a.y===q.y))route.shift();
    route.unshift({x:q.x,y:q.y});
   }
   break;
  }
  for(const [dx,dy] of [[6,0],[0,6],[-6,0],[0,-6]]){
   const x=p.x+dx,y=p.y+dy,key=x+y*65536;
   if(seen.has(key))continue;
   seen.add(key);
   if(!blocked(x,y))queue.push({x,y,prev:p});
  }
 }
 let length=0;
 const segments=route.slice(1).map((to,i)=>{
  const from=route[i],size=distance(from,to),offset=length;
  length+=size;return {from,to,size,offset,end:length};
 });
 const enter=n.returnTime+n.slot*1.2+n.distance/returnSpeed;
 const visit={job,segments,enter,end:ends[n.lot],length};
 cache.set(n,visit);return visit;
}
export function yardAt(n,t){
 if(t>=ends[n.lot]||t<n.returnTime+n.slot*1.2+n.distance/returnSpeed)return null;
 const {enter,end,job,segments,length}=trip(n);
 if(!segments.length)return null;
 const d=Math.min(t-enter,end-t)*105;
 if(d<length){
  const {from,to,size,offset}=segments.find(s=>s.end>d),k=(d-offset)/size;
  const dx=to.x-from.x,dy=to.y-from.y,sign=t-enter<end-t?1:-1;
  return {x:from.x+dx*k,y:from.y+dy*k,faceX:sign*dx/size,faceY:sign*dy/size,moving:true,walking:true};
 }
 const age=t-enter-length/105,remaining=end-t-length/105;
 const time=Math.min(age,remaining);
 let {x,y,faceX,faceY}=job;let yardUse=job;
 if(job.action==='ride'){
  const angle=time*.82;
  x+=93*(1-Math.cos(angle));y+=34*Math.sin(angle);
  const sign=age<remaining?1:-1,dx=sign*93*Math.sin(angle),dy=sign*34*Math.cos(angle),speed=Math.hypot(dx,dy)||1;
  faceX=dx/speed;faceY=dy/speed;
  const traveled=residentBikeDistance(angle),peak=residentBikeDistance((age+remaining)*.41);
  yardUse={...job,distance:sign>0?traveled:2*peak-traveled};
 }
 if(job.action==='hop'){
  y+=Math.min(6,Math.floor(time*2))*10;
 }
 return {x,y,faceX,faceY,moving:false,walking:false,yardUse};
}
export function playerInSeat(g,job){
 return job?.f.kind==='chair'&&g.players?.some(p=>activeHouseSeat(g,p)===job.f);
}
export function yardVisit(g,n,a,w,t,dt,blocked){
 const goal=sharedGoal(g,yardAt(n,t));
 a.yardUse=null;
 if(!goal){
  if(distance(a,n.route[0])<2)return false;
  return !walkToward(a,w,n.route[0],dt*1.65,blocked);
 }
 const target=Object.assign(w.yardGoal??={},{x:goal.x,y:goal.y});
 if(walkToward(a,w,target,dt*1.7,blocked)){
  if(playerInSeat(g,goal.yardUse))return true;
  Object.assign(a,goal);
 }
 return true;
}
