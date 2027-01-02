import {tickCharonFerry} from './charon-ferry.mjs';
import {expeditionPlayers,expeditionReality,enableExpeditionLayers} from './expedition-player-layers.mjs';
import {TWILIGHT_LIGHTHOUSE,twilightEdgeSample,TWILIGHT_WING_BEACON_DISTANCE} from './wildbound-twilight-edge.mjs';
import {playerHunterPets} from './hunter-pets.mjs';
import {VOID_DEED} from './museum-relic-items.mjs';

const dock={x:TWILIGHT_LIGHTHOUSE.x+170,y:TWILIGHT_LIGHTHOUSE.y-103};
export const SKIFF_ID='twilight-lantern-skiff';
const deedHolder=p=>p?.inventory?.some(item=>item?.type===VOID_DEED&&item.qty>0);
const identity=p=>p.profileId||p.id;
export const canPilotSkiff=(v,p)=>v.claimed&&v.fading==null&&deedHolder(p)&&identity(p)===v.owner;
export function visibleSkiff(g){
 const v=g.trainTest?.voidSkiff;
 return v&&!g.trainTest.design.activeRoom&&v.twilight===expeditionReality(g)?v:null;
}
function newSkiff(){
 return {...dock,name:'Charon',id:SKIFF_ID,voidSkiff:true,twilight:true,w:44,h:98,heading:Math.PI/2,
  hover:true,speed:0,maxSpeed:228,acceleration:140,reverseSpeed:78,coastDrag:2.25,seats:{},wake:[]};
}
export function releaseSkiffPets(p){
 for(const pet of playerHunterPets(p)){delete pet.skiffAboard;Object.assign(pet,{x:p.x,y:p.y});}
}
export function boardSkiffPets(p){
 for(const pet of playerHunterPets(p))Object.assign(pet,{x:p.x,y:p.y,skiffAboard:true,trainRide:null,swimming:false,moving:false});
}
export function tickSkiffOwnership(g,dt){
 const t=g.trainTest;
 if(!t?.design.wildLands||t.preparing||!['play','won'].includes(g.phase))return;
 tickCharonFerry(g,dt);
 const v=t.voidSkiff??=newSkiff();
 if(!v.claimed)return;
 const holder=expeditionPlayers(g).find(p=>identity(p)===v.owner);
 if(v.fading==null&&deedHolder(holder))return;
 if(v.fading==null){
  v.fading=1;v.speed=0;
  for(const p of expeditionPlayers(g))if(p.vehicleId===v.id){
   Object.assign(p,{vehicleId:null,vehicleSeat:null,moving:false});releaseSkiffPets(p);
  }
  v.seats={};v.occupiedBy=null;
  g.message?.('The lantern gutters. The skiff is returning to the Ferryman of the Veil.');
 }
 v.fading=Math.max(0,v.fading-dt);
 if(v.fading===0){t.voidSkiff=newSkiff();g.persist?.();}
}
export function tickSkiffEncounter(g,v){
 if(v.fading!=null||v.claimed)return;
 if(!g.players.some(p=>Math.hypot(p.x-v.x,p.y-v.y)<680))return;
 if(v.captainDefeated){
  if(!g.loot.some(l=>l.type===VOID_DEED&&l.source==='Ferryman of the Veil')){
   const drop=g.dropLoot(dock.x,dock.y+25,VOID_DEED,1,'Ferryman of the Veil',true);
   Object.assign(drop,{x:dock.x,y:dock.y+25});
  }
  return;
 }
 let captain=g.enemies.find(e=>e.skiffCaptain&&!e.defeated);
 if(!captain){
  captain={id:g.nextId++,kind:'skeleton_wizard',name:'Ferryman of the Veil',skiffCaptain:true,
   hp:135,maxHp:135,damage:17,speed:0,state:'hunt',aggro:true,faction:'enemy',faceX:0,faceY:1,
   equipment:{head:'warlock_hood',chest:'warlock_robe',hand1:'warlock_staff'},
   cooldown:1,step:0,timer:0,attack:0,flash:0};
  g.enemies.push(captain);
 }
 captain.x=v.x-27;captain.y=v.y-18;
}
export function claimSkiff(g,p,item){
 const v=visibleSkiff(g);
 if(v?.captainDefeated&&!v.claimed&&item.type===VOID_DEED&&item.source==='Ferryman of the Veil'){
  v.claimed=true;v.owner=identity(p);g.message?.('The lantern answers your deed. Take the wheel.');
 }
}
export function flySkiff(g,v,p,motion){
 p.x+=motion.dx;p.y+=motion.dy;
 const crew=expeditionPlayers(g).filter(q=>q.vehicleId===v.id);
 const edge=twilightEdgeSample(p.x,p.y);
 if(edge.signed<=-TWILIGHT_WING_BEACON_DISTANCE){
  enableExpeditionLayers(g);
  v.twilight=!v.twilight;
  // Emerge facing the shore so holding the throttle carries the crew clear.
  p.x=edge.x+edge.inwardX*16;p.y=edge.y+edge.inwardY*16;
  v.heading=Math.atan2(edge.inwardX,-edge.inwardY)+(v.speed<0?Math.PI:0);
  v.wake=[];for(const q of crew){q.twilightReality=v.twilight;delete q.twilightConsumption;}
  g.onSound?.('portal',p);
  g.message?.(v.twilight?'The lantern opens into Twilight.':'The ordinary stars return.');
 }
 v.x=p.x;v.y=p.y;
 for(const q of crew){q.x=v.x;q.y=v.y;boardSkiffPets(q);}
 if(Math.abs(v.speed)>6&&(!v.wake.length||Math.hypot(v.x-v.wake.at(-1).x,v.y-v.wake.at(-1).y)>7)){
  v.wake.push({x:v.x,y:v.y,at:g.time,heading:v.heading});if(v.wake.length>32)v.wake.shift();
 }
 if(edge.signed<=-TWILIGHT_WING_BEACON_DISTANCE)g.persist?.();
}

