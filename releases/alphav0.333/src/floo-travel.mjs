import {forgetGuildReturn} from './guild-challenge-runtime.mjs';
import {ASHEN_ROOM,ASHEN_HEARTH} from './ashen-duel.mjs';
import {gardenReturn,rememberGardenReturn,forgetGardenReturn,flooZone, FLOO_ZONES} from './floo-garden-zones.mjs';
import {togetherParty,requestPartyTravel} from './party-travel.mjs';
import {LOBBY_VISIT_ROOM,LOBBY_VISIT_HEARTH,nearLobbyVisitBoard,lobbyVisitReturn,rememberLobbyVisitReturn,forgetLobbyVisitReturn} from './lobby-floo-visit-layout.mjs';
import {FELIX_ARCADE_HEARTH,FELIX_ARCADE_ROOM} from './felix-arcade-layout.mjs';
import {drawFlooFlame} from './floo-art.mjs';
import {beginDigitalFlooScan,digitalFlooTrip,digitalFlooAccessHint,flooDigitalAccessBlocked,flooFireTint,canTuneDigitalFloo,DIGITAL_FLOO_EFFECT} from './digital-floo.mjs';
import {spellTransition} from './portal-transition.mjs';
export {flooFireTint};
import {WHALE_HEARTH,inWhale,enterWhale} from './whale.mjs';
import {discoverFloo,knowsFloo,drawFlooRune} from './floo-knowledge.mjs';
import {brinebellHearth,brinebellBuildings,iriTwilightHearth,IRI_TWILIGHT_HEARTH_ID} from './brinebell-layout.mjs';
import {take} from './items.mjs';
import {wildHomesteadHearth} from './wild-homestead-layout.mjs';
import {HOGSMEADE_BUILDINGS,HOGSMEADE_PROPS} from './hogsmeade-layout.mjs';
import {carriesInnWand} from './hogsmeade.mjs';
import {GREYHAVEN_HEARTH} from './wild-castle.mjs';
import {hogwartsHearths} from './hogwarts-layout.mjs';
import {enableExpeditionLayers,expeditionPlayers,expeditionReality,expeditionRoom,withExpeditionTravellers,withExpeditionLayer} from './expedition-player-layers.mjs';
export {HOMESTEAD_HEARTH} from './wild-homestead-layout.mjs';

const inn=HOGSMEADE_BUILDINGS.find(site=>site.id==='three-broomsticks');
const fireplace=HOGSMEADE_PROPS.find(prop=>prop.id==='stone-hearth');
export const THREE_BROOMSTICKS_HEARTH=Object.freeze({id:inn.id,room:null,x:inn.x+fireplace.x,y:inn.y+fireplace.y});
const names={'three-broomsticks':'The Three Broomsticks','homestead':'Wilds Homestead','nocturne-curios':'Nocturne Alley'};
const cancel={label:'Stay here',action:'close'};

