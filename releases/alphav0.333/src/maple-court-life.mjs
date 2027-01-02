import {neighborBackyardBall} from './backyard-ball.mjs';
import {mapleChessGuest,mapleChessSeat,openMapleChessTalk} from './maple-park-chess.mjs';
import {currentTruck} from './maple-visits.mjs';
import {islandTarget,useIsland} from './maple-bellwood.mjs';
import {activity,yardTarget,beginYard,transferYardRides} from './maple-yard-play.mjs';
import {wildHomestead,onHomesteadProperty} from './wild-homestead-layout.mjs';
import {visitTarget,useVisit} from './maple-visits.mjs';
import {houseLivingTarget} from './house-living.mjs';
import {seats,earlyBird} from './maple-court.mjs';
import {earlyBirdSeatAt,reconcileEarlyBirdSeat,recoverEarlyBirdFooting} from './early-bird-layout.mjs';
import {earlyBirdCanOrder} from './early-bird-service.mjs';
import {residents,neighborTarget,visitNeighbor} from './maple-court-people.mjs';
import {PARK_SHIFT,PARK_OLD_RV,PARK_OLD_CARS,PARK_CARS} from './maple-park-layout.mjs';
import {X,Y,unit,play,cottages,doorstep,inCottage,doorNear,onCourt,makeCourtCars,courtBlocked,courtWater} from './maple-court.mjs';
import {parkChess} from './maple-court.mjs';
import {useChessTable} from './wildbound-chess-ui.mjs';
import {TRAIN_SEATED_PELVIS_HEIGHT} from './train-clips.mjs';
import {expeditionPlayers} from './expedition-player-layers.mjs';
import {trades} from './maple-businesses.mjs';
import {heritageTarget,useHeritage} from './maple-heritage.mjs';
import {mapleTeamTarget,useMapleTeam} from './maple-horse-team.mjs';

// A restored street car can be a different object from its copy in the house.
// The saved street fleet owns the live seats, position and era.
function reconcileTimeCar(g,state,fleet){
 const party=expeditionPlayers(g);
 let car=fleet.find(v=>v.kind==='time-machine');
 if(!car){
  car=g.house.vehicles.find(v=>v.kind==='time-machine')??makeCourtCars().find(v=>v.kind==='time-machine');
  fleet.push(car);
 }
 if(!party?.length)return;
 for(const p of party){
  if(p.mapleWest==null)p.mapleWest=!!state.western;
  if(!p.mapleWest)continue;
  for(const v of g.house.vehicles)if(v.kind!=='time-machine'){
   if(p.vehicleId===v.id){p.vehicleId=null;p.vehicleSeat=null;p.groundHeight=0;}
   for(const [seat,id] of Object.entries(v.seats||{}))if(id===p.id)delete v.seats[seat];
   if(v.occupiedBy===p.id)v.occupiedBy=null;
  }
  if(p.rvCabin||p.rvClimb||p.rvLoftClimb){delete p.rvCabin;delete p.rvClimb;delete p.rvRest;delete p.rvLoftClimb;p.groundHeight=0;}
 }
 car.seats??={};
 for(const [seat,id] of Object.entries(car.seats)){
  if(!party.some(p=>p.id===id&&p.vehicleId===car.id))delete car.seats[seat];
 }
 const riders=party.filter(p=>p.vehicleId===car.id);
 for(const p of riders){
  if(Object.values(car.seats).includes(p.id))continue;
  const seat=p.vehicleSeat==='front'?'front':'driver';
  const free=car.seats[seat]==null?seat:seat==='driver'?'front':'driver';
  if(car.seats[free]==null){car.seats[free]=p.id;p.vehicleSeat=free;}
 }
 car.occupiedBy=car.seats.driver??null;
 const west=party.some(p=>p.mapleWest);
 if(riders.length)car.mapleWest=!!riders[0].mapleWest;
 else if(car.mapleWest==null||!party.some(p=>!!p.mapleWest===car.mapleWest))car.mapleWest=west;
 state.western=west&&party.every(p=>p.mapleWest);
 if(!riders.length&&west&&(car.sink>=1||(car.sink>0||car.occupiable===false)&&!car.submerging)){
  restoreTimeCar(car);
 }
}
export function restoreTimeCar(car){
 const parked=makeCourtCars().find(v=>v.kind==='time-machine');
 Object.assign(car,parked,{occupiable:true,occupiedBy:null,occupants:{},speed:0,engineOn:false,
  submerging:false,waterEntry:null,ridersEjected:false,waterProbe:0,hoodOpen:false,effects:null});
}

 // The relocated Park parcel keeps its ordinal/asset IDs. Move a player
 // standing in the old cottage and an untouched parked RV once; never reset
 // any other vehicle, item, damage record or arbitrary outdoor player.
