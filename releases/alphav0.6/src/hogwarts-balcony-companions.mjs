import {expeditionRoom} from './expedition-player-layers.mjs';
import {expeditionCompanionsFor,isFlyingOwl} from './expedition-companions.mjs';
import {hogwartsCastRoute} from './hogwarts-cast.mjs';
import {hogwartsCastleBlocked} from './hogwarts-castle.mjs';
import {hogwartsLocalPoint,hogwartsWorldPoint} from './hogwarts-coordinates.mjs';
import {actorRadius} from './navigation.mjs';
import {rigSubject} from './rig-subjects.mjs';
import {planWildGroundArrivals} from './wrong-turn-travel.mjs';

const vaults=new WeakMap();
const vaultTime=.27,fallTime=.34;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const unit=n=>Math.max(0,Math.min(1,n));
const between=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});

function approachRoute(pet,flight){
 const {start,from}=flight;
 if(!Number.isFinite(pet.x+pet.y)||distance(pet,start)>165)return [start];
 const origin=hogwartsLocalPoint(pet),goal=hogwartsLocalPoint(start);
 const route=hogwartsCastRoute({...origin,story:from,radius:actorRadius(pet)},{...goal,story:from});
 const points=route?.waypoints.map(hogwartsWorldPoint);
 if(!points?.length||distance(points.at(-1),start)>12)return [start];
 return [{x:pet.x,y:pet.y},...points];
}

function routePosition(path,travel){
 for(let i=1;i<path.length;i++){
  const previous=path[i-1],point=path[i],length=distance(previous,point);
  if(travel<length)return between(previous,point,travel/length);
  travel-=length;
 }
 return path.at(-1);
}

function newVault(g,owner,pet,flight){
 const path=approachRoute(pet,flight);
 const length=path.slice(1).reduce((sum,point,i)=>sum+distance(point,path[i]),0);
 const speed=Math.max(185,pet.speed||0);
 const index=expeditionCompanionsFor(g,owner).indexOf(pet);
 const approachAt=flight.startedAt+.08+Math.max(0,index)*.075;
 const jumpAt=approachAt+length/speed;
 const clips=rigSubject(pet.kind)?.data?.clips;
 const action=pet.kind==='scooby_doo'?'jump':pet.kind==='bat'?'fly':clips?.pounce?'pounce':clips?.jump?'jump':'charge';
 const vault={runtime:g.trainTest,flight,path,speed,approachAt,jumpAt,action};
 vaults.set(pet,vault);
 return vault;
}

function resetFooting(pet,point){
 Object.assign(pet,point,{groundHeight:0,jumpHeight:0,jumpVelocity:0,roostHeight:0,swimming:false,moving:false,
  animationAction:null,poseTime:undefined,playerFrame:undefined});
 if(isFlyingOwl(pet))Object.assign(pet,{owlHeight:0,owlPhase:'perch',owlPhaseTime:0});
}

export function placeBalconyCompanions(g,owner,flight,landing){
 const companions=expeditionCompanionsFor(g,owner);
 if(!companions.length)return;
 const arrivals=planWildGroundArrivals(g,flight.to,landing,[owner,...companions],96);
 for(const [i,pet] of companions.entries()){
  const point=arrivals?.[i+1]||landing;
  const vault=vaults.get(pet);
  if(vault?.flight===flight)vault.landing=point;
  // A saved pet already has a clear footing in its owner's current map.
  resetFooting(pet,point);
 }
}

function airPose(pet,point,phase,height,poseTime,flight,action){
 const actor={...pet,...point,faceX:flight.faceX,faceY:flight.faceY,groundHeight:0,roostHeight:0,attack:0,
  jumpHeight:height,jumpAge:poseTime*.6,moving:false,animationAction:action,playerFrame:undefined,poseTime};
 if(isFlyingOwl(pet))Object.assign(actor,{jumpHeight:0,owlHeight:height,owlPhase:phase==='vault'?'takeoff':'landing',owlPhaseTime:poseTime*.6});
 return actor;
}

export function tickHogwartsBalconyCompanion(g,owner,pet,flight){
 let vault=vaults.get(pet);
 if(vault?.runtime!==g.trainTest)vault=null;
 if(!vault){
  if(!flight||flight.crossed||pet.hp<=0)return false;
  vault=newVault(g,owner,pet,flight);
 }
 const {path,approachAt,jumpAt}=vault;
 const route=vault.flight,time=g.trainTest.time,room=expeditionRoom(g,owner);
 const movedRooms=room!==(route.crossed?route.to:route.from);
 if(route.cancelled||movedRooms||pet.hp<=0){
  vaults.delete(pet);
  if(movedRooms&&owner.hp>0&&!owner.room&&room){
   const points=planWildGroundArrivals(g,room,owner,[owner,pet],72);
   if(points)resetFooting(pet,points[1]);
  }
  return false;
 }
 if(time<jumpAt){
  const travel=Math.max(0,time-approachAt)*vault.speed;
  const point=routePosition(path,travel),next=routePosition(path,travel+3);
  const actor={...pet,...point,faceX:next.x-point.x||route.faceX,faceY:next.y-point.y||route.faceY,
   step:(pet.step||0)+travel*.13,moving:travel>0,animationAction:null,attack:0};
  if(!route.crossed)Object.assign(pet,point);
  vault.pose={room:route.from,actor,phase:'approach'};
 }else if(!route.crossed||time<Math.max(jumpAt+vaultTime,route.at+.08)){
  const t=unit((time-jumpAt)/vaultTime),point=between(path.at(-1),route.over,t);
  vault.pose={room:route.from,phase:'vault',actor:airPose(pet,point,'vault',Math.max(.01,29*Math.sin(t*Math.PI*.73)),t*.64,route,vault.action)};
 }else{
  const t=unit((time-Math.max(jumpAt+vaultTime,route.at+.08))/fallTime);
  const landing=vault.landing||owner;
  if(t>=1){
   const point=acceptedFooting(g,owner,pet,route.to,landing);
   resetFooting(pet,point);
   vaults.delete(pet);
   if(!isFlyingOwl(pet)&&pet.kind!=='bat')g.onSound?.('land',pet);
   return true;
  }
  const point=between(route.over,landing,1-(1-t)**2);
  vault.pose={room:route.to,phase:'fall',actor:airPose(pet,point,'fall',48*(1-t*t),.64+t*.36,route,vault.action)};
 }
 pet.moving=false;
 pet.attack=0;
 return true;
}

function acceptedFooting(g,owner,pet,room,landing){
 if(planWildGroundArrivals(g,room,landing,[pet],0))return landing;
 const {x,y}=hogwartsLocalPoint(owner);
 if(!hogwartsCastleBlocked(room,x,y,9)){
  const spots=planWildGroundArrivals(g,room,owner,[owner,pet],72);
  if(spots)return spots[1];
 }
 return landing;
}

export function hogwartsBalconyPetPose(g,pet){
 const vault=vaults.get(pet);
 return vault&&vault.runtime===g.trainTest&&!vault.flight.cancelled?vault.pose||null:null;
}
