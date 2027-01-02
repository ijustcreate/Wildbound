import {beginBoardDisplacementTutorial} from './board-displacement-tutorial.mjs';
import {applyTimedStatus} from './timed-status.mjs';
import {requestPartyTravel,togetherParty} from './party-travel.mjs';
import {BOARD_FINALE_EVENT,boardFinaleHoldLabel} from './board-finale-art.mjs';
import {awardHomeChest} from './treasure-workshop.mjs';
import {onCourt} from './maple-court.mjs';
import {syncCourtCars} from './maple-court-life.mjs';
import {firstHunt,revealFinalGround} from './final-expedition.mjs';
import {boardReadingActive,dismissBoardResult,tickBoardSequence} from './board-sequence.mjs';
import {wildHomestead,wildHomesteadAt,wildHomesteadBoardTable} from './wild-homestead-layout.mjs';
import {WILD_LANDS_STOPS,wildLandsSurfaceAt} from './wild-lands-world.mjs';
import {spellTransition} from './portal-transition.mjs';
import {spawnBoardCardActor,spawnHomesteadBoardEncounter} from './wild-biome-spawns.mjs';
import {actionInputLabel} from './action-prompts.mjs';
import {boardTableSupport} from './board-table.mjs';
import {expeditionPlayers} from './expedition-player-layers.mjs';
import {markWildboundPorted} from './classic-discovery.mjs';

import {boardSites,drawWildBoardCard,wildBoardCards,wildBoardPortal} from './wild-board-cards.mjs';
import {beginBoardEncounter,boardLanding,inBoardRoom,moveBoardTraveler,tickBoardEncounters} from './wild-board-encounters.mjs';

import {siegeSizes,hordeSites} from './zombie-horde.mjs';
export function startHouseHorde(g,ownerId,total,stress=false){
 const t=g.trainTest,b=t?.design.wildLands&&wildHomesteadBoardTable(t.design);
 const p=g.players.find(a=>a.id===ownerId&&available(a));
 if(!b||!p||p.trainRide||distance(p,center(b))>780)return {ok:false,message:'Return to the Wild Lands homestead on foot first.'};
 if(!siegeSizes.includes(total)&&!(stress&&[200,500].includes(total)))return {ok:false,message:'Unknown horde size.'};
 if(t.homesteadBoard?.quests?.some(q=>q.horde&&!q.done))return {ok:false,message:'Finish the current zombie siege first.'};
 const base=wildBoardCards.find(c=>c.id==='wild-4');
 if(!base||!g.enemies||!g.players.length)return {ok:false,message:'The zombie card is unavailable.'};
 const home=center(b),sites=hordeSites(g,home,total);
 if(sites.length!==total)return {ok:false,message:'Only '+sites.length+' clear sites around the house.'};
 const size=total===100&&!stress?25:total;
 const card={...base,name:base.name+' · '+total,steps:['Repel '+total+' zombies'],actors:[],
  siege:{sites,total,size,wave:0,sent:0,next:0}};
 const board=t.homesteadBoard??=initialize(g);
 const quest=beginBoardEncounter(g,board,card,home,p.id,home);
 g.persist?.();
 return {ok:true,quest,message:card.name+(size<total?' · Four waves of 25':' · Defend the house')};
}

const FINISH=48, SUCTION_SECONDS=.76;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const center=b=>({x:b.x+b.w/2,y:b.y+b.h/2});
const present=p=>!p.spectator&&!p.disconnected&&!p.lobbyDisconnected&&!p.unavailable;
const available=p=>p.hp>0&&present(p);
const boardPlayers=g=>expeditionPlayers(g).filter(g.trainTest?.finalGame?present:available);
const pawns=g=>boardPlayers(g).map(({id,device,name,color,hp})=>({id,device,name,color,hp,progress:0,boardProgress:0,rolls:0}));
const canContinue=(g,s)=>s.pawns.some(q=>q.progress<FINISH&&boardPlayers(g).some(p=>p.id===q.id));
const canCall=(g,s)=>s.pawns.some(q=>q.progress>=FINISH&&boardPlayers(g).some(p=>p.id===q.id&&available(p)));
const restartable=(g,s)=>s.winnerId!=null||!canContinue(g,s)&&!canCall(g,s);

function nearBoard(g,p,b=wildHomesteadBoardTable(g.trainTest?.design)){
 const d=g.trainTest?.design;
 return b&&available(p)&&!p.trainRide&&!p.pirateRide&&!p.vehicleId&&!p.broomMount&&!p.wingHover&&!p.room&&!p.swimming&&!p.bedRest&&
  wildHomesteadAt(d,p.x,p.y)&&distance(p,center(b))<=68;
}
const access=(g,p)=>nearBoard(g,p)&&!(p.jumpHeight>2);

