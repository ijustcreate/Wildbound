import {carProject} from './car-projection.mjs';

// Native wagon coordinates: nose -64, tail +64, open front third -64..-21.
export const WAGON_FLOOR=26;
export const WAGON_COVER_FRONT=-21;
export function wagonLocal(w,p){
 const c=Math.cos(w.heading||0),s=Math.sin(w.heading||0),dx=p.x-w.x,dy=(p.y-w.y)/.72;
 return {side:dx*c+dy*s,along:dy*c-dx*s};
}
export const wagonBedContains=q=>Math.abs(q.side)<=27&&q.along>=-17&&q.along<=61;
export const wagonSeat=(w,passenger=false)=>carProject(w,passenger?15:-15,-47);
export function activeWagons(g,p){
 const t=g?.trainTest;
 return t?.finalGame?.neighborhood&&!t.finalGame.opened&&!t.design?.activeRoom&&
  (p?.mapleWest??t.finalGame.western)?t.finalGame.mapleTeams?.wagons||[]:[];
}
export function ridingWagon(w,p){
 return !p.vehicleId&&!p.mapleWagonId&&!p.mapleHorseId&&!p.room&&!p.trainRide&&
  !p.jumpHeight&&p.groundHeight===WAGON_FLOOR&&wagonBedContains(wagonLocal(w,p));
}
export const wagonForRider=(g,p)=>activeWagons(g,p).find(w=>ridingWagon(w,p));
export function underWagonCover(w,p){
 return !p.room&&!p.vehicleId&&!p.mapleWagonId&&!p.mapleHorseId&&!p.trainRide&&p.hp>0&&
  (p.groundHeight>=WAGON_FLOOR||p.jumpHeight>=WAGON_FLOOR)&&wagonBedContains(wagonLocal(w,p));
}
export function wagonSupport(g,p){
 if(p.vehicleId||p.mapleHorseId||p.mapleWagonId||p.room||p.trainRide)return 0;
 return activeWagons(g,p).some(w=>wagonBedContains(wagonLocal(w,p)))?WAGON_FLOOR:0;
}
export function carryWagon(g,w,old){
 for(const p of g.players||[]){
  if(!activeWagons(g,p).includes(w))continue;
  if(ridingWagon(old,p)){
   const q=wagonLocal(old,p);Object.assign(p,carProject(w,q.side,q.along));
  }else if(p.mapleWagonId===w.id)Object.assign(p,wagonSeat(w,p.mapleWagonSeat==='passenger'));
 }
}
export function wagonBlocks(w,x,y,r,height,from){
 if(w.id===from?.mapleWagonId||w.horseId&&w.horseId===from?.mapleHorseId||w.id===from?.launchVehicle)return false;
 const q=wagonLocal(w,{x,y});
 // Raised riders can walk and shoot through the open rear; the front bench stays solid.
 if(height>=WAGON_FLOOR&&q.along>=WAGON_COVER_FRONT)return false;
 if(from&&!from.launchVehicle){
  const old=wagonLocal(w,from),gap=q=>Math.max(Math.abs(q.side)-31,Math.abs(q.along)-64);
  // Support ends just inside the rails. Let a falling rider finish stepping away.
  if((Math.abs(old.side)>27||old.along>61)&&gap(q)>gap(old))return false;
 }
 return Math.abs(q.side)<31+r&&Math.abs(q.along)<64+r;
}
export function wagonActorDepth(g,p,depth){
 const w=activeWagons(g,p).find(w=>p.mapleWagonId===w.id||underWagonCover(w,p));
 return w?w.y+(p.mapleWagonId===w.id ? .3 : .1):depth;
}
