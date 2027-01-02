import {carProject} from './car-projection.mjs';
import {local,deckHeight} from './car-surface.mjs';
import {give} from './items.mjs';
import {RV_LOFT} from './rv-loft-layout.mjs';

export const rvDoor=v=>carProject(v,-12,128);
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const fixtures={
 bed:[RV_LOFT.bed.x,RV_LOFT.bed.y,'Rest in loft bed'], stove:[-31,57,'Cook burger'],
 front:[29,23,'Sit down'], back:[29,74,'Sit down']
};
export function rvEntry(g,v,p){
 const q=local(v,p.x,p.y);
 const action=(id,label,point=rvDoor(v))=>({vehicle:v,rv:id,point,seat:{label},distance:-4});
 if(p.rvLoftClimb)return;
 if(p.rvCabin!==v.id){
  if(p.groundHeight>0||p.jumpHeight>0||p.room||p.vehicleId||p.broomMount||p.trainRide||p.wingHover)return;
  if(q.along>=104&&q.along<=153&&Math.abs(q.side+12)<=19)return action('enter','Enter RV');
  if(q.along>=-74&&q.along<=-28&&Math.abs(Math.abs(q.side)-(v.w||96)*.54)<18){
   const id=q.side<0?'driver':'front';
   if(v.seats?.[id]==null&&(id!=='driver'||v.occupiedBy==null))
    return {vehicle:v,seat:{id,label:id==='driver'?'Drive RV':'Ride in cab'},point:carProject(v,(id==='driver'?-1:1)*(v.w||96)*.54,-51),cab:true,distance:-4};
  }
  return;
 }
 if(p.rvRest)return action('stand',p.rvRest==='bed'?'Climb down from loft':'Stand up',{x:p.x,y:p.y});
 if(q.along>=80&&q.side<=6)return action('exit','Exit RV');
 if(q.along>=8&&q.along<=15&&Math.abs(q.side)>=10){
  const seat=q.side<0?'driver':'front';
  if(v.seats?.[seat]==null&&(seat!=='driver'||v.occupiedBy==null))
   return {vehicle:v,seat:{id:seat,label:seat==='driver'?'Drive RV':'Ride in cab'},point:carProject(v,seat==='driver'?-12:12,12),cab:true,distance:-4};
 }
 const foot=RV_LOFT.foot;
 if(q.side<=-7&&Math.abs(q.side-foot.x)<=10&&Math.abs(q.along-foot.y)<=10)return action('bed','Climb loft ladder',carProject(v,foot.x,foot.y));
 let best=null,range=34;
 for(const [id,[x,y,label]] of Object.entries(fixtures)){
  if(id==='bed')continue;
  const d=Math.hypot(q.side-x,q.along-y);
  if(d>=range)continue;
  range=d;
  best=action(id,id==='stove'&&v.rvMealAt!=null?(g.time>=v.rvMealAt?'Take burger':'Cooking...'):label,carProject(v,x,y));
 }
 return best;
}
export function enterCabin(v,p,fromCab=false){
 delete p.rvLoftClimb;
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
   delete p.rvCabin;delete p.rvLoftClimb;
   Object.assign(p,point,{groundHeight:0,moving:false});
  }
  g.onSound?.('door',p);
 }else if(id==='stove'){
  if(v.rvMealAt==null){v.rvMealAt=g.time+3;g.message?.('Burger on the stove.');}
  else if(g.time>=v.rvMealAt){
   if(!give(p.inventory,'maple_hamburger'))g.message?.('Make room in your backpack.');
   else{delete v.rvMealAt;g.message?.('Picked up a hot burger.');g.persist?.();}
  }
 }else if(id==='bed'){
  if(g.players.some(other=>other!==p&&other.rvCabin===v.id&&(other.rvRest==='bed'||other.rvLoftClimb))){g.message?.('The loft bed or ladder is occupied.');return true;}
  p.rvLoftClimb={down:false,progress:0};
  tickLoftClimb(v,p,0);
 }else if(id==='stand'){
  if(p.rvRest==='bed'){delete p.rvRest;p.rvLoftClimb={down:true,progress:0};tickLoftClimb(v,p,0);return true;}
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

// The loft is a single reserved rest spot, reached by a short physical
// ladder climb rather than snapping from the rear lounge into the cab.
function tickLoftClimb(v,p,dt){
 const climb=p.rvLoftClimb;climb.progress=Math.min(1,climb.progress+dt/RV_LOFT.duration);
 const t=climb.down?1-climb.progress:climb.progress,{foot,top,bed}=RV_LOFT;
 const u=Math.min(1,t/.76),w=Math.max(0,(t-.76)/.24);
 const x=foot.x+(top.x-foot.x)*u+(bed.x-top.x)*w;
 const y=foot.y+(top.y-foot.y)*u+(bed.y-top.y)*w;
 const a=v.heading||0;
 Object.assign(p,carProject({...v,sprung:false},x,y),{groundHeight:foot.z+(top.z-foot.z)*u,
  moving:true,walking:true,faceX:Math.sin(a),faceY:-Math.cos(a),step:(p.step||0)+dt*9});
 if(climb.progress===1){
  delete p.rvLoftClimb;p.moving=p.walking=false;p.groundHeight=deckHeight(v);
  if(!climb.down){Object.assign(p,carProject(v,bed.x,bed.y));p.rvRest='bed';}
 }
}
// Keep the walkable aisle in coach coordinates, even as another player steers.
import {sameCarEra} from './car-time.mjs';
export function tickCabin(g,p,input,dt){
 const v=g.house?.vehicles?.find(v=>v.id===p.rvCabin);
 if(!v||!sameCarEra(g,p,v)||v.sink||v.submerging||p.room||p.hp<=0){
  delete p.rvCabin;delete p.rvRest;delete p.rvLoftClimb;p.groundHeight=0;return false;
 }
 if(p.rvLoftClimb){tickLoftClimb(v,p,dt);return true;}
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