function followableRing(g,p){
 if(togetherParty(g))return null;
 const t=g.trainTest,s=t?.homesteadBoard,ring=s?.follow;
 if(!ring||t.time>=ring.until||p.ui||!nearBoard(g,p)||ring.pulls?.some(pull=>pull.playerId===p.id))return null;
 const quest=s.quests?.find(q=>q.group===ring.group);
 return quest&&!quest.travelers.includes(p.id)?ring:null;
}

export function homesteadBoardFollowPrompt(g,p){
 const ring=followableRing(g,p);
 if(!ring)return '';
 return actionInputLabel(g,p,'portal')+' · Follow portal / Jump onto board · '+Math.ceil(ring.until-g.trainTest.time)+'s';
}

export function tryFollowHomesteadBoard(g,p,{pressed=false,jumped=false}={}){
 const ring=followableRing(g,p);
 if(!ring)return false;
 const table=wildHomesteadBoardTable(g.trainTest.design),support=boardTableSupport(g,p.x,p.y);
 const overTable=support===table.surfaceHeight&&(
  (p.jumpHeight||0)>=support||p.groundHeight===support&&(jumped||p.landTime>0));
 if(!pressed&&!overTable)return false;
 (ring.pulls??=[]).push({playerId:p.id,fromX:p.x,fromY:p.y-((p.jumpHeight||p.groundHeight)||0),startsAt:g.trainTest.time});
 g.onSound?.('portal',p);
 g.persist?.();
 return true;
}

function initialize(g){
 return {pawns:pawns(g),turnOrder:[],turn:0,round:1,locked:false,roll:null,rollCooldown:0,event:null};
}

function nativeView(g,s){
 const view=Object.assign(Object.create(Object.getPrototypeOf(g)),s,{
  players:s.pawns,phase:'play',enemies:[],worldTravel:null,houseWorldsEnabled:false,
  diceCount:g.diceCount,eventDuration:g.eventDuration,random:()=>g.random(),
  message:text=>g.message?.(view.roll?.centerLanding?
   'Center reached! Hold E / Xbox Y / Switch X / Touch Interact to shout WILDBOUND!':text),onSound:(cue,actor)=>g.onSound?.(cue,g.players.find(p=>p.id===actor?.id)||actor),
  spawnEvent(){resolveLanding(g,s,this);},
 });
 return view;
}

function sync(s,view){
 for(const key of ['turnOrder','turn','round','locked','roll','rollCooldown','event','eventTime','repeatTurnPlayerId'])s[key]=view[key];
}

function whoseTurn(s){
 if(s.repeatTurnPlayerId!=null)return s.pawns.find(p=>p.id===s.repeatTurnPlayerId);
 return s.locked?s.pawns.find(p=>p.id===s.turnOrder[s.turn]):null;
}

export function fallenBoardRoller(g){
 const s=g.trainTest?.homesteadBoard;
 if(!g.trainTest?.finalGame||!s||s.roll||s.portal||s.winnerId!=null)return null;
 const party=boardPlayers(g),turn=whoseTurn(s);
 if(turn)return party.find(p=>p.id===turn.id&&p.hp<=0)||null;
 if(s.locked)return null;
 const remaining=party.filter(p=>s.pawns.some(q=>q.id===p.id&&q.progress<FINISH)&&!s.turnOrder.includes(p.id));
 return remaining.length&&remaining.every(p=>p.hp<=0)?remaining[0]:null;
}

const waitingFor=player=>`It’s ${player.name}’s turn · Waiting for resurrection`;

function trimTurn(g,s){
 if(s.roll||s.portal)return;
 if(!canContinue(g,s))return;
 const eligible=new Set(boardPlayers(g).map(p=>p.id));
 if(s.repeatTurnPlayerId!=null&&!eligible.has(s.repeatTurnPlayerId))s.repeatTurnPlayerId=null;
 for(let i=0;s.locked&&i<s.turnOrder.length;i++){
  const next=whoseTurn(s);if(next&&eligible.has(next.id)&&next.progress<FINISH)break;
  s.turn++;if(s.turn>=s.turnOrder.length){s.turn=0;s.round++;}
 }
 if(!s.locked&&s.pawns.filter(p=>eligible.has(p.id)&&p.progress<FINISH).every(p=>s.turnOrder.includes(p.id))){
  for(const p of s.pawns)if(!s.turnOrder.includes(p.id))s.turnOrder.push(p.id);
  s.locked=true;s.turn=0;s.round++;
  trimTurn(g,s);
 }
}

