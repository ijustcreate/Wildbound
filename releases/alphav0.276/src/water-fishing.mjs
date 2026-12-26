import {give} from './items.mjs';
import {waterAt} from './environment.mjs';
import {whaleWaterWalkable,whaleBoatBlocked} from './whale-layout.mjs';
import {actionInputLabel} from './action-prompts.mjs';
import {boatPoint} from './whale-fluid.mjs';

export const FISH_CATCHES=['silverfin','amber_perch','blue_darter'];
export const fishingPole=p=>[p.equipment?.hand1,p.equipment?.hand2].includes('whale_fishing_pole');
export function fishingTarget(g,p,{whale=false}={}){
 if(!fishingPole(p)||p.ui||p.hp<=0||p.swimming&&!whale||p.trainRide||p.pirateRide||p.vehicleId||p.broomMount||p.whaleCabin||p.jumpHeight>0||p.diveDepth>.12)return null;
 if(p.room&&!whale)return null;
 const x=whale?p.roomX:p.x,y=whale?p.roomY:p.y;
 const dx=p.faceX||0,dy=p.faceY||0,n=Math.hypot(dx,dy)||1;
 const fx=n===1&&!dx&&!dy?0:dx/n,fy=!dx&&!dy?1:dy/n;
 for(const distance of [82,68,54,40]){
  const tx=Math.round(x+fx*distance),ty=Math.round(y+fy*distance);
  const wet=whale?whaleWaterWalkable(tx,ty)&&!whaleBoatBlocked(tx,ty):
   ['water','shallow'].includes(waterAt(g,tx,ty))&&!['bridge','wood','floodbridge'].includes(waterAt(g,tx,ty));
  if(wet)return {x:tx,y:ty};
 }
 return null;
}
export function castFishing(g,p,options){
 const target=fishingTarget(g,p,options);if(!target)return false;
 const random=()=>g.random?.()??Math.random();
 p.waterFishing={target,age:0,bobAt:1.5+random()*2,originX:options?.whale?p.roomX:p.x,originY:options?.whale?p.roomY:p.y};
 p.moving=false;g.onSound?.('splash',p);return true;
}
export function fishingBobbing(f){return !!f&&f.age>=f.bobAt&&f.age<=f.bobAt+1;}
export function fishingCatch(random=Math.random){
 const roll=random();
 if(roll<.04)return 'castaway_boot';
 return FISH_CATCHES[Math.min(2,Math.floor((roll-.04)/.96*3))];
}
export function tickFishing(g,p,input,old,dt,{whale=false}={}){
 const f=p.waterFishing;if(!f)return false;
 const x=whale?p.roomX:p.x,y=whale?p.roomY:p.y;
 if(!fishingPole(p)||p.ui||input.inventory||input.close||Math.hypot(x-f.originX,y-f.originY)>12||Math.hypot(input.x||0,input.y||0)>.15){
  delete p.waterFishing;return false;
 }
 f.age+=dt;p.moving=false;
 if((input.jump&&!old.jump)||(input.interact&&!old.interact)){
  if(fishingBobbing(f)){
   const random=()=>g.random?.()??Math.random();
   if(random()<.8){
    const item=fishingCatch(random);
    if(give(p.inventory,item)){g.message?.('Caught '+({silverfin:'a silverfin',amber_perch:'an amber perch',blue_darter:'a blue darter',castaway_boot:'a castaway boot'}[item])+'.');g.persist?.();}
    else g.message?.('Your pack is full. The catch slips away.');
   }else g.message?.('The fish slipped off the hook.');
  }else g.message?.('The hook missed. Cast again.');
  delete p.waterFishing;
 }else if(f.age>f.bobAt+1){delete p.waterFishing;g.message?.('The bite passed. Cast again.');}
 return true;
}
export function drawFishingLine(c,p,time,{whale=false}={}){
 const f=p.waterFishing;if(!f)return;
 const {x,y}=whale&&p.whaleDeck?boatPoint(p.roomX,p.roomY,time):{x:whale?p.roomX:p.x,y:whale?p.roomY:p.y};
 const dx=f.target.x-x,dy=f.target.y-y,n=Math.hypot(dx,dy)||1;
 const tx=x+dx/n*15,ty=y-30+dy/n*5,bx=f.target.x,by=f.target.y;
 const dip=fishingBobbing(f)?Math.round(3+Math.sin(time*18)*2):0;
 const stroke=(color,width,points)=>{c.strokeStyle=color;c.lineWidth=width;c.beginPath();points.forEach(([a,b],i)=>i?c.lineTo(Math.round(a),Math.round(b)):c.moveTo(Math.round(a),Math.round(b)));c.stroke();};
 c.save();
 stroke('#392e25',3,[[x+4,y-16],[tx,ty]]);
 stroke('#c4a16a',1,[[x+4,y-17],[tx,ty]]);
 stroke('#a5b9a8',1,[[tx,ty],[tx+(bx-tx)*.5,(ty+by)/2+9],[bx,by-dip]]);
 c.fillStyle='#95b9ab';c.fillRect(bx-6,by+2,12,1);c.fillRect(bx-3,by+4,6,1);
 c.fillStyle='#403c32';c.fillRect(bx-3,by-3+dip,6,5);
 c.fillStyle='#d17749';c.fillRect(bx-2,by-4+dip,4,3);
 c.fillStyle='#eee0b2';c.fillRect(bx-2,by-1+dip,4,2);
 c.restore();
}
export function drawFishingPrompt(c,g,p){
 if(!p.waterFishing&&(!fishingPole(p)||!fishingTarget(g,p)))return;
 c.save();c.font='bold 11px system-ui';c.textAlign='center';
 const label=p.waterFishing?(fishingBobbing(p.waterFishing)?actionInputLabel(g,p,'jump')+' · Reel in':'Watch the bobber'):
  actionInputLabel(g,p,'interact')+' · Cast line';
 const width=c.measureText(label).width+12;
 c.fillStyle='#17272de8';c.fillRect(Math.round(p.x-width/2),Math.round(p.y-58),width,17);
 c.fillStyle='#e4d4ae';c.fillText(label,p.x,p.y-46);c.restore();
}
