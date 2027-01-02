import {aquariumPoint,MAIN_WILDS_ROUTE,NORTH_RAIL_GATE,NORTH_RAIL_ROUTE,SQUID_HOME} from './northern-rail-layout.mjs';
import {trainLocal,trainWorld} from './train-track.mjs';
import {cancelConductorDestination,CONDUCTOR_THROTTLE} from './train-autostop.mjs';
import {canSquidReach,canCallSquid,tickPearlwaterSquid} from './northern-squid.mjs';
import {squidWaterBlocked,aquariumTrainLanding,resetFooting} from './northern-squid-water.mjs';
import {tickReefSchools} from './northern-reef-life.mjs';
import {markRailwayRide,onCurrentRailService,railServiceOfRide,trainCarsForService} from './railway-dual-service.mjs';
import {requestPartyTravel,togetherParty} from './party-travel.mjs';

const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const awake=p=>p.hp>0&&!p.room&&!p.ui&&!p.nothingDesktop;
const aquariumCar=car=>car&&car.z<-18&&aquariumPoint(car);
const aquariumSwimmer=p=>p.hp>0&&!p.trainRide&&p.swimming&&!!p.northernAquarium&&(aquariumPoint(p)||!!p.northernSquidLift);
const surfaceNorth=t=>t?.design?.wildLands&&!t.design.activeRoom;
const squidFrom=g=>g.enemies?.find(enemy=>enemy.northernSquid);
const setNotice=(t,text)=>{t.notice=text;t.noticeUntil=t.time+5;};

export function northernServiceChoice(t){
 if(!t?.design.wildLands||!t.design.routes.some(route=>route.id===NORTH_RAIL_ROUTE))return null;
 const to=t.route.id===NORTH_RAIL_ROUTE?MAIN_WILDS_ROUTE:NORTH_RAIL_ROUTE;
 return {action:'north-rail-service',label:t.pendingRoute===to?'Keep the scheduled route':to===NORTH_RAIL_ROUTE?'Take the Northern Island Service':'Return to the mainland line'};
}

export function requestNorthernService(g,p){
 const t=g.trainTest;
 if(!northernServiceChoice(t)||!p.trainRide||t.derailed||t.driver||t.railwayTicket)return {ok:false,message:'The conductor needs an open track and control of the train to change its route.'};
 const north=t.route.id!==NORTH_RAIL_ROUTE;
 t.pendingRoute=north?NORTH_RAIL_ROUTE:MAIN_WILDS_ROUTE;
 cancelConductorDestination(t);
 t.engine=true;t.throttle=CONDUCTOR_THROTTLE;delete t.emergencyBrake;
 setNotice(t,north?'Northern Island Service scheduled at the north junction.':'Mainland line scheduled after the northern return.');
 g.persist?.();
 return {ok:true,message:t.notice};
}

export function railAquariumViewer(g,party,owners,cars){
 const t=g.trainTest;
 if(!surfaceNorth(t)||t.wildLandsOverview)return null;
 const local=party.filter(p=>!owners?.length||owners.includes(p.id));
 return local.find(p=>p.trainRide?!t.derailed&&aquariumCar(cars[p.trainRide.car]):(p.northernTunnel||p.northernAquarium&&aquariumSwimmer(p)))||null;
}

export function aquariumHatch(t,p,car){
 const ride=p.trainRide;
 if(!surfaceNorth(t)||!aquariumCar(car)||!ride||ride.seat||ride.driving||ride.gangway||['engine','tender'].includes(car.kind))return false;
 return Math.abs(ride.y)>car.width*.22&&Math.abs(ride.x)<car.length/2-25;
}

function landAquariumTrainPassenger(g,p,point){
 delete p.trainRide;delete p.northernAquarium;
 resetFooting(p);
 Object.assign(p,{x:point.x,y:point.y,northernTunnel:true,northernTunnelZ:point.z,trainVisualLift:point.z,
  swimming:false,diveDepth:0,breathVisible:0,drownClock:0,consumeInput:true,
  trainBoardAfter:g.trainTest.time+.6});
 g.onSound?.('door',p);g.persist?.();return true;
}

