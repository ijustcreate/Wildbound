import {togetherParty} from './party-travel.mjs';
import {hogwartsBalconyDrop} from './hogwarts-balcony-drop.mjs';
import {currentExpeditionRoom,enableExpeditionLayers,expeditionActorsFor,expeditionLayersActive,expeditionPlayers,expeditionRoom,
 withExpeditionLayer,withExpeditionTravellers} from './expedition-player-layers.mjs';
import {HOGWARTS_GROUND_FLOOR,HOGWARTS_SECOND_FLOOR} from './hogwarts-layout.mjs';
import {placeBalconyCompanions,tickHogwartsBalconyCompanion} from './hogwarts-balcony-companions.mjs';
import {startJump} from './jumping.mjs';
import {actorRadius} from './navigation.mjs';
import {switchWildLandsLayer} from './wild-lands-world.mjs';
import {placeWildTraveler,planWildGroundArrivals} from './wrong-turn-travel.mjs';

const flights=new WeakMap();
const vaultTime=.27,fallTime=.36,floorHeight=58;
const progress=(age,duration)=>Math.max(0,Math.min(1,age/duration));
const lerp=(a,b,t)=>a+(b-a)*t;

function activeFlight(g,p){
 const flight=flights.get(p);
 return flight?.runtime===g.trainTest?flight:null;
}

export const isHogwartsBalconyDropping=(g,p)=>Boolean(activeFlight(g,p));
export const tickHogwartsBalconyPet=(g,owner,pet)=>tickHogwartsBalconyCompanion(g,owner,pet,activeFlight(g,owner));

function holdFlight(p){
 Object.assign(p,{consumeInput:true,moving:false,walking:false,moveSpeed:0,
  charge:0,blocking:false,bowAiming:false,holdingPosition:false,locomotionTransition:null});
 delete p.playerFrame;
 delete p.poseTime;
}

function clearLanding(g,p,to){
 const others=expeditionPlayers(g).filter(other=>other!==p&&expeditionRoom(g,other)===to);
 const layer=expeditionActorsFor(g,to)||g.trainTest.wildBiomeRoomActors?.[to];
 const hostiles=(layer?.enemies||[]).filter(enemy=>enemy.hp>0&&!enemy.friendly&&!enemy.neutral&&!enemy.owner);
 return point=>others.every(other=>Math.hypot(point.x-other.x,point.y-other.y)>=20)&&
  hostiles.every(enemy=>Math.hypot(point.x-enemy.x,point.y-enemy.y)>=40);
}

export function beginHogwartsBalconyDrop(g,p,mx,my,jump){
 const room=currentExpeditionRoom(g);
 if(room!==HOGWARTS_SECOND_FLOOR||p.hp<=0||p.ui||p.swimming||p.dashTime>0||p.controlledFollowerId||p.bedRest||
   p.trainRide||p.pirateRide||p.vehicleId||p.room||p.broomMount||p.wingHover)return false;
 const steering=Math.hypot(mx,my)>.2;
 const airborne=p.jumpHeight>=11&&p.jumpVelocity>0&&steering;
 if(p.jumpHeight>0?!airborne:!jump)return false;
 const dx=steering?mx:p.faceX,dy=steering?my:p.faceY;
 const route=hogwartsBalconyDrop(room,p,dx,dy,actorRadius(p),clearLanding(g,p,HOGWARTS_GROUND_FLOOR));
 if(!route)return false;
 if(togetherParty(g))return false;
 if(!(p.jumpHeight>0||startJump(p)))return false;
 const startedAt=g.trainTest.time;
 flights.set(p,{...route,runtime:g.trainTest,from:room,startedAt,at:startedAt,initialHeight:p.jumpHeight,dx,dy,crossed:false});
 Object.assign(p,{faceX:route.faceX,faceY:route.faceY});
 holdFlight(p);
 return true;
}

function setDown(g,p){
 const flight=flights.get(p);
 if(!flight.crossed)flight.cancelled=true;
 flights.delete(p);
 Object.assign(p,{jumpHeight:0,jumpVelocity:0,jumpHeld:false,jumpCut:false,groundHeight:0,landTime:.22,
  jumpLandingVX:0,jumpLandingVY:0,jumpFallAge:0});
 if(p.hp>0)p.trackImpulse={x:p.x,y:p.y,kind:'landing'};
 g.persist?.();
}

function crossOpening(g,p,flight,landing){
 const move=()=>{
  switchWildLandsLayer(g,flight.to);
  placeWildTraveler(g,p,{position:landing});
  placeBalconyCompanions(g,p,flight,landing);
 };
 if(expeditionPlayers(g).length>1)enableExpeditionLayers(g);
 if(expeditionLayersActive(g))withExpeditionLayer(g,flight.from,()=>withExpeditionTravellers(g,[p],move));
 else move();
 flight.crossed=true;
 flight.at=g.trainTest.time;
}

// The checkpoint keeps a walkable position while the rendered jump crosses the railing.
export function tickHogwartsBalconyDrop(g,p){
 const flight=activeFlight(g,p);
 if(!flight)return false;
 if(!flight.crossed&&togetherParty(g)){setDown(g,p);return true;}
 if(p.hp<=0||currentExpeditionRoom(g)!==(flight.crossed?flight.to:flight.from)){
  setDown(g,p);
  return false;
 }
 const age=g.trainTest.time-flight.at;
 if(!flight.crossed&&age>=vaultTime){
  const clear=clearLanding(g,p,flight.to);
  const target=clear(flight.landing)?flight.landing:
   hogwartsBalconyDrop(flight.from,flight.start,flight.dx,flight.dy,actorRadius(p),clear)?.landing;
  const landing=target&&planWildGroundArrivals(g,flight.to,target,[p],0)?.[0];
  if(!landing){setDown(g,p);return true;}
  crossOpening(g,p,flight,landing);
 }
 holdFlight(p);
 if(!flight.crossed){
  const t=progress(age,vaultTime);
  Object.assign(p,{jumpAge:Math.max(age,.01),jumpHeight:flight.initialHeight*(1-t)+28*Math.sin(t*Math.PI*.8),
   jumpVelocity:28*Math.PI*.8/vaultTime*Math.cos(t*Math.PI*.8)});
 }else{
  const t=progress(g.trainTest.time-flight.at,fallTime);
  if(t===1){setDown(g,p);return true;}
  Object.assign(p,{jumpAge:.14+t*fallTime,jumpHeight:floorHeight*(1-t*t),
   jumpVelocity:-2*floorHeight*(t+.05)/fallTime,jumpFallAge:t*fallTime,jumpPeakHeight:floorHeight});
 }
 return true;
}

export function hogwartsBalconyPose(g,p){
 const flight=activeFlight(g,p);
 if(!flight||flight.crossed)return p;
 const t=progress(g.trainTest.time-flight.at,vaultTime)**1.25;
 return {...p,x:lerp(flight.start.x,flight.over.x,t),y:lerp(flight.start.y,flight.over.y,t)};
}