let castleHearths;
export function flooHearths(design,shop){
 castleHearths??=hogwartsHearths();
 return [LOBBY_VISIT_HEARTH,...FLOO_ZONES().map(z=>z.hearth),WHALE_HEARTH,wildHomesteadHearth(design),shop,THREE_BROOMSTICKS_HEARTH,GREYHAVEN_HEARTH,...castleHearths,brinebellHearth(design),FELIX_ARCADE_HEARTH,ASHEN_HEARTH,iriTwilightHearth(design)].filter(h=>!h?.destroyed);
}
const network=(g,shop)=>flooHearths(g.trainTest.design,shop);
const hearthName=hearth=>hearth.name||names[hearth.id];
// Ordinary explorers need a real-world pixel; the mouse carries an explicit debug override.
// Other known addresses remain ordinary journal discoveries.
export const flooDestinationKnown=(p,dest)=>dest?.id===ASHEN_ROOM||flooZone(dest?.room)?true:dest?.id===FELIX_ARCADE_ROOM?canTuneDigitalFloo(p):knowsFloo(p,dest?.id);
export function flooLandingOptions(g,hearth){
 if(hearth.id!==IRI_TWILIGHT_HEARTH_ID)return {};
 const home=brinebellBuildings({...g.trainTest.design,activeRoom:undefined}).find(h=>h.key==='herbs');
 return {accept:point=>!!home?.floors.some(f=>point.x>f.x+10&&point.x<f.x+f.w-10&&point.y>f.y+10&&point.y<f.y+f.h-10)};
}
export const flooArrivalReality=(from,to,origin=false)=>to?.twilight===true?true:from?.id===IRI_TWILIGHT_HEARTH_ID||to?.id==='brinebell-sedge-salve'?false:origin;
const hearthInRealm=(h,twilight)=>h.id===IRI_TWILIGHT_HEARTH_ID?twilight:h.id==='brinebell-sedge-salve'?!twilight:true;
const arcadeReturn=(from,to)=>[FELIX_ARCADE_ROOM,ASHEN_ROOM].includes(from?.id)&&to?.id==='homestead';
const freeArcadeReturn=(p,from,to)=>arcadeReturn(from,to)&&!hasPowder(p);
function lobbyReturnHearth(g,p,shop){
 const record=lobbyVisitReturn(g.trainTest,p),all=network(g,shop);
 return all.find(h=>h.id===record?.id&&!accessBlocked(h,p))||all.find(h=>h.id==='homestead');
}
// Always offer the homestead as a safe fallback, even if the original hearth
// is obstructed or later destroyed. Ordinary destination powder rules remain.
const lobbyReturn=(g,p,shop,from,to)=>from?.id==='lobby'&&(to?.id==='homestead'||to?.id===lobbyReturnHearth(g,p,shop)?.id);
const zoneReturn=(g,p,shop,from,to)=>!!flooZone(from?.room)&&(to?.id==='homestead'||to?.id===gardenReturn(g.trainTest,p)?.id);
const courtesyReturn=(g,p,shop,from,to)=>freeArcadeReturn(p,from,to)||(lobbyReturn(g,p,shop,from,to)||zoneReturn(g,p,shop,from,to))&&!hasPowder(p);


function reachableHearth(g,p,shop,nearby=false){
 if(g.trainTest?.finalGame?.neighborhood&&!g.trainTest.finalGame.opened)return;
 const train=g.trainTest;
 if(inWhale(p))return p.whaleCabin&&p.hp>0&&Math.hypot(p.roomX-440,p.roomY-245)<38?WHALE_HEARTH:null;
 if(!shop||!train?.design.wildLands||p.hp<=0||p.trainRide||p.pirateRide||p.room||p.vehicleId||p.stableHorseId||p.broomMount||
   p.swimming||p.controlledFollowerId||p.bedRest||p.jumpHeight>2)return;
 const room=train.design.activeRoom||null;
 return network(g,shop).find(hearth=>{
  const {x,y}=hearth.approach||hearth;
  // Prompt on the exterior threshold. Custom off-centre approaches (Greyhaven) stay valid.
  const front=Math.max(y,hearth.y+11);
  return hearthInRealm(hearth,expeditionReality(g,p))&&hearth.room===room&&Math.abs(p.x-x)<=(nearby?32:11)&&p.y>=y-13&&p.y<=front+(nearby?38:6);
 });
}

export {hearthBlocks} from './floo-footprint.mjs';

const hearthLit=(g,p,h)=>h.id===WHALE_HEARTH.id?!!p.field?.whaleFire:g.trainTest.hearthLit?.[h.id]??h.lit!==false;
function hasPowder(p){return p.inventory?.some(item=>item?.type==='floo_powder'&&item.qty>0);}
const canJoin=p=>p.hp>0&&!p.trainRide&&!p.pirateRide&&(!p.room||inWhale(p))&&!p.vehicleId&&!p.stableHorseId&&!p.broomMount&&!p.wingHover&&
 !p.controlledFollowerId&&!p.ui?.carry&&!p.swimming&&!p.bedRest&&!(p.jumpHeight>2);
const needsWand=(dest,p)=>dest?.id===THREE_BROOMSTICKS_HEARTH.id&&!carriesInnWand(p)&&p?.field?.debugFlooAll!==true;
const accessBlocked=(dest,p)=>needsWand(dest,p)||flooDigitalAccessBlocked(p,dest);
export {hearthName as flooHearthName,hasPowder as hasFlooPowder,needsWand as flooNeedsWand};