export function migrateParkParcel(g,state,fleet){
 if(state.northRiverLayout)return;
 const rv=fleet.find(v=>v.id==='court-rv');
 const oldParked=rv&&Math.hypot(rv.x-X(181),rv.y-Y(37))<2;
 if(oldParked){rv.x=X(183.5);rv.y=Y(9.5);}
 for(const p of g.players||[]){
  if(p.room||p.disconnected||p.trainRide)continue;
  if(oldParked&&p.vehicleId===rv.id){p.x=rv.x;p.y=rv.y;continue;}
  if(p.vehicleId)continue;
  if(p.x>X(204-15.5)&&p.x<X(204+15.5)&&p.y>Y(31-15.5)&&p.y<Y(31+15.5)){
   p.x-=8*14;p.y-=48*14;
  }else if(p.x>X(181-6.5)&&p.x<X(181+6.5)&&p.y>Y(37-9.5)&&p.y<Y(37+9.5)){
   p.x+=2.5*14;p.y-=27.5*14;
  }
 }
 state.northRiverLayout=1;
}
// New layout migration runs after the legacy Park migration. New fleets already
// have their latest positions. A moved/missing/damaged car is never respawned.
export function migrateParkSouth(g,state,fleet,hadFleet=true){
 if(state.parkParcelSouthLayout)return;
 state.parkParcelSouthLayout=1;
 if(!hadFleet)return;
 const moved=new Map(),delta=PARK_SHIFT*unit;
 const shiftStock=(id,from,to)=>{const v=fleet.find(a=>a.id===id);if(!v||Math.hypot(v.x-X(from[0]),v.y-Y(from[1]))>2)return;
  const dx=X(to[0])-v.x,dy=Y(to[1])-v.y;v.x+=dx;v.y+=dy;moved.set(id,{dx,dy});};
 shiftStock('court-rv',PARK_OLD_RV,[PARK_OLD_RV[0],PARK_OLD_RV[1]+PARK_SHIFT]);
 for(let i=0;i<2;i++)shiftStock('court-car-'+i,PARK_OLD_CARS[i],PARK_CARS[i]);
 const oldHouse=p=>p.x>X(180.5)&&p.x<X(211.5)&&p.y>Y(-32.5)&&p.y<Y(-1.5);
 const oldGarage=p=>p.x>X(177)&&p.x<X(190)&&p.y>Y(0)&&p.y<Y(19);
 const inNewLot=p=>p.x>X(176)-16&&p.x<X(232)+16&&p.y>Y(-50+PARK_SHIFT)-16&&p.y<Y(20+PARK_SHIFT)+16;
 const clear=(p,x,y)=>courtWater(x,y)==='grass'&&!courtBlocked(x,y,10,fleet,p,state);
 const safe=(p,x,y)=>{if(clear(p,x,y))return {x,y};for(let r=12;r<=168;r+=12)for(let a=0;a<16;a++){const u=x+r*Math.cos(a*Math.PI/8),v=y+r*Math.sin(a*Math.PI/8);if(clear(p,u,v))return {x:u,y:v};}return {x:X(193.43),y:Y(40)};};
 // A user-parked car in the NEW structure may be physically wedged. Only
 // correct that obstruction, using its original heading and dimensions, not
 // by resetting to an authored parking point. Do not touch unrelated cars.
 const vehicleClear=(v,x,y)=>{const angle=v.heading||0,r=Math.max(14,(v.w||72)*.5),span=Math.max(0,(v.h||144)*.5-r),from={launchVehicle:v.id,mapleWest:v.mapleWest};
  return [-span,0,span].every(d=>{const u=x-Math.sin(angle)*d,w=y+Math.cos(angle)*d;return courtWater(u,w)==='grass'&&!courtBlocked(u,w,r,fleet,from,state);});};
 for(const v of fleet){if(moved.has(v.id)||!inNewLot(v)||vehicleClear(v,v.x,v.y))continue;
  let hit;for(let r=12;r<=336&&!hit;r+=12)for(let a=0;a<16;a++){const x=v.x+r*Math.cos(a*Math.PI/8),y=v.y+r*Math.sin(a*Math.PI/8);if(vehicleClear(v,x,y)){hit={x,y};break;}}
  if(hit){moved.set(v.id,{dx:hit.x-v.x,dy:hit.y-v.y});Object.assign(v,hit);}
 }
 for(const p of g.players||[]){if(p.room||p.disconnected||p.trainRide)continue;const v=moved.get(p.vehicleId);if(v){p.x+=v.dx;p.y+=v.dy;continue;}if(p.vehicleId)continue;
  if(oldHouse(p)||oldGarage(p))Object.assign(p,safe(p,p.x,p.y+delta));
  else if(inNewLot(p)&&!clear(p,p.x,p.y))Object.assign(p,safe(p,p.x,p.y));
 }
}
// Keep street traffic in this expedition, separate from the editable Villa.
export function syncCourtCars(g){
 const t=g.trainTest,house=g.house;
 if(!house?.vehicles)return;
 const state=t.finalGame;
 if(onCourt(t)){
  if(state.yardParkingTransferred)state.yardParkingTransferred=false;
  const hadFleet=!!state.courtCars,fleet=state.courtCars??=makeCourtCars();
  if(state.earlyBirdExteriorLayout!==2){
   for(const p of g.players||[])recoverEarlyBirdFooting(earlyBird,g,p,(x,y)=>g.blocked(x,y,8,false,true,false,0,0,false,p));
   state.earlyBirdExteriorLayout=2;
  }
  migrateParkParcel(g,state,fleet);
  migrateParkSouth(g,state,fleet,hadFleet);
  if(fleet.length===5){
   const additions=makeCourtCars().slice(5);
   fleet.push(...additions);
   if(house.vehicles.includes(fleet[0]))house.vehicles.push(...additions);
  }
  // Restored JSON can contain separate copies of the same street vehicle.
  reconcileTimeCar(g,state,fleet);
  if(fleet.some(v=>!house.vehicles.includes(v))){
   const ids=new Set(fleet.map(v=>v.id));
   house.vehicles=house.vehicles.filter(v=>!ids.has(v.id)).concat(fleet);
  }
  const scheduled=currentTruck(t);
  const truck=scheduled?.stop?(state.playerTruck||scheduled):null;
  const old=house.vehicles.find(v=>v.iceCream);
  if(old!==truck&&(!old||!truck||state.playerTruck)){
   if(old)house.vehicles=house.vehicles.filter(v=>v!==old);
   if(truck)house.vehicles.push(truck);
  }

 }else if(state&&!t.design.activeRoom&&(!state.neighborhood||state.opened)){
  const inside=v=>onHomesteadProperty(t.design,v);
  if(state.courtCars){
   state.homeCars=state.courtCars.filter(inside);
   if(state.playerTruck&&inside(state.playerTruck))state.homeCars.push(state.playerTruck);
   delete state.playerTruck;
   delete state.courtCars;
  }
  if(!state.yardParkingTransferred){state.yardParkingTransferred=true;transferYardRides(g,inside);}
  // The renderer uses the landmark's list, while driving uses g.house.
  // Reattach saved cars once, without filtering by position after departure.
  if(state.homeCars){
   const home=wildHomestead(t.design);
   if(!home)return;
   for(const car of state.homeCars)if(!home.vehicles.includes(car))home.vehicles.push(car);
   house.vehicles=home.vehicles;
  }
 }
}