export function disembarkAquariumTrain(g,p,car,side=Math.sign(p.trainRide?.y||1),agreed=false){
 const t=g.trainTest;
 if(!surfaceNorth(t)||!aquariumCar(car))return false;
 const service=railServiceOfRide(t,p.trainRide);
 if(!agreed&&requestPartyTravel(g,p,'aquarium-hatch','step into the glass tunnel',party=>{
  // Confirmation can take seconds while the train moves. Resolve the actual
  // current carriage again and validate every landing before changing riders.
  const coach=trainCarsForService(t,service)[car.index];
  const points=party.map(q=>aquariumCar(coach)&&aquariumTrainLanding(t,coach,q.trainRide?.x||0,Math.sign(q.trainRide?.y||side||1)));
  if(points.some(point=>!point)){setNotice(t,'The train has moved beyond the dry tunnel walkway.');return;}
  party.forEach((q,i)=>landAquariumTrainPassenger(g,q,points[i]));
  setNotice(t,'Left the train inside the dry glass tunnel.');
 },{canJoin:q=>q.trainRide?.car===car.index&&railServiceOfRide(t,q.trainRide)===service&&!q.trainRide?.seat&&!q.trainRide?.driving&&!q.trainRide?.gangway}))return true;
 const point=aquariumTrainLanding(t,car,p.trainRide?.x||0,side||1);
 if(!point){if(p.trainRide)p.trainRide.y=Math.sign(side||1)*(car.width/2-8);setNotice(t,'No safe dry tunnel walkway here. Stay aboard a little longer.');return true;}
 landAquariumTrainPassenger(g,p,point);
 setNotice(t,'Left the train inside the dry glass tunnel.');
 return true;
}

function rescueLanding(g,p,cars,blocked){
 const t=g.trainTest;
 const options=cars.filter(car=>aquariumCar(car)&&['compartments','seats','caboose'].includes(car.kind))
  .sort((a,b)=>distance(p,a)-distance(p,b));
 for(const coach of options){
  const q=trainLocal(coach,p),side=Math.sign(q.y)||1;
  const xOptions=Array.from({length:Math.floor(coach.length/16)-1},(_,i)=>-coach.length/2+(i+1)*16)
   .sort((a,b)=>Math.abs(a-q.x)-Math.abs(b-q.x));
  const outside=side*(coach.width/2+33);
  for(const x of xOptions)for(const y of [side*(coach.width/2-16),side*18,0,side*-18]){
   if(distance(p,trainWorld(coach,x,outside))>330||blocked(t,coach,x,y))continue;
   if(g.players.some(other=>other!==p&&onCurrentRailService(t,other.trainRide)&&other.trainRide.car===coach.index&&
    distance(other.trainRide,{x,y})<20))continue;
   return {car:coach.index,x,y,outside};
  }
 }
 return null;
}

export function aquariumInteraction(g,p,cars,interiorBlocked){
 const t=g.trainTest,car=cars[p.trainRide?.car];
 if(aquariumHatch(t,p,car))return disembarkAquariumTrain(g,p,car);
 const squid=squidFrom(g);
 if(!p.northernAquarium||!aquariumSwimmer(p)||!squid)return false;
 if(togetherParty(g)){setNotice(t,'The squid can carry only one swimmer at a time. Shared screen only prevents splitting the party.');return true;}
 if(squid.anger?.id===p.id||squid.victim){setNotice(t,'The squid recoils. Give it space.');return true;}
 if(squid.lift){
  if(squid.lift.id!==p.id)setNotice(t,'The squid is helping another swimmer.');
  return true;
 }
 if(!canSquidReach(t,squid,p)){if(!canCallSquid(squid,p))return false;squid.call={id:p.id,until:t.time+12};setNotice(t,'The squid notices your call. Stay nearby.');return true;}
 delete squid.call;
 const landing=!t.derailed&&rescueLanding(g,p,cars,interiorBlocked);
 if(!landing){setNotice(t,'Swim closer to the passenger coaches.');return true;}
 squid.lift={...landing,id:p.id,elapsed:0,fromX:p.x,fromY:p.y};
 setNotice(t,'The squid gently lifts you toward the carriage.');p.consumeInput=true;
 return true;
}

export function northernRailPrompt(g,p,cars){
 const t=g.trainTest,car=cars[p.trainRide?.car];
 if(aquariumHatch(t,p,car))return 'Step into glass tunnel';
 if(!p.northernAquarium||!aquariumSwimmer(p))return '';
 const squid=squidFrom(g);
 if(squid?.anger?.id===p.id)return 'Giant squid · keep clear';
 if(!squid)return '';
 if(!canSquidReach(t,squid,p))return canCallSquid(squid,p)?'Call the squid for help':'';
 if(squid.lift)return squid.lift.id===p.id?'The squid is lifting you':'The squid is helping another swimmer';
 if(squid.victim)return 'Giant squid · keep clear';
 return 'Let the squid lift you back aboard';
}

function nearbyAquarium(t){
 return surfaceNorth(t)&&t.route.id===NORTH_RAIL_ROUTE;
}