export function flooPrompt(g,p,shop){
 const hearth=reachableHearth(g,p,shop);
 if(!hearth)return null;
 discoverFloo(g,p,hearth.id);
 if(g.trainTest.flooTransfer)return '';
 if(!hasPowder(p))return hearth.id===FELIX_ARCADE_ROOM||hearth.id===ASHEN_ROOM||hearth.id==='lobby'||flooZone(hearth.room)?'RETURN BY FLOO':'TEND FIREPLACE';
 return 'USE FLOO POWDER';
}

export function startFlooTravel(g,p,shop,fromPack=false){
 if(p.ui&&!fromPack)return false;
 const from=reachableHearth(g,p,shop,fromPack);
 if(!from){
  if(fromPack&&p.ui)p.ui.notice='Use Floo Powder beside a linked fireplace.';
  return fromPack;
 }
 discoverFloo(g,p,from.id);
 const t=g.trainTest;
 if(t.flooTransfer){
  if(fromPack&&p.ui)p.ui.notice='The fireplace is already carrying a traveller.';
  return true;
 }
 p.ui={shop:'npc-dialogue',npcId:'floo-network',flooHearth:from.id,flooFromPack:fromPack,ownerDevice:p.device,node:'destinations',index:0};
 p.consumeInput=true;p.interactUsed=true;p.charge=0;p.moving=false;
 g.onSound?.('ui',p);
 return true;
}

// Visiting the foyer never enters the initial PlayableLobby start flow.
// The board resumes the very same expedition, using the existing safe
// Homestead hearth and ordinary party invitations, without spending powder.
function lobbyBoardReach(g,p){
 return !!g.trainTest?.design?.wildLands&&g.phase==='play'&&
  expeditionRoom(g,p)===LOBBY_VISIT_ROOM&&g.trainTest.design.activeRoom===LOBBY_VISIT_ROOM&&
  canJoin(p)&&!p.room&&nearLobbyVisitBoard(p);
}
function lobbyBoardDestination(g,p,shop){
 return network(g,shop).find(h=>h.id==='homestead'&&!accessBlocked(h,p))||lobbyReturnHearth(g,p,shop);
}
export function lobbyBoardResumePrompt(g,p){
 return lobbyBoardReach(g,p)?(g.trainTest.flooTransfer?'':g.trainTest.finalGame?'CONTINUE GAME':'START GAME'):'';
}
export function startLobbyBoardResume(g,p,shop){
 if(p.ui||!lobbyBoardReach(g,p))return false;
 if(g.trainTest.flooTransfer)return true;
 p.ui={shop:'npc-dialogue',npcId:'floo-network',flooHearth:'lobby',lobbyBoardResume:true,ownerDevice:p.device,node:'resume',index:1};
 p.consumeInput=true;p.interactUsed=true;p.charge=0;p.moving=false;g.onSound?.('ui',p);return true;
}
function lobbyBoardView(g,p,shop){
 const hearth=lobbyBoardReach(g,p)&&p.ui.ownerDevice===p.device?LOBBY_VISIT_HEARTH:null,dest=hearth&&lobbyBoardDestination(g,p,shop);
 if(!g.trainTest?.finalGame)return {hearth,npc:{name:'Wildbound Gameboard',title:'Free roam'},title:'Start Wildbound?',
  text:!hearth?'Step beside the gameboard to begin.':'No board game is active. Starting Wildbound will save your current free roam expedition separately, then open the normal gameboard ready menu. You can continue this free roam later.',
  choices:[{label:'Start Wildbound',action:'board-start',disabled:!hearth||typeof g.onStartLobbyBoard!=='function'||!g.trainTest?.persistent,detail:'Save free roam and open the regular ready menu.'},cancel]};
 return {hearth,npc:{name:'Wildbound Gameboard',title:'Expedition active'},title:'Continue your expedition?',
  text:!hearth?'Step beside the gameboard to continue.':p.ui.notice||'Your Wildbound game is still active. Return to '+(dest?hearthName(dest):'your current expedition')+' to continue playing. No Floo Powder needed.',
  choices:[{label:'Continue current game',action:dest?'floo:'+dest.id:'resume-unavailable',disabled:!dest,detail:dest?'Return to '+hearthName(dest)+' · free':'No safe destination is available.'},cancel]};
}
export function flooDialogueView(g,p,shop){
 if(p.ui?.lobbyBoardResume)return lobbyBoardView(g,p,shop);
 const ui=p.ui,from=reachableHearth(g,p,shop,ui?.flooFromPack);
 const hearth=from?.id===ui?.flooHearth&&ui?.ownerDevice===p.device?from:null;
 const title=hearth&&hearthName(hearth);
 const choices=hearth?network(g,shop).filter(dest=>dest.id!==hearth.id&&(flooDestinationKnown(p,dest)||arcadeReturn(hearth,dest)||lobbyReturn(g,p,shop,hearth,dest)||zoneReturn(g,p,shop,hearth,dest))).map(dest=>({
  label:courtesyReturn(g,p,shop,hearth,dest)?'Return to '+hearthName(dest)+' · free':(lobbyReturn(g,p,shop,hearth,dest)||zoneReturn(g,p,shop,hearth,dest))?'Return to '+hearthName(dest):hearthName(dest),action:'floo:'+dest.id,
  disabled:accessBlocked(dest,p)||(togetherParty(g)&&expeditionPlayers(g).some(other=>flooDigitalAccessBlocked(other,dest)))||(!courtesyReturn(g,p,shop,hearth,dest)&&(!hasPowder(p)||!hearthLit(g,p,hearth))),
  detail:courtesyReturn(g,p,shop,hearth,dest)?'Courtesy return for explorers without Floo Powder.':dest.id==='lobby'?'Visit while this expedition remains active. Return through the fireplace.':needsWand(dest,p)?'Carry a wand to visit the inn.':dest.id===FELIX_ARCADE_ROOM&&togetherParty(g)&&expeditionPlayers(g).some(other=>flooDigitalAccessBlocked(other,dest))?'Every explorer needs Real-world pixels for this signal.':dest.id===FELIX_ARCADE_ROOM?(p.field?.debugFlooAll?'Mouse’s debug signal; only powder is spent.':'Tune in with your Real-world pixels; only powder is spent.'):expeditionPlayers(g).length>1?'Other explorers can choose whether to join.':'',
 })): [];
 return {hearth,npc:{name:'Floo Powder',title},text:ui?.notice||(hearth?(flooZone(hearth.room)?'A hidden destination of the Floo network. Return to your origin or Wilds Homestead free if you have no powder.':hearth.id==='lobby'?'Your expedition is still active. Return to the fireplace you came from, or choose another known hearth. A return is free if you have no powder.':hearth.id===FELIX_ARCADE_ROOM&&!hasPowder(p)?'The arcade offers a free return to Wilds Homestead if your powder is gone.':'Choose a known fireplace. Each journey uses one pinch.'):
  'Step back beside a linked fireplace to choose a destination.'),choices:[...choices,...(hearth?[{label:hearthLit(g,p,hearth)?'Poke the fire':'Light fireplace · stick + torch',action:'poke'}]:[]),cancel]};
}

