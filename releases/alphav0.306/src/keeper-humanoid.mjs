import {DEFAULT_APPEARANCE} from './appearance.mjs';
import {playerMotion,playerPose,drawPlayer,facingIndex,playerProjector,screenDelta} from './player-motion.mjs';
import {drawRefinedFurniture} from './furniture-art.mjs';

const ink='#251e25',brass='#d49847',edge='#f7d887',wool='#973e32';
const appearance={...DEFAULT_APPEARANCE,face:'brinebell_broad',hair:'crop',hairColor:'#bfb6a2',
 facialHair:'fullbeard',facialHairColor:'#dcd6be',skin:'#d59869',shirt:'#80553b',pants:'#39454b',shoes:'#4b3028'};
function scan(t){
 return Math.sin(1.32*t+.36*Math.sin(t*.81));
}
export function silasActor(a,t=0){
 const home=!!a.home;
 return {...a,kind:'player',sprite:'player',hp:1,maxHp:1,walking:true,
  faceX:home?1:a.faceX??a.face,faceY:home?0:a.faceY??0,
  locomotionHeadDirection:a.searching&&!home?
   facingIndex(a.faceX??a.face,a.faceY??0)+scan(t)*1.12:undefined,
  appearance:home?{...appearance,shirt:'#49635e'}:appearance,
  animationAction:home?'train_sit':a.moving?'walk':'idle'};
}
export function lanternOffset(a,t){
 const side=a.face||1;
 if(a.searching){
  const turn=scan(t),lift=(1+Math.sin(t*1.75))/2;
  return {x:side*(12+Math.round(2*turn)),y:-20-Math.round(5*lift)};
 }
 return {x:side*(11+Math.round(Math.sin(t*(a.moving?5:2)))),y:-13};
}
function paint(c){
 return (x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
}
export function rocker(c,time,occupied){
 c.rotate(occupied?Math.sin(time*1.65)*.078:0);
 drawRefinedFurniture(c,{kind:'rocker',x:-11,y:-10,w:22,h:20,facing:'east'});
}
function spade(r,x,y){
 r(x-1,y-15,3,25,ink);r(x,y-14,1,23,'#bd8151');
 r(x-3,y-17,7,6,ink);r(x-2,y-16,5,3,'#9b633f');r(x-1,y-15,3,2,ink);
 r(x-4,y+7,9,6,ink);r(x-3,y+13,7,2,ink);r(x-1,y+15,3,1,ink);
 r(x-3,y+8,7,4,'#667688');r(x-3,y+8,1,4,'#c9d4c8');r(x,y+9,1,5,'#9badad');
}
function lantern(c,r,x,y,dark){
 r(x-2,y-8,5,6,ink);r(x-1,y-7,3,4,'#977046');
 r(x-4,y-5,9,2,ink);r(x-3,y-3,7,8,ink);r(x-4,y+4,9,2,ink);
 r(x-3,y-4,7,1,brass);r(x-2,y-3,5,6,dark?'#f98932':'#a67943');
 r(x-1,y-2,3,5,dark?'#fff6a8':edge);r(x-2,y+4,5,1,brass);
 if(dark){
  const light=c.createRadialGradient(x,y,0,x,y,21);
  light.addColorStop(0,'#ffc34688');light.addColorStop(1,'#ff8b2300');
  c.fillStyle=light;c.fillRect(x-21,y-21,42,42);
 }
}
export function drawKeeper(c,a,t,dark){
 const actor=silasActor(a,t),pose={...playerPose(actor,t,playerMotion)};
 const d=facingIndex(actor.faceX,actor.faceY),project=playerProjector(playerMotion);
 const r=paint(c),sign=a.face||1,light=lanternOffset(a,t);
 const bend=a.tending?3+2*Math.sin(t*4):0;
 // Fit the grip to the projected hand without changing shared animation data.
 function move(key,dx,dy){
  const delta=screenDelta(dx,dy,d);
  pose[key]=pose[key].map((v,i)=>v+delta[i]);
 }
 function reach(side,x,y){
  const joint='hand'+side,h=project(pose[joint],d);
  move(joint,x-h.x,y-h.y);move('elbow'+side,(x-h.x)*.48,(y-h.y)*.48);
 }
 if(a.home){
  rocker(c,t,true);c.translate(0,-2);
 }else{
  if(bend)for(const key of Object.keys(pose)){
   if(/^(head|ear|eye|nose|mouth|neck|chest|shoulder)/.test(key))move(key,sign*bend,bend*.7);
  }
  const grip=a.tending?{x:sign*10,y:-18+bend}:{x:light.x,y:light.y-8};
  reach('R',grip.x,grip.y);
  if(a.searching){
   const elbow=project(pose.elbowR,d);
   move('elbowR',sign*8-elbow.x,-22-elbow.y);
   for(const key of ['head','eyeR','eyeL','nose','mouth','earR','earL'])if(pose[key])move(key,sign*scan(t),-.8);
  }
  if(a.tending)reach('L',grip.x,grip.y-7);
  else reach('L',-sign*8,-16);
  spade(r,a.tending?grip.x:-sign*8,a.tending?grip.y:-16);
 }
 const p=drawPlayer(c,actor,t,playerMotion,pose);
 const h=p.head,b=p.chest;
 if(a.home){
  r(-9,-9,18,3,ink);r(-9,-9,17,1,brass);
  r(6,-10,2,10,ink);r(6,-10,1,8,'#926140');
  const hand=p.handR;
  r(hand.x,hand.y-5,6,5,'#ebd9ab');r(hand.x+1,hand.y-5,4,1,'#653a28');
  r(hand.x+5,hand.y-4,3,3,'#c99758');r(hand.x+2,hand.y-9+Math.sin(t*3),1,3,'#fff4cc99');
  return;
 }
 // Corduroy field coat, scarf, brass clasp and a felt brim with a sprig.
 const x=p.pelvis.x,y=p.pelvis.y;
 r(x-5,y-2,11,7,'#533329');r(x-4,y-2,8,6,'#845036');
 r(x-4,y,8,1,ink);r(x-1,y,3,2,brass);r(x+2,y+1,2,2,'#b67940');
 r(b.x-5,b.y-2,11,3,wool);r(b.x-4,b.y-2,8,1,'#e06a43');r(b.x-4,b.y,2,5,wool);
 r(h.x-6,h.y-10,12,7,ink);r(h.x-5,h.y-11,10,6,ink);
 r(h.x-4,h.y-10,8,4,'#405054');r(h.x-5,h.y-6,10,2,'#ab7142');
 r(h.x-9,h.y-4,18,2,ink);r(h.x-7,h.y-4,14,1,'#53605a');
 r(h.x-5,h.y-7,2,3,'#84a465');r(h.x-6,h.y-7,2,2,'#da664e');
 if(a.tending){
  r(p.handR.x-1,p.handR.y-1,3,3,'#ca9260');
  for(let i=0;i<4;i++)r(sign*(11+i),-1-Math.abs(4*Math.sin(t*4+i)),1,1,i%2?brass:'#59371e');
 }else lantern(c,r,light.x,light.y,dark);
}
