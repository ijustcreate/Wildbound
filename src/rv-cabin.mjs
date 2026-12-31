import {carProject} from './car-projection.mjs';
import {local,deckHeight} from './car-surface.mjs';
import {give} from './items.mjs';

export const rvDoor=v=>carProject(v,-12,128);
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const fixtures={
 bed:[0,-49,'Rest in loft bed'], stove:[-31,57,'Cook burger'],
 front:[29,23,'Sit down'], back:[29,74,'Sit down']
};
export function rvEntry(g,v,p){
 const q=local(v,p.x,p.y);
 const action=(id,label)=>({vehicle:v,rv:id,point:rvDoor(v),seat:{label},distance:-4});
 if(p.rvCabin!==v.id){
  if(p.groundHeight>0||p.jumpHeight>0||p.room||p.vehicleId||p.broomMount||p.trainRide||p.wingHover)return;
  if(q.along>=104&&q.along<=153&&Math.abs(q.side+12)<=19)return action('enter','Enter RV');
  if(q.along>=-79&&q.along<=-22&&Math.abs(Math.abs(q.side)-(v.w||96)*.54)<25){
   const id=q.side<0?'driver':'front';
   if(v.seats?.[id]==null&&(id!=='driver'||v.occupiedBy==null))
    return {vehicle:v,seat:{id,label:id==='driver'?'Drive RV':'Ride in cab'},point:carProject(v,(id==='driver'?-1:1)*(v.w||96)*.54,-51),cab:true,distance:-4};
  }
  return;
 }
 if(p.rvRest)return action('stand',p.rvRest==='bed'?'Get up':'Stand up');
 if(q.along>=80&&q.side<=6)return action('exit','Exit RV');
 if(q.along<=19&&Math.abs(q.side)>=7){
  const seat=q.side<0?'driver':'front';
  if(v.seats?.[seat]==null&&(seat!=='driver'||v.occupiedBy==null))
   return {vehicle:v,seat:{id:seat,label:seat==='driver'?'Drive RV':'Ride in cab'},point:carProject(v,seat==='driver'?-12:12,12),cab:true,distance:-4};
 }
 if(q.along<=20&&Math.abs(q.side)<7)return action('bed','Rest in loft bed');
 let best=null,range=34;
 for(const [id,[x,y,label]] of Object.entries(fixtures)){
  const d=Math.hypot(q.side-x,q.along-y);
  if(d>=range)continue;
  range=d;
  best=action(id,id==='stove'&&v.rvMealAt!=null?(g.time>=v.rvMealAt?'Take burger':'Cooking...'):label);
 }
 return best;
}
export function enterCabin(v,p,fromCab=false){
 Object.assign(p,carProject(v,fromCab?12:-10,fromCab?12:90),{rvCabin:v.id,groundHeight:deckHeight(v),
  jumpHeight:0,jumpVelocity:0,moving:false,dashTime:0,charge:0,bowAiming:false,swimming:false});
}
export function useRv(g,p,{vehicle:v,rv:id}){
 if(id==='enter'||id==='exit'){
  if(Math.abs(v.speed||0)>1){g.message?.('Stop the RV first.');return true;}
  if(id==='enter'){
   enterCabin(v,p);
   g.message?.('Cab at front right. Return to the striped rear step to exit.');
  }
  else{
   const point=rvDoor(v);
   if(g.blocked?.(point.x,point.y,9,false,false,false,0)){g.message?.('The RV doorway is blocked.');return true;}
   delete p.rvCabin;
   Object.assign(p,point,{groundHeight:0,moving:false});
  }
  g.onSound?.('door',p);
 }else if(id==='stove'){
  if(v.rvMealAt==null){v.rvMealAt=g.time+3;g.message?.('Burger on the stove.');}
  else if(g.time>=v.rvMealAt){
   if(!give(p.inventory,'maple_hamburger'))g.message?.('Make room in your backpack.');
   else{delete v.rvMealAt;g.message?.('Picked up a hot burger.');g.persist?.();}
  }
 }else if(id==='stand'){
  const [x,y]=fixtures[p.rvRest];
  Object.assign(p,carProject(v,x?9:0,x?y:16));
  delete p.rvRest;
 }else{
  if(g.players.some(other=>other.rvCabin===v.id&&other.rvRest===id)){g.message?.('Already occupied.');return true;}
  const [x,y]=fixtures[id];
  Object.assign(p,carProject(v,x,y),{rvRest:id,groundHeight:deckHeight(v),moving:false,walking:false});
 }
 return true;
}

// Keep the walkable aisle in coach coordinates, even as another player steers.
import {sameCarEra} from './car-time.mjs';
export function tickCabin(g,p,input,dt){
 const v=g.house?.vehicles?.find(v=>v.id===p.rvCabin);
 if(!v||!sameCarEra(g,p,v)||v.sink||v.submerging||p.room||p.hp<=0){
  delete p.rvCabin;delete p.rvRest;p.groundHeight=0;return false;
 }
 if(p.rvRest){
  if(p.rvRest==='bed')p.hp=Math.min(p.maxHp,p.hp+p.maxHp*.16*dt);
  return true;
 }
 const x=input.x||0,y=input.y||0,len=Math.hypot(x,y);
 p.moving=p.walking=len>.1;
 if(p.moving){
  const step=76*dt/Math.max(1,len);
  const next=local(v,p.x+x*step,p.y+y*step);
  Object.assign(p,carProject(v,clamp(next.side,-16,16),clamp(next.along,9,92)),
   {faceX:x/len,faceY:y/len,step:(p.step||0)+dt*9});
 }
 return true;
}