const turnWarnings=new WeakMap();
function wrongTurn(s,p){
 const owner=s.roll?.playerId??whoseTurn(s)?.id;
 return owner!=null?owner!==p.id:!s.locked&&s.turnOrder.includes(p.id);
}
function warnTurn(g,p){
 turnWarnings.set(p,g.trainTest.time+2);
 g.message?.("It's not your turn.");
}
export function homesteadBoardPrompt(g,p){
 if(!access(g,p))return '';
 const s=g.trainTest.homesteadBoard;
 if(onCourt(g.trainTest))return 'READ THE RULES · PLAY WILDBOUND';
 if(!s||!s.roll&&!s.portal&&restartable(g,s))return 'PLAY WILDBOUND';
 if(s.finale){const owner=g.players.find(a=>a.id===s.finale.owner);return boardFinaleHoldLabel({players:[owner].filter(Boolean),finale:s.finale},globalThis.document?.body?.classList.contains('touch-input-enabled'))+' · SHOUT WILDBOUND!';}
 if(turnWarnings.get(p)>g.trainTest.time&&wrongTurn(s,p))return "It's not your turn.";
 if(s.portal)return '';
 if(s.follow)return '';
 if(s.roll)return 'WILDBOUND · DICE ROLLING';
 const fallen=fallenBoardRoller(g);if(fallen)return waitingFor(fallen);
 if(s.pawns.some(q=>q.id===p.id&&q.progress>=FINISH))return 'SHOUT WILDBOUND!';
 if(!canContinue(g,s))return 'WILDBOUND · A PAWN REACHED THE CENTER';
 const owner=whoseTurn(s);
 if(owner&&owner.id!==p.id)return 'WILDBOUND · '+owner.name.toUpperCase()+'’S TURN';
 return 'WILDBOUND · ROLL DICE';
}

function insideHouse(g,p){
 return available(p)&&!p.room&&!p.wildLandsRoom&&!p.twilightReality&&!p.trainRide&&!p.vehicleId&&!p.swimming&&
  wildHomestead(g.trainTest.design).floors.some(f=>p.x>=f.x&&p.x<f.x+f.w&&p.y>=f.y&&p.y<f.y+f.h);
}
function invitePlayers(g,p){
 const t=g.trainTest,party=expeditionPlayers(g).filter(q=>!q.spectator);
 const missing=party.filter(q=>!insideHouse(g,q));
 if(missing.length){
  t.notice='Gather everyone inside the house · Waiting for '+missing.map(q=>q.name).join(', ');
  t.noticeUntil=t.time+5;return true;
 }
 // Keep consent transient. Loading a save always requires fresh input.
 t.boardInvitation??={owner:p.id,players:party.map(q=>q.id),ready:new Set(),released:new Set()};
 return true;
}

export function boardInvitationButtons(p,input={}){
 return p.device==='keyboard'?{accept:!!(input.interact||input.use),cancel:!!(input.jump||input.close)}:
  {accept:!!input.use,cancel:!!input.close};
}
function endInvitation(t,party){
 t.boardInvitationRelease=new Set(party.map(q=>q.id));delete t.boardInvitation;
}
// Swallow gameplay input from the closing face buttons until each member
// releases. This prevents A from jumping and B from looting on dismissal.
export function releaseBoardInvitationInputs(g,inputs){
 const t=g.trainTest,held=t?.boardInvitationRelease;
 if(!held?.size||t.boardInvitation)return inputs;
 const filtered={...inputs};
 for(const p of g.players){
  if(!held.has(p.id))continue;
  const input=inputs[p.device]||{};
  if(input.use||input.close||input.interact||input.jump||input.loot||input.attack)filtered[p.device]={};
  else held.delete(p.id);
 }
 if(!held.size)delete t.boardInvitationRelease;
 return filtered;
}
export function tickBoardInvitation(g,inputs){
 const t=g.trainTest,s=t?.boardInvitation;
 if(!s)return false;
 const party=expeditionPlayers(g).filter(q=>!q.spectator),owner=party.find(q=>q.id===s.owner);
 if(!owner||!access(g,owner)||s.players.length!==party.length||party.some(q=>!s.players.includes(q.id)||!insideHouse(g,q))){
  endInvitation(t,party);return true;
 }
 let cancel=false;const pointer=s.pointer;delete s.pointer;
 for(const q of party){
  const input=inputs[q.device]||{};
  t.previous.set(q.id,{...input});
  const buttons=boardInvitationButtons(q,input);
  if(!buttons.accept&&!buttons.cancel)s.released.add(q.id);
  if(pointer?.id===q.id){if(pointer.command==='cancel')cancel=true;else if(pointer.command==='accept')s.ready.add(q.id);}
  if((buttons.accept||buttons.cancel)&&s.released.delete(q.id)){
   if(buttons.cancel)cancel=true;else s.ready.add(q.id);
  }
 }
 if(cancel){endInvitation(t,party);return true;}
 if(party.every(q=>s.ready.has(q.id))){
  endInvitation(t,party);
  t.finalGame.neighborhood=false;
  syncCourtCars(g);
  t.notice='The mist closes around the house.';t.noticeUntil=t.time+3;
  interactHomesteadBoard(g,owner);
 }
 return true;
}