export function useCharonDeed(g,p,index){
 if(p.inventory[index]?.type!==VOID_DEED)return false;
 const v=g.trainTest?.voidSkiff;
 const notice=text=>{p.ui.notice=text;return true;};
 if(!v||!canPilotSkiff(v,p))return notice('The seal is cold. Seek the Ferryman at the Twilight lighthouse.');
 if(g.trainTest.design.activeRoom||p.room||p.nothingDesktop||p.trainRide||p.pirateRide||p.hp<=0)
  return notice('Call Charon from the open Wild Lands.');
 const twilight=expeditionReality(g,p);
 if(v.twilight===twilight&&Math.hypot(v.x-p.x,v.y-p.y)<140)return notice('Charon is already within hailing distance.');
 const heading=Math.atan2(p.faceX||0,-(p.faceY??1));
 const arrival=[0,Math.PI/2,-Math.PI/2,Math.PI].map(turn=>({
  x:p.x+Math.sin(heading+turn)*43,y:p.y-Math.cos(heading+turn)*43
 })).find(spot=>twilightEdgeSample(spot.x,spot.y).signed>-TWILIGHT_WING_BEACON_DISTANCE);
 if(!arrival)return notice('Move inside the veil to call Charon.');
 Object.assign(v,arrival,{twilight,heading,speed:0,moving:false,braking:false,wheelAngle:0,wake:[]});
 for(const q of expeditionPlayers(g))if(q.vehicleId===v.id){
  Object.assign(q,arrival,{twilightReality:twilight,swimming:false});
  delete q.twilightConsumption;boardSkiffPets(q);
 }
 p.ui=null;p.consumeInput=true;
 g.message?.('The seal glows. Charon appears beside you.');g.onSound?.('portal',v);g.persist?.();
 return true;
}
