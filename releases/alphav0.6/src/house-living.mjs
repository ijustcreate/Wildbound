import {unwrapChristmasGift} from './holiday-decor.mjs';
import {interactChicken} from './chicken-carry.mjs';
import {drawHouseApplianceEffect} from './house-appliance-art.mjs';
import {houseApplianceUsable} from './house-appliance-state.mjs';
import {activeHouseSeat,houseChairApproachable,houseSeatPrompt,interactHouseSeat} from './house-chair-seating.mjs';
const distanceTo=(p,f)=>Math.hypot(p.x-Math.max(f.x,Math.min(f.x+f.w,p.x)),p.y-Math.max(f.y,Math.min(f.y+f.h,p.y)));
export function houseLivingTarget(g,p){
 if(p.room||p.ui||p.vehicleId||p.hp<=0)return null;
 const seat=activeHouseSeat(g,p);if(seat)return seat;
 const target=(g.house?.furniture||[]).filter(f=>!f.destroyed&&distanceTo(p,f)<44&&
  (f.kind==='piano'||f.kind==='bed'||houseApplianceUsable(f)||f.kind==='wrapped_gift'&&!f.opened||f.kind==='chair'&&houseChairApproachable(g,p,f)))
  .sort((a,b)=>distanceTo(p,a)-distanceTo(p,b))[0];
 if(!target)return null;
 // A closer doorway keeps priority over adjacent bedroom or kitchen furniture.
 if((g.house?.doors||[]).some(d=>!d.destroyed&&distanceTo(p,d)<distanceTo(p,target)))return null;
 return target;
}
export function interactHouseLiving(g,p){
 const f=houseLivingTarget(g,p);if(!f)return false;
 if(f.kind==='piano'){g.onSound?.('pianoArpeggio',p);return true;}
 if(f.kind==='chair')return interactHouseSeat(g,p,f);
 if(f.kind==='wrapped_gift')return unwrapChristmasGift(g,p,f);
 if(f.kind==='bed'){
  if(p.heldChickenId)interactChicken(g,p);
  if((g.players||[]).some(q=>q!==p&&q.bedRest?.x===f.x&&q.bedRest?.y===f.y)){g.message('This bed is occupied.');return true;}
  const exits=[{x:p.x,y:p.y},{x:f.x-18,y:f.y+f.h*.55},{x:f.x+f.w+18,y:f.y+f.h*.55},{x:f.x+f.w/2,y:f.y+f.h+25}];
  const exit=exits.find(q=>!g.blocked?.(q.x,q.y,8,false,false,false,14));if(!exit)return false;
  p.bedRest={seed:g.seed,x:f.x,y:f.y,w:f.w,h:f.h,exit};p.x=f.x+f.w/2;p.y=f.y+30;p.sleeping=1;p.bedRestAge=0;p.moving=false;p.attack=0;p.charge=0;p.dashTime=0;p.slideX=p.slideY=0;p.faceX=0;p.faceY=1;
  g.message('Resting. Move or jump to wake up.');
 }else{f.applianceOn=!f.applianceOn;g.message((f.kind==='sink'?'Tap':'Stove')+(f.applianceOn?' on.':' off.'));}
 g.persist?.();return true;
}
export function wakeFromBed(p){
 const rest=p.bedRest;if(!rest)return;
 p.x=rest.exit.x;p.y=rest.exit.y;p.sleeping=0;p.groundHeight=0;p.jumpHeight=0;p.jumpVelocity=0;p.jumpHeld=false;delete p.bedRest;delete p.bedRestAge;
}
export function tickHouseLiving(g,dt,inputs={}){
 for(const f of g.house?.furniture||[])if(f.kind==='sink'&&houseApplianceUsable(f))f.waterLevel=Math.max(0,Math.min(1,(f.waterLevel||0)+(f.applianceOn ? .22 : -.09)*dt));
 for(const p of g.players||[]){if(!p.bedRest)continue;
  if(p.bedRest.seed!==g.seed){delete p.bedRest;delete p.bedRestAge;p.sleeping=0;continue;}
  const i=inputs[p.device]||{},bed=(g.house?.furniture||[]).find(f=>f.kind==='bed'&&!f.destroyed&&f.x===p.bedRest.x&&f.y===p.bedRest.y);
  const waking=Math.hypot(i.x||0,i.y||0)>.15||i.jump||i.attack||i.dodge;
  if(p.bedRest.wakeAfterRelease&&!waking)delete p.bedRest.wakeAfterRelease;
  if(!bed||p.room||p.ui||p.hp<=0||p.hit>0||waking&&!p.bedRest.wakeAfterRelease){wakeFromBed(p);continue;}
  p.sleeping=1;p.bedRestAge=(p.bedRestAge||0)+dt;p.hp=Math.min(p.maxHp||100,p.hp+(p.maxHp||100)*.16*dt);p.moving=false;
 }
}
export function drawHouseAppliances(c,g,showPrompt=true){
 for(const f of g.house?.furniture||[])drawHouseApplianceEffect(c,f,g.time||0);
 const nearby=showPrompt&&(g.players||[]).filter(p=>!p.bedRest).map(p=>({p,target:houseLivingTarget(g,p)})).find(entry=>entry.target);
 if(nearby){
  const {p,target}=nearby;
  let label;
  if(target.kind==='chair')label=houseSeatPrompt(g,p,target);
  else if(target.kind==='wrapped_gift')label='Unwrap gift';
  else if(target.kind==='piano')label='Play piano';
  else if(target.kind==='bed')label='Sleep';
  else label=(target.kind==='sink'?'Tap':'Stove')+(target.applianceOn?' off':' on');
  c.save();c.font='8px sans-serif';c.textAlign='center';c.fillStyle='#f0dfb7';
  c.fillText('Interact · '+label,target.x+target.w/2,target.y-23);c.restore();
 }
}
export function drawBedSleeper(c,p,time,animator){
 const b=p.bedRest;if(!b)return false;
 c.save();c.translate(p.x,p.y);c.rotate(-Math.PI/2);animator.draw(c,{...p,x:0,y:0,animationAction:'sleep',jumpHeight:0,groundHeight:0,faceX:0,faceY:1},time,55);c.restore();
 c.save();const rise=Math.sin((p.bedRestAge||0)*2.2)*.5;c.fillStyle='#638680';c.fillRect(b.x+7,b.y+25+rise,b.w-14,b.h-35-rise);c.fillStyle='#91aaa0';c.fillRect(b.x+9,b.y+26+rise,b.w-18,3);c.restore();return true;
}
