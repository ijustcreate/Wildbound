// Shared by the existing player melee route and Lupin's timed dawn attack.
// This leaf avoids a dialogue/AI/core import cycle.
import {HOGSMEADE_SHACK,hogsmeadeDoor,inHogsmeade} from './hogsmeade-layout.mjs';
const state=g=>g.trainTest.hogsmeade??={};
export const hogsmeadeDoors=(g,b)=>g.trainTest.hogsmeade?.[b.id]||{};
const boardsHealth=42,shackHealth=58;
const available=(g,p)=>g.trainTest?.design?.wildLands&&!g.trainTest.design.activeRoom&&p.hp>0&&!p.trainRide&&!p.room&&!p.swimming&&inHogsmeade(p.x,p.y,50);
const say=(g,text)=>{g.trainTest.notice=text;g.trainTest.noticeUntil=g.trainTest.time+4;g.message?.(text);};
export function hitHogsmeadeDoor(g,p,damage,range,{boardsOnly=false}={}){
 if(!available(g,p)||p.ui||p.faceY>=.65&&p.y>hogsmeadeDoor(HOGSMEADE_SHACK).y)return false;
 const door=hogsmeadeDoor(HOGSMEADE_SHACK),dx=door.x-p.x,dy=door.y-p.y;
 const d=Math.hypot(dx,dy);
 if(d>range||d&&(dx*(p.faceX||0)+dy*(p.faceY||0))/d<.66)return false;
 const status=state(g)[HOGSMEADE_SHACK.id]??={};
 if(status.broken||status.open&&!boardsOnly||boardsOnly&&status.unboarded)return false;
 if(!status.unboarded){
  status.boardDamage=(status.boardDamage||0)+damage;
  if(status.boardDamage>=boardsHealth){status.unboarded=true;say(g,'The planks give way. Open the door or break the rotten wood.');}
 }else{
  status.doorDamage=(status.doorDamage||0)+damage;
  if(status.doorDamage>=shackHealth){status.broken=true;say(g,'The Shack door splinters inward.');}
 }
 g.onSound?.('wood',p);g.persist?.();return true;
}