function awardBoardVictory(g,p){
 // A completed Wildbound game qualifies every participant, including players
 // who did not reach the center. Keep the existing per-character save flag.
 if(g.trainTest.finalGame){
  const participants=new Set(g.trainTest.homesteadBoard?.pawns.map(pawn=>pawn.id)||[p.id]);
  for(const player of expeditionPlayers(g))if(participants.has(player.id))player.wildboundWon=true;
  p.wildboundWon=true;
 }
 awardHomeChest(g,boardPlayers(g));
}

function returnToMaple(g,winner){
 const t=g.trainTest,final=t.finalGame;
 if(!final)return;
 // Reset the expedition mist while retaining the neighborhood and its discoveries.
 Object.assign(final,{neighborhood:true,opened:false,lionDrawn:false,cells:{},last:{}});
 delete final.boardArrival;
 syncCourtCars(g);
 const party=boardPlayers(g);
 const floors=wildHomestead(t.design).floors;
 for(const friend of party){
  if(friend===winner||insideHouse(g,friend))continue;
  const spot=boardLanding(g,winner,28,at=>
   floors.some(f=>at.x>=f.x&&at.x<f.x+f.w&&at.y>=f.y&&at.y<f.y+f.h)&&
   party.every(other=>other===friend||distance(other,at)>=22));
  friend.vehicleId=null;
  friend.twilightReality=false;
  moveBoardTraveler(g,friend,spot||{x:winner.x,y:winner.y});
 }
 t.notice=winner.name+' unlocked The Wilds in the lobby. Treasure awaits beside the board.';
 t.noticeUntil=t.time+6;
}

export function interactHomesteadBoard(g,p){
 if(!access(g,p))return false;
 if(onCourt(g.trainTest))return invitePlayers(g,p);
 const t=g.trainTest;
 let s=t.homesteadBoard;
 if(s?.finale||s?.portal||s?.follow)return true;
 if(s?.roll){
  if(wrongTurn(s,p))warnTurn(g,p);
  return true;
 }
 const fallen=fallenBoardRoller(g);
 if(fallen){g.message?.(waitingFor(fallen));return true;}
 if(!s||restartable(g,s))s=t.homesteadBoard={...initialize(g),encounter:s?.encounter,quests:s?.quests,cardHistory:s?.cardHistory};
 else if(s.pawns.some(q=>q.id===p.id&&q.progress>=FINISH)){
  awardBoardVictory(g,p);
  s.winnerId=p.id;s.event={name:'WILDBOUND!',tip:`${p.name} reached the center.`};s.eventTime=5;
  g.message?.(`${p.name} calls WILDBOUND and wins! Treasure awaits beside the board.`);
  returnToMaple(g,p);
  g.persist?.();return true;
 }
 if(!s.pawns.some(q=>q.id===p.id))s.pawns.push(...pawns(g).filter(q=>q.id===p.id));
 if(s.locked&&!s.turnOrder.includes(p.id))s.turnOrder.push(p.id);
 trimTurn(g,s);
 if(wrongTurn(s,p)){warnTurn(g,p);return true;}
 const view=nativeView(g,s),pawn=s.pawns.find(q=>q.id===p.id);
 if(view.hitTable(pawn)){

  s.event=null;view.event=null;sync(s,view);g.persist?.();
 }
 return true;
}

function safeDestination(g,x,y){
 const d=g.trainTest.design;
 if(x<100||y<100||x>d.width-100||y>d.height-100||wildHomesteadAt(d,x,y,160))return false;
 if(g.players.some(p=>available(p)&&distance(p,{x,y})<80)||g.enemies.some(e=>e.hp>0&&distance(e,{x,y})<90))return false;
 return [[0,0],[24,0],[-24,0],[0,24],[0,-24]].every(([dx,dy])=>
  wildLandsSurfaceAt(d,x+dx,y+dy)==='grass'&&!g.blocked(x+dx,y+dy,10,false,false,false,0,0,false,{x,y}));
}

function findDestination(g){
 const stops=(g.trainTest.design.wildStops||WILD_LANDS_STOPS).filter(s=>s.id!=='house');
 const start=Math.floor(g.random()*stops.length), side=g.random()<.5?-1:1;
 for(let i=0;i<stops.length;i++){
  const s=stops[(start+i)%stops.length],shift=Math.floor(g.random()*7);
  for(const direction of [side,-side])for(let j=0;j<7;j++){
   const x=s.x+direction*(145+(j+shift)%7*57),y=s.y-150-(j+shift)%3*66;
   if(safeDestination(g,x,y))return {x,y,name:s.name};
  }
 }
 return null;
}

