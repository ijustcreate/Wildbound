// Inverse of carProject, measured on the ground below the hood.
const hood=24;
function local(v,x,y){
 const dx=x-v.x,dy=(y-v.y)/.72,c=Math.cos(v.heading||0),s=Math.sin(v.heading||0);
 const side=dx*c+dy*s,along=dy*c-dx*s;
 return {side,along,c,s,lateral:Math.abs(side)-v.w*.47,end:Math.abs(along)-v.h*.5};
}
const overHood=(v,q)=>!v.hoodOpen&&!v.submerging&&!v.sink&&q.along<=-v.h*.23;
const gap=q=>Math.max(q.lateral,q.end);
export function carSupport(g,p){
 if(p.vehicleId||p.trainRide||p.room)return 0;
 for(const v of g?.house?.vehicles||[]){
  if(Math.abs(p.x-v.x)>v.h||Math.abs(p.y-v.y)>v.h)continue;
  const q=local(v,p.x,p.y);
  if(gap(q)<=0&&overHood(v,q))return hood;
 }
 return 0;
}
export function carBlocks(v,x,y,r,height,from){
 if(v.id===from?.vehicleId||v.sink>=1)return false;
 const q=local(v,x,y);
 if(gap(q)>=r||height>=hood&&overHood(v,q))return false;
 if(from&&!from.vehicleId){
  const old=gap(local(v,from.x,from.y));
  if(old>=0&&gap(q)>old)return false;
 }
 return true;
}
export function carActorDepth(vehicles,p,depth){
 for(const v of vehicles||[]){
  if(v.sink>=1||p.vehicleId||Math.abs(p.x-v.x)>v.h||Math.abs(p.y-v.y)>v.h)continue;
  const q=local(v,p.x,p.y);
  if(gap(q)>22)continue;
  const above=(p.jumpHeight||p.groundHeight||0)>=hood&&overHood(v,q);
  const front=q.lateral>q.end?q.side*q.s>=0:q.along*q.c>=0;
  return above||front?Math.max(depth,v.y+.1):Math.min(depth,v.y-.1);
 }
 return depth;
}
