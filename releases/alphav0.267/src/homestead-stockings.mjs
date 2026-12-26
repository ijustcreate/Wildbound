import {give} from './items.mjs';
import {wildHomesteadHearth} from './wild-homestead-layout.mjs';

export const CHRISTMAS_TRAIN_TICKET='christmas_train_ticket';
export const HOMESTEAD_STOCKINGS=[
 {letter:'E',name:'ember',offset:-13,reward:'chocolate_frog',red:true},
 {letter:'A',name:'astral',offset:12,reward:CHRISTMAS_TRAIN_TICKET,red:false},
];

function reachableStocking(g,p){
 const t=g.trainTest;
 if(!t?.design.wildLands||t.design.activeRoom||p.hp<=0||p.room||p.ui||p.vehicleId||p.trainRide||
  p.pirateRide||p.swimming||p.broomMount||p.wingHover||p.jumpHeight>2)return null;
 const hearth=wildHomesteadHearth(t.design);
 if(hearth.destroyed)return null;
 const {x,y}=hearth;
 const stocking=HOMESTEAD_STOCKINGS.find(s=>s.name===p.name?.trim().toLowerCase());
 if(!stocking||t.homesteadStockings?.[stocking.letter])return null;
 return Math.abs(p.x-x-stocking.offset)<=14&&p.y>=y-21&&p.y<=y+34?stocking:null;
}

export function homesteadStockingPrompt(g,p){
 const stocking=reachableStocking(g,p);
 return stocking?'CHECK '+stocking.letter+' STOCKING':'';
}

export function checkHomesteadStocking(g,p){
 const stocking=reachableStocking(g,p);
 if(!stocking)return false;
 if(!give(p.inventory,stocking.reward)){
  g.message?.('Make room in your backpack before checking the stocking.');
  return true;
 }
 (g.trainTest.homesteadStockings??={})[stocking.letter]=true;
 g.onSound?.('loot',p);
 g.message?.(stocking.red?'You found a Chocolate Frog.':'You found a Christmas Train Ticket.');
 g.persist?.();
 return true;
}