function resolveLanding(g,s,view){
 const b=wildHomesteadBoardTable(g.trainTest.design),r=view.roll,p=g.players.find(q=>q.id===r.playerId&&available(q));
 if(!b||!p)return;
 const final=g.trainTest.finalGame;
 const travel=wildBoardPortal.travelTotals.includes(r.total);
 const openingLion=final&&!final.lionDrawn;
 const lionCard=openingLion&&{id:'piano-lion',site:'home',name:'The Lion',mode:'defeat',actors:['lion'],
  verse:'A golden mane stirs on the keys.\nBring the lion to its knees.',steps:['Defeat the lion.']};
 let card=openingLion&&!travel?lionCard:travel&&s.forecast&&boardSites[s.forecast.site]?s.forecast:drawWildBoardCard(g,s,travel);
 if(travel&&final&&!final.opened)card=structuredClone(firstHunt);
 if(openingLion){
  final.lionDrawn=true;
  // A transport roll still opens its well. Stage the house encounter before
  // transport so companions who stay behind experience the same opening.
  if(travel)beginBoardEncounter(g,s,lionCard,center(b),p.id,center(b));
 }
 if(travel)delete s.forecast;
 if(!card)return;
 const home=center(b);let site=boardSites[card.site],destination=null;
 if(travel){
  const checked=new Set();
  for(let i=0;i<wildBoardCards.length;i++){
   if(!checked.has(card.site)){
    checked.add(card.site);site=boardSites[card.site];
    destination=inBoardRoom(g,site.room,()=>boardLanding(g,site));if(destination)break;
   }
   const next=wildBoardCards.find(c=>c.site!=='home'&&!checked.has(c.site)&&!(c.mode==='mireheart'&&g.trainTest.wildSlimeHollow?.cleared));
   if(!next)break;
   card=structuredClone(next);s.cardHistory??=[];s.cardHistory.push(card.id);
  }
 }
 const danger=['challenge','defeat','survive','mireheart'].includes(card.mode);
 view.event={emblem:danger?'danger':travel||card.mode==='trail'?'discovery':'ordinary',name:card.name,tip:card.hazard==='lightning'?'Carry one lightning rod outside and place it in the yard':card.steps[0],verse:card.verse,destination:travel?site.name:null,cardId:card.id};
 if(openingLion&&travel){
  view.event.name=lionCard.name;
  view.event.verse=lionCard.verse;
  view.event.tip='Lion at home · '+card.steps[0];
 }
 if(travel&&destination&&[5,8].includes(r.total)){
  const roll=r.total===5?'a five':'an eight';
  view.event.verse=`You rolled ${roll}. Face the trial beyond the gate.\nReturn to the board before it’s too late.`;
 }
 if(!travel){r.homeCard={card,home,playerId:p.id};return;}
 if(!destination){view.event.destination=null;view.event.tip='Travel blocked · '+site.name;return;}
 s.portal={playerId:p.id,fromX:p.x,fromY:p.y,startsAt:g.trainTest.time+wildBoardPortal.revealSeconds,...destination,timing:{...wildBoardPortal},site:{...site},name:site.name,room:site.room||null,card,home};
 g.message?.(card.name+' · '+site.name);

}

export function homesteadBoardHolds(g,p){
 const t=g.trainTest,s=t?.homesteadBoard;
 return !!s&&!t.design.activeRoom&&(s.portal?.playerId===p.id||s.follow?.pulls?.some(pull=>pull.playerId===p.id)||
  s.roll?.playerId===p.id&&(!s.roll.resolved||s.finale));
}

export function homesteadBoardView(g,closeup=false){
 const t=g.trainTest;
 if(!t?.design.wildLands||(t.design.activeRoom&&!(closeup&&boardReadingActive(g))))return null;
 const s=t.homesteadBoard;
 const roll=closeup&&(s?.portal&&t.time>=s.portal.startsAt||s?.roll?.teleported)?null:s?.roll||null;
 if(closeup&&!roll)return null;
 const owner=g.players.find(p=>p.id===s?.finale?.owner);
 return {...s,...(s?.finale?{event:BOARD_FINALE_EVENT,finaleControlFamily:owner?.controllerFamily,finaleDevice:owner?.device}:{}),players:s?.pawns||pawns(g),roll,time:g.time,generatedEnvironment:'forest'};
}

