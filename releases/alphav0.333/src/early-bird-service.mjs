import {walkToward} from './maple-court-walk.mjs';
const stateByGame=new WeakMap(),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function state(g){let s=stateByGame.get(g);if(!s){s={phase:'idle',table:null,served:new Set(),ready:new Set(),walker:{},hold:0,wait:0,age:0,actor:null};stateByGame.set(g,s);}return s;}
function diners(g,layout){return (g.players||[]).filter(p=>p.hp>0&&!p.room&&!p.mapleWest&&!p.disconnected&&layout.seats.some(s=>s.id===p.courtSeat&&dist(s,p)<7));}
export function earlyBirdCanOrder(g,p){const s=stateByGame.get(g),time=(g.sky?.elapsed||0)%480;return !!s&&time>=45&&time<207&&s.phase==='greet'&&s.actor&&s.table&&dist(s.actor,s.table.service)<5&&s.ready.has(p.id)&&p.courtSeat?.startsWith('early-bird:');}
export function tickEarlyBirdOwner(g,layout,actor,dt,blocked,open){
 const s=state(g),guests=diners(g,layout),ids=new Set(guests.map(p=>p.id));
 if(s.actor!==actor){Object.assign(s,{actor,phase:'idle',table:null,walker:{},hold:0,wait:0,age:0});s.served.clear();s.ready.clear();}
 delete actor.cafeDoorIdle;
 for(const id of s.served)if(!ids.has(id))s.served.delete(id);
 for(const id of s.ready)if(!ids.has(id))s.ready.delete(id);
 s.wait=Math.max(0,s.wait-dt);
 const door=layout.door;
 const reset=()=>{s.phase='idle';s.table=null;s.ready.clear();s.walker={};delete actor.speech;};
 // At closure, safely leave service and walk back through the same door path.
 if(!open){s.ready.clear();if(s.phase!=='idle'){s.phase='return';s.hold=0;}}
 if(s.phase==='idle'){
  if(!open)return false;
  if(dist(actor,door)>3){walkToward(actor,s.walker,door,dt,blocked);return true;}
  const next=guests.find(p=>!s.served.has(p.id));
  if(next&&s.wait<=0){
   s.table=layout.tables.find(t=>layout.seats.some(q=>q.id===next.courtSeat&&q.table===t.id));s.phase='visit';s.walker={};s.hold=0;s.age=0;
  }else{actor.moving=actor.walking=false;actor.faceX=0;actor.faceY=1;actor.cafeDoorIdle=true;return true;}
 }
 const table=s.table,atTable=table?guests.filter(p=>layout.seats.some(q=>q.id===p.courtSeat&&q.table===table.id)):[];
 if(s.phase==='visit'){
  s.age+=dt;
  if(!open||!atTable.length||s.age>20){s.phase='return';s.walker={};}
  else if(walkToward(actor,s.walker,table.service,dt,blocked)){
   s.phase='greet';s.hold=10;actor.moving=actor.walking=false;actor.faceX=0;actor.faceY=-1;
   actor.speech='Bienvenue! A warm honey roll is one coin. Take your time.';
   for(const p of atTable){s.served.add(p.id);s.ready.add(p.id);}
  }
  return true;
 }
 if(s.phase==='greet'){
  for(const p of atTable){s.served.add(p.id);s.ready.add(p.id);}
  s.hold-=dt;
  if(!open||!atTable.length||s.hold<=0){s.phase='return';s.ready.clear();delete actor.speech;s.walker={};}
  else{actor.faceX=0;actor.faceY=-1;actor.moving=actor.walking=false;return true;}
 }
 if(s.phase==='return'){
  if(walkToward(actor,s.walker,door,dt,blocked)){reset();s.wait=2;return open;}
  return true;
 }
 return true;
}
