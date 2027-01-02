import {hogwartsGreenhouseMap} from './hogwarts-greenhouses.mjs';
import {hogwartsWorldPoint,hogwartsLocalPoint} from './hogwarts-coordinates.mjs';
import {WATER_PLANT_SECONDS,waterPlantActor} from './water-plant-action.mjs';
const active=new WeakMap(),moisture=new WeakMap();
const current=(g,p)=>{const s=active.get(p);return s?.run===g.trainTest&&s.room===g.trainTest?.design?.activeRoom?s:null;};
function eligible(g,p){return p?.hp>0&&!p.room&&!p.ui&&!p.stun&&!p.frozen&&!p.swimming&&!p.vehicleId&&!p.trainRide&&!p.broomMount&&!p.wingHover&&!(p.jumpHeight>0);}
function bedPoints(map,bed,index){
 const left=bed.x-bed.w/2,top=bed.y-bed.d,n=map.species==='water'?4:3;
 return Array.from({length:n},(_,slot)=>({id:'bed:'+index+':'+slot,bed:index,slot,
  x:left+(map.species==='water'?13+slot*18:15+slot*(bed.w-30)/Math.max(1,n-1)),y:top+14+(slot%2)*2}));
}
function mapMoisture(g,room,create=false){
 const run=g.trainTest;if(!run)return null;let rooms=moisture.get(run);
 if(!rooms&&create)moisture.set(run,rooms=new Map());
 let state=rooms?.get(room);
 if(!state&&create)rooms.set(room,state=new Map());
 return state;
}
export function greenhouseWaterTarget(g,p){
 const map=hogwartsGreenhouseMap(g.trainTest?.design?.activeRoom);
 if(!map||!eligible(g,p))return null;
 const at=hogwartsLocalPoint(p);let best=null,dist=43;
 const consider=(point,d)=>{if(d<dist&&!g.players.some(other=>other!==p&&current(g,other)?.target.id===point.id)){best=point;dist=d;}};
 for(const [i,bed] of map.beds.entries()){
  for(const q of bedPoints(map,bed,i)){
   const d=Math.hypot(at.x-q.x,at.y-q.y);consider({...q,...hogwartsWorldPoint(q)},d);
  }
 }
 if(map.species==='restricted')for(const e of g.enemies||[]){
  if(!e.hogwartsGreenhousePlant||e.hogwartsGreenhouseAngry||e.hp<=0||e.faction==='ally')continue;
  const d=Math.hypot(p.x-e.x,p.y-e.y);consider({id:'plant:'+e.id,enemy:e.id,x:e.x,y:e.y},d);
 }
 return best;
}
export function greenhouseWaterPrompt(g,p){return current(g,p)?'CANCEL WATERING':greenhouseWaterTarget(g,p)?'WATER PLANT':'';}
export function interactGreenhouseWater(g,p){
 if(current(g,p)){active.delete(p);return true;}
 const target=greenhouseWaterTarget(g,p);if(!target)return false;
 const dx=target.x-p.x,dy=target.y-p.y,n=Math.hypot(dx,dy)||1;
 Object.assign(p,{faceX:dx/n,faceY:dy/n,moving:false,walking:false,moveSpeed:0,attack:0,charge:0,blocking:false,bowAiming:false});
 active.set(p,{run:g.trainTest,room:g.trainTest.design.activeRoom,target,age:0});
 return true;
}
export function tickGreenhouseWater(g,p,input,use,dt){
 const s=current(g,p);if(!s){active.delete(p);return false;}
 const e=s.target.enemy==null?null:g.enemies.find(e=>e.id===s.target.enemy);
 if(!eligible(g,p)||p.hit>0||s.target.enemy!=null&&(!e||e.hp<=0||e.hogwartsGreenhouseAngry)||Math.hypot(p.x-s.target.x,p.y-s.target.y)>49||input.attack||input.jump||Math.hypot(input.x||0,input.y||0)>.2){active.delete(p);return false;}
 if(use){active.delete(p);return true;}
 p.moving=p.walking=false;p.moveSpeed=0;p.charge=0;
 s.age+=Math.max(0,Math.min(.05,dt));
 if(s.age+1e-8>=WATER_PLANT_SECONDS){
  const state=mapMoisture(g,s.room,true);
  for(const [key,value] of state)if(value.until<=g.time)state.delete(key);
  state.set(s.target.id,{...s.target,until:g.time+30});
  // At most the authored plants in this room; no permanent farm currency.
  while(state.size>28)state.delete(state.keys().next().value);
  active.delete(p);g.message?.('Watered!');
 }
 return true;
}
export function greenhouseWaterPresentation(g,actor){
 const player=g.players.find(p=>p.id===actor.id),s=player&&current(g,player);
 return s?waterPlantActor(actor,s.age,s.target):actor;
}
export function greenhouseMoistureForBed(g,map,index){
 const state=mapMoisture(g,map.id);
 if(!state)return [];
 return [...state.values()].filter(v=>v.bed===index&&v.until>g.time).map(v=>({...hogwartsLocalPoint(v),alpha:Math.min(1,(v.until-g.time)/5)}));
}

export function greenhouseWateringForBed(g,map,index){
 return (g.players||[]).flatMap(p=>{const s=current(g,p);return s?.room===map.id&&s.target.bed===index?[{...hogwartsLocalPoint(s.target),age:s.age}]:[];});
}