export function flooDialogueAction(g,p,shop,action){
 const ui=p.ui,{hearth,choices}=flooDialogueView(g,p,shop);
 if(action==='use')action=choices[ui.index]?.action;
 if(action?.startsWith('choice:'))action=choices[Number(action.slice(7))]?.action;
 if(!hearth||action==='close'){p.ui=null;p.consumeInput=true;return true;}
 if(['next','down','prev','up'].includes(action)){
  const step=action==='next'||action==='down'?1:-1;
  ui.index=(ui.index+choices.length+step)%choices.length;
  return true;
 }
 if(!choices.some(choice=>choice.action===action&&!choice.disabled))return true;
 if(action==='board-start'){
  if(!ui.lobbyBoardResume||g.trainTest.finalGame||typeof g.onStartLobbyBoard!=='function')return true;
  p.ui=null;p.consumeInput=true;
  const launch=()=>g.onStartLobbyBoard(p);
  if(requestPartyTravel(g,p,'lobby-board-start','save this free roam and open the Wildbound gameboard',launch,{
    forceTogether:true,canJoin:q=>canJoin(q)&&!q.room&&expeditionRoom(g,q)===LOBBY_VISIT_ROOM}))return true;
  launch();return true;
 }
 if(action==='poke'){
  if(!hearthLit(g,p,hearth)){
   const torch=p.inventory?.some(i=>i?.type==='torch'&&i.qty>0)||Object.values(p.equipment||{}).includes('torch');
   if(!torch||!take(p.inventory,'stick',1)){ui.notice='You need a stick and a torch in your inventory or equipped.';return true;}
   if(hearth.id===WHALE_HEARTH.id)(p.field??={}).whaleFire=true;else(g.trainTest.hearthLit??={})[hearth.id]=true;g.persist?.();
  }
  if(hearth.id===WHALE_HEARTH.id)p.whalePoke=g.trainTest.time-(g.trainTest.whaleStartedAt||0);
  ui.notice='You turn the coals. The flame climbs again.';g.trainTest.hearthPoke={id:hearth.id,until:g.trainTest.time+1.4};g.onSound?.('fire',p);return true;}
 const t=g.trainTest,to=network(g,shop).find(dest=>'floo:'+dest.id===action);
 const boardResume=ui.lobbyBoardResume===true,freeReturn=boardResume||courtesyReturn(g,p,shop,hearth,to);
 if(!to||t.flooTransfer||(!hasPowder(p)&&!freeReturn))return true;
 const twilight=expeditionReality(g,p);
 const invites=expeditionPlayers(g).filter(other=>other!==p&&other.hp>0&&expeditionReality(g,other)===twilight&&(hearth.id!=='lobby'||expeditionRoom(g,other)===LOBBY_VISIT_ROOM)&&(!flooZone(hearth.room)||expeditionRoom(g,other)===hearth.room)&&!flooDigitalAccessBlocked(other,to))
  .map(other=>({id:other.id,answer:null,shown:false}));
 t.flooInviteSerial=(t.flooInviteSerial||0)+1;
 t.flooTransfer={id:t.flooInviteSerial,player:p.id,from:hearth,to,nearby:ui.flooFromPack,twilight,
  at:t.time+.28,deadline:t.time+15,invites,freeReturn,boardResume,unanimousIds:togetherParty(g)?expeditionPlayers(g).map(q=>q.id):null,travelerName:p.name||'An explorer',destinationName:hearthName(to)};
 p.ui=null;p.consumeInput=true;
 offerFlooInvites(g,t.flooTransfer);
 if(invites.length){t.notice=boardResume?'Waiting for replies. Stay beside the gameboard.':'Waiting for Floo replies. Stay by the fireplace.';t.noticeUntil=t.flooTransfer.deadline;}
 g.onSound?.('magic',p);
 return true;
}

