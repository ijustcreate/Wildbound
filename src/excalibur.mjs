import {expeditionPlayers} from './expedition-player-layers.mjs';
import {FERN_GLADE,SUNSTONE} from './fern-glade.mjs';
import {give,refreshVitals} from './items.mjs';
import {ARTHUR_CROWN,EXCALIBUR} from './museum-relic-items.mjs';

const motions=new WeakMap();
const swordHand=p=>['hand1','hand2'].find(slot=>p.equipment?.[slot]===EXCALIBUR);
const contains=list=>list?.some(item=>item?.type===EXCALIBUR||item?.contents&&contains(item.contents));
const carries=p=>swordHand(p)||contains(p.inventory);
const owns=p=>carries(p)||(p.controlMainLoadout&&carries(p.controlMainLoadout))||
 p.chests?.some(contains)||contains(p.field?.overflow);

// Derive availability from live items, including party members in other rooms.
// A saved quest flag would outlive a return, or a player leaving the game.
export function excaliburAway(g){
 return !!(expeditionPlayers(g)?.some(owns)||contains(g.sharedStash)||contains(g.loot)||
  Object.values(g.trainTest?.expeditionRoomActors||{}).some(scene=>contains(scene.loot)));
}

export function sunstoneMotion(t){
 const motion=motions.get(t);
 if(!motion)return null;
 const age=t.time-motion.start;
 return age>=0&&age<.85?{kind:motion.kind,age}:null;
}

export function sunstonePrompt(g,p){
 const t=g.trainTest;
 if(!t?.design.wildLands||t.design.activeRoom||p.hp<=0||p.room||p.swimming||p.trainRide||
    p.pirateRide||p.broomMount||p.jumpHeight>14)return '';
 const distance=Math.hypot(p.x-SUNSTONE.x,p.y-SUNSTONE.y);
 if(distance>=34||distance>=Math.hypot(p.x-FERN_GLADE.x,p.y-FERN_GLADE.y))return '';
 if(swordHand(p))return 'RETURN EXCALIBUR';
 return excaliburAway(g)?'':'PULL SWORD';
}

export function interactSunstone(g,p){
 if(!sunstonePrompt(g,p))return false;
 const t=g.trainTest,hand=swordHand(p);
 const notice=text=>{t.notice=text;t.noticeUntil=t.time+3;return true;};
 if(hand){
  // Give back socketed gems before releasing the weapon.
  const gems=p.equipmentSockets?.[hand]||[];
  if(gems.length){
   const pack=structuredClone(p.inventory);
   for(const gem of gems)if(!give(pack,gem))return notice('Make room for the socketed gem first.');
   p.inventory=pack;
  }
  p.equipment[hand]=null;
  if(p.equipmentSockets)delete p.equipmentSockets[hand];
  refreshVitals(p);
  notice('Excalibur rests once more.');
 }else{
  if(p.equipment?.head!==ARTHUR_CROWN){
   motions.set(t,{kind:'tug',start:t.time});
   return notice('It shifts a little. The stone awaits King Arthur’s Crown.');
  }
  if(!give(p.inventory,EXCALIBUR))return notice('Make room in your backpack for Excalibur.');
  notice('Excalibur! At full health, swing to cast a blade of light.');
 }
 motions.set(t,{kind:hand?'return':'draw',start:t.time});
 g.onSound?.(hand?'chestOpen':'loot',p);
 g.uiRevision=(g.uiRevision||0)+1;
 g.persist?.();
 return true;
}
