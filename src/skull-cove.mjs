import {expeditionPlayers} from './expedition-player-layers.mjs';
import {SKULL_ROCK} from './wild-skull-rock.mjs';
import {give} from './items.mjs';

export const COVE='skull-cove';
export const ladder={...SKULL_ROCK.grotto,id:COVE,name:'Skull Rock',entrance:'skull'};
export const castaway={x:7836,y:5392},cache={x:8205,y:5490},ring={x:8096,y:5230};
export const ringType='discarded_golden_ring';
export const near=(a,b,r)=>Math.hypot(a.x-b.x,a.y-b.y)<r;
export const inCove=g=>g.trainTest?.design.activeRoom===COVE;
export function edge(a){return 1+.05*Math.sin(5*a)+.034*Math.sin(9*a+1)+.017*Math.cos(17*a);}
export function pool(x,y){
 const u=(x-8045)/267,v=(y-5200)/176;
 return Math.hypot(u,v)/edge(Math.atan2(v,u));
}
export function coveBlocked(x,y,r=0){
 const u=(x-8000)/(473-r),v=(y-5335)/(350-r);
 return Math.hypot(u,v)>edge(Math.atan2(v,u))||Math.hypot((x-castaway.x)/(58+r),(y-castaway.y+14)/(31+r))<1;
}
const contains=value=>value===ringType||value?.type===ringType||Array.isArray(value)&&value.some(contains)||Array.isArray(value?.contents)&&contains(value.contents);
export function ownsRing(g){
 const t=g.trainTest;
 return (expeditionPlayers(g)||[]).some(p=>[p.inventory,p.chests,p.starterChest,p.bag,Object.values(p.equipment||{}),
  ...Object.values(p.npcQuests?.gringottsLockbox||{})].some(contains))||
  [g.sharedStash,g.tvWorld?.victoryRewards,g.templeChest,g.victoryRewards,t?.homeChest?.victoryRewards,t?.overlookMaze?.loot,g.house?.overlookMaze?.loot].some(contains)||
  (g.portals||[]).some(d=>contains(d.well?.chest?.items))||
  [g.house?.furniture,g.supplyChests,t?.wildExploration?.chests,g.scenery].some(list=>list?.some(c=>contains(c?.loot)));
}
export function covePrompt(g,p){
 const state=g.trainTest.cove;
 if(near(p,castaway,92)&&state?.freedAt==null)return 'TAKE THE SWORD';
 if(near(p,cache,58)&&!state?.dug)return p.equipment?.hand1==='shovel'?'FACE THE X AND ATTACK TO DIG':'EQUIP SHOVEL AND ATTACK TO DIG';
 return '';
}
function notify(g,text){
 g.trainTest.notice=text;g.trainTest.noticeUntil=g.trainTest.time+3;
 g.message?.(text);
}
export function releaseSword(g,p){
 if(!inCove(g)||!near(p,castaway,92)||g.trainTest.cove?.freedAt!=null)return false;
 if(!give(p.inventory,'sword',1)){notify(g,'Make room for the sword.');return true;}
 (g.trainTest.cove??={}).freedAt=g.trainTest.time;
 notify(g,'You pulled the sword free.');g.onSound?.('loot',p);g.persist?.();return true;
}
export function digCove(g,p,target){
 if(!inCove(g)||p.equipment.hand1!=='shovel'||p.hp<=0||p.swimming||p.room||p.stun||!near(p,target,35)||!near(target,cache,30)||g.trainTest.cove?.dug)return;
 if(g.dropLoot(cache.x,cache.y,'sapphire',1,'Skull Rock buried treasure',true)){
  (g.trainTest.cove??={}).dug=true;g.onSound?.('dig',cache);g.persist?.();
 }
}
export function tickCove(g){
 const state=g.trainTest.cove??={};
 for(const p of g.players){
  if(!p.swimming||p.hp<=0||p.room||p.diveDepth<.7||!p.diveDepth||!near(p,ring,36))continue;
  if(ownsRing(g))return;
  if(!give(p.inventory,ringType,1)){
   if(!(state.remindAfter>g.trainTest.time)){notify(g,'Something glints below. Free a backpack slot.');state.remindAfter=g.trainTest.time+4;}
   continue;
  }
  notify(g,'You found a discarded golden ring!');g.onSound?.('loot',p);g.persist?.();return;
 }
}