const inviteChoices=[{label:'Yes',action:'floo-join'},{label:'No',action:'floo-decline'}];

function offerFlooInvites(g,transfer){
 for(const invite of transfer.invites){
  if(invite.answer!==null)continue;
  const player=expeditionPlayers(g).find(p=>p.id===invite.id);
  if(!player||player.hp<=0||expeditionReality(g,player)!==transfer.twilight||invite.shown&&player.ui?.flooInvite?.id!==transfer.id){
   invite.answer=false;
   continue;
  }
  if(invite.shown||player.ui)continue;
  player.ui={shop:'npc-dialogue',ownerDevice:player.device,npcId:`floo-invite:${transfer.id}`,index:1,
   flooInvite:{id:transfer.id,travelerName:transfer.travelerName,destinationName:transfer.destinationName}};
  player.consumeInput=true;player.charge=0;player.moving=false;
  invite.shown=true;
 }
}

export function flooInviteDialogueView(g,p){
 const {travelerName,destinationName}=p.ui.flooInvite;
 const dest=g.trainTest?.flooTransfer?.to;
 const reason=!canJoin(p)?'Join from a clear spot on foot.':dest&&needsWand(dest,p)?'Carry a wand to visit the inn.':flooDigitalAccessBlocked(p,dest)?digitalFlooAccessHint:'';
 return {title:g.trainTest?.flooTransfer?.boardResume?'Continue current game?':'Travel by Floo Powder',text:g.trainTest?.flooTransfer?.boardResume?`${travelerName} is returning to ${destinationName} to continue your current expedition. Join them?`:`${travelerName} is traveling to ${destinationName} via Floo Powder. Would you like to join them?`,
  choices:reason?[{...inviteChoices[0],disabled:true,detail:reason},inviteChoices[1]]:inviteChoices};
}