export function dismissHomesteadBoardResult(g){
 const t=g.trainTest,s=t?.homesteadBoard;
 if(!t?.design.wildLands||!s?.roll?.resolved||s.portal||s.finale||s.roll.centerLanding||s.roll.teleported)return false;
 // A second local player can own the currently focused interior layer while
 // the roller remains at the surface board. Dismiss in the roller's world.
 if(t.design.activeRoom)return boardReadingActive(g)?inBoardRoom(g,null,()=>dismissHomesteadBoardResult(g)):false;
 const view=nativeView(g,s),result=s.roll;
 if(!dismissBoardResult(view))return false;
 sync(s,view);
 beginHomeResult(g,s,result);
 g.persist?.();
 return true;
}

function beginHomeResult(g,s,roll){
 if(!roll.homeCard)return;
 const {card,home,playerId}=roll.homeCard;delete roll.homeCard;
 beginBoardEncounter(g,s,card,home,playerId,home);
}

export function homesteadBoardSuction(g,playerId){
 const t=g.trainTest,s=t?.homesteadBoard;
 if(!t||t.design.activeRoom)return null;
 const portal=playerId==null||s?.portal?.playerId===playerId?s?.portal:s?.follow?.pulls?.find(pull=>pull.playerId===playerId);
 if(!portal||t.time<portal.startsAt){
  if(playerId!=null)return null;
  const ring=s?.follow||s?.burst;if(!ring)return null;
  const table=wildHomesteadBoardTable(t.design);
  return table&&{table,...center(table),u:1,ring,remaining:Math.max(0,ring.until-t.time),burst:!s.follow};
 }
 const table=wildHomesteadBoardTable(t.design);
 if(!table)return null;
 const {x,y}=center(table),u=Math.max(0,Math.min(1,(t.time-portal.startsAt)/(portal.timing?.suctionSeconds||SUCTION_SECONDS)));
 const pull=u*u*(3-2*u);
 return {table,color:portal.site?.color||boardSites[portal.card?.site]?.color||s.follow?.color,playerId:portal.playerId,x,y,u,actorX:portal.fromX+(x-portal.fromX)*pull,actorY:portal.fromY+(y-portal.fromY-table.surfaceHeight)*pull-24*Math.sin(Math.PI*u),scale:1-.85*pull};
}

// Advance only the board. Called by the exclusive reader before world ticks
// and by the original portal suction path after the closeup has disappeared.
function advanceHomesteadRoll(g,s,dt,inputs){
 let dismissedPlayerId;
  const view=nativeView(g,s),wasResolved=s.roll.resolved,oldRoll=s.roll;
  const pawn=s.pawns.find(p=>p.id===oldRoll.playerId);
  const player=g.players.find(p=>p.id===oldRoll.playerId);
  const input=player&&available(player)&&inputs[player.device];
  if(pawn&&player)pawn.device=player.device;
  // The portal hides the closeup and runs to completion independently.
  const controls=input&&!s.portal&&!oldRoll.teleported?{[player.device]:{...input,use:input.use||input.interact||input.close}}:{};
  if(s.portal?.card&&oldRoll.resolved)oldRoll.elapsed=Math.min(oldRoll.elapsed,oldRoll.landingAt+.5);
  tickBoardSequence(view,dt,controls);sync(s,view);
  if(oldRoll.centerLanding&&!wasResolved&&s.roll){
   s.finale={owner:oldRoll.playerId,age:0,hold:0,released:false};
   s.event={...BOARD_FINALE_EVENT};
  }
  if(!s.roll){dismissedPlayerId=oldRoll.playerId;beginHomeResult(g,s,oldRoll);}
  if(wasResolved!==oldRoll.resolved||!s.roll)g.persist?.();
 return dismissedPlayerId;
}
export function tickHomesteadBoardRead(g,dt,inputs={}){
 if(!g.trainTest||!boardReadingActive(g))return false;
 const t=g.trainTest,s=t.homesteadBoard;
 const elapsed=Math.max(0,Math.min(dt,.05));
 // The portal's existing startsAt is a world-clock value. Move its deadline
 // toward the frozen clock instead of moving the world through the reading.
 // The existing UI computes reveal age from that deadline and the portal
 // starts suction on the next simulation tick, with the normal full duration.
 if(s.portal&&s.roll.resolved){
  s.portal.startsAt=Math.max(t.time,s.portal.startsAt-elapsed);
  s.roll.elapsed=Math.min(s.roll.elapsed+elapsed,s.roll.landingAt+.5);
  if(s.portal.startsAt<=t.time)g.persist?.();
 }else inBoardRoom(g,null,()=>{
  if(s.finale)tickHomesteadBoard(g,elapsed,inputs);
  else advanceHomesteadRoll(g,s,elapsed,inputs);
 });
 return true;
}

