import {inCove,near,cache,digCove} from './skull-cove.mjs';
import {footstepMaterial} from './audio.mjs';
import {wildLandmarkBuildings} from './wild-landmark-buildings.mjs';
import {atLichTreasure,uncoverLichTreasure} from './lich-treasure.mjs';

import {treasureSites} from './treasure-sites.mjs';
export {digSites} from './treasure-sites.mjs';
const softSoils=new Set(['grass','dirt','mud','snow']);
const digMaterial=(g,p,x,y)=>footstepMaterial(g,{...p,x,y});
// A floor is never soil, even if a custom floor uses a grass or snow tint.
function onInteriorFloor(g,x,y){
 const houses=[g.house,...(g.trainTest?.design?wildLandmarkBuildings(g.trainTest.design):[])];
 return houses.some(h=>h?.floors?.some(f=>x>=f.x&&x<f.x+f.w&&y>=f.y&&y<f.y+f.h));
}
function soil(g,p,x,y,buriedSand=false){
 if(g.house?.paths?.some(r=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h))return false;
 if(g.blocked?.(x,y,5))return false;
 const material=digMaterial(g,p,x,y);
 return softSoils.has(material)||buriedSand&&material==='sand';
}
// Some authored treasure sites were deliberately placed on beaches/desert.
// Preserve those one-time discoveries without permitting ordinary sand holes.
function buriedSandAt(g,x,y){
 const found=(g.trainTest||g.house||g).digging?.found;
 return treasureSites(g).some(s=>!found?.[s.id]&&Math.hypot((x-s.x)/s.rx,(y-s.y)/s.ry)<=1);
}
function canDig(g,p,x,y){
 if(g.trainTest?.design.activeRoom||onInteriorFloor(g,p.x,p.y)||onInteriorFloor(g,x,y))return false;
 if(atLichTreasure(g,x,y)&&!g.trainTest?.digging?.lichChest)return true;
 const sand=buriedSandAt(g,x,y);
 return soil(g,p,x,y,sand)&&soil(g,p,p.x,p.y,sand)&&!g.blocked?.((p.x+x)/2,(p.y+y)/2,4);
}
function failCue(g,p,x,y){
 const material=digMaterial(g,p,x,y);
 if(material==='sand')return 'digFailSand';
 if(material==='ice')return 'digFailIce';
 if(material==='wood')return 'digFailWood';
 if(material==='water')return 'digFailWater';
 if(material==='carpet')return 'digFailSoft';
 return 'digFailStone';
}
export function startDig(g,p){
 const x=Math.round(p.x+(p.faceX||0)*21),y=Math.round(p.y+(p.faceY||0)*21);
 if(p.attack>0||p.stun||p.swimming||p.broomMount||p.vehicleId||p.jumpHeight>0||p.groundHeight>0||p.bedRest||p.trainRide)return false;
 const cove=inCove(g)&&near({x,y},cache,30)&&!g.trainTest.cove?.dug;
 const valid=cove||canDig(g,p,x,y);
 p.digTarget={x,y,room:g.trainTest?.design.activeRoom??null,...(cove?{cove:true}:valid?{}:{failedCue:failCue(g,p,x,y)})};
 p.attack=p.attackDuration=.68;p.attackClip='long_axe_swing';
 if(!valid)g.message?.('Dig on natural ground outside.');
 return true;
}
export function tickDig(g,p){
 if(!p.digTarget||p.attack>.30)return;
 const {x,y,cove,room,failedCue}=p.digTarget;delete p.digTarget;
 if(p.equipment.hand1!=='shovel'||p.hp<=0||p.room||p.stun||p.vehicleId||p.swimming||p.jumpHeight>0||(room!==undefined&&room!==(g.trainTest?.design.activeRoom??null))||Math.hypot(x-p.x,y-p.y)>34)return;
 if(cove)return digCove(g,p,{x,y});
 if(failedCue||!canDig(g,p,x,y)){
  g.onSound?.(failedCue||failCue(g,p,x,y),{x,y});return;
 }
 const state=(g.trainTest||g.house||g).digging??={holes:[],found:{}};
 state.holes=state.holes.filter(h=>Math.hypot(h.x-x,h.y-y)>12).slice(-159);
 state.holes.push({x,y,born:g.time});
 g.onSound?.('dig',{x,y});
 if(atLichTreasure(g,x,y)&&!state.lichChest)uncoverLichTreasure(g,x,y,state);
 for(const site of treasureSites(g)){
  if(state.found[site.id]||Math.hypot((x-site.x)/site.rx,(y-site.y)/site.ry)>1)continue;
  const loot=g.dropLoot(x,y,site.item,1,site.source,true,site.protected?{protected:true}:undefined);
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