export function angerNorthernSquid(g,squid,from){
 const t=g?.trainTest;
 if(!surfaceNorth(t)||!squid.northernSquid||!from||!g.players.some(p=>p.id===from.id)||
  !awake(from)||!aquariumSwimmer(from)||!canSquidReach(t,squid,from))return 0;
 if(squid.anger?.until>t.time||squid.lift?.id===from.id)return 1;
 squid.anger={id:from.id,until:t.time+5.5,windup:t.time+.64};
 g.onSound?.('hit',squid);setNotice(t,'The squid curls its arms. Move away before it squeezes!');
 return 1;
}

export function tryStrikeNorthernSquid(g,p,input,old){
 if(!p.northernAquarium||!p.swimming||!input.attack||old.attack||p.jumpHeight>0)return false;
 const squid=squidFrom(g);
 if(!squid||distance(squid,p)>104)return false;
 const reach=Math.max(1,distance(squid,p));
 if(reach>24&&((squid.x-p.x)*p.faceX+(squid.y-p.y)*p.faceY)/reach<.25)return false;
 return angerNorthernSquid(g,squid,p)>0;
}

export function tickNorthernSwimmer(g,p,cars,dt){
 const t=g.trainTest;
 if(!surfaceNorth(t)||!aquariumSwimmer(p)){
  delete p.northernAquarium;delete p.northernSquidLift;return false;
 }
 p.northernAquarium=true;
 const squid=squidFrom(g);
 const lift=squid?.lift;
 if(lift?.id!==p.id){delete p.northernSquidLift;return false;}
 if(togetherParty(g)){delete squid.lift;delete p.northernSquidLift;return false;}
 const destination=cars[lift.car];
 if(!destination||t.derailed){delete squid.lift;delete p.northernSquidLift;return false;}
 lift.elapsed+=dt;
 const point=trainWorld(destination,lift.x,lift.y);
 const outside=trainWorld(destination,lift.x,lift.outside??(Math.sign(lift.y)||1)*(destination.width/2+33));
 const amount=Math.min(1,lift.elapsed/.78),eased=value=>value*value*(3-2*value);
 const swim=eased(Math.min(1,amount/.64)),board=eased(Math.max(0,(amount-.64)/.36));
 p.x=lift.fromX+(outside.x-lift.fromX)*swim+(point.x-outside.x)*board;
 p.y=lift.fromY+(outside.y-lift.fromY)*swim+(point.y-outside.y)*board;
 p.northernSquidLift={progress:amount,height:Math.sin(amount*Math.PI)*24};
 p.diveDepth=(p.diveDepth||0)*(1-swim*dt);
 p.moving=false;p.charge=0;p.consumeInput=true;
 if(amount===1){
  p.trainRide=markRailwayRide(t,{car:lift.car,x:lift.x,y:lift.y},destination.service??t.railService);
  Object.assign(p,{x:point.x,y:point.y,swimming:false,underBridge:false,diveDepth:0,trainGround:0,trainVisualLift:20+destination.z,jumpHeight:0,jumpVelocity:0});
  delete p.northernAquarium;delete p.northernSquidLift;delete squid.lift;
  g.onSound?.('door',p);g.persist?.();
 }
 return true;
}

export function tickNorthernRail(g,cars,dt){
 const t=g.trainTest;
 if(!surfaceNorth(t))return;
 const subjects=g.players.filter(awake);
 for(const p of subjects){
  const inVeil=Math.abs(p.x-NORTH_RAIL_GATE.x)<NORTH_RAIL_GATE.w/2&&Math.abs(p.y-NORTH_RAIL_GATE.y)<NORTH_RAIL_GATE.h/2;
  if(inVeil&&!p.northernVeilInside){p.northernVeilAt=t.time;g.onSound?.('portal',p);}
  p.northernVeilInside=inVeil;
 }
 const swimmers=g.players.filter(aquariumSwimmer);
 const under=cars.some(aquariumCar),squid=squidFrom(g);
 if(!under&&!swimmers.length){
  if(squid)g.enemies.splice(g.enemies.indexOf(squid),1);
  return;
 }
 if(!nearbyAquarium(t)&&!swimmers.length)return;
 const actor=squid||{id:g.nextId++,name:'Giant squid',kind:'crocodile',northernSquid:true,...SQUID_HOME,
  hp:260,maxHp:260,damage:0,speed:0,faceX:1,faceY:0,faction:'neutral',state:'idle',swimming:true};
 if(!squid)g.enemies.push(actor);
 tickPearlwaterSquid(g,actor,swimmers.filter(awake),dt);
 tickReefSchools(t,dt,actor);
}