export function flooInviteDialogueAction(g,p,action){
 const u=p.ui,transfer=g.trainTest?.flooTransfer;
 const invite=transfer?.id===u?.flooInvite?.id&&transfer?.invites.find(entry=>entry.id===p.id);
 if(!invite||u.ownerDevice!==p.device||g.trainTest.time>=transfer.deadline){p.ui=null;return true;}
 if(['next','prev','down','up'].includes(action)){u.index=1-u.index;return true;}
 if(action==='use')action=inviteChoices[u.index]?.action;
 if(action?.startsWith('choice:'))action=inviteChoices[Number(action.slice(7))]?.action;
 if(action==='floo-join'&&(!canJoin(p)||accessBlocked(transfer.to,p)))return true;
 if(['close','floo-join','floo-decline'].includes(action)){
  invite.answer=action==='floo-join'&&canJoin(p);
  p.ui=null;p.consumeInput=true;
 }
 return true;
}

function clearFlooTransfer(g,transfer){
 for(const p of expeditionPlayers(g))if(p.ui?.flooInvite?.id===transfer.id)p.ui=null;
 delete g.trainTest.flooTransfer;
 g.trainTest.noticeUntil=0;
}

export function tickFlooTravel(g,shop,plan,complete){
 const t=g.trainTest,transfer=t?.flooTransfer;
 if(!transfer)return false;
 const party=expeditionPlayers(g),player=party.find(p=>p.id===transfer.player);
 if(transfer.unanimousIds&&(transfer.unanimousIds.length!==party.length||transfer.unanimousIds.some(id=>!party.some(p=>p.id===id)))){clearFlooTransfer(g,transfer);g.message?.('Floo travel canceled: the party changed. Your powder is safe.');return false;}
 if(!player||(inWhale(player)?WHALE_HEARTH.room:expeditionRoom(g,player))!==transfer.from.room||expeditionReality(g,player)!==transfer.twilight){clearFlooTransfer(g,transfer);return false;}
 if(!inWhale(player)&&(t.design.activeRoom||null)!==transfer.from.room||expeditionReality(g)!==transfer.twilight)return false;
 const freeReturn=transfer.freeReturn===true&&(transfer.boardResume&&transfer.from.id==='lobby'||arcadeReturn(transfer.from,transfer.to)||lobbyReturn(g,player,shop,transfer.from,transfer.to)||zoneReturn(g,player,shop,transfer.from,transfer.to));
 if((transfer.boardResume?!lobbyBoardReach(g,player):reachableHearth(g,player,shop,transfer.nearby)?.id!==transfer.from.id)||player.ui||
   (!freeReturn&&(!hasPowder(player)||!hearthLit(g,player,transfer.from)))||accessBlocked(transfer.to,player)){clearFlooTransfer(g,transfer);return false;}
 offerFlooInvites(g,transfer);
 if((transfer.unanimousIds||togetherParty(g))&&transfer.invites.some(i=>i.answer===false)){clearFlooTransfer(g,transfer);g.message?.('Floo travel canceled: everyone must agree. Your powder is safe.');return false;}
 if(t.time<transfer.at||t.time<transfer.deadline&&transfer.invites.some(invite=>invite.answer===null))return false;
 const joined=transfer.invites.filter(invite=>invite.answer===true).map(invite=>party.find(p=>p.id===invite.id))
  .filter(p=>p&&expeditionReality(g,p)===transfer.twilight&&canJoin(p)&&!p.ui&&!accessBlocked(transfer.to,p));
 const travellers=[player,...joined];
 if((transfer.unanimousIds||togetherParty(g))&&travellers.length!==party.length){clearFlooTransfer(g,transfer);g.message?.('Floo travel canceled: everyone must agree. Your powder is safe.');return false;}
 clearFlooTransfer(g,transfer);
 const returnRecord=lobbyVisitReturn(t,player);
 const zoneRecord=gardenReturn(t,player);
 const realityFor=to=>flooZone(to.room)?false:flooZone(transfer.from.room)&&to.id===zoneRecord?.id?zoneRecord.twilight===true:to.id==='lobby'?false:transfer.from.id==='lobby'&&(transfer.boardResume||to.id===returnRecord?.id)?returnRecord?.twilight===true:flooArrivalReality(transfer.from,to,transfer.twilight);
 let destinationReality=realityFor(transfer.to);
 const planLanding=()=>{const crossRealm=destinationReality!==transfer.twilight;
  if(crossRealm)enableExpeditionLayers(g);
  return transfer.to.id===WHALE_HEARTH.id?travellers.map((p,i)=>({x:440+i*20,y:275})):crossRealm?withExpeditionLayer(g,transfer.to.room,()=>withExpeditionTravellers(g,travellers,()=>plan(transfer.to,travellers)),destinationReality):plan(transfer.to,travellers);};
 let landing=planLanding();
 // A modified or blocked Homestead must never strand a visitor. Try the
 // saved origin only for this explicit resume, and only if all agree to the
 // available travel destination and have access.
 if(!landing&&transfer.boardResume){
  const fallback=network(g,shop).find(h=>h.id===returnRecord?.id&&h.id!==transfer.to.id&&travellers.every(q=>!accessBlocked(h,q)));
  if(fallback){transfer.to=fallback;destinationReality=realityFor(fallback);landing=planLanding();}
 }
 if(!landing){
  g.message?.(transfer.boardResume?'The Homestead and saved return could not be reached. Your expedition remains active.':'The destination hearth has no clear landing. Your Floo Powder is still in your backpack.');
  return false;
 }
 if(!freeReturn&&!take(player.inventory,'floo_powder',1))return false;
 if(transfer.from.room!==transfer.to.room)for(const p of travellers)forgetGuildReturn(g,p);
 if(flooZone(transfer.to.room))for(const p of travellers)rememberGardenReturn(t,p,transfer.from,transfer.twilight);
 if(flooZone(transfer.from.room)&&!flooZone(transfer.to.room))for(const p of travellers)forgetGardenReturn(t,p);
 if(transfer.to.id==='lobby')for(const p of travellers)rememberLobbyVisitReturn(t,p,transfer.from,transfer.twilight);
 if(transfer.from.id==='lobby')for(const p of travellers)forgetLobbyVisitReturn(t,p);

 if(transfer.to.id!==WHALE_HEARTH.id&&transfer.from.id!==WHALE_HEARTH.id&&transfer.from.room!==transfer.to.room&&travellers.length<party.length)enableExpeditionLayers(g);
 const digital=digitalFlooTrip(transfer.from,transfer.to);
 t.flooGlow={id:transfer.to.id,until:t.time+.85,digital};
 if(transfer.to.id===FELIX_ARCADE_ROOM)beginDigitalFlooScan(t,travellers);
 for(const p of travellers)discoverFloo(transfer.to.id==='lobby'||transfer.from.id==='lobby'?null:g,p,transfer.to.id);
 if(transfer.to.id===WHALE_HEARTH.id){for(const [index,p] of travellers.entries()){p.twilightReality=destinationReality;delete p.twilightConsumption;enterWhale(g,p,{visit:true,index});}if(digital)spellTransition(g,travellers,{effect:DIGITAL_FLOO_EFFECT});return true;}
 for(const p of travellers)if(inWhale(p)){p.room=null;p.whaleCabin=false;p.whaleDeck=false;p.swimming=false;}
 withExpeditionTravellers(g,travellers,()=>complete(transfer.to,player,travellers,landing,{powder:!freeReturn,digital,twilight:destinationReality}));
 return true;
}

