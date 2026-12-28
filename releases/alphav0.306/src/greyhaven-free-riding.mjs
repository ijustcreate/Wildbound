import {HORSE_URGE_HOLD,HORSE_URGE_COAST,horseUrgeSpeed,horseUrgeGait,tickHorseUrgeCue,beginHorseUrgeCue} from './horse-urge.mjs';
import {railwaySurface} from './railway-water.mjs';
import {onCourt,cottages,courtWater} from './maple-court.mjs';
import {weatherShelters, contains} from './weather-shelter.mjs';
import {startJump, releaseJump, tickJump, supportHeight} from './jumping.mjs';
import {WING_HOVER_HEIGHT, WING_LIFT_SPEED} from './wing-flight.mjs';
import {ASTRAL_BRIDLE} from './museum-relic-items.mjs';
import {drawGreyhavenHorse} from './greyhaven-stable-art.mjs';
import {hasStableAccess} from './greyhaven-stable-access.mjs';

const yard={x:17965,y:2250};
const names={pinto:'Stable Pinto',astral:'Astral Steed'};
const canRide=hasStableAccess;
const outside=(g,p)=>!!g.trainTest?.design.wildLands&&!g.trainTest.design.activeRoom&&!g.trainTest.activeTwilightReality&&!p.wildLandsRoom&&!p.room;
const onFoot=p=>p.hp>0&&!p.spectator&&!p.disconnected&&!p.broomMount&&!p.vehicleId&&!p.trainRide&&!p.pirateRide&&!p.controlledFollowerId&&!p.swimming&&!p.wingHover&&!p.jumpHeight;
const owner=p=>String(p.characterId??p.profileId??p.id);
const owned=(g,p)=>Object.values(g.trainTest?.greyhavenHorses||{}).filter(h=>h.owner===owner(p));
export const ownsStablePinto=(g,p)=>owned(g,p).some(h=>h.coat==='pinto');
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export const riddenHorse=(g,p)=>g.trainTest?.greyhavenHorses?.[p.stableHorseId];
const hasBridle=p=>p.inventory?.some(item=>item?.type===ASTRAL_BRIDLE);

export function stableRidingChoices(g,p){
 if(!canRide(p)||!outside(g,p)||p.stableHorseId)return [];
 return Object.entries(names).filter(([coat])=>coat==='pinto'||hasBridle(p)).map(([coat,name])=>{
  const horse=owned(g,p).find(h=>h.coat===coat),away=horse&&distance(horse,yard)>66;
  return {action:'ride-'+coat,label:away?name+' is waiting where you left it':'Take the '+name+' out for a ride',disabled:!!away};
 });
}

function mountHorse(g,p,h){
 if(!canRide(p)||!onFoot(p)||!outside(g,p)||p.stableHorseId||h.owner!==owner(p)||g.players.some(other=>other!==p&&other.stableHorseId===h.id))return false;
 Object.assign(p,{stableHorseId:h.id,x:h.x,y:h.y,faceX:h.faceX,faceY:h.faceY,ui:null,moving:false,walking:false,moveSpeed:0,
  attack:0,charge:0,dashTime:0,dashRecovery:0,blocking:false,bowAiming:false,horseBoost:0,horseSpurWait:0,horseUrgeCue:0,horseFlight:false});
 g.onSound?.('mount',p);g.message?.(names[h.coat]+' saddled. Left face button or F to gallop. Jump to leap. Interact to dismount.');
 g.persist?.();return true;
}

export function takeStableHorse(g,p,action){
 const choice=stableRidingChoices(g,p).find(c=>c.action===action&&!c.disabled);
 if(!choice||distance(p,yard)>80||!onFoot(p))return false;
 const coat=action.slice(5),id=owner(p)+'/'+coat;
 const corral=g.trainTest.greyhavenHorses??={};
 const horse=corral[id]??{id,owner:owner(p),coat,x:yard.x+(coat==='astral'?10:0),y:yard.y,faceX:0,faceY:1};
 if(!safeGround(g,p,horse.x,horse.y))return false;
 corral[id]=horse;
 return mountHorse(g,p,horse);
}

export function nearbyStableHorse(g,p){
 if(p.ui||!canRide(p)||!outside(g,p)||!onFoot(p)||p.stableHorseId)return;
 if(onCourt(g.trainTest)&&horseSheltered(g,p.x,p.y))return;
 return owned(g,p).filter(h=>distance(h,p)<=32&&safeGround(g,p,h.x,h.y)).sort((a,b)=>distance(a,p)-distance(b,p))[0];
}
export function mountParkedHorse(g,p){
 const h=nearbyStableHorse(g,p);
 return !!h&&mountHorse(g,p,h);
}
export function freeRidePrompt(g,p){
 const h=riddenHorse(g,p);
 if(h)return 'Dismount '+names[h.coat];
 const parked=nearbyStableHorse(g,p);
 return parked?'Mount '+names[parked.coat]:'';
}