export function tickHomesteadBoard(g,dt,inputs={}){
 const t=g.trainTest,s=t?.homesteadBoard;
 if(!s)return;
 if(s.finale&&!t.design.activeRoom){
  const f=s.finale,p=g.players.find(a=>a.id===f.owner);
  if(!p||!available(p)){s.roll=null;delete s.finale;return;}
  f.age+=dt;
  if(s.roll)s.roll.elapsed+=dt;
  const held=inputs[p.device]?.interact;
  if(!f.released){
   f.hold=held?Math.min(1,f.hold+dt/1.15):0;
   if(f.hold>=1){
    f.released=true;f.after=0;s.winnerId=p.id;
    awardBoardVictory(g,p);
    g.onSound?.('wildboundCall',p);g.onSound?.('portal',p);
    g.message?.(p.name+' calls WILDBOUND!');
    g.persist?.();
   }
  }else{
   f.after+=dt;
   if(f.after<1.65){
    const board=wildHomesteadBoardTable(t.design);
    if(board&&f.after>.3){
     const home=center(board),pull=1-Math.exp(-dt*(2+f.after*3));
     for(const actor of g.enemies)if(actor.fromWildboundBoard){
      actor.x+=(home.x-actor.x)*pull;actor.y+=(home.y-actor.y)*pull;
      applyTimedStatus(actor,'stun',.15);
     }
    }
    return;
   }
   for(const room of new Set([null,...(s.quests||[]).map(q=>q.room)]))inBoardRoom(g,room,()=>{
    g.enemies=g.enemies.filter(e=>!e.fromWildboundBoard&&!(s.quests||[]).some(q=>q.group===e.group));
   });
   for(const layer of Object.values(t.expeditionRoomActors||{})){
    if(layer.enemies)layer.enemies=layer.enemies.filter(e=>!e.fromWildboundBoard);
   }
   delete s.follow;delete s.burst;s.quests=[];s.roll=null;delete s.finale;
   spellTransition(g,[p.id],{effect:'portkey'});
   returnToMaple(g,p);
   g.message?.(t.finalGame?t.notice:'Open your treasure chest beside the board.');g.persist?.();
  }
  return;
 }
 tickBoardEncounters(g,s,dt,inputs);
 if(s.burst&&s.burst.until<=t.time)delete s.burst;
 if(togetherParty(g)&&s.follow?.pulls?.length)delete s.follow.pulls;
 if(s.follow?.pulls?.length&&!t.design.activeRoom){
  const ring=s.follow,quest=s.quests?.find(q=>q.group===ring.group);
  const count=ring.pulls.length;
  ring.pulls=ring.pulls.filter(pull=>{
   if(t.time-pull.startsAt<SUCTION_SECONDS)return true;
   const p=g.players.find(p=>p.id===pull.playerId);
   if(!quest||!p||!available(p)||quest.travelers.includes(p.id))return false;
   const landing=inBoardRoom(g,quest.room,()=>boardLanding(g,quest,32));
   if(landing){
    moveBoardTraveler(g,p,{...landing,room:quest.room});
    if(g.trainTest.finalGame)markWildboundPorted(p);
    beginBoardDisplacementTutorial(g,p);
    quest.travelers.push(p.id);
   }else g.message?.('No clear landing. The portal remains open.');
   return false;
  });
  if(!ring.pulls.length)delete ring.pulls;
  if((ring.pulls?.length||0)!==count)g.persist?.();
 }
 if(s.follow&&t.time>=s.follow.until&&!s.follow.pulls?.length){
  const ring=s.follow;delete s.follow;
  inBoardRoom(g,null,()=>{
   const table=wildHomesteadBoardTable(t.design);if(!table)return;
   const home=center(table);
   if(ring.closing==='slimes'||ring.closing==='brine'){
    const count=ring.closing==='slimes'?2:1;
    for(let i=0;i<count;i++){
     const spot=boardLanding(g,home,45+i*30);
     if(spot)spawnBoardCardActor(g,count===2?'slime':'skeleton_deckhand',spot,g.nextId++,i);
    }
   }
   s.burst={...ring,until:t.time+1.5};g.onSound?.('portal',home);
  });
  g.persist?.();
 }
 if(t.design.activeRoom)return;
 trimTurn(g,s);
 let dismissedPlayerId;
 if(!s.roll)s.rollCooldown=Math.max(0,s.rollCooldown-dt);
 else dismissedPlayerId=advanceHomesteadRoll(g,s,dt,inputs);
 const portal=s.portal;
 if(portal?.card&&t.time>=portal.startsAt&&!portal.sounded){portal.sounded=true;g.onSound?.(portal.timing?.sound||'portal',portal.home);}
 if(!portal||t.time-portal.startsAt<(portal.timing?.suctionSeconds||SUCTION_SECONDS))return dismissedPlayerId;
 const p=g.players.find(q=>q.id===portal.playerId&&available(q));
 if(p&&togetherParty(g)){
  if(p.ui)return dismissedPlayerId;
  requestPartyTravel(g,p,'homestead-board:'+portal.playerId,`enter ${portal.name||'the board portal'}`,party=>resolveHomesteadPortal(g,s,portal,p,dismissedPlayerId,party),{auto:true,canJoin:q=>available(q)&&!q.room&&!q.vehicleId&&!q.trainRide&&!q.pirateRide&&!q.broomMount&&!q.wingHover,onCancel:()=>{
    if(s.portal===portal){s.portal=null;if(s.roll){const view=nativeView(g,s);dismissBoardResult(view);sync(s,view);}g.persist?.();}
  }});
  return dismissedPlayerId;
 }
 return resolveHomesteadPortal(g,s,portal,p,dismissedPlayerId,p?[p]:[]);
}
function resolveHomesteadPortal(g,s,portal,p,dismissedPlayerId,party){
 if(s.portal!==portal)return dismissedPlayerId;
 const t=g.trainTest;
 s.portal=null;
 if(s.roll)s.roll.teleported=true;
 if(p&&portal.card){
  const spot=inBoardRoom(g,portal.room,()=>boardLanding(g,portal));
  const landings=spot&&inBoardRoom(g,portal.room,()=>party.reduce((arr,q,i)=>{if(!arr)return null;const pos=i===0?spot:boardLanding(g,spot,32,at=>arr.every(other=>distance(other,at)>=22));return pos?[...arr,pos]:null;},[]));
  if(spot&&landings){
   const final=g.trainTest.finalGame;
   if(final&&!final.opened){
    final.opened=true;final.boardArrival={x:spot.x,y:spot.y};revealFinalGround(final,spot.x,spot.y);
    g.message?.('The garden mist breaks. The path home is yours to find.');
   }
   party.forEach((hero,i)=>{moveBoardTraveler(g,hero,{...landings[i],room:portal.room});if(final)markWildboundPorted(hero);beginBoardDisplacementTutorial(g,hero);});
   const q=inBoardRoom(g,portal.room,()=>beginBoardEncounter(g,s,portal.card,spot,p.id,portal.home));
   q.travelers=[...new Set([...q.travelers,...party.map(hero=>hero.id)])];
   if(portal.card.id===firstHunt.id)inBoardRoom(g,null,()=>{
    for(let i=0;i<2;i++){
     const at=boardLanding(g,{x:portal.home.x+80*(i?1:-1),y:portal.home.y+125});
     if(at){const wolf=spawnBoardCardActor(g,'wolf',at,g.nextId++,i);if(wolf)wolf.fromWildboundBoard=true;}
    }
   });
   const site=portal.site||boardSites[portal.card.site]||{color:'#82e6b4',closing:'sparks'};
   if(party.length===1)s.follow={group:q.group,site:portal.card.site,name:portal.name,color:site.color,closing:site.closing,until:t.time+(portal.timing?.followSeconds||20)};else delete s.follow;
   if(s.roll){const view=nativeView(g,s);dismissBoardResult(view);sync(s,view);}
   g.message?.(portal.name+' · '+portal.card.steps[0]+(party.length===1?'. Use Follow near the board or jump onto it.':'. Your party arrived together.'));
  }
  g.persist?.();return dismissedPlayerId;
 }
 const spot=p&&(safeDestination(g,portal.x,portal.y)?portal:findDestination(g));
 const positions=spot&&party.reduce((arr,q,i)=>{if(!arr)return null;const pos=i===0?spot:boardLanding(g,spot,32,at=>arr.every(other=>distance(other,at)>=22));return pos?[...arr,pos]:null;},[]);
 if(spot&&positions){
  for(const [i,q] of party.entries())Object.assign(q,{x:positions[i].x,y:positions[i].y,room:null,swimming:false,underBridge:false,trainDeck:false,trainGround:0,trainVisualLift:0,
   jumpHeight:0,jumpVelocity:0,groundHeight:0,moving:false,walking:false,moveSpeed:0,diveDepth:0,ui:null});
  spellTransition(g,party,{effect:'portkey'});
  for(const hero of party)beginBoardDisplacementTutorial(g,hero);
  const encounter=portal.encounter&&spawnHomesteadBoardEncounter(g,p.id);
  g.message?.(`${p.name} landed near ${spot.name}. Return to the Homestead board for your next roll.${encounter?` A ${encounter.kind} was drawn to the Homestead trail.`:''}`);
 }else if(p)g.message?.('The portal closed without finding a clear landing.');
 g.persist?.();
 return dismissedPlayerId;
}
