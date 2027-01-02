import {finishBoardTurn} from './board-turns.mjs';
import {beginHouseWorldTravel} from './house-worlds.mjs';
export const BOARD_REVEAL_SECONDS=5;
export const EVENT_DURATIONS=[1,3,5,7,12,20];
export const eventDuration=value=>EVENT_DURATIONS.includes(Number(value))?Number(value):BOARD_REVEAL_SECONDS;

// Only the mandatory board closeup owns a simulation pause. A pinned board,
 // free-standing encounter card, portal suction and unrelated dialogs do not.
export function boardReadingActive(g){
 if(!['play','won'].includes(g.phase))return false;
 if(!g.trainTest)return !!g.roll&&!g.worldTravel;
 const t=g.trainTest,s=t.homesteadBoard;
 if(!t.design?.wildLands||!s?.roll||s.roll.teleported)return false;
 if(s.finale)return !s.finale.released;
 return !s.portal||Number.isFinite(s.portal.startsAt)&&s.portal.startsAt>t.time;
}

// The reader uses the same physical buttons as combat. Do not let a held
// confirm/attack/jump from that screen become a fresh action after it closes.
// Axis motion is not latched, so movement returns on the very next world tick.
const readerHeld=new WeakMap();
export function rememberBoardReaderInput(g,inputs={}){
 const held=new Map();
 for(const p of g.players){
  const input=inputs[p.device]||{};
  const keys=Object.keys(input).filter(key=>input[key]===true);
  if(keys.length)held.set(p.device,new Set(keys));
  p.charge=0;p.moving=false;p.walking=false;p.moveSpeed=0;
  p.previousInput={};
  if(g.trainTest?.previous instanceof Map)g.trainTest.previous.set(p.id,{});
 }
 if(held.size)readerHeld.set(g,held);else readerHeld.delete(g);
}
export function releaseBoardReaderInput(g,inputs={}){
 const held=readerHeld.get(g);if(!held?.size)return inputs;
 const filtered={...inputs};
 for(const [device,keys] of held){
  const input=inputs[device]||{},copy={...input};
  for(const key of keys){if(input[key])copy[key]=false;else keys.delete(key);}
  if(keys.size)filtered[device]=copy;else held.delete(device);
 }
 if(!held.size)readerHeld.delete(g);
 return filtered;
}

export function dismissBoardResult(g){
 const r=g.roll;
 if(!r?.resolved)return false;
 g.roll=null;
 if(!r.centerLanding)g.eventTime=0;
 finishBoardTurn(g,r);
 if(!r.centerLanding)beginHouseWorldTravel(g,r.total);
 g.rollCooldown=1.25;
 return true;
}

// Roll time is independent of world time: hazards, actors and air stay frozen.
export function tickBoardSequence(g,dt,inputs={}){
 const r=g.roll;if(!r)return false;
 const previous=r.elapsed;
 r.elapsed+=dt;
 const owner=g.players.find(p=>p.id===r.playerId);
 const input=inputs[owner?.device]||{};
 const confirm=!!input.use||!!input.attack;
 const dismiss=r.resolved&&confirm&&!r.confirmHeld;
 r.confirmHeld=confirm;
 for(const p of g.players){const input=inputs[p.device]||{};if(input.jump)p.boardJumpRelease=true;else delete p.boardJumpRelease;p.previousInput={...input};p.jumpHeld=!!input.jump;p.dashHeld=!!input.dodge;p.charge=0;}
 if(owner&&r.elapsed>=1.6&&!r.resolved)owner.boardProgress=Math.min(r.targetProgress,r.startProgress+(r.elapsed-1.6)/.16);
 if(!r.resolved&&owner){
  // Contacts coincide with the zero crossings of the die's bounce arc.
  const contact=t=>Math.min(4,Math.floor(diceBouncePhase(t)/Math.PI));
  if(contact(r.elapsed)>contact(previous))g.onSound?.('dieContact',owner);
  const steps=t=>Math.max(0,Math.floor((t-1.6)/.16));
  if(r.elapsed>=r.landingAt)g.onSound?.('pawnSettle',owner);
  else if(steps(r.elapsed)>steps(previous))g.onSound?.('pawnTap',owner);
 }
 if(r.elapsed>=r.landingAt&&!r.resolved){g.resolveRoll();if(!r.centerLanding)g.eventOnBoard=true;}
 if(dismiss||r.elapsed>=r.landingAt+eventDuration(g.eventDuration))dismissBoardResult(g);
 return true;
}
function diceBouncePhase(elapsed){
 const u=Math.max(0,Math.min(1,elapsed/1.6));
 return 13*(.65*u+.35*u*u);
}
export function boardDicePose(roll,index){
 const t=Math.min(1.6,Math.max(0,roll.elapsed)),u=t/1.6,energy=1-u;
 const seed=(roll.tossSeed??((roll.total||7)*.073+(roll.startProgress||0)*.13));
 const phase=seed*6.283+index*2.4;
 const endX=Math.cos(phase)*49,endY=Math.sin(phase)*34;
 const travel=1-Math.pow(1-u,3);
 const startX=(index?1:-1)*66,startY=Math.sin(phase+1)*43;
 return {x:startX+(endX-startX)*travel+Math.sin(u*9+phase)*8*energy,
 y:startY+(endY-startY)*travel-Math.abs(Math.sin(diceBouncePhase(t)))*10*energy,size:5,
 angle:energy*energy*(12+index*3),value:roll.dice[index]};
}