// Building footprints also catch open doors and roofless interiors on the outdoor layer.
const shelterCache=new WeakMap();
export function horseSheltered(g,x,y){
 const d=g.trainTest.design,bx=Math.floor(x/96)*96,by=Math.floor(y/96)*96;
 // The outdoor Maple map contains roofless/cutaway buildings. Their floor is still sheltered.
 if(onCourt(g.trainTest)&&cottages.some(b=>x>=b.left&&x<b.right&&y>=b.top&&y<b.front))return true;
 let entry=shelterCache.get(d);
 if(!entry||entry.x!==bx||entry.y!==by||entry.revision!==d.revision){
  entry={x:bx,y:by,revision:d.revision,floors:weatherShelters(g,{left:bx-14,right:bx+110,top:by-14,bottom:by+110}).map(s=>s.floor)};
  shelterCache.set(d,entry);
 }
 return entry.floors.some(f=>contains(f,x,y));
}
const rideSurface=(g,x,y)=>onCourt(g.trainTest)?courtWater(x,y):railwaySurface(g.trainTest.design,x,y);
function safeGround(g,p,x,y){
 return !horseSheltered(g,x,y)&&rideSurface(g,x,y)!=='water'&&!g.blocked(x,y,8,false,false,false,0,0,false,p);
}
function dismount(g,p,h,relocate=true){
 if(relocate){
  // Keep the hoof position. Step the rider alongside only when there is room.
  for(const [dx,dy] of [[-16,6],[16,6],[0,16],[0,-16],[0,0]]){
   if(safeGround(g,p,h.x+dx,h.y+dy)){p.x=h.x+dx;p.y=h.y+dy;break;}
  }
 }
 delete p.stableHorseId;delete p.horseLand;delete p.horseFlight;delete p.horseBoost;delete p.horseSpurWait;delete p.horseUrgeCue;
 Object.assign(p,{moving:false,walking:false,moveSpeed:0,jumpHeight:0,jumpVelocity:0,jumpHeld:false});
 g.onSound?.('dismount',p);g.persist?.();
}
export function tickFreeRide(g,p,input,old,dt){
 const h=riddenHorse(g,p);if(!h)return false;
 if(!outside(g,p)||p.hp<=0){dismount(g,p,h,false);return false;}
 if(p.stun>0||p.frozen>0||p.sleeping>0)return true;
 if(!input.horseSpur&&(input.interact&&!old.interact||input.loot&&!old.loot))p.horseLand=true;
 if(p.horseLand&&!p.jumpHeight&&safeGround(g,p,p.x,p.y)){dismount(g,p,h);return true;}
 const held=!!input.jump&&!p.horseLand;
 if(held&&!old.jump)startJump(p);
 if(!held)releaseJump(p);
 p.jumpHeld=held;
 const overWater=rideSurface(g,p.x,p.y)==='water';
 if(h.coat==='astral'&&p.jumpHeight>0&&((held&&p.jumpAge>=.15)||(overWater&&p.horseFlight))){
  if(!p.horseFlight)g.onSound?.('flight',p);
  p.horseFlight=true;
  const delta=supportHeight(g,p)+WING_HOVER_HEIGHT-p.jumpHeight,step=WING_LIFT_SPEED*dt;
  p.jumpHeight+=Math.max(-step,Math.min(step,delta));p.jumpVelocity=0;p.jumpAge+=dt;
 }else{tickJump(p,dt,g);if(!p.jumpHeight)p.horseFlight=false;}
 const spur=input.horseSpur??input.attack,oldSpur=old.horseSpur??old.attack;
 tickHorseUrgeCue(p,dt);p.horseSpurWait=Math.max(0,(p.horseSpurWait||0)-dt);p.horseBoost=Math.max(0,(p.horseBoost||0)-dt);
 if(spur&&!oldSpur&&!p.horseSpurWait){p.horseBoost=HORSE_URGE_HOLD+HORSE_URGE_COAST;p.horseSpurWait=1.65;beginHorseUrgeCue(p);}
 const mx=input.x||0,my=input.y||0,len=Math.hypot(mx,my),speed=horseUrgeSpeed(p.horseBoost);
 if(len>.10){
  const duration=speed*dt/Math.max(1,len),steps=Math.max(1,Math.ceil(len*duration/3));
  const dx=mx*duration/steps,dy=my*duration/steps;
  const clear=(x,y)=>!horseSheltered(g,x,y)&&(p.horseFlight||rideSurface(g,x,y)!=='water')&&
   !g.blocked(x,y,9,false,!!p.horseFlight,false,0,p.jumpHeight||0,false,p);
  for(let i=0;i<steps;i++){
   if(dx&&clear(p.x+dx,p.y))p.x+=dx;
   if(dy&&clear(p.x,p.y+dy))p.y+=dy;
  }
  p.faceX=mx/len;p.faceY=my/len;
 }
 const moved=distance(h,p);
 p.moving=moved>.01;p.walking=p.moving&&speed<114;p.moveSpeed=dt?moved/dt:0;p.step=(p.step||0)+moved*.13;
 Object.assign(h,{x:p.x,y:p.y,faceX:p.faceX,faceY:p.faceY});
 if(p.horseLand&&!p.jumpHeight&&safeGround(g,p,p.x,p.y))dismount(g,p,h);
 return true;
}

export function drawFreeRide(c,g,p,animator){
 const h=riddenHorse(g,p);if(!h)return false;
 const action=p.horseFlight?(p.jumpHeld?'fly':'glide'):p.jumpHeight?'jump':p.moving?horseUrgeGait(p.moveSpeed||0):'idle';
 drawGreyhavenHorse(c,{...h,moving:p.moving,moveSpeed:p.moveSpeed,animationAction:action,winged:h.coat==='astral',
  flightBlend:p.horseFlight?Math.min(1,p.jumpHeight/24):0,flightHeight:p.jumpHeight||0,
  poseTime:action==='jump'?Math.min(.99,(p.jumpAge||0)/.66):undefined},g.time,h.coat,p,animator);
 return true;
}
export function parkedHorseSubjects(g){
 return Object.values(g.trainTest.greyhavenHorses||{}).filter(h=>!g.players.some(p=>p.stableHorseId===h.id)).map(h=>({
  x:h.x,y:h.y,depth:h.y,paint:c=>drawGreyhavenHorse(c,{...h,winged:h.coat==='astral',flightBlend:0},g.time,h.coat)
 }));
}
