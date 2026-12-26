import {togetherParty} from './party-travel.mjs';
import {LobbyTelevision} from './lobby-tv.mjs';
import {TvWildbound} from './tv-wildbound.mjs';
import {give} from './items.mjs';
import {expeditionPlayers,expeditionRoom,withExpeditionLayer} from './expedition-player-layers.mjs';
import {pocketController,pocketRoom} from './holiday-console-prop.mjs';
import {spellTransition} from './portal-transition.mjs';
import {waterAt} from './environment.mjs';

const gameKeys=new Set(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyS','KeyA','KeyD','KeyZ','KeyX','KeyE','Space','ShiftLeft','Escape']);
const alive=p=>p.hp>0&&!p.room&&!p.trainRide&&!p.pirateRide&&!p.vehicleId&&!p.swimming&&!p.nothingDesktop&&!p.device?.startsWith('net:');
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const element=(tag,className,value)=>{const node=document.createElement(tag);if(className)node.className=className;if(value)node.textContent=value;return node;};
const activeArcades=new WeakMap();

export const pocketArcadeActive=g=>!!activeArcades.get(g)?.dialog.open;

export function placePocketConsole(g,p){
 if(!alive(p)||g.phase!=='play'||pocketArcadeActive(g)||p.jumpHeight>0)return false;
 const facing={x:p.faceX||0,y:p.faceY||1};
 const marker={x:p.x+facing.x*66,y:p.y+facing.y*64};
 if(g.blocked?.(marker.x,marker.y,28)||['water','shallow','quicksand'].includes(waterAt(g,marker.x,marker.y)))return false;
 g.pocketConsole={...marker,room:pocketRoom(g),owner:p.id,players:new Map()};
 p.ui=null;p.consumeInput=true;g.onSound?.('door',p);g.message?.('Console set up. Interact with either controller to play.');
 return true;
}

function controllerNearby(g,p){
 const station=g.pocketConsole;
 if(!station||station.room!==pocketRoom(g)||!alive(p))return null;
 const eligible=[0,1].map(slot=>({slot,distance:distance(p,pocketController(station,slot))})).filter(entry=>entry.distance<38);
 return eligible.sort((a,b)=>a.distance-b.distance)[0]??null;
}

export function releasePocketController(g,playerId){
 const station=g.pocketConsole;
 if(station?.players instanceof Map&&station.players.delete(playerId))delete station.readyAt;
}

function pocketReservations(g,station){
 if(!(station.players instanceof Map)){
  station.players=new Map();
  delete station.readyAt;
 }
 if(!station.players.size)return station.players;
 const explorers=expeditionPlayers(g);
 for(const [id,anchor] of station.players){
  const player=explorers.find(p=>p.id===id);
  if(!player||!alive(player)||expeditionRoom(g,player)!==anchor.room||distance(player,anchor)>=95)releasePocketController(g,id);
 }
 return station.players;
}

export function pocketGamePrompt(g,p){
 const controller=controllerNearby(g,p);
 if(!controller)return '';
 const station=g.pocketConsole;
 const reservations=pocketReservations(g,station),reservation=reservations.get(p.id);
 if(reservation){
  if(reservation.slot!==controller.slot)return 'Cancel my controller';
  return station.readyAt?'Play solo now':'Retry · Walk away to cancel';
 }
 if([...reservations.values()].some(player=>player.slot===controller.slot))return 'Controller is in use';
 return `Play with controller ${controller.slot+1}`;
}

function startReservedPocketGame(g,station,start){
 delete station.readyAt;
 if(togetherParty(g)&&expeditionPlayers(g).some(q=>!station.players.has(q.id))){g.message?.('Every explorer must reserve a controller before playing together.');return;}
 if(start()===false&&station.players.size){
  g.message?.('Pocket Console is paused. Use your controller to retry, or step away to cancel.');
 }
}

export function joinPocketConsole(g,p,start){
 const controller=controllerNearby(g,p);
 if(!controller||p.ui||p.consumeInput||p.groundHeight>12)return false;
 if(togetherParty(g)&&expeditionPlayers(g).length>2){g.message?.('This pocket console has only two controllers. Turn Dynamic on for a solo or two-player game.');return true;}
 const station=g.pocketConsole;
 const reservations=pocketReservations(g,station),reservation=reservations.get(p.id);
 if(reservation){
  if(reservation.slot===controller.slot)startReservedPocketGame(g,station,start);
  else releasePocketController(g,p.id);
  return true;
 }
 if([...reservations.values()].some(player=>player.slot===controller.slot))return true;
 const room=expeditionRoom(g,p);
 reservations.set(p.id,{slot:controller.slot,x:p.x,y:p.y,room,id:p.id});
 const nearbyGuest=expeditionPlayers(g).some(player=>player!==p&&alive(player)&&distance(player,station)<135&&expeditionRoom(g,player)===room);
 if(reservations.size===2||!nearbyGuest)startReservedPocketGame(g,station,start);
 else {
  station.readyAt=performance.now()+2400;
  g.message?.('Another explorer can take the second controller. Use yours again to play solo, or step away to cancel.');
 }
 return true;
}

export function startReadyPocketGame(g,start){
 const station=g.pocketConsole;
 if(!station||!pocketReservations(g,station).size||!station.readyAt||station.readyAt>performance.now())return;
 startReservedPocketGame(g,station,start);
}

function command(keys){
 const has=(...names)=>names.some(name=>keys.has(name));
 return {left:has('ArrowLeft','KeyA'),right:has('ArrowRight','KeyD'),up:has('ArrowUp','KeyW'),down:has('ArrowDown','KeyS'),
  jump:has('KeyZ','Space'),run:has('KeyX'),attack:has('KeyX'),loot:has('KeyE'),dash:has('ShiftLeft')};
}

function padCommands(pad){
 const pressed=index=>!!pad.buttons[index]?.pressed;
 return {left:pressed(14)||pad.axes[0]<-.42,right:pressed(15)||pad.axes[0]>.42,up:pressed(12)||pad.axes[1]<-.42,down:pressed(13)||pad.axes[1]>.42,
  jump:pressed(0),run:pressed(2)||pressed(6),attack:pressed(2),loot:pressed(3),dash:pressed(7)};
}

function finishPocketGame(state){
 const {g,arena,party}=state;
 if(state.finished)return;
 state.finished=true;
 for(const [index,reward] of arena.victoryRewards.filter(Boolean).entries()){
  const hero=party[index%party.length],anchor=state.anchors.get(hero.id);
  if(give(hero.inventory,reward.type,reward.qty,undefined,reward))continue;
  withExpeditionLayer(g,anchor.room??null,()=>g.dropLoot?.(anchor.x+14+(index%3)*9,anchor.y+18,reward.type,reward.qty,'Pocket game victory',true,{dropOwner:hero.id}));
 }
 for(const hero of party){
  const anchor=state.anchors.get(hero.id);
  Object.assign(hero,{x:anchor.x,y:anchor.y,consumeInput:true});
  hero.ui=null;
 }
 spellTransition(g,party);
 g.message?.('Mossroot cleared. You returned to the spot where you started.');
 g.persist?.();state.dialog.close();
}

function openPause(state){
 if(state.closing)return;
 state.paused=!state.paused;
 state.keys.clear();state.pads.clear();
 state.options.hidden=!state.paused;
 if(state.paused)state.resume.focus();else state.canvas.focus();
}

export function openPocketGame(g,animator,onLobby){
 if(typeof document==='undefined'||!animator||pocketArcadeActive(g)||document.querySelector('dialog[open]'))return false;
 const station=g.pocketConsole;
 if(!station)return false;
 const anchors=new Map(pocketReservations(g,station)),explorers=expeditionPlayers(g);
 const party=[...anchors.keys()].map(id=>explorers.find(p=>p.id===id));
 if(!party.length)return false;
 const dialog=element('dialog','wildbound-chess pocket-arcade');
 dialog.id='pocket-arcade';dialog.setAttribute('aria-labelledby','pocket-game-title');
 const header=element('header','wb-chess-header');
 const title=element('h2',null,'Jungle Jump');title.id='pocket-game-title';
 const pause=element('button',null,'Pause');pause.type='button';
 const canvas=element('canvas','pocket-arcade-canvas');
 Object.assign(canvas,{width:960,height:540,tabIndex:0});canvas.setAttribute('aria-label','Wildbound pocket game');
 const options=element('div','wb-chess-picker');options.hidden=true;
 const resume=element('button',null,'Resume');resume.type='button';
 const lobby=element('button',null,'Return to lobby');lobby.type='button';
 const help=element('p','wb-chess-help','Arrow keys / stick to move · Z / bottom face to jump · X / left face to act · Esc / Start to pause');
 const tv=new LobbyTelevision(g.seed||1);
 for(const hero of party)tv.join(hero.id,anchors.get(hero.id).slot);
 const state={g,party,tv,dialog,canvas,options,resume,anchors,keys:new Set(),pads:new Map(),time:performance.now(),finished:false};
 activeArcades.set(g,state);
 header.append(title,pause);options.append(resume,lobby);dialog.append(header,canvas,options,help);
 pause.onclick=resume.onclick=()=>openPause(state);
 lobby.onclick=()=>{state.closing=true;state.arena?.releaseOwnedDrops();dialog.close();onLobby();};
 dialog.addEventListener('keydown',event=>{
  if(event.code==='Escape'){event.preventDefault();event.stopPropagation();if(!event.repeat)openPause(state);return;}
  if(gameKeys.has(event.code)&&!state.paused){event.preventDefault();event.stopPropagation();state.keys.add(event.code);}
 });
 dialog.addEventListener('keyup',event=>{if(gameKeys.has(event.code)){event.stopPropagation();state.keys.delete(event.code);}});
 dialog.addEventListener('cancel',event=>{event.preventDefault();openPause(state);});
 dialog.addEventListener('focusout',()=>state.keys.clear());
 dialog.stepPocketArcadeController=(pad,previous,menu)=>{
  const device='pad:'+pad.index;
  if(!party.some(p=>p.device===device))return;
  const edge=i=>pad.buttons[i]?.pressed&&!previous[i];
  if(edge(9)){openPause(state);return;}
  if(state.paused){
   if(edge(menu.back)){openPause(state);return;}
   if(edge(12)||edge(13)||edge(14)||edge(15))(document.activeElement===resume?lobby:resume).focus();
   if(edge(menu.confirm)&&options.contains(document.activeElement))document.activeElement.click();
   return;
  }
  state.pads.set(device,padCommands(pad));
 };
 dialog.addEventListener('close',()=>{cancelAnimationFrame(state.frame);dialog.remove();activeArcades.delete(g);},{once:true});
 const draw=now=>{
  if(!dialog.open)return;
  const dt=Math.max(0,Math.min(.05,(now-state.time)/1000));state.time=now;
  const commands=Object.fromEntries(party.map(hero=>[hero.id,hero.device==='keyboard'?command(state.keys):state.pads.get(hero.device)||{}]));
  if(!state.paused){
   if(state.arena)state.arena.step(dt,commands);
   else {
    state.tv.step(dt,commands);
    if(state.tv.completed){
     state.arena=new TvWildbound(party,state.tv.seed);
      state.arena.onLand=(id,weight)=>g.onSound?.(weight>.7?'arenaLandingHeavy':'arenaLandingSoft',party.find(p=>p.id===id));
     state.arena.onLoot=()=>g.persist?.();
     title.textContent='Mossroot Coliseum';help.textContent='Strike the center board to roll · E / top face to use · Esc / Start to pause';
    }
   }
  }
  const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;
  if(state.arena){
   state.arena.draw(c,960,540,animator);
   if(state.arena.won&&!state.paused){state.victoryAt??=now;if(now-state.victoryAt>1500){finishPocketGame(state);return;}}
  }else state.tv.draw(c,0,0,960,540);
  state.frame=requestAnimationFrame(draw);
 };
 document.body.append(dialog);dialog.showModal();canvas.focus();state.frame=requestAnimationFrame(draw);
 station.players.clear();
 delete station.readyAt;
 return true;
}
