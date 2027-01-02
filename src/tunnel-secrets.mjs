import {hogwartsLocalPoint} from './hogwarts-coordinates.mjs';
import {STAR_GLOBE,STAR_GLOBE_STATION} from './starglobe-layout.mjs';
import {give} from './items.mjs';
import {SCOOBY_SNACK} from './scooby-pet.mjs';

// Shared plan coordinates keep the hotspots and their artwork together.
export const stations=[
 ['cache',581,386,'READ THE KEEPER’S LOCK'],
 ['bell',1187,431,'RING THE FALLS BELL','Something answers from beneath the bridge!'],
 ['pool',1064,181,'STIR THE SLEEPING LILIES','The lilies open. Tiny lights rise out of the water.'],
 ['cart',1360,561,'SEND THE ORE CART','The wheels strike sparks. The purple seam wakes up!'],
 ['cart',1672,598,'SEND THE ORE CART','The wheels strike sparks. The purple seam wakes up!']
];
const echoes=['bell','pool','stars','cart'];
const pulses=new WeakMap();
const count=s=>echoes.filter(id=>s?.[id]).length;
export function tunnelTrail(g,p){
 const state=p?.npcQuests?.keeperTrail;
 const event=pulses.get(p);
 return {state:state??{},lit:count(state),event,age:event?g.time-event.start:Infinity};
}
export function stationNear(p){
 const pos=hogwartsLocalPoint(p);
 return stations.find(([,x,y])=>Math.hypot(pos.x-(x-144)*1.5,pos.y-y*1.5)<62);
}
export function starGlobeNear(g,p){
 if(g.trainTest?.design?.activeRoom!==STAR_GLOBE.room||p.room)return undefined;
 const pos=hogwartsLocalPoint(p);
 return Math.hypot(pos.x-STAR_GLOBE.x,pos.y-STAR_GLOBE.y)<48?STAR_GLOBE_STATION:undefined;
}
export function stationPrompt(p,station){
 const [id,x,,label]=station,s=p.npcQuests?.keeperTrail;
 if(id==='cache')return s?.claimed?'READ THE KEEPER’S NOTE':count(s)===4?'OPEN THE KEEPER’S CACHE':label+'  '+count(s)+'/4';
 if(id==='cart'&&(s?.east??false)===(x===1360))return 'RECALL THE ORE CART';
 return label;
}
export function useStation(g,p,station,say){
 const [id,,,,message]=station,s=(p.npcQuests??={}).keeperTrail??={};
 if(id==='cache'){
  if(s.claimed)say(g,p,'“Keep one for the climb home.” — The last tunnel keeper');
  else if(count(s)<4){
   const missing=['bridge bell','pool lilies','Directions Tower globe (Hogwarts, upstairs)','ore cart'].filter((_,i)=>!s[echoes[i]]);
   say(g,p,'The lock needs '+missing.join(', ')+'. The paw chamber lies north of the fork.');
  }else if(give(p.inventory,SCOOBY_SNACK,5)){
   s.claimed=true;g.uiRevision=(g.uiRevision||0)+1;
   say(g,p,'Four little clicks. Inside the keeper’s lunch tin you find 5 Scooby Snacks!');
   g.onSound?.('loot',p);g.persist?.();
  }else say(g,p,'The lock clicks open. Make room for 5 Scooby Snacks and try again.');
  return true;
 }
 const last=pulses.get(p);
 if(id==='cart'&&last?.id==='cart'&&g.time-last.start<3)return true;
 const first=!s[id];
 s[id]=true;
 if(id==='cart')s.east=!s.east;
 pulses.set(p,{id,start:g.time});
 const n=count(s);
 say(g,p,message+(s.claimed?'':n===4?' The cache at the paw fork is unlocked!':('  '+n+'/4 echoes.')));
 g.onSound?.(id==='bell'?'brinebellToll':'magic',p);
 if(first||id==='cart')g.persist?.();
 return true;
}
