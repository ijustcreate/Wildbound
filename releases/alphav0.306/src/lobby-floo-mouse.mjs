import {LOBBY_FIREPLACE_GOAL} from './lobby-fireplace-ball.mjs';
import {drawWizardMouse} from './wizard-mouse-motion.mjs';
export const MOUSE_HOLE=Object.freeze({x:335,y:68});
export const FLOO_MOUSE=Object.freeze({id:'floo-witch',x:335,y:139,reach:36,name:'Professor Ashwick'});
export const MOUSE_WAKE_DELAY=1,MOUSE_LEAVE_DELAY=10,FIREPLACE_RANGE=120;
const hearth={x:LOBBY_FIREPLACE_GOAL.x,y:LOBBY_FIREPLACE_GOAL.y+15};
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function newFlooMouse(){return {stage:'hidden',x:MOUSE_HOLE.x,y:MOUSE_HOLE.y,faceX:0,faceY:1,wake:0,away:0,age:0,moving:false,emote:'',emoteTime:0,phase:0,visitIdle:0};}
export function flooMouseVisible(s){return s?.stage!=='hidden'&&s?.stage!=='waiting';}
export function flooMouseInteraction(s){return flooMouseVisible(s)&&!s.stage.startsWith('visit')&&s.stage!=='friend-play'&&dist(s,MOUSE_HOLE)>8?{...FLOO_MOUSE,x:s.x,y:s.y}:null;}
export function setMouseEmote(s,emote,time=1.5){s.emote=emote;s.emoteTime=time;}
function moveTo(s,target,dt,speed){
 const gap=dist(s,target);if(gap<.05){Object.assign(s,{x:target.x,y:target.y,moving:false});return true;}
 const dx=(target.x-s.x)/gap,dy=(target.y-s.y)/gap,step=Math.min(gap,dt*speed);
 s.x+=dx*step;s.y+=dy*step;s.faceX=dx;s.faceY=dy;s.moving=step>0;s.phase+=step*.06;
 return step>=gap;
}
// Lobby-owned transient state; no profiles, game pause, save mutation or per-frame allocation.
const ASHWICK_VISIT_DELAY=90;
const ashwickVisitPath=target=>[FLOO_MOUSE,{x:500,y:180},{x:500,y:390},target];
function advanceAshwickVisit(s,dt,allowed,guestTarget){
 if(!s.stage.startsWith('visit'))return false;
 if(s.stage==='visiting'&&!allowed){s.stage='visit-return';s.visitIndex=Math.max(0,s.visitIndex-1);s.emoteTime=0;}
 else if(s.stage==='visit-wait'&&!allowed){s.stage='visit-return';s.visitIndex=s.visitPath.length-2;s.emoteTime=0;}
 if(s.stage==='visiting'){
  if(moveTo(s,s.visitPath[s.visitIndex],dt,95)){
   if(++s.visitIndex>=s.visitPath.length){s.stage='visit-wait';s.visitAge=0;setMouseEmote(s,'Hello, Frodo!',3);}
  }
 }else if(s.stage==='visit-wait'){
  s.moving=false;s.visitAge+=dt;if(s.visitAge>=3){
   s.stage='visit-return';s.visitIndex=s.visitPath.length-2;setMouseEmote(s,'See you!',1.2);
  }
 }else if(s.stage==='visit-return'){
  const point=s.visitIndex>=0?s.visitPath[s.visitIndex]:MOUSE_HOLE;
  if(moveTo(s,point,dt,105)&&--s.visitIndex < -1)Object.assign(s,newFlooMouse());
 }
 return true;
}
export function tickFlooMouse(s,dt,party,{visitorTarget=null,visitingAllowed=false,guest=false}={}){
 if(!(dt>0))return s;
 // Caller passes actual spawned, non-storage, connected members only.
 const nearby=party.filter(p=>dist(p,hearth)<=FIREPLACE_RANGE);
 const talking=party.find(p=>p.panel==='floo-witch');
 const present=nearby.length>0||!!talking||guest;
 s.emoteTime=Math.max(0,s.emoteTime-dt);s.age+=dt;
 if(advanceAshwickVisit(s,dt,visitingAllowed&&!present,visitorTarget))return s;
 // Off-duty visits are deliberately rare; a nearby player or conversation
 // always wins over leisure. Guests awaken Ashwick at his normal station.
 s.visitIdle=visitingAllowed&&visitorTarget&&!present&&!flooMouseVisible(s)?(s.visitIdle||0)+dt:0;
 if(s.visitIdle>=ASHWICK_VISIT_DELAY){
  s.stage='visiting';s.visitPath=ashwickVisitPath(visitorTarget);s.visitIndex=0;s.visitIdle=0;s.age=0;s.wake=0;return s;
 }
 if(!flooMouseVisible(s)){
  s.wake=present?s.wake+dt:0;s.stage=present?'waiting':'hidden';s.moving=false;
  if(s.wake+1e-8>=MOUSE_WAKE_DELAY){s.stage='emerging';s.x=MOUSE_HOLE.x;s.y=MOUSE_HOLE.y;s.away=0;s.moving=true;s.age=0;s.wake=0;}
  return s;
 }
 s.away=present?0:s.away+dt;
 if(s.stage==='returning'&&present){s.stage='emerging';s.age=0;}
 if(s.stage!=='returning'&&s.away+1e-8>=MOUSE_LEAVE_DELAY){s.stage='returning';s.moving=true;s.age=0;s.emoteTime=0;delete s.sideTarget;}
 if(s.stage==='emerging'){
  if(moveTo(s,FLOO_MOUSE,dt,88)){s.stage='active';s.age=0;setMouseEmote(s,'Squeak!');}
 }else if(s.stage==='returning'){
  if(moveTo(s,MOUSE_HOLE,dt,106)){Object.assign(s,newFlooMouse());}
 }else{
  const target=talking||nearby.reduce((best,p)=>!best||dist(p,s)<dist(best,s)?p:best,null)||(guest?{x:365,y:151}:null);
  // Do not stand precisely behind a tall explorer: a gentle one-off sidestep
  // to the side of their feet keeps the tiny tutor readable and in reach.
  if(!talking&&!guest&&target&&target.y>=s.y-3&&target.y<s.y+56&&Math.abs(target.x-s.x)<16&&!s.sideTarget){
   const sign=target.x>=FLOO_MOUSE.x?-1:1;s.sideTarget={x:clamp(target.x+sign*24,FLOO_MOUSE.x-30,FLOO_MOUSE.x+30),y:clamp(target.y-7,FLOO_MOUSE.y-6,FLOO_MOUSE.y+28)};
  }
  if(!talking&&s.sideTarget){if(moveTo(s,s.sideTarget,dt,52))delete s.sideTarget;}else{s.moving=false;}
  if(!s.moving&&target&&dist(target,s)>1){s.faceX=target.x-s.x;s.faceY=target.y-s.y;}
 }
 return s;
}
export function drawFlooMouseHole(c){
 const {x,y}=MOUSE_HOLE;
 const rows=['.....mmmm.....','...mmss ssmm...'.replace(' ',''),'..mssssssssm..','.mssddddddssm.','.msddoooo ddsm.'.replace(' ',''),'msddoooooo ddsm'.replace(' ',''),'msdooooooo odsm'.replace(' ',''),'msdoooooooodsm','md doooooooodm'.replace(' ',''),'md ooooooooo dm'.replaceAll(' ',''),'mdooooooooo odm'.replace(' ',''),'mdooooooooo odm'.replace(' ',''),'dddddddddddddd'];
 const colors={m:'#665c48',s:'#978366',d:'#302e28',o:'#151c1a'};
 c.save();c.imageSmoothingEnabled=false;
 rows.forEach((row,j)=>Array.from(row).forEach((v,i)=>{if(colors[v]){c.fillStyle=colors[v];c.fillRect(x-7+i,y-12+j,1,1);}}));
 c.fillStyle='#7e6d52';c.fillRect(x-8,y,16,2);c.fillStyle='#3b332a';c.fillRect(x-6,y,12,1);
 c.fillStyle='#a38b65';c.fillRect(x-6,y-9,1,5);c.fillRect(x-4,y-11,3,1);c.restore();
}
export function drawFlooMouse(c,s,time,talking=false){
 if(!flooMouseVisible(s))return;
 const gap=dist(s,MOUSE_HOLE);
 if(gap<1)return;
 c.save();
 // Keep the tail/body inside the hole matte during emergence; floor casts no duplicate actor.
 c.beginPath();c.rect(0,MOUSE_HOLE.y-11,1040,700);c.clip();
 c.globalAlpha*=clamp(gap/12,0,1);
 c.fillStyle='#372d2580';c.fillRect(Math.round(s.x)-5,Math.round(s.y)+1,11,3);
 c.translate(Math.round(s.x),Math.round(s.y));
 drawWizardMouse(c,{...s,hp:1,equipment:{head:'witch_hat_slate'},startled:s.stage==='returning',animationAction:s.moving?(s.stage==='returning'?'scurry':'run'):talking?'talk':'idle'},time);
 c.restore();
}
