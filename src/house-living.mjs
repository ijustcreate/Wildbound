import {mapleWestActive} from './car-time.mjs';
import {yardBroken} from './maple-court.mjs';
import {visitingCottage,onCourt,courtStructures,yardSeats} from './maple-court.mjs';
import {backyardBall,stepBackyardBall} from './backyard-ball.mjs';
import {give} from './items.mjs';
import {unwrapChristmasGift} from './holiday-decor.mjs';
import {interactChicken} from './chicken-carry.mjs';
import {drawHouseApplianceEffect} from './house-appliance-art.mjs';
import {houseApplianceUsable,teaReady,tickKettle,removeKettle} from './house-appliance-state.mjs';
import {activeHouseSeat,houseChairApproachable,houseSeatPrompt,interactHouseSeat} from './house-chair-seating.mjs';
import {residentBedOccupants,wakeResidentInBed} from './maple-court-people.mjs';
const distanceTo=(p,f)=>Math.hypot(p.x-Math.max(f.x,Math.min(f.x+f.w,p.x)),p.y-Math.max(f.y,Math.min(f.y+f.h,p.y)));
export function houseLivingTarget(g,p){
 if(p.room||p.ui||p.vehicleId||p.hp<=0)return null;
 const seat=activeHouseSeat(g,p);if(seat)return seat;
 const ball=backyardBall(g.house);if(!mapleWestActive(g,p)&&ball?.canKick(p)&&!p.bedRest&&!p.swimming)return ball;
 const furniture=visitingCottage(g,p)?.furniture||g.house?.furniture||[];
 const target=(onCourt(g.trainTest)&&!mapleWestActive(g,p)?furniture.concat(yardSeats):furniture).filter(f=>{
  if(f.destroyed||yardBroken(g,f)||distanceTo(p,f)>=44)return false;
  if(f.kind==='shovel_mount')return !f.opened;
  if(f.kind==='piano')return !f.broken&&!Object.values(f.sectionDamage||{}).some(part=>part.broken);
  if(f.kind==='chair'||f.kind==='sofa')return houseChairApproachable(g,p,f);
  return f.kind==='bed'||houseApplianceUsable(f)||f.kind==='wrapped_gift'&&!f.opened;
 }).sort((a,b)=>distanceTo(p,a)-distanceTo(p,b))[0];
 if(!target)return null;
 // A closer doorway keeps priority over adjacent bedroom or kitchen furniture.
 if((g.house?.doors||[]).some(d=>!d.destroyed&&distanceTo(p,d)<distanceTo(p,target)))return null;
 return target;
}
export function houseBedPrompt(g,p,bed,empty='REST'){
 const residents=residentBedOccupants(g,p,bed);
 if(residents.some(a=>a.homeUse?.kind==='sleep'))return 'WAKE';
 if(residents.length||(g.players||[]).some(q=>q!==p&&q.bedRest?.x===bed.x&&q.bedRest?.y===bed.y))return 'OCCUPIED';
 return empty;
}
export function interactHouseLiving(g,p){
 const f=houseLivingTarget(g,p);if(!f)return false;
 if(f.kind==='shovel_mount'){
  if(!give(p.inventory,'shovel')){g.message('Make room for the shovel.');return true;}
  f.opened=true;g.onSound?.('pickup',p);g.message('Garden shovel acquired. Equip it and press Attack to dig.');g.persist?.();return true;
 }
 if(f.kind==='practice_ball'){if(f.kick(p))g.onSound?.('lobbyKick',f);return true;}
 if(f.kind==='piano'){g.onSound?.('pianoArpeggio',p);return true;}
 if(f.kind==='chair'||f.kind==='sofa')return interactHouseSeat(g,p,f);
 if(f.kind==='wrapped_gift')return unwrapChristmasGift(g,p,f);
 if(teaReady(f)){
  if(!give(p.inventory,'cup_of_tea')){g.message('Make room in your backpack for tea.');return true;}
  removeKettle(f);g.message('Poured a cup of tea.');g.persist?.();return true;
 }
 if(f.kind==='bed'){
  if(wakeResidentInBed(g,p,f))return true;
  if(residentBedOccupants(g,p,f).length){g.message('This bed is occupied.');return true;}
  if(p.heldChickenId)interactChicken(g,p);
  if((g.players||[]).some(q=>q!==p&&q.bedRest?.x===f.x&&q.bedRest?.y===f.y)){g.message('This bed is occupied.');return true;}
  const exits=[{x:p.x,y:p.y},{x:f.x-18,y:f.y+f.h*.55},{x:f.x+f.w+18,y:f.y+f.h*.55},{x:f.x+f.w/2,y:f.y+f.h+25}];
  const exit=exits.find(q=>!g.blocked?.(q.x,q.y,8,false,false,false,14));if(!exit)return false;
  p.bedRest={seed:g.seed,x:f.x,y:f.y,w:f.w,h:f.h,exit};p.x=f.x+f.w/2;p.y=f.y+30;p.sleeping=1;p.bedRestAge=0;p.moving=false;p.attack=0;p.charge=0;p.dashTime=0;p.slideX=p.slideY=0;p.faceX=0;p.faceY=1;
  g.message('Resting. Move or jump to wake up.');
 }else{f.applianceOn=!f.applianceOn;tickKettle(f,0);g.message((f.kind==='sink'?'Tap':'Stove')+(f.applianceOn?' on.':' off.'));}
 g.persist?.();return true;
}
export function wakeFromBed(p){
 const rest=p.bedRest;if(!rest)return;
 p.x=rest.exit.x;p.y=rest.exit.y;p.sleeping=0;p.groundHeight=0;p.jumpHeight=0;p.jumpVelocity=0;p.jumpHeld=false;delete p.bedRest;delete p.bedRestAge;
}
export function tickHouseLiving(g,dt,inputs={}){
 stepBackyardBall(g,dt);
 const furniture=g.house?.furniture||[];
 for(const f of onCourt(g.trainTest)?furniture.concat(courtStructures(g.trainTest.finalGame).furniture):furniture){
  if(f.kind==='stove')tickKettle(f,dt);
  if(f.kind==='sink'&&houseApplianceUsable(f))
   f.waterLevel=Math.max(0,Math.min(1,(f.waterLevel||0)+(f.applianceOn ? .22 : -.09)*dt));
 }
 for(const p of g.players||[]){if(!p.bedRest)continue;
  if(p.bedRest.seed!==g.seed){delete p.bedRest;delete p.bedRestAge;p.sleeping=0;continue;}
  const i=inputs[p.device]||{},bed=(visitingCottage(g,p)?.furniture||g.house?.furniture||[]).find(f=>f.kind==='bed'&&!f.destroyed&&f.x===p.bedRest.x&&f.y===p.bedRest.y);
  const waking=Math.hypot(i.x||0,i.y||0)>.15||i.jump||i.attack||i.dodge;
  if(p.bedRest.wakeAfterRelease&&!waking)delete p.bedRest.wakeAfterRelease;
  if(!bed||p.room||p.ui||p.hp<=0||p.hit>0||waking&&!p.bedRest.wakeAfterRelease){wakeFromBed(p);continue;}
  p.sleeping=1;p.bedRestAge=(p.bedRestAge||0)+dt;p.hp=Math.min(p.maxHp||100,p.hp+(p.maxHp||100)*.16*dt);p.moving=false;
 }
}
export function drawHouseAppliances(c,g,showPrompt=true){
 for(const f of g.house?.furniture||[])drawHouseApplianceEffect(c,f,g.time||0);
 if(showPrompt)for(const box of g.house?.furniture||[]){
  if(box.kind!=='mailbox'||box.destroyed||box.broken||!g.players?.some(p=>!p.room&&!p.ui&&p.hp>0&&Math.hypot(p.x-box.x-box.w/2,p.y-box.y-box.h/2)<62))continue;
  c.save();c.font='8px sans-serif';c.textAlign='center';c.fillStyle='#fff0c9';
  c.fillText('Interact · Open mailbox',box.x+box.w/2,box.y-22);c.restore();
 }
 const nearby=showPrompt&&(g.players||[]).filter(p=>!p.bedRest).map(p=>({p,target:houseLivingTarget(g,p)})).find(entry=>entry.target);
 if(nearby){
  const {p,target}=nearby;
  let label;
  if(target.kind==='chair'||target.kind==='sofa')label=houseSeatPrompt(g,p,target);
  else if(target.kind==='wrapped_gift')label='Unwrap gift';
  else if(target.kind==='practice_ball')label='Kick ball';
  else if(target.kind==='shovel_mount')label='Take shovel';
  else if(target.kind==='piano')label='Play piano';
  else if(target.kind==='bed')label=houseBedPrompt(g,p,target,'Sleep');
  else if(teaReady(target))label='Pour tea';
  else label=(target.kind==='sink'?'Tap':'Stove')+(target.applianceOn?' off':' on');
  c.save();c.font='8px sans-serif';c.textAlign='center';c.fillStyle='#f0dfb7';
  c.fillText('Interact · '+label,target.x+(target.w||0)/2,target.y-23);c.restore();
 }
}
export function drawBedSleeper(c,p,time,animator,size=55){
 const b=p.bedRest;if(!b)return false;
 // The rotated sleep pose puts the head four units left and fourteen above its anchor.
 const center=b.x+b.w/2,top=b.y+8+Math.min(22,b.h*.24)/2-15;
 const fold=b.y+Math.floor(b.h*.37)-16;
 const edge=Math.min(fold+2,top+7)+Math.round(Math.sin((p.bedRestAge||0)*2.2)*.6);
 c.save();
 c.beginPath();c.rect(b.x,b.y-28,b.w,edge-b.y+28);c.clip();
 c.translate(center+4*size/55,top+14*size/55);c.rotate(-Math.PI/2);
 animator.draw(c,{...p,x:0,y:0,animationAction:'sleep',jumpHeight:0,groundHeight:0,faceX:0,faceY:1},time,size);
 c.restore();
 // Tuck a stepped linen cuff into the existing quilt, leaving the footboard visible.
 c.save();
 const band=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
 const half=Math.min(12,b.w/2-5);
 band(center-half,edge+1,half*2,Math.max(1,fold+4-edge),'#719291');
 for(const [inset,dy,color] of [[0,1,'#b2a485'],[1,0,'#d9caaa'],[3,0,'#f2e5bf']])
  band(center-half+inset,edge+dy,2*(half-inset),3,color);
 band(center-half+3,edge+3,2*half-6,1,'#a5bdb0');
 // A small rising trail starts just above the pillow.
 c.fillStyle='#cbefff';c.textAlign='center';
 for(let i=0;i<3;i++){
  c.font='bold '+(6-i)+'px sans-serif';
  c.fillText('z',center+7+i*3,Math.round(top-9-i*4+Math.sin(time*3+i)));
 }
 c.restore();return true;
}
