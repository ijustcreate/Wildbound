import {inCove,near,cache,digCove} from './skull-cove.mjs';
import {footstepMaterial} from './audio.mjs';
import {atLichTreasure,uncoverLichTreasure} from './lich-treasure.mjs';

import {treasureSites} from './treasure-sites.mjs';
export {digSites} from './treasure-sites.mjs';
function soil(g,p,x,y){
 if(g.house?.paths?.some(r=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h))return false;
 return !g.blocked?.(x,y,5)&&['grass','dirt','mud','sand'].includes(footstepMaterial(g,{...p,x,y}));
}
export function startDig(g,p){
 const x=Math.round(p.x+(p.faceX||0)*21),y=Math.round(p.y+(p.faceY||0)*21);
 if(p.attack>0||p.stun||p.swimming||p.broomMount||p.vehicleId||p.jumpHeight>0||p.groundHeight>0||p.bedRest||p.trainRide)return false;
 if(inCove(g)&&near({x,y},cache,30)&&!g.trainTest.cove?.dug){
  p.digTarget={x,y,cove:true};p.attack=p.attackDuration=.68;p.attackClip='long_axe_swing';return true;
 }
 const lich=atLichTreasure(g,x,y)&&!g.trainTest?.digging?.lichChest;
 if(g.trainTest?.design.activeRoom||!lich&&(!soil(g,p,x,y)||!soil(g,p,p.x,p.y)||g.blocked?.((p.x+x)/2,(p.y+y)/2,4))){
  g.message('Dig on natural ground outside.');return false;
 }
 p.digTarget={x,y};p.attack=p.attackDuration=.68;p.attackClip='long_axe_swing';
 return true;
}
export function tickDig(g,p){
 if(!p.digTarget||p.attack>.30)return;
 const {x,y,cove}=p.digTarget;delete p.digTarget;
 if(cove)return digCove(g,p,{x,y});
 if(p.equipment.hand1!=='shovel'||p.hp<=0||p.room||p.stun||p.vehicleId||p.swimming||p.jumpHeight>0||g.trainTest?.design.activeRoom||Math.hypot(x-p.x,y-p.y)>34||!atLichTreasure(g,x,y)&&!soil(g,p,x,y))return;
 const state=(g.trainTest||g.house||g).digging??={holes:[],found:{}};
 state.holes=state.holes.filter(h=>Math.hypot(h.x-x,h.y-y)>12).slice(-159);
 state.holes.push({x,y,born:g.time});
 g.onSound?.('dig',{x,y});
 if(atLichTreasure(g,x,y)&&!state.lichChest)uncoverLichTreasure(g,x,y,state);
 for(const site of treasureSites(g)){
  if(state.found[site.id]||Math.hypot((x-site.x)/site.rx,(y-site.y)/site.ry)>1)continue;
  const loot=g.dropLoot(x,y,site.item,1,site.source,true);
  if(loot){loot.salvageBorn=g.time;state.found[site.id]=true;}
  break;
 }
 g.persist?.();
}
export function drawHoles(c,g){
 if(g.trainTest?.design.activeRoom)return;
 const state=(g.trainTest||g.house||g).digging;
 if(!state)return;
 c.save();
 for(const {x,y,born} of state.holes){
  const rect=(dx,dy,w,h,color)=>{c.fillStyle=color;c.fillRect(x+Math.round(dx),y+Math.round(dy),w,h);};
  for(let i=-6;i<=6;i++){
   const w=12-Math.round(i*i*.21)+(i%2);
   rect(-w,i,2*w,1,i<0?'#735032':'#aa7949');
   if(Math.abs(i)<5)rect(3-w,i,2*w-6,1,i<-2?'#553724':i>2?'#65432d':'#35281f');
  }
  const t=Math.min(1,Math.max(0,(g.time-born)/.36));
  for(let i=0;i<11;i++)rect(Math.cos(i*4)*t*(13+i%5),Math.sin(i*4)*t*8-44*t*(1-t),2+i%3,2,['#c69a5f','#715236','#50351e'][i%3]);
 }
 c.restore();
}
