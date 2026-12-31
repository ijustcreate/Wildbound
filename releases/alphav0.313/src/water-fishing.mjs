import {give} from './items.mjs';
import {waterAt} from './environment.mjs';
import {whaleWaterWalkable,whaleBoatBlocked} from './whale-layout.mjs';
import {actionInputLabel} from './action-prompts.mjs';
import {boatPoint} from './whale-fluid.mjs';
import {FISH_SPECIES,FISH_IDS,FISH_HABITAT_LABEL,selectFishingSpecies} from './fishing-species.mjs';
import {startFishingSkill,fishingSkillWindow,advanceFishingSkill} from './fishing-skill.mjs';
import {drawItem} from './item-art.mjs';
import {heldItemWorld} from './player-motion.mjs';
import {wildOceanAt,coastalDepth} from './wild-water-art.mjs';

export const FISH_CATCHES=FISH_IDS;
export const FISH_CAST_TIME=.42;
const FISH_NAMES={silverfin:'a silverfin',amber_perch:'an amber perch',blue_darter:'a blue darter',castaway_boot:'a castaway boot'};
const FEEDBACK_TIME=3.2,feedbackByGame=new WeakMap();
const clip01=n=>Math.max(0,Math.min(1,n));
function rememberFishingFeedback(g,p,f,label,item=null,escaped=false,whale=false){
 let map=feedbackByGame.get(g);if(!map){map=new Map();feedbackByGame.set(g,map);}
 map.set(p.id??p,{at:Number(g.time)||0,target:f.target,label,item,escaped,whale,originX:f.originX,originY:f.originY,fish:f.skill?.fish??null,habitat:f.habitat});
}
export function fishingFeedback(g,p){
 const map=feedbackByGame.get(g),key=p.id??p,value=map?.get(key);
 if(!value)return null;
 const age=(Number(g.time)||0)-value.at;
 if(age<0||age>FEEDBACK_TIME){map.delete(key);return null;}
 return {...value,age};
}
export const fishingFeedbackLabel=(g,p)=>fishingFeedback(g,p)?.label;
export const fishingCasting=f=>!!f&&f.age<(f.releaseAt??0);
export function fishingCastProgress(f){
 if(!f||!f.releaseAt)return 1;
 const wind=f.releaseAt*.42;
 return clip01((f.age-wind)/(f.releaseAt-wind));
}
export const fishingPole=p=>[p.equipment?.hand1,p.equipment?.hand2].includes('whale_fishing_pole');
export function fishingTarget(g,p,{whale=false}={}){
 if(!fishingPole(p)||p.ui||p.hp<=0||p.swimming&&!whale||p.trainRide||p.pirateRide||p.vehicleId||p.broomMount||p.whaleCabin||p.jumpHeight>0||p.diveDepth>.12)return null;
 if(p.room&&!whale)return null;
 const x=whale?p.roomX:p.x,y=whale?p.roomY:p.y;
 const dx=p.faceX||0,dy=p.faceY||0,n=Math.hypot(dx,dy)||1;
 const fx=n===1&&!dx&&!dy?0:dx/n,fy=!dx&&!dy?1:dy/n;
 for(const distance of [82,68,54,40]){
  const tx=Math.round(x+fx*distance),ty=Math.round(y+fy*distance);
  const wet=whale?whaleWaterWalkable(tx,ty)&&!whaleBoatBlocked(tx,ty):['water','shallow'].includes(waterAt(g,tx,ty));
  if(wet)return {x:tx,y:ty};
 }
 return null;
}
// Habitat is evaluated at actual wet cast point, not player location. Wild
// Lands uses the same authored coast classification as the water renderer.
export function fishingHabitat(g,target,{whale=false}={}){
 if(whale)return 'ocean';
 if(g.trainTest?.design?.wildLands&&!g.trainTest.design.activeRoom&&wildOceanAt(target.x,target.y))
  return coastalDepth(target.x,target.y)>1?'ocean':'coast';
 if((g.generatedEnvironment||g.environment)==='beach')
  return waterAt(g,target.x,target.y)==='water'?'ocean':'coast';
 return 'fresh';
}
const hash=(x,y,seed)=>{let n=Math.imul(x|0,374761393)^Math.imul(y|0,668265263)^Math.imul(seed|0,2246822519);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;};
// One local school at the valid aim point; no global particle array or world
// scan. Each seeded cell blooms for at most 8s of a 24s cycle.
export function fishingHotspot(g,target,{whale=false}={}){
 if(!target)return null;
 const wet=whale?whaleWaterWalkable(target.x,target.y)&&!whaleBoatBlocked(target.x,target.y):['water','shallow'].includes(waterAt(g,target.x,target.y));
 if(!wet)return null;
 const cellX=Math.floor(target.x/48),cellY=Math.floor(target.y/48),seed=(g.seed||0)+(whale?919:0);
 const offset=hash(cellX,cellY,seed)*24,phase=((Number(g.time)||0)+offset)%24;
 if(phase>=8)return null;
 const x=cellX*48+24+Math.round((hash(cellX,cellY,seed+1)-.5)*8),y=cellY*48+24+Math.round((hash(cellX,cellY,seed+2)-.5)*8);
 const anchorWet=whale?whaleWaterWalkable(x,y)&&!whaleBoatBlocked(x,y):['water','shallow'].includes(waterAt(g,x,y));
 if(!anchorWet||Math.hypot(target.x-x,target.y-y)>32)return null;
 return {x,y,phase,alpha:Math.min(1,phase*2,(8-phase)*2),seed:hash(cellX,cellY,seed+1)};
}
export function castFishing(g,p,options){
 const target=fishingTarget(g,p,options);if(!target)return false;
 const random=()=>g.random?.()??Math.random(),school=!!fishingHotspot(g,target,options);
 p.waterFishing={target,age:0,releaseAt:FISH_CAST_TIME,bobAt:FISH_CAST_TIME+1.5+random()*2-(school?.5:0),
  originX:options?.whale?p.roomX:p.x,originY:options?.whale?p.roomY:p.y,
  habitat:fishingHabitat(g,target,options),school,whale:!!options?.whale};
 feedbackByGame.get(g)?.delete(p.id??p);
 p.moving=false;return true;
}
export function fishingBobbing(f){return !!f&&!f.skill&&f.age>=f.bobAt&&f.age<=f.bobAt+1;}
// Preserve the legacy helper's public call contract. Actual new encounters
// provide a habitat and use all 30 species. The rare boot remains possible.
export function fishingCatch(random=Math.random,habitat,school=false){
 if(habitat)return selectFishingSpecies(habitat,random,school);
 const roll=random();if(roll<.04)return 'castaway_boot';
 return ['silverfin','amber_perch','blue_darter'][Math.min(2,Math.floor((roll-.04)/.96*3))];
}
function finishFishing(g,p,f,label,item=null,escaped=false,whale=false){
 delete p.waterFishing;g.message?.(label);rememberFishingFeedback(g,p,f,label,item,escaped,whale);
 if(escaped)g.onSound?.('splash',p);
}
export function tickFishing(g,p,input,old,dt,{whale=false}={}){
 const f=p.waterFishing;if(!f)return false;
 const x=whale?p.roomX:p.x,y=whale?p.roomY:p.y;
 if(!fishingPole(p)||p.hp<=0||p.ui||input.inventory||input.close||Math.hypot(x-f.originX,y-f.originY)>12||Math.hypot(input.x||0,input.y||0)>.15||f.whale!=null&&f.whale!==whale){
  delete p.waterFishing;return false;
 }
 const wasAge=f.age;f.age+=Math.max(0,Number(dt)||0);p.moving=false;
 if(Number.isFinite(f.releaseAt)&&f.age>=f.releaseAt&&!f.landed){f.landed=true;g.onSound?.('splash',p);}
 if(!f.skill&&!f.biteSound&&f.age>=f.bobAt&&wasAge<=f.bobAt+1){f.biteSound=true;g.onSound?.('splash',p);}
 const pressed=(input.jump&&!old.jump)||(input.interact&&!old.interact),random=()=>g.random?.()??Math.random();
 if(f.skill){
  const result=advanceFishingSkill(f.skill,dt,pressed,random);
  if(result==='caught'){
   const item=f.skill.fish.id,def=FISH_SPECIES[item],name=FISH_NAMES[item]||((/^[aeiou]/i.test(def.name)?'an ':'a ')+def.name.toLowerCase());
   if(give(p.inventory,item)){
    finishFishing(g,p,f,'Caught '+name+'.',item,false,whale);g.onSound?.('loot',p);g.persist?.();
   }else finishFishing(g,p,f,'Your pack is full. The catch slips away.',null,true,whale);
  }else if(result==='escaped')finishFishing(g,p,f,'The line snapped! The fish escaped.',null,true,whale);
  else if(result==='hit')g.onSound?.('splash',p);
  return true;
 }
 if(pressed){
  if(fishingBobbing(f)){
   const habitat=f.habitat||fishingHabitat(g,f.target,{whale});
   f.habitat=habitat;f.skill=startFishingSkill(fishingCatch(random,habitat,f.school),random);
   g.onSound?.('splash',p);
  }else finishFishing(g,p,f,'The hook missed. Cast again.',null,false,whale);
 }else if(f.age>f.bobAt+1)finishFishing(g,p,f,'The bite passed. Cast again.',null,false,whale);
 return true;
}
// Native pixel rings use a handful of cached unit vectors, not per-frame
// textures or particles. The bobber remains anchored to its real wet target.
const RING=Array.from({length:20},(_,i)=>[Math.cos(i*Math.PI/10),Math.sin(i*Math.PI/10)]);
function fishingRipple(c,x,y,r,alpha,strong=false){
 c.save();c.globalAlpha*=clip01(alpha);c.fillStyle=strong?'#f0f1d5':'#cee6d5';
 for(let i=0;i<RING.length;i++){
  if(!strong&&(i===4||i===5||i===14))continue;
  const [dx,dy]=RING[i];c.fillRect(Math.round(x+dx*r),Math.round(y+dy*r*.46),strong?2:1,1);
 }
 c.restore();
}
function fishingCurve(c,color,width,x,y,mx,my,ex,ey){
 c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(Math.round(x),Math.round(y));
 c.quadraticCurveTo(Math.round(mx),Math.round(my),Math.round(ex),Math.round(ey));c.stroke();
}
export function fishingLineLayer(p,{whale=false}={}){
 const f=p.waterFishing;if(!f)return 'front';
 const x=whale?p.roomX:p.x,y=whale?p.roomY:p.y;
 return f.target.y-y < -Math.abs(f.target.x-x)*.35?'back':'front';
}
export function drawFishingLine(c,p,time,{whale=false,layer=null,size=43}={}){
 const f=p.waterFishing;if(!f||layer&&fishingLineLayer(p,{whale})!==layer)return;
 const {x,y}=whale&&p.whaleDeck?boatPoint(p.roomX,p.roomY,time):{x:whale?p.roomX:p.x,y:whale?p.roomY:p.y};
 const dx=f.target.x-x,dy=f.target.y-y,n=Math.hypot(dx,dy)||1,fx=dx/n,fy=dy/n;
 const casting=fishingCasting(f),flight=fishingCastProgress(f),bite=fishingBobbing(f)||!!f.skill;
 const raise=casting?1-flight:0,bend=bite?6:0;
 const slot=p.equipment?.hand1==='whale_fishing_pole'?'hand1':'hand2';
 const grip=heldItemWorld({...p,x,y},slot,time,undefined,size),hx=grip.x,hy=grip.y;
 const tx=hx+fx*(13-raise*15),ty=hy-17-raise*14+fy*5+bend;
 const mx=hx+fx*(9-raise*9),my=hy-11-raise*7-bend*.55;
 const bx=casting?tx+(f.target.x-tx)*flight:f.target.x;
 const castY=casting?ty+(f.target.y-ty)*flight-Math.sin(flight*Math.PI)*19:f.target.y;
 const dip=casting?0:bite?Math.round(3+Math.sin(time*18)*2):Math.round(Math.sin(time*2.6+bx*.053));
 const by=castY+dip;
 c.save();c.lineCap='round';
 fishingCurve(c,'#392e25',3,hx,hy,mx,my,tx,ty);
 fishingCurve(c,'#c4a16a',1,hx,hy-1,mx,my-1,tx,ty-1);
 // Reel tension bends the tip and tightens the line. Idle line hangs loosely
 // over the water, ending at the same moving float instead of above it.
 fishingCurve(c,'#c3d4b8b8',1,tx,ty,(tx+bx)/2,(ty+by)/2+(bite?2:casting?4:10),bx,by);
 if(!casting){
  const after=f.age-(f.releaseAt??0);
  if(after<.58)fishingRipple(c,bx,f.target.y+2,4+after*31,1-after/.58,true);
  const ripple=(time*.72+bx*.019)%1;
  fishingRipple(c,bx,f.target.y+2,5+ripple*9,(1-ripple)*.38);
  if(bite){
   const pulse=((f.age-f.bobAt)*3)%1;
   fishingRipple(c,bx,f.target.y+2,5+pulse*14,(1-pulse)*.92,true);
   fishingRipple(c,bx,f.target.y+2,3+pulse*8,(1-pulse)*.75,true);
   for(let i=0;i<4;i++){const u=(pulse+i*.26)%1;c.fillStyle='#e6f3dfa0';c.fillRect(Math.round(bx+(i%2?1:-1)*(3+i*2)*u),Math.round(by-2-u*9),1,2);}
   if(!f.skill){c.fillStyle='#392d24';c.fillRect(Math.round(bx)-4,Math.round(by)-22,8,14);c.fillStyle='#ffe893';c.fillRect(Math.round(bx)-1,Math.round(by)-20,2,6);c.fillRect(Math.round(bx)-1,Math.round(by)-12,2,2);}
  }
 }
 c.fillStyle='#433e32';c.fillRect(Math.round(bx)-2,Math.round(by)-4,4,6);
 c.fillStyle='#c94f43';c.fillRect(Math.round(bx)-1,Math.round(by)-4,2,3);
 c.fillStyle='#f2e1be';c.fillRect(Math.round(bx)-1,Math.round(by)-1,2,2);
 c.fillStyle='#f6b076';c.fillRect(Math.round(bx)-1,Math.round(by)-4,1,1);
 c.restore();
}
function fishingInputs(g,p){
 const touch=p.device==='keyboard'&&globalThis.document?.body?.classList?.contains('touch-input-enabled');
 return touch?'Jump / Interact':actionInputLabel(g,p,'jump')+' / '+actionInputLabel(g,p,'interact');
}
export function fishingPromptLabel(g,p){
 const f=p.waterFishing;
 if(!f)return (p.device==='keyboard'&&globalThis.document?.body?.classList?.contains('touch-input-enabled')?'Interact':actionInputLabel(g,p,'interact'))+' · Cast line';
 if(f.skill)return 'Reel in on green!';
 return fishingCasting(f)?'Casting…':fishingBobbing(f)?fishingInputs(g,p)+' · Hook!':'Watch the bobber';
}
export function drawFishingSchool(c,g,p,{whale=false}={}){
 const f=p.waterFishing;if(f&&!f.school)return;
 const target=f?.target||fishingTarget(g,p,{whale});if(!target)return;
 const school=fishingHotspot(g,target,{whale});if(!school||school.alpha<=0)return;
 const t=school.phase,alpha=school.alpha;
 c.save();c.globalAlpha*=alpha*.52;
 for(let i=0;i<3;i++){
  const x=school.x+Math.cos(t*1.7+i*2.4)*7,y=school.y+Math.sin(t*1.8+i*2.4)*3;
  c.fillStyle='#315f61';c.fillRect(Math.round(x)-3,Math.round(y),6,2);
  c.fillRect(Math.round(x)-4,Math.round(y)-1,2,4);
 }
 fishingRipple(c,school.x,school.y,7+t%1*6,.7);
 c.restore();
}
export function drawFishingResult(c,g,p,{whale=false}={}){
 const result=fishingFeedback(g,p);if(!result||result.whale!==whale)return;
 const {item,age,target,escaped,originX,originY}=result;
 if(escaped&&age<1.12){
  const u=clip01(age/1.12),dx=target.x-originX,dy=target.y-originY,n=Math.hypot(dx,dy)||1;
  // Escape remains in water; the retreat stops at the first dry edge.
  let px=target.x+dx/n*u*37,py=target.y+dy/n*u*37;
  const wet=(x,y)=>whale?whaleWaterWalkable(x,y)&&!whaleBoatBlocked(x,y):['water','shallow'].includes(waterAt(g,x,y));
  if(!wet(px,py)){px=target.x;py=target.y;}
  c.save();c.globalAlpha*=1-u;c.fillStyle='#254c54';c.translate(px,py);c.rotate(Math.atan2(dy,dx));c.beginPath();c.ellipse(0,0,5+u*2,2.7,0,0,Math.PI*2);c.fill();
  const tail=Math.sin(age*26)*1.6;c.beginPath();c.moveTo(-4,0);c.lineTo(-9,-3+tail);c.lineTo(-8,tail);c.lineTo(-9,3+tail);c.closePath();c.fill();c.restore();
  if(age<.45){fishingRipple(c,target.x,target.y,3+age*35,1-age/.45,true);for(let i=0;i<5;i++){const a=i*1.26;c.fillStyle='#e0f0dbb0';c.fillRect(Math.round(target.x+Math.cos(a)*age*24),Math.round(target.y+Math.sin(a)*age*12-age*5),1,2);}}
  return;
 }
 if(item&&age<.55){
  const u=clip01(age/.55),x=target.x+(originX-target.x)*u,y=target.y+(originY-24-target.y)*u-Math.sin(u*Math.PI)*28;
  const def=FISH_SPECIES[item];drawItem(c,item,x,y,def?18+def.difficulty*8:18);
 }
}
export function drawFishingPrompt(c,g,p){
 drawFishingResult(c,g,p);
 if(fishingFeedback(g,p)||p.waterFishing?.skill)return;
 if(!p.waterFishing&&(!fishingPole(p)||!fishingTarget(g,p)))return;
 c.save();c.font='bold 11px system-ui';c.textAlign='center';
 const label=fishingPromptLabel(g,p),width=c.measureText(label).width+12;
 // Float and rod stay visible: move the brief callout beside cast path.
 const x=p.x+(p.waterFishing&&p.waterFishing.target.y<p.y?62:0);
 c.fillStyle=fishingBobbing(p.waterFishing)?'#5e4932ed':'#17272de8';c.fillRect(Math.round(x-width/2),Math.round(p.y-58),width,17);
 c.fillStyle='#e4d4ae';c.fillText(label,x,p.y-46);c.restore();
}
function panelBase(c,x,y,w,h){
 c.fillStyle='#132521ee';c.fillRect(x,y,w,h);c.fillStyle='#b7a36e';c.fillRect(x,y,w,2);c.fillRect(x,y+h-2,w,2);c.fillRect(x,y,2,h);c.fillRect(x+w-2,y,2,h);
 c.fillStyle='#405449';c.fillRect(x+4,y+4,w-8,1);
}
const rarityInk={common:'#c7d6c2',uncommon:'#92cf9e',rare:'#89c7ef',legendary:'#f0c97e'};
export function drawFishingHud(c,g,p,w,h,{slot=0,count=1,whale=false,camera=null}={}){
 const f=p.waterFishing,result=fishingFeedback(g,p);
 if(!f?.skill&&!result)return false;
 if(result&&result.whale!==whale)return false;
 const span=w/Math.max(1,count),width=Math.min(294,span-12),height=f?.skill?110:87;
 const target=result?.target,anchor=target&&camera?w/2+(target.x-camera.x)*camera.zoom:span*(slot+.5);
 const x=Math.round(f?.skill?span*slot+(span-width)/2:anchor>=span*(slot+.5)?span*slot+6:span*(slot+1)-width-6);
 if(width<90)return false;
 // Keep playfield and bobber clear. Centered lower reel bar fits between
 // the phone's thumb controls; a top catch card leaves the hero visible.
 const y=f?.skill?Math.max(8,Math.round(h-height-16)):Math.min(65,Math.max(8,Math.round(h*.105)));
 c.save();panelBase(c,x,y,width,height);c.textAlign='left';c.textBaseline='alphabetic';
 if(f?.skill){
  const s=f.skill,win=fishingSkillWindow(s),bx=x+14,by=y+45,bw=width-28;
  c.fillStyle='#f5e3b9';c.font='bold 18px Georgia';c.fillText('FISH ON!',x+13,y+23);
  c.font='bold 12px system-ui';c.textAlign='right';c.fillStyle='#bbd4c9';c.fillText(Math.ceil(Math.max(0,s.limit-s.age))+'s',x+width-12,y+23);
  c.textAlign='left';c.font='12px system-ui';c.fillStyle='#e5d9b9';c.fillText('Tap '+fishingInputs(g,p)+' on green',x+13,y+36,width-24);
  c.fillStyle='#523c34';c.fillRect(bx,by,bw,17);c.fillStyle='#8dbb73';c.fillRect(Math.round(bx+bw*win.left),by,Math.max(1,Math.round(bw*(win.right-win.left))),17);
  c.fillStyle='#cce5a5';c.fillRect(Math.round(bx+bw*win.left),by,Math.max(1,Math.round(bw*(win.right-win.left))),3);
  const mx=Math.round(bx+bw*win.marker);c.fillStyle='#251d16';c.fillRect(mx-3,by-3,6,23);c.fillStyle='#fff3b3';c.fillRect(mx-1,by-2,2,21);
  c.font='bold 12px system-ui';c.fillStyle='#dce8c5';c.fillText('Reel progress',bx,y+77);
  for(let i=0;i<s.needed;i++){c.fillStyle=i<s.caught?'#a7d18e':'#546052';c.fillRect(bx+i*16,y+83,13,6);}
  c.textAlign='right';c.fillStyle=s.misses?'#f3ad8c':'#c6d7c5';c.fillText('Line '+(s.maxMisses-s.misses)+' / '+s.maxMisses,x+width-13,y+88);
 }else{
  const {item,label,fish,habitat,age}=result,def=FISH_SPECIES[item];c.globalAlpha*=clip01((FEEDBACK_TIME-age)*4);
  c.fillStyle='#294039';c.fillRect(x+8,y+10,66,63);c.strokeStyle='#758c72';c.strokeRect(x+8.5,y+10.5,65,62);
  if(item)drawItem(c,item,x+41,y+41,58);else{c.font='bold 26px Georgia';c.fillStyle='#ce9c74';c.textAlign='center';c.fillText('!',x+41,y+49);c.textAlign='left';}
  c.font='bold 12px system-ui';c.fillStyle='#decc99';c.fillText(item?'CATCH LANDED':result.escaped?'FISH ESCAPED':'CAST AGAIN',x+83,y+22,width-91);
  c.font='bold 17px Georgia';c.fillStyle='#f3e0b3';c.fillText(def?.name|| (item?'Castaway boot':label),x+83,y+41,width-91);
  if(def){
   c.font='bold 12px system-ui';c.fillStyle=rarityInk[def.rarity];c.fillText((fish?.cm??def.minSize)+' cm · '+def.rarity.toUpperCase(),x+83,y+56,width-91);
   c.font='11px system-ui';c.fillStyle='#b9c9b7';c.fillText(FISH_HABITAT_LABEL[habitat||def.habitat],x+83,y+69,width-91);
  } else if(!item){c.font='11px system-ui';c.fillStyle='#b9c9b7';c.fillText('Try another cast.',x+83,y+61,width-91);}
 }
 c.restore();return true;
}
