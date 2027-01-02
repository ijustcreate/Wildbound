import {carProject,carForeshortening} from './car-projection.mjs';
import {sameCarEra} from './car-time.mjs';
import {wagonSupport} from './maple-wagon.mjs';
import {vehicleGroundIntrusion} from './vehicle-ground-footprint.mjs';
// Inverse of carProject, measured on the ground below the hood.
const hood=24;
export function local(v,x,y){
 const c=Math.cos(v.heading||0),s=Math.sin(v.heading||0);
 const dx=x-v.x,dy=(y-v.y)/carForeshortening(v,s);
 const side=dx*c+dy*s,along=dy*c-dx*s;
 return {side,along,c,s,lateral:Math.abs(side)-v.w*.47,end:Math.abs(along)-v.h*.5};
}
export const pickup=v=>v.kind==='pickup'||v.kind==='pickup-red';
export const hasDeck=v=>pickup(v)||v.kind==='rv';
export const deckHeight=v=>pickup(v)?26:24;
const onDeck=(v,q)=>hasDeck(v)&&!v.submerging&&!v.sink&&gap(q)<=0&&q.along>=(pickup(v)?4:-16);
export function ridingDeck(v,p){
 if(v.kind==='rv'&&p.rvCabin===v.id&&p.rvLoftClimb)return !v.submerging&&!v.sink&&!p.vehicleId&&!p.room&&!p.trainRide;
 return (pickup(v)||p.rvCabin===v.id)&&!p.vehicleId&&!p.room&&!p.trainRide&&p.groundHeight===deckHeight(v)&&(p.rvRest==='bed'||onDeck(v,local(v,p.x,p.y)));
}
export const RV_ROOF=94;
const overRoof=(v,q)=>v.kind==='rv'&&!v.submerging&&!v.sink&&Math.abs(q.side)<=41&&q.along>=-62&&q.along<=99;
export function onRvRoof(v,p){
 return v.kind==='rv'&&!p.vehicleId&&!p.room&&!p.trainRide&&p.groundHeight===RV_ROOF&&overRoof(v,local(v,p.x,p.y));
}
const ladderFoot=v=>carProject(v,30,v.h*.5+23);
export function ladderEntry(v,p){
 if(v.kind!=='rv'||p.rvClimb||p.jumpHeight>0||p.vehicleId||p.broomMount||p.wingHover||p.room||p.trainRide)return;
 const down=onRvRoof(v,p),q=local(v,p.x,p.y);
 if(!down&&(p.groundHeight>0||q.side<15||q.along<96))return;
 const point=down?carProject(v,28,87):ladderFoot(v);
 if(Math.hypot(p.x-point.x,p.y-point.y)>(down?32:36))return;
 return {vehicle:v,point,distance:-3,ladder:true,down,seat:{label:down?'Climb down':'Climb RV ladder'}};
}
export function beginRvClimb(g,p,entry){
 const v=entry.vehicle,exit=ladderFoot(v);
 if(entry.down&&g.blocked?.(exit.x,exit.y,9,false,false,false,0)){
  g.message?.('The ladder is blocked below.');return true;
 }
 p.rvClimb={id:v.id,down:entry.down,progress:0};
 Object.assign(p,{jumpHeight:0,jumpVelocity:0,dashTime:0,dashRecovery:0,walking:true,moving:true});
 tickRvClimb(g,p,0);
 return true;
}
export function tickRvClimb(g,p,dt){
 const climb=p.rvClimb;
 if(!climb)return false;
 const v=g.house?.vehicles?.find(v=>v.id===climb.id&&v.kind==='rv');
 if(!v||!sameCarEra(g,p,v)||v.sink||v.submerging||p.hp<=0||p.room||p.vehicleId||p.trainRide){
  delete p.rvClimb;p.groundHeight=0;p.walking=p.moving=false;return false;
 }
 climb.progress=Math.min(1,climb.progress+dt/1.25);
 const t=climb.down?1-climb.progress:climb.progress;
 const along=109+18*Math.max(0,1-t*8)-22*Math.max(0,(t-.86)/.14);
 const a=v.heading||0;
 Object.assign(p,carProject(v,30,along),{groundHeight:RV_ROOF*Math.min(1,t/.9),
  faceX:Math.sin(a),faceY:-Math.cos(a),step:t*12});
 if(climb.progress===1){
  const exit=ladderFoot(v);
  if(climb.down&&g.blocked?.(exit.x,exit.y,9,false,false,false,0)){
   climb.down=false;climb.progress=0;return true;
  }
  delete p.rvClimb;p.walking=p.moving=false;
 }
 return true;
}
export function rearEntry(v,p){
 if(!pickup(v)||p.rvClimb)return;
 const riding=ridingDeck(v,p),point=carProject(v,0,v.h*.5);
 if(!riding&&Math.hypot(p.x-point.x,p.y-point.y)>52)return;
 return {vehicle:v,point,distance:-2,rear:true,riding,seat:{label:riding?'Step out':'Ride in bed'}};
}
export function carryDeck(g,v,old){
 if(!hasDeck(v))return;
 for(const p of g.players||[])if(sameCarEra(g,p,v)&&(ridingDeck(old,p)||onRvRoof(old,p))){
  const q=local(old,p.x,p.y);
  Object.assign(p,carProject(v,q.side,q.along));
 }
}
const overHood=(v,q)=>v.kind!=='rv'&&!v.hoodOpen&&!v.submerging&&!v.sink&&q.along<=-v.h*.23;
const gap=q=>Math.max(q.lateral,q.end);
export function carSupport(g,p){
 if(p.vehicleId||p.trainRide||p.room)return 0;
 const wagon=wagonSupport(g,p);if(wagon)return wagon;
 for(const v of g?.house?.vehicles||[]){
  if(!sameCarEra(g,p,v)||Math.abs(p.x-v.x)>v.h||Math.abs(p.y-v.y)>v.h)continue;
  const q=local(v,p.x,p.y);
  if(overRoof(v,q)&&(p.groundHeight===RV_ROOF||p.jumpHeight>=RV_ROOF))return RV_ROOF;
  if(onDeck(v,q)&&(pickup(v)||p.rvCabin===v.id))return deckHeight(v);
  if(gap(q)<=0&&overHood(v,q))return hood;
 }
 return 0;
}
export function carBlocks(v,x,y,r,height,from){
 // Driven vehicles use the body-to-body collision check in vehicleMotion.
 if(from?.vehicleId||v.sink>=1||v.fading!=null||v.voidSkiff)return false;
 const q=local(v,x,y);
 // Stop walking at the roof rail. A jump releases the rider immediately.
 if(v.kind==='rv'&&from&&onRvRoof(v,from))return !overRoof(v,q);
 if(v.kind==='rv'&&height>=RV_ROOF)return false;
 if(v.kind==='rv'&&from&&ridingDeck(v,from))return !onDeck(v,q)||Math.abs(q.side)>22||q.along>92||q.along<7;
 if(pickup(v)&&height>=deckHeight(v)&&onDeck(v,q))return false;
 if(pickup(v)&&height>=deckHeight(v)&&q.along>=4)return false;
 if(height>=hood&&overHood(v,q))return false;
 const next=vehicleGroundIntrusion(v,x,y,r);
 if(next<=1e-6)return false;
 // Permit separating steps even from a moving car or legacy embedded save.
 if(from&&Number.isFinite(from.x+from.y)&&next<vehicleGroundIntrusion(v,from.x,from.y,r)-1e-6)return false;
 return true;
}
export function groundVehiclesBlocked(g,vehicles,x,y,r,height,from){
 if(from?.vehicleId||from?.rvClimb||from?.scoopShop)return false;
 for(const v of vehicles||[]){
  if(!sameCarEra(g,from,v)||from?.launchVehicle===v.id&&v.id!=null||Math.abs(x-v.x)>(v.w||96)+(v.h||144)+r||Math.abs(y-v.y)>(v.w||96)+(v.h||144)+r)continue;
  if(carBlocks(v,x,y,r,height,from))return true;
 }
 return false;
}
export function carActorDepth(vehicles,p,depth,g){
 for(const v of vehicles||[]){
  if(g&&!sameCarEra(g,p,v)||v.sink>=1||p.vehicleId||Math.abs(p.x-v.x)>v.h||Math.abs(p.y-v.y)>v.h)continue;
  const q=local(v,p.x,p.y);
  if(v.kind==='rv'&&(p.rvClimb?.id===v.id||p.rvCabin===v.id&&p.rvLoftClimb||((p.jumpHeight||p.groundHeight||0)>=RV_ROOF&&gap(q)<45)))return Math.max(depth,v.y+.2);
  if(v.iceCream&&p.scoopShop)return v.y+.2;
  if(gap(q)>22)continue;
  const above=(p.jumpHeight||p.groundHeight||0)>=hood&&overHood(v,q);
  const front=q.lateral>q.end?q.side*q.s>=0:q.along*q.c>=0;
  return ridingDeck(v,p)||above||front?Math.max(depth,v.y+.1):Math.min(depth,v.y-.1);
 }
 return depth;
}