export function flooFireGreen(g,id){
 return flooFireTint(g,id)===true;
}

export function drawKnownHearthRunes(c,g,shop,ownerIds){
 const viewers=g.players?.filter(p=>!ownerIds?.length||ownerIds.includes(p.id))||[];
 for(const h of network(g,shop))if(hearthInRealm(h,expeditionReality(g))&&h.room===(g.trainTest.design.activeRoom||null)){
  if(h.id==='brinebell-sedge-salve'||h.id===IRI_TWILIGHT_HEARTH_ID){const home=brinebellBuildings(g.trainTest.design).find(b=>b.key==='herbs');if(!home||!viewers.some(p=>!p.room&&home.floors.some(f=>p.x>f.x&&p.x<f.x+f.w&&p.y>f.y&&p.y<f.y+f.h)))continue;}
  drawFlooRune(c,h.x+17,h.y-38,viewers.some(p=>knowsFloo(p,h.id)));
  const poke=g.trainTest.hearthPoke;if(poke?.id===h.id&&poke.until>g.trainTest.time){c.save();c.translate(h.x,h.y);c.scale(1,1+(poke.until-g.trainTest.time)*.35);drawFlooFlame(c,g.trainTest.time,flooFireTint(g,h.id)==='blue'?'blue':false);c.restore();}
 }
}

export function observeFlooHearth(g,p,shop){const h=reachableHearth(g,p,shop,true);if(h)discoverFloo(g,p,h.id);}
