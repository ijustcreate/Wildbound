import {yardBroken} from './maple-court.mjs';
import {visitingCottage,yardSeats,onCourt} from './maple-court.mjs';
import {sofaSeatCount,HOUSE_SOFA_CUSHION_HEIGHT} from './house-furniture-model.mjs';
import {houseFurnitureTurn} from './furniture-art.mjs';
import {sectionBlocked} from './structure-destruction.mjs';
import {isCharmed} from './succubus-charm.mjs';
import {TRAIN_SEATED_PELVIS_HEIGHT} from './train-clips.mjs';

const seats=new WeakMap();
const facing=[[0,1],[-1,0],[0,-1],[1,0]];

function onFoot(g,p){
 return !g.trainTest?.design.activeRoom&&p.hp>0&&!p.room&&!p.vehicleId&&!p.trainRide&&!p.pirateRide&&
  !p.swimming&&!p.broomMount&&!p.wingHover&&!p.heldChickenId&&!p.controlledFollowerId&&
  !p.groundHeight&&!p.jumpHeight&&!(p.dashTime>0)&&!(p.stun>0)&&!(p.frozen>0)&&!(p.sleeping>0)&&!isCharmed(p);
}

// Players stay at their approach point, including in render copies.
function cushion(chair,p){
 const x=chair.x+chair.w/2,y=chair.y+chair.h/2;
 if(chair.kind!=='sofa'&&chair.kind!=='bench')return {x,y,index:0};
 const [fx,fy]=facing[houseFurnitureTurn(chair)];
 const length=fx?chair.h:chair.w,count=sofaSeatCount(length),span=(length-18)/count;
 const along=fx?p.y-chair.y:p.x-chair.x;
 const index=Math.min(count-1,Math.max(0,Math.floor((along-9)/span)));
 const offset=9+(index+.5)*span;
 return {x:fx?x+fx*3:chair.x+offset,y:fy?y+fy*3:chair.y+offset,index};
}
function intact(chair,p){
 const {x,y}=cushion(chair,p);
 return sectionBlocked(chair,x,y,.1);
}

export function activeHouseSeat(g,p){
 const record=seats.get(p);
 if(!record)return null;
 if(record.house===g.house&&onFoot(g,p)&&intact(record.chair,p)&&(g.house.furniture.includes(record.chair)||onCourt(g.trainTest)&&yardSeats.includes(record.chair)&&!yardBroken(g,record.chair)||record.chair.courtKey&&visitingCottage(g,p)?.furniture.includes(record.chair)||g.trainTest?.stationSeats?.includes(record.chair))&&
    Math.hypot(p.x-record.x,p.y-record.y)<2)return record.chair;
 seats.delete(p);
 return null;
}

export function houseChairApproachable(g,p,chair){
 if(chair.lobbySurface||chair.wallMounted||!intact(chair,p)||p.ui||!onFoot(g,p))return false;
 const dx=Math.max(chair.x,Math.min(chair.x+chair.w,p.x))-p.x;
 const dy=Math.max(chair.y,Math.min(chair.y+chair.h,p.y))-p.y;
 const gap=Math.hypot(dx,dy);
 if(gap<7||gap>30)return false;
 // Stop the approach test at the edge of the player's collision circle.
 const length=Math.max(0,gap-9),steps=Math.max(1,Math.ceil(length/5));
 for(let i=0;i<=steps;i++){
  const t=i*length/(steps*gap);
  if(g.blocked?.(p.x+dx*t,p.y+dy*t,8,false,false,false,0))return false;
 }
 return true;
}

// The same actors are updated in place until a clock jump rebuilds the frame.
const yardGuests=new WeakMap();
export function registerYardGuests(g,actors){yardGuests.set(g,actors);}
function occupied(g,p,chair){
 if(onCourt(g.trainTest)&&yardSeats.includes(chair)&&yardGuests.get(g)?.some(a=>a.yardUse?.f===chair))return true;
 return (g.players||[]).some(other=>other!==p&&activeHouseSeat(g,other)===chair&&cushion(chair,other).index===cushion(chair,p).index);
}

export function houseSeatPrompt(g,p,chair){
 if(activeHouseSeat(g,p)===chair)return 'STAND UP';
 return occupied(g,p,chair)?'SEAT OCCUPIED':chair.kind==='sofa'?'SIT ON COUCH':chair.kind==='bench'?'SIT ON BENCH':'SIT ON CHAIR';
}

export function interactHouseSeat(g,p,chair){
 if(activeHouseSeat(g,p)===chair){seats.delete(p);return true;}
 if(occupied(g,p,chair))return true;
 // Save and collision keep the clear floor position. Only the pose moves onto the seat.
 seats.set(p,{house:g.house,chair,x:p.x,y:p.y});
 const [faceX,faceY]=facing[houseFurnitureTurn(chair)];
 Object.assign(p,{faceX,faceY,moving:false,walking:false,moveSpeed:0,movementGait:'idle',
  locomotionTransition:null,locomotionVisualDirection:null,locomotionHeadDirection:null,
  attack:0,charge:0,blocking:false,bowAiming:false,slideX:0,slideY:0,consumeInput:true});
 for(const key of ['queuedAttack','swordStrike','swordFacing','swordDash','swordChargeAim','playerFrame','poseTime'])delete p[key];
 return true;
}

export function tickHouseSeat(g,p,input,use,jump){
 if(!activeHouseSeat(g,p))return false;
 if(use||jump){seats.delete(p);if(jump)p.jumpHeld=true;return true;}
 if(Math.hypot(input.x||0,input.y||0)>.2||input.attack||input.dodge){seats.delete(p);return false;}
 return true;
}

export function houseSeatPose(p,chair,size){
 const [faceX,faceY]=facing[houseFurnitureTurn(chair)];
 const {x,y}=cushion(chair,p),cushionHeight=chair.kind==='sofa'?HOUSE_SOFA_CUSHION_HEIGHT:11;
 return {...p,x,y:y-cushionHeight+TRAIN_SEATED_PELVIS_HEIGHT*size/48,
  faceX,faceY,animationAction:'train_sit',moving:false,step:0};
}

export function houseSeatDepth(chair){
 return chair.y+chair.h+(houseFurnitureTurn(chair)===2?-.1:.1);
}

export function nearbyStationSeat(g,p){
 const chairs=g.trainTest?.stationSeats;
 if(!chairs?.length||p.ui||!onFoot(g,p))return null;
 const current=activeHouseSeat(g,p);
 if(current)return chairs.includes(current)?current:null;
 let best=null,nearest=Infinity;
 for(const chair of chairs){
  if(p.x<chair.x-30||p.x>chair.x+chair.w+30||p.y<chair.y-30||p.y>chair.y+chair.h+30)continue;
  const seat=cushion(chair,p),distance=Math.hypot(p.x-seat.x,p.y-seat.y);
  if(distance<nearest&&houseChairApproachable(g,p,chair)){best=chair;nearest=distance;}
 }
 return best;
}
