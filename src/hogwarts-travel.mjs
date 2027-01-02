import {rejectGiantEntry} from './strange-mushroom.mjs';
import {HOGWARTS_TUNNEL} from './hogwarts-tunnel.mjs';
import {HOGWARTS_APPROACH,CAMPUS_SIDE_DOORS} from './wild-north-geography.mjs';
import {SHACK_TRAPDOOR} from './hogsmeade-boggart.mjs';
import {HOGWARTS_GROUND_FLOOR,HOGWARTS_SECOND_FLOOR,HOGWARTS_TUNNEL_ROOM,hogwartsLocalPoint,hogwartsMap,hogwartsWorldPoint} from './hogwarts-layout.mjs';
import {spellTransition} from './portal-transition.mjs';
import {hogwartsStairCue} from './stair-step-sound.mjs';
import {syncStationAssets} from './railway-station.mjs';
import {switchWildLandsLayer} from './wild-lands-world.mjs';
import {placeWildTraveler,planWildGroundArrivals} from './wrong-turn-travel.mjs';
import {partyAtMovingStairGate} from './hogwarts-moving-stairs.mjs';
import {isHogwartsBalconyDropping} from './hogwarts-balcony-travel.mjs';
import {hogwartsGreenhouseMap,nearbyHogwartsGreenhouse} from './hogwarts-greenhouses.mjs';

const onFoot=p=>!p.room&&!p.trainRide&&!p.pirateRide&&!p.vehicleId&&!p.broomMount&&!p.wingHover&&!p.controlledFollowerId&&!p.ui?.carry;
const near=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const floorPort=(room,id)=>hogwartsMap(room)?.ports?.find(port=>port.id===id);
const getRoom=g=>g.trainTest?.design.activeRoom||null;

function nearestPort(g,p){
 if(!g.trainTest?.design.wildLands||p.hp<=0||p.ui||!onFoot(p)||p.swimming||p.jumpHeight>2)return null;
 const room=getRoom(g);
 const greenhouse=!room&&nearbyHogwartsGreenhouse(p);
 if(greenhouse)return {label:'Enter '+greenhouse.name,to:greenhouse.id,toPort:'door'};
 if(!room)for(const door of CAMPUS_SIDE_DOORS){
  const x=p.x-HOGWARTS_APPROACH.x-door.x,y=p.y-HOGWARTS_APPROACH.y-door.y;
  if(x*door.dx+y*door.dy>=0&&Math.hypot(x,y)<=46)
   return {label:'Enter the '+door.name,to:HOGWARTS_GROUND_FLOOR,toPort:door.id};
 }
 if(!room)return p.y>=HOGWARTS_APPROACH.y-9&&near(p,HOGWARTS_APPROACH)<=44?
  {label:'Enter Hogwarts through the main doors',to:HOGWARTS_GROUND_FLOOR,toPort:'grounds'}:null;
 const point=hogwartsLocalPoint(p);
 if(room===HOGWARTS_TUNNEL_ROOM){
  const {shack,castle}=HOGWARTS_TUNNEL.entrances;
  if(near(point,shack)<=60)return {label:'Climb to the Shrieking Shack',to:null,toPort:'shack'};
  if(near(point,castle)<=64)return {label:'Open the passage behind the statue',to:HOGWARTS_SECOND_FLOOR,toPort:'statue'};
  return null;
 }
 return hogwartsMap(room)?.ports.reduce((closest,port)=>{
  const distance=near(point,port);
  return distance<=(port.reach??37)&&(!closest||distance<closest.distance)?{...port,distance}:closest;
 },null);
}

export const hogwartsPrompt=(g,p)=>nearestPort(g,p)?.label.toUpperCase()||'';

function describeArrival(port){
 const side=CAMPUS_SIDE_DOORS.find(door=>door.id===port.id);
 if(side)return {room:null,anchor:{x:HOGWARTS_APPROACH.x+side.x+side.dx*32,y:HOGWARTS_APPROACH.y+side.y+side.dy*32}};
 if(port.toPort==='greenhouse-grounds'){
  const greenhouse=hogwartsGreenhouseMap(port.from);
  return greenhouse&&{room:null,anchor:greenhouse.door};
 }
 if(port.id==='grounds')return {room:null,anchor:{x:HOGWARTS_APPROACH.x,y:HOGWARTS_APPROACH.y+27}};
 if(port.to===HOGWARTS_TUNNEL_ROOM){
  const entrance=HOGWARTS_TUNNEL.entrances[port.toPort];
  return {room:port.to,anchor:hogwartsWorldPoint(entrance.spawn)};
 }
 if(port.toPort==='shack')return {room:null,anchor:{x:SHACK_TRAPDOOR.x,y:SHACK_TRAPDOOR.y-18}};
 const destination=floorPort(port.to,port.toPort);
 if(destination)return {room:port.to,anchor:hogwartsWorldPoint(destination.arrival)};
 return null;
}

function say(g,notice){
 const t=g.trainTest;
 t.notice=notice;t.noticeUntil=t.time+3;
 g.message?.(notice);
}

import {requestPartyTravel} from './party-travel.mjs';
function crossPassage(g,p,port,agreed=false){
 p.consumeInput=true;
 if(g.players.some(q=>!onFoot(q))){
  say(g,'Gather the explorers on foot before using the passage.');
  return true;
 }
 if(g.players.some(q=>isHogwartsBalconyDropping(g,q))){
  say(g,'Wait for the jumper to land.');
  return true;
 }
 if(!partyAtMovingStairGate(g,port)){
  say(g,'Gather everyone on this landing before using the doorway.');
  return true;
 }
 if(!agreed&&requestPartyTravel(g,p,'hogwarts:'+port.to,'use the passage together',()=>crossPassage(g,p,port,true)))return true;
 const dest=describeArrival(port),travellers=[p,...g.players.filter(q=>q!==p)];
 const arrivals=dest&&planWildGroundArrivals(g,dest.room,dest.anchor,travellers,96);
 if(!arrivals){
  say(g,'The passage needs a clear landing.');
  return true;
 }
 const t=g.trainTest;
 switchWildLandsLayer(g,dest.room);
 syncStationAssets(g);
 t.wildLandsOverview=false;t.noticeUntil=0;g.scenery=[];
 for(const [i,player] of travellers.entries())placeWildTraveler(g,player,{position:arrivals[i]});
 spellTransition(g,travellers,{sound:hogwartsStairCue(port)});
 g.persist?.();
 return true;
}

export function interactHogwarts(g,p){
 const port=nearestPort(g,p);
 if(port&&!getRoom(g)&&g.players.some(player=>rejectGiantEntry(g,player)))return true;
 return !!port&&crossPassage(g,p,port);
}

export const enterShackTunnel=(g,p)=>crossPassage(g,p,{to:HOGWARTS_TUNNEL_ROOM,toPort:'shack'});