export function courtTarget(g,p){
 const team=mapleTeamTarget(g,p);
 if(team)return team;
 if(p.ui||p.room||p.vehicleId||p.broomMount||p.wingHover||p.hp<=0||p.jumpHeight>0)return null;
 if(!p.mapleWest&&activity(g,p))return yardTarget(g,p,[]);
 const ball=!p.swimming&&!p.mapleWest&&neighborBackyardBall(g);
 if(ball?.canKick(p))return {ball,label:'KICK BALL'};
 const island=islandTarget(g,p);if(island)return island;
 const door=cottages.find(b=>doorNear(b,p));
 if(door){
  const garden=doorNear({entry:door.rear},p);
  const name=p.mapleWest?trades[door.index][0].toUpperCase():'HOUSE';
  return {door,garden,label:inCottage(door,p)?(garden?'TO BACKYARD':'LEAVE '+name):'ENTER '+name};
 }
 const historic=heritageTarget(g,p,p.mapleWest?residents(g,true):[]);
 if(historic)return historic;
 if(p.mapleWest)return null;
 const visit=visitTarget(g,p);if(visit)return visit;
 const yard=yardTarget(g,p,residents(g));
 if(yard&&!houseLivingTarget(g,p))return yard;
 if(p.courtSeat?.startsWith('early-bird:'))return earlyBirdCanOrder(g,p)?{service:'bread',label:'ORDER HONEY ROLL · 1 COIN'}:null;
 const cafeSeat=earlyBirdSeatAt(earlyBird,g,p);
 if(cafeSeat)return {seat:cafeSeat,label:'SIT AT CAFÉ'};
 const chess=mapleChessSeat(g,p);
 if(chess&&Math.hypot(p.x-chess.x,p.y-chess.y)<=30)return {seat:chess,label:'PLAY CHESS'};
 const neighbor=neighborTarget(g,p);
 if(neighbor){
  if(neighbor.person?.indoors&&houseLivingTarget(g,p))return null;
  return neighbor;
 }
 let seat,best=88;
 for(const s of seats){
  if(s.chess&&Math.hypot(p.x-parkChess.x,p.y-parkChess.y)>43)continue;
  const d=Math.hypot(s.x-p.x,s.base-p.y);
  if(d>=best||g.players.some(q=>q.courtSeat===s.id)||residents(g).some(q=>q.courtSeat===s.id))continue;
  seat=s;best=d;
 }
 return seat?{seat,label:seat.chess?'PLAY CHESS':seat.swing?'RIDE SWING':'SIT ON BENCH'}:null;
}
export function interactCourt(g,p){
 const target=courtTarget(g,p);
 if(!target)return false;
 if(target.action)return useMapleTeam(g,p,target);
 if(target.recover){
  const car=g.trainTest.finalGame.courtCars?.find(v=>v.kind==='time-machine');
  if(!car||Object.values(car.seats||{}).some(id=>id!=null)){g.message('The DeLorean is in use.');return true;}
  restoreTimeCar(car);car.mapleWest=true;g.persist?.();
  g.message('The DeLorean is ready in the barn beside the sheriff’s office.');return true;
 }
 if(target.history||target.harvest||target.shop)return useHeritage(g,p,target);
 if(target.island!=null)return useIsland(g,p,target.island);
 if(target.ball){if(target.ball.kick(p))g.onSound?.('lobbyKick',target.ball);return true;}
 if(target.yard)return beginYard(g,p,target.yard,residents(g));
 if(target.visit)return useVisit(g,p,target);
 if(target.service||target.person)return visitNeighbor(g,p,target);
 const {seat,door}=target;
 if(door){
  const entry=target.garden?door.rear:door.entry;
  const inside=inCottage(door,p),{x,y}=doorstep({entry},inside?26:target.garden?-32:-42),dir=inside?1:-1;
  if(g.blocked(x,y,8,false,true,false,0,0,false,p)){g.message('The doorway is blocked.');return true;}
  Object.assign(p,{x,y,faceX:dir*entry.nx,faceY:dir*entry.ny});
  g.onSound?.('doorOpen',p);
 }else{
  const rival=seat.chess&&mapleChessGuest(g);
  if(seat.chess&&!rival&&!useChessTable(g,p,'maple-park'))return false;
  if(rival&&seat.id!==mapleChessSeat(g,p)?.id)return false;
  Object.assign(p,{courtSeat:seat.id,x:seat.x,y:seat.y,faceX:seat.cafe?seat.faceX:seat.chess?-seat.side:0,faceY:seat.cafe?0:seat.chess?0:1,charge:0,blocking:false,bowAiming:false});
  if(rival)openMapleChessTalk(g,p);
 }
 Object.assign(p,{moving:false,walking:false,moveSpeed:0,dashTime:0});
 return true;
}
export function tickCourtSeat(g,p,input,use,jump){
 if(!p.courtSeat)return false;
 if(onCourt(g.trainTest)&&!p.mapleWest)reconcileEarlyBirdSeat(earlyBird,g,p,(x,y)=>g.blocked(x,y,8,false,true,false,0,0,false,p));
 if(!p.courtSeat)return true;
 const s=seats.find(s=>s.id===p.courtSeat);
 if(!s||!onCourt(g.trainTest)||p.hp<=0||p.vehicleId||Math.hypot(s.x-p.x,s.y-p.y)>6){
  delete p.courtSeat;return false;
 }
 if(s.chess&&use&&mapleChessSeat(g,p)?.id===s.id&&openMapleChessTalk(g,p))return true;
 if(s.cafe&&use&&earlyBirdCanOrder(g,p)){visitNeighbor(g,p,{service:'bread'});return true;}
 if(use||jump||Math.hypot(input.x||0,input.y||0)>.2){
  if(s.cafe){
   const a=s.approach,alternates=[a,{x:a.x,y:a.y+12},{x:a.x-s.side*8,y:a.y}];
   const exit=alternates.find(q=>!g.blocked(q.x,q.y,8,false,true,false,0,0,false,p)&&!g.players.some(other=>other!==p&&Math.hypot(other.x-q.x,other.y-q.y)<16));
   if(!exit)return true;
   Object.assign(p,exit);
  }
  delete p.courtSeat;
 }
 return true;
}
export function swingOffset(g,frame,side){
 const riding=p=>p.courtSeat===frame+':'+side;
 const child=residents(g).some(riding),occupied=g.players.some(riding)||child;
 const angle=Math.sin(g.time*2.2+(child?side*.76:occupied?0:side*2)+frame)*(occupied?.44:.07);
 return {dx:36*Math.sin(angle),dy:64*Math.cos(angle)};
}
export function courtSeatPose(g,p,size){
 const seat=seats.find(s=>s.id===p.courtSeat);
 if(!seat)return p;
 if(seat.cafe)return {...p,x:seat.x,y:seat.y-12+TRAIN_SEATED_PELVIS_HEIGHT*size/48,faceX:seat.faceX,faceY:0,animationAction:'train_sit',moving:false,step:0};
 if(seat.chess)return {...p,chessSeat:true,x:seat.x+seat.side*2,y:seat.base-8+TRAIN_SEATED_PELVIS_HEIGHT*size/48,
  faceX:-seat.side,faceY:0,animationAction:'train_sit',moving:false,step:0};
 const {dx,dy}=seat.swing?swingOffset(g,seat.frame,seat.side):{dx:0,dy:76};
 return {...p,x:seat.x+dx,y:seat.base-87+dy+TRAIN_SEATED_PELVIS_HEIGHT*size/48,
  faceX:p.parkFacing||0,faceY:p.parkFacing?0:1,animationAction:'train_sit',moving:false,step:0};
}
