import {currentTruck} from './maple-visits.mjs';
import {islandTarget,useIsland} from './maple-bellwood.mjs';
import {activity,yardTarget,beginYard} from './maple-yard-play.mjs';
import {visitTarget,useVisit} from './maple-visits.mjs';
import {houseLivingTarget} from './house-living.mjs';
import {seats} from './maple-court.mjs';
import {residents,neighborTarget,visitNeighbor} from './maple-court-people.mjs';
import {X,Y,unit,play,cottages,doorstep,inCottage,doorNear,onCourt,makeCourtCars} from './maple-court.mjs';
import {parkChess} from './maple-court.mjs';
import {useChessTable} from './wildbound-chess-ui.mjs';
import {TRAIN_SEATED_PELVIS_HEIGHT} from './train-clips.mjs';

// Keep street traffic in this expedition, separate from the editable Villa.
export function syncCourtCars(g){
 const t=g.trainTest,house=g.house;
 if(!house?.vehicles)return;
 const state=t.finalGame;
 if(onCourt(t)){
  const fleet=state.courtCars??=makeCourtCars();
  if(fleet.length===5){
   const additions=makeCourtCars().slice(5);
   fleet.push(...additions);
   if(house.vehicles.includes(fleet[0]))house.vehicles.push(...additions);
  }
  // Restored JSON can contain separate copies of the same street vehicle.
  if(!house.vehicles.includes(fleet[0])){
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

 }else if(state?.courtCars&&(!state.neighborhood||state.opened)){
  house.vehicles=house.vehicles.filter(v=>!v.iceCream&&!state.courtCars.includes(v));
  delete state.courtCars;
 }
}

export function courtTarget(g,p){
 if(p.ui||p.room||p.vehicleId||p.broomMount||p.wingHover||p.hp<=0||p.jumpHeight>0)return null;
 if(activity(g,p))return yardTarget(g,p,[]);
 const island=islandTarget(g,p);if(island)return island;
 const door=cottages.find(b=>doorNear(b,p));
 if(door){
  const garden=doorNear({entry:door.rear},p);
  return {door,garden,label:inCottage(door,p)?(garden?'TO BACKYARD':'LEAVE HOUSE'):'ENTER HOUSE'};
 }
 const visit=visitTarget(g,p);if(visit)return visit;
 const yard=yardTarget(g,p,residents(g));
 if(yard&&!houseLivingTarget(g,p))return yard;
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
 if(target.island!=null)return useIsland(g,p,target.island);
 if(target.yard)return beginYard(g,p,target.yard,residents(g));
 if(target.visit)return useVisit(g,p,target);
 if(target.service||target.person)return visitNeighbor(g,p,target);
 const {seat,door}=target;
 if(door){
  const entry=target.garden?door.rear:door.entry;
  const inside=inCottage(door,p),{x,y}=doorstep({entry},inside?26:target.garden?-32:-42),dir=inside?1:-1;
  if(g.blocked(x,y,8,false,true,false,0)){g.message('The doorway is blocked.');return true;}
  Object.assign(p,{x,y,faceX:dir*entry.nx,faceY:dir*entry.ny});
  g.onSound?.('doorOpen',p);
 }else{
  if(seat.chess&&!useChessTable(g,p,'maple-park'))return false;
  Object.assign(p,{courtSeat:seat.id,x:seat.x,y:seat.y,faceX:seat.chess?-seat.side:0,faceY:seat.chess?0:1,charge:0,blocking:false,bowAiming:false});
 }
 Object.assign(p,{moving:false,walking:false,moveSpeed:0,dashTime:0});
 return true;
}
export function tickCourtSeat(g,p,input,use,jump){
 if(!p.courtSeat)return false;
 const s=seats.find(s=>s.id===p.courtSeat);
 if(!s||!onCourt(g.trainTest)||p.hp<=0||p.vehicleId||Math.hypot(s.x-p.x,s.y-p.y)>6){
  delete p.courtSeat;return false;
 }
 if(use||jump||Math.hypot(input.x||0,input.y||0)>.2)delete p.courtSeat;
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
 if(seat.chess)return {...p,chessSeat:true,x:seat.x+seat.side*2,y:seat.base-8+TRAIN_SEATED_PELVIS_HEIGHT*size/48,
  faceX:-seat.side,faceY:0,animationAction:'train_sit',moving:false,step:0};
 const {dx,dy}=seat.swing?swingOffset(g,seat.frame,seat.side):{dx:0,dy:76};
 return {...p,x:seat.x+dx,y:seat.base-87+dy+TRAIN_SEATED_PELVIS_HEIGHT*size/48,
  faceX:p.parkFacing||0,faceY:p.parkFacing?0:1,animationAction:'train_sit',moving:false,step:0};
}
