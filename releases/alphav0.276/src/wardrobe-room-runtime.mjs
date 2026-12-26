import {enableExpeditionLayers,expeditionRoom,expeditionPlayers,withExpeditionTravellers,switchPartitionedExpeditionLayer} from './expedition-player-layers.mjs';
import {spellTransition} from './portal-transition.mjs';
import {WARDROBE_ROOM,WARDROBE_ROOM_LAYOUT,wardrobeRoomBlocked} from './wardrobe-room-layout.mjs';
import {WARDROBE_WILDS_SITE,wardrobeWildsPortalNear,wardrobeTumnusPrompt,interactWardrobeTumnus} from './wardrobe-wilds-site.mjs';
import {wardrobeLootPrompt,interactWardrobeLoot} from './wardrobe-loot.mjs';
import {wardrobeLucyPrompt,interactWardrobeLucy,tickWardrobeLucy,emoteWardrobeLucyLockedDoor} from './wardrobe-lucy.mjs';

export const WARDROBE_ARRIVAL=WARDROBE_ROOM_LAYOUT.arrival;
export const WARDROBE_HANDLE=WARDROBE_ROOM_LAYOUT.doorInteract;
export const WARDROBE_TEST_SWITCH=WARDROBE_ROOM_LAYOUT.testButton;
export const WARDROBE_SOUTH_DOOR=WARDROBE_ROOM_LAYOUT.southDoor;
export const inWardrobeRoom=(g,p)=>expeditionRoom(g,p)===WARDROBE_ROOM;
const dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
const available=p=>p?.hp>0&&!p.ui&&!p.room&&!p.trainRide&&!p.pirateRide&&!p.vehicleId&&!p.broomMount&&!p.wingHover&&!p.swimming&&!(p.jumpHeight>5);
export function wardrobeRoomState(g){
 const t=g.trainTest;
 return t.wardrobeRoom??={doorsOpen:true,lucyRevealed:false,lucyQuestOffered:false,lucyQuestComplete:false,roomMinutes:720,forcePortalUntil:0,visited:false};
}
export function wardrobeMagicActive(g){
 const t=g.trainTest,s=t?.wardrobeRoom;
 if(!s)return false;
 const m=((Number(s.roomMinutes)||0)%1440+1440)%1440;
 return (m>=780&&m<900)||Number(s.forcePortalUntil)>t.time;
}
export function wardrobeClockText(g){
 const m=Math.floor(wardrobeRoomState(g).roomMinutes)%1440;
 return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
}
export function advanceWardrobeClock(g,dt){
 if(!g.trainTest?.wardrobeRoom||!Number.isFinite(dt)||dt<0)return;
 const s=wardrobeRoomState(g);
 s.roomMinutes=((s.roomMinutes||0)+dt*3)%1440;
 if(s.doorMotion&&g.trainTest.time>=s.doorMotion.startedAt+s.doorMotion.duration)delete s.doorMotion;
 tickWardrobeLucy(g,dt);
}
export function insideWardrobe(p){
 return Math.abs(p.x-WARDROBE_ARRIVAL.x)<50&&p.y>=5301&&p.y<=5344;
}
function nearInsideHandle(p){return insideWardrobe(p)&&p.y<5332&&Math.abs(p.x-WARDROBE_ARRIVAL.x)>=27;}
function roomTarget(g,p){
 if(!available(p))return '';
 const s=wardrobeRoomState(g);
 if(s.doorsOpen&&wardrobeMagicActive(g)&&insideWardrobe(p)&&!nearInsideHandle(p))return 'Go through the wardrobe';
 if(dist(p,WARDROBE_SOUTH_DOOR)<30)return 'Try south door';
 if(dist(p,WARDROBE_TEST_SWITCH)<34)return 'Activate magical portal';
 if(nearInsideHandle(p)||(!s.doorsOpen&&insideWardrobe(p))||dist(p,WARDROBE_HANDLE)<27)return s.doorsOpen?'Close wardrobe doors':'Open wardrobe doors';
 const loot=wardrobeLootPrompt(g,p);if(loot)return loot;
 if(insideWardrobe(p)&&s.doorsOpen)return 'Close wardrobe doors';
 const lucy=wardrobeLucyPrompt(g,p);if(lucy)return lucy;
 return '';
}
export function wardrobePortalPrompt(g,p){
 if(inWardrobeRoom(g,p))return roomTarget(g,p);
 if(!available(p))return '';
 if(wardrobeWildsPortalNear(g,p))return 'Enter wardrobe world';
 return wardrobeTumnusPrompt(g,p)||'';
}
function doorState(g,open){
 const s=wardrobeRoomState(g);
 if(s.doorsOpen===open)return;
 s.doorMotion={from:s.doorsOpen?1:0,to:open?1:0,startedAt:g.trainTest.time,duration:.25};
 s.doorsOpen=open;
}
import {requestPartyTravel} from './party-travel.mjs';
function relocate(g,p,room,location,agreed=false){
 if(!agreed&&requestPartyTravel(g,p,'wardrobe:'+room,room?'enter the wardrobe room':'go through the wardrobe portal',party=>{
   for(const [i,q] of party.entries())relocate(g,q,room,i===0&&q===p?location:room?arrivalForRoom(g,q):{x:location.x+i*20,y:location.y+15},true);
 }))return;

 if(room===WARDROBE_ROOM){const s=wardrobeRoomState(g);doorState(g,true);s.visited=true;}
 enableExpeditionLayers(g);
 // Move the interacting player only, preserving the other players' rooms
 // and all actor layers. The existing co-op scene partition handles view and
 // simulation independently; entering or leaving is never a party teleport.
 withExpeditionTravellers(g,[p],()=>switchPartitionedExpeditionLayer(g,room));
 Object.assign(p,{x:location.x,y:location.y,faceX:0,faceY:1,ui:null,consumeInput:true,interactUsed:true,
  swimming:false,underBridge:false,trainDeck:false,trainGround:0,trainVisualLift:0,groundHeight:0,
  jumpHeight:0,jumpVelocity:0,wingHover:false,charge:0,attack:0,moving:false,walking:false,
  slideX:0,slideY:0,dashTime:0,dashRecovery:0,quicksandUnder:false,sink:0});
 for(const k of ['trainRide','pirateRide','mountainDescent','peakFlight','redwoodTier','redwoodFall','trainPetHop','divingBoardSupport'])delete p[k];
 if(!room)g.message?.('Cold air and snow greet you at the lamppost.');
 g.trainTest.wildLandsOverview=false;spellTransition(g,p);g.onSound?.('door',p);g.persist?.();
}
function arrivalForRoom(g,p){
 const occupants=expeditionPlayers(g).filter(q=>q!==p&&inWardrobeRoom(g,q));
 for(const [dx,dy] of [[0,0],[-21,12],[21,12],[0,30],[-26,36],[26,36]]){
  const q={x:WARDROBE_ARRIVAL.x+dx,y:WARDROBE_ARRIVAL.y+dy};
  if(!occupants.some(a=>dist(a,q)<18)&&!wardrobeRoomBlocked(q.x,q.y,8,{doorsOpen:true},p))return q;
 }
 return {x:WARDROBE_HANDLE.x,y:WARDROBE_HANDLE.y+25};
}
export function interactWardrobePortal(g,p){
 if(!available(p))return false;
 if(inWardrobeRoom(g,p)){
  const s=wardrobeRoomState(g),target=roomTarget(g,p);
  if(target==='Go through the wardrobe'){
   const loc=WARDROBE_WILDS_SITE.arrival;
   relocate(g,p,null,loc);return true;
  }
  if(target==='Try south door'){
   s.southRattleAt=g.trainTest.time;g.message?.('Locked.');g.onSound?.('door',p);emoteWardrobeLucyLockedDoor(g,p);return true;
  }
  if(target==='Activate magical portal'){
   s.forcePortalUntil=g.trainTest.time+90;g.message?.('The wardrobe shimmers. Open its doors to see the other world.');
   g.onSound?.('ui',p);g.persist?.();return true;
  }
  if(target==='Close wardrobe doors'){
   const occupants=expeditionPlayers(g).filter(q=>inWardrobeRoom(g,q));
   if(occupants.some(q=>!wardrobeRoomBlocked(q.x,q.y,7,s,q)&&wardrobeRoomBlocked(q.x,q.y,7,{...s,doorsOpen:false},q))){
    g.message?.('Someone is in the doorway.');return true;
   }
   doorState(g,false);
   if(!s.lucyRevealed){s.lucyRevealed=true;g.message?.('A little girl gasps beside the wardrobe!');}
   g.onSound?.('door',p);g.persist?.();return true;
  }
  if(target==='Open wardrobe doors'){
   doorState(g,true);g.onSound?.('door',p);g.persist?.();return true;
  }
  if(target.startsWith('Pick up '))return interactWardrobeLoot(g,p);
  return interactWardrobeLucy(g,p);
 }
 if(wardrobeWildsPortalNear(g,p)){

  // Keep the return gate safe on all visits, including first entry outside
  // the room's 13:00–15:00 window. The test switch is always available.
  relocate(g,p,WARDROBE_ROOM,arrivalForRoom(g,p));return true;
 }
 return interactWardrobeTumnus(g,p);
}

