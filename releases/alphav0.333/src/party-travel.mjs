import {multiplayerViewMode} from './multiplayer-view-setting.mjs';
import {expeditionPlayers,expeditionSceneFor,withExpeditionTravellers} from './expedition-player-layers.mjs';
const proposals=new WeakMap(),serial=new WeakMap(),cooldowns=new WeakMap();
export const togetherParty=g=>multiplayerViewMode()==='together'&&expeditionPlayers(g).length>1;
const scene=(g,p)=>[expeditionSceneFor(g,p),p.room,p.mapleWest?1:0,p.trainRide?.car,p.pirateRide?.level,p.whaleCabin?1:0,p.aquariumWater?1:0].join('|');
const active=p=>p.hp>0&&!p.fate?.includes?.('ghost');
const choice=[{label:'Yes, travel together',action:'party-yes'},{label:'No, stay here',action:'party-no'}];
const cancel=[{label:'Cancel trip',action:'party-no'}];
function clear(g,r,reason){proposals.delete(g);for(const p of expeditionPlayers(g))if(p.ui?.partyTravel?.id===r.id){p.ui=null;p.consumeInput=true;}if(reason){cooldowns.set(g,{key:r.key,until:Date.now()+1400});r.onCancel?.();g.message?.(reason);}}
function valid(g,r){const players=expeditionPlayers(g);return (r.forceTogether||togetherParty(g))&&players.length===r.players.length&&r.players.every((p,i)=>players[i]===p&&active(p)&&scene(g,p)===r.scenes[i]&&p.ui?.partyTravel?.id===r.id);}
export function tickPartyTravel(g){const r=proposals.get(g);if(r&&(!valid(g,r)||Date.now()>r.deadline))clear(g,r,'Travel canceled. Everyone must agree.');}
export function requestPartyTravel(g,p,key,label,commit,{canJoin=()=>true,onCancel=()=>{},auto=false,forceTogether=false}={}){
 if(!togetherParty(g)&&!(forceTogether&&expeditionPlayers(g).length>1))return false;
 if(proposals.has(g))return true;
 if(auto&&cooldowns.get(g)?.key===key&&Date.now()<cooldowns.get(g).until)return true;
 const players=[...expeditionPlayers(g)];
 if(!players.includes(p)||players.some(q=>!active(q)||q.ui||!canJoin(q)||scene(g,q)!==scene(g,p))){onCancel();g.message?.('Everyone must be available in the same area to travel together.');return true;}
 const id=(serial.get(g)||0)+1;serial.set(g,id);
 const r={id,key,label,initiator:p,players,scenes:players.map(q=>scene(g,q)),votes:new Set([p.id]),commit,onCancel,forceTogether,deadline:Date.now()+20000};proposals.set(g,r);
 for(const q of players){q.ui={shop:'npc-dialogue',ownerDevice:q.device,npcId:'party-travel',partyTravel:{id},index:q===p?0:1};q.consumeInput=true;q.charge=0;q.moving=false;}
 return true;
}
export function partyTravelView(g,p){const r=proposals.get(g);const waiting=r?.votes.has(p.id);return {title:'Travel together?',text:!r?'This trip has expired.':waiting?'Waiting for the whole party to agree.':r.initiator.name+' wants to '+r.label+'. Would you like to travel together?',choices:waiting||!r?cancel:choice};}
export function partyTravelAction(g,p,action){
 const r=proposals.get(g);if(!r||p.ui?.partyTravel?.id!==r.id||p.device!==p.ui.ownerDevice)return true;
 if(!valid(g,r)){clear(g,r,'Travel canceled.');return true;}
 const choices=r.votes.has(p.id)?cancel:choice;
 if(['next','prev','up','down'].includes(action)){p.ui.index=choices.length>1?1-p.ui.index:0;return true;}
 if(action==='use')action=choices[p.ui.index]?.action;
 if(action?.startsWith('choice:'))action=choices[Number(action.slice(7))]?.action;
 if(action==='close'||action==='party-no'){clear(g,r,'Your party has chosen to stay here.');return true;}
 if(action!=='party-yes'||r.votes.has(p.id))return true;
 r.votes.add(p.id);p.ui.index=0;p.ui.revision=(p.ui.revision||0)+1;
 if(r.votes.size===r.players.length){
   clear(g,r);
   const hadOwn=Object.hasOwn(g,'persist'),persist=g.persist;let dirty=false,completed=false;
   if(persist)g.persist=()=>{dirty=true;};
   try{for(const q of r.players)q.consumeInput=false;withExpeditionTravellers(g,r.players,()=>r.commit(r.players));completed=true;}
   finally{
     for(const q of r.players)q.consumeInput=true;
     if(persist){if(hadOwn)g.persist=persist;else delete g.persist;if(dirty&&completed)persist.call(g);}
   }
 }
 return true;
}
