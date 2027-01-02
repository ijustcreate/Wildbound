import {drawArcadeTitleArt} from './felix-arcade-title-art.mjs';
// Original pixel-art faux-3D Prize Claw cabinet. Host owns RAF/input/closure.
// One Wildbound gold per valid drop; deterministic mechanical grip and seeded rare slips.
// MIT upstream neciszhang/claw3d GrabController.tsx revision e03644505f26ac2fbf801085f0c4e016e764a069:
// staged close/hold/final squeeze, overlapping return motors, carried offset easing,
// spring-damper swing and slip momentum adapted into deterministic 2.5D motion.
// See docs/licenses/FELIX-ARCADE-CLAW-MIT.txt.
import {ITEMS} from './items.mjs';
import {paidArcadeStart,arcadeGold} from './felix-arcade-credit.mjs';
import {drawSolidClawPrize,drawClawEssenceGlow} from './felix-arcade-claw-art.mjs';
import {clawPrizeDef,ensureClawStock,reserveClawPrize,claimHeldClawPrize,clawOwnerKey,CLAW_CHUTE,clawFloorPosition,clawChuteContains,clawSlipOutcome} from './felix-arcade-claw-stock.mjs';

export const CLAW_WIDTH=384,CLAW_HEIGHT=216;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t*t*(3-2*t);
const CX=151, BACK_Y=102, DEPTH_SCALE=1.04, BACK_W=220;
const GRIP_HANG=12,TOP_SETTLE=.32;
const chute={x:CLAW_CHUTE.x,z:CLAW_CHUTE.z},home={...chute};
const project=(x,z,h=0)=>({x:CX+(x/100-.5)*(BACK_W+z*.96),y:BACK_Y+z*DEPTH_SCALE-h});
const inverse=(sx,sy)=>{const z=clamp((sy-BACK_Y)/DEPTH_SCALE,6,58),x=clamp((sx-CX)/(BACK_W+z*.96)*100+50,7,93);return{x,z}};
const railY=z=>25+z*.27;
const footprint=(p,x,z)=>Math.hypot(p.x-x,(p.z-z)*1.16);
const still=p=>Math.abs(p.vx)+Math.abs(p.vz)+Math.abs(p.vh)<.3&&p.h<.3;
const validMode=new Set(['title','playing','paused','won','lost']);
// Small deterministic hook-area selection: the claw closes around the nearest
// reachable object's centre within its actual shape-sensitive grab tolerance.
export function clawGripTarget(prizes,x,z){
 let best=null,score=Infinity;for(const p of prizes){
  if(p.status!=='stock'||p.h>2)continue;const def=clawPrizeDef(p.type),reach=def.grip*1.22+.35,error=footprint(p,x,z)/reach;
  if(error<=1&&error<score){score=error;best={p,error,def,reach}}
 }return best
}
function safeCount(record,kind){return record?.entries?.filter(p=>p.status===kind).length||0}
function settledBody(p){return {...p,...clawFloorPosition(p.x,p.z,clawPrizeDef(p.type).radius),vx:0,vz:0,h:0,vh:0}}
function iconName(type){return ITEMS[type]?.name||type}
export function createClawGame({canvas=null,game=null,hero=null,playerId=null,seed,highScore=0,onStateChange=null,onHighScore=null,onSound=null}={}){
 const owner=hero||game?.players?.find(p=>p.id===playerId),record=game&&owner?ensureClawStock(game,{seed}):null;
 let ctx=canvas?.getContext?.('2d')||null;if(canvas){canvas.width=384;canvas.height=216;if(ctx)ctx.imageSmoothingEnabled=false}
 let disposed=false,mode='title',phase='aim',pausedFrom='playing',score=0,best=Math.max(0,Math.floor(Number(highScore)||0)),time=0,elapsed=0,acc=0;
 let x=home.x,z=home.z,target=null,descent=0,close=0,picked=null,pickInfo=null,travelFrom=null,slip=false,slipOutcome=null,wiggle=0,fallProgress=0,releaseClose=1,lastResult=null,notice='AIM THE SHADOW',noticeTime=5,wasAction=false,wasSpecial=false,wasTap=false,lastSig='',dirtyPositions=false;
 const carryMotion={pose:null,vx:0,vz:0,vh:0};
 const dropSwing={x:0,z:0,vx:0,vz:0,mx:0,mz:0};let aimVx=0,aimVz=0,aimQuiet=0;const hook=()=>({x:clamp(x+dropSwing.x,7,93),z:clamp(z+dropSwing.z,6,58)});
 let bodies=record?.entries?.filter(p=>p.status==='stock').map(settledBody)||[],heldAnim=null,settleClock=0,precision=false,attempts=0,lastAim={...home};
 const ownerId=clawOwnerKey(owner),held=()=>record?.entries?.filter(p=>p.status==='held'&&p.owner===ownerId)||[];
 const live=()=>bodies.filter(p=>p.status==='stock');
 const ownerClaims=()=>record?.entries?.filter(p=>p.status==='claimed'&&p.owner===ownerId)||[];
 const valueOf=p=>100+(clawPrizeDef(p.type).rare?150:0)*p.qty;
 const ownedScore=()=>ownerClaims().reduce((n,p)=>n+valueOf(p),0);
 score=ownedScore();best=Math.max(best,score);
 const stillHere=()=>!disposed&&!!record&&game?.trainTest?.felixArcadeClaw===record;
 const sound=id=>{try{onSound?.(id)}catch{}};let lastAimSound=-Infinity;
 function state(){
  const h=hook(),aim=clawGripTarget(live(),h.x,h.z);
  return {title:'PRIZE CLAW',mode,score,highScore:best,time,phase,notice,noticeTime,precision,holdLabel:held().length?'CLAIM PRIZE':'FINE AIM',attempts,slip:slip?lastResult?.reason||'grip':null,carried:picked?{id:picked.id,wiggle,...gripPose(),vx:carryMotion.vx,vz:carryMotion.vz,vh:carryMotion.vh}:null,personalClaims:ownerClaims().length,remaining:safeCount(record,'stock'),reserved:held().length,collection:held().map(p=>({id:p.id,type:p.type,qty:p.qty})),claimed:safeCount(record,'claimed'),claw:{x,z,hookX:h.x,hookZ:h.z,swayX:dropSwing.x,swayZ:dropSwing.z,descent,closed:close,shadow:project(h.x,h.z,0)},selected:aim?{type:aim.p.type,name:iconName(aim.p.type),alignment:Math.max(0,1-aim.error),kind:aim.def.kind,mass:aim.def.mass,grip:aim.reach}:null,result:lastResult?{...lastResult}:null,prizes:live().map(p=>({id:p.id,type:p.type,qty:p.qty,x:p.x,z:p.z,h:p.h,screen:project(p.x,p.z,10+p.h),vx:p.vx,vz:p.vz,vh:p.vh})),choices:[]}
 }
 function notify(force=false){if(!onStateChange||disposed)return;const s=state(),sig=[s.mode,s.phase,s.score,s.remaining,s.reserved,s.precision,s.attempts,Math.floor(s.time),s.notice,Math.round(x),Math.round(z),s.selected?.type].join('|');if(force||sig!==lastSig){lastSig=sig;onStateChange(s)}}
 function note(text,secs=3.5){notice=text;noticeTime=secs}
 function synchronize(save=false){
  if(!stillHere())return;let changed=false;
  for(const p of live()){if(p===picked||p===heldAnim?.p)continue;const q=record.entries.find(e=>e.id===p.id&&e.status==='stock');if(!q)continue;const at=clawFloorPosition(p.x,p.z,clawPrizeDef(p.type).radius);if(Math.abs(q.x-at.x)>.01||Math.abs(q.z-at.z)>.01){q.x=at.x;q.z=at.z;changed=true}}
  dirtyPositions=false;if(changed&&save)game.persist?.()
 }
 function applyResult(result){
  lastResult=result.ok?{type:result.item.type,qty:result.item.qty,ok:true}:{ok:false,reason:result.reason,type:result.item?.type};
  if(result.ok){sound('claim');score=ownedScore();best=Math.max(score,best);onHighScore?.({score,highScore:best,claimed:ownerClaims().length});note('WON '+iconName(result.item.type)+' ×'+result.item.qty,5)}
  else if(result.reason==='full'){sound('tray');note('PACK FULL - PRIZE STAYS IN TRAY',6);}
  else if(result.reason==='none')note('NO RESERVED PRIZE',2);
  else note('PRIZE NOT TRANSFERRED',3)
 }
 function retryHeld(){if(!held().length){note('NO PRIZE IN TRAY',2);return false}const result=claimHeldClawPrize(game,owner,record);applyResult(result);if(result.ok&&!live().length&&!held().length){mode='won';sound('win');note('EMPTY - NEW ADVENTURE RESTOCKS',8)}return result.ok}
 // One load-bearing pendulum moves cable, head and prize together. A
 // compliant grip slides slightly; this same projected pose feeds release.
 function resetCarry(){Object.assign(carryMotion,{pose:null,vx:0,vz:0,vh:0})}
 function gripPose(){
  const q=clawPosition(),h=hook(),remain=1-(pickInfo?.centering||0),loosen=pickInfo?.loosen||0;
  const offX=(pickInfo?.offX||0)*remain+(pickInfo?.slipX||0)*loosen,offZ=(pickInfo?.offZ||0)*remain+(pickInfo?.slipZ||0)*loosen;
  const xx=clamp(h.x+offX,7,93),zz=clamp(h.z+offZ,6,58),floor=project(xx,zz,0);
  const y=q.y+GRIP_HANG+(zz-h.z)*DEPTH_SCALE-(pickInfo?.baseH||0)*remain+loosen*(3.2+(pickInfo?.def.mass||.7)*1.35);
  const height=Math.max(0,floor.y-10-y);
  return {x:xx,z:zz,h:height,screen:project(xx,zz,10+height)};
 }
 function sampleCarry(dt){
  if(!picked)return;const next=gripPose(),prev=carryMotion.pose;
  if(prev){carryMotion.vx=(next.x-prev.x)/dt;carryMotion.vz=(next.z-prev.z)/dt;carryMotion.vh=(next.h-prev.h)/dt;}
  carryMotion.pose=next;wiggle=Math.hypot((pickInfo?.slipX||0)*(pickInfo?.loosen||0),dropSwing.x);
 }
 function softenGrip(value){if(!pickInfo)return;pickInfo.loosen=smooth(clamp(value,0,1));close=1-.19*pickInfo.loosen;}
 function resetDropSwing(){Object.assign(dropSwing,{x:0,z:0,vx:0,vz:0,mx:0,mz:0});aimVx=aimVz=aimQuiet=0;}
 function pendulum(dt,vx=0,vz=0){
  // The cart/rope is a damped physical pendulum. A motionless start has
  // precisely zero angle; actual cart acceleration swings the hook.
  dropSwing.vx+=(-24*dropSwing.x-5.8*dropSwing.vx-(vx-dropSwing.mx)/dt*.065)*dt;
  dropSwing.vz+=(-24*dropSwing.z-5.8*dropSwing.vz-(vz-dropSwing.mz)/dt*.065)*dt;
  dropSwing.mx=vx;dropSwing.mz=vz;
  const nx=dropSwing.x+dropSwing.vx*dt,nz=dropSwing.z+dropSwing.vz*dt;
  dropSwing.x=clamp(nx,-1.8,1.8);dropSwing.z=clamp(nz,-1.5,1.5);
  if(nx!==dropSwing.x&&Math.sign(dropSwing.vx)===Math.sign(nx))dropSwing.vx=0;
  if(nz!==dropSwing.z&&Math.sign(dropSwing.vz)===Math.sign(nz))dropSwing.vz=0;
  if(Math.abs(dropSwing.x)+Math.abs(dropSwing.vx)<.005&&vx===0)dropSwing.x=dropSwing.vx=0;
  if(Math.abs(dropSwing.z)+Math.abs(dropSwing.vz)<.005&&vz===0)dropSwing.z=dropSwing.vz=0;
 }
 function resetMechanism(){resetDropSwing();phase='aim';elapsed=0;descent=0;close=0;picked=null;pickInfo=null;travelFrom=null;fallProgress=0;releaseClose=1;slip=false;slipOutcome=null;wiggle=0;target=null;heldAnim=null;settleClock=0;x=home.x;z=home.z;wasAction=wasSpecial=wasTap=false;acc=0;resetCarry()}
 function start(){if(!stillHere()){mode='lost';note('ENTER AN ACTIVE WILDBOUND EXPEDITION');notify(true);return false}
  // Reset only the controls/animation. Stock and score are not rerolled.
  synchronize(true);bodies=record.entries.filter(p=>p.status==='stock').map(settledBody);score=ownedScore();best=Math.max(best,score);resetMechanism();mode='playing';sound('start');
  if(held().length)note('PRIZE IN TRAY - CLAIM WITH X',5);
  if(!live().length){note(held().length?'PRIZE IN TRAY - X TO CLAIM':'EMPTY • NEW ADVENTURE RESTOCKS',8);if(!held().length)mode='won'}
  else if(!lastResult&&!held().length)note('AIM THE SHADOW',5);
  notify(true);return true
 }
 function restart(){return start()}
 function setPaused(value=true){if(disposed)return false;if(value&&mode==='playing'){pausedFrom=mode;mode='paused';sound('stop');notify(true);return true}if(!value&&mode==='paused'){mode=pausedFrom;notify(true);return true}return false}
 function prepDrop(){if(phase!=='aim'||!live().length)return false;if(clawChuteContains(x,z)){sound('deny');note('MOVE OVER THE PRIZE BED',2);return false;}return paidArcadeStart(game,owner,()=>{attempts++;record.dropSerial=((record.dropSerial||0)+1)>>>0;slipOutcome=clawSlipOutcome(record.seed,record.dropSerial);wiggle=0;lastAim={x,z};target=null;picked=null;pickInfo=null;slip=false;phase='lowering';elapsed=0;descent=0;close=0;lastResult=null;sound('lower');note('CLAW DESCENDING',2);return true},{creditAnchor:canvas?.parentElement,onDenied:()=>{sound('deny')}})}
 function chooseOnClose(){
  const h=hook(),pickedInfo=clawGripTarget(live(),h.x,h.z);
  if(pickedInfo){picked=pickedInfo.p;
   const dx=picked.x-h.x,dz=picked.z-h.z,side=Math.sign(dx)||Math.sign(chute.x-h.x)||1;
   pickInfo={...pickedInfo,offX:dx,offZ:dz,baseH:picked.h,centering:0,loosen:0,slipX:side*(1.1+pickedInfo.def.mass*.45),slipZ:Math.sign(dz||chute.z-h.z)*.40};
   resetCarry();carryMotion.pose=gripPose();sound('grip');note('GRIPPED '+iconName(picked.type),2.5)}
  else{
   // A near miss gently shifts a nearby object rather than teleporting it.
   let nearest=null,d=Infinity;for(const p of live()){const di=footprint(p,h.x,h.z);if(di<d){nearest=p;d=di}}
   if(nearest&&d<9){const dx=nearest.x-h.x,dz=nearest.z-h.z,n=Math.max(.5,Math.hypot(dx,dz));nearest.vx+=dx/n*15;nearest.vz+=dz/n*12;dirtyPositions=true}
   sound('miss');note('MISSED • LINE UP THE SHADOW',3)
  }
 }
 function releaseFall(p,reason='grip'){
  if(!p)return;const pose=carryMotion.pose||gripPose();
  // The rigid body starts from the actual last rendered grip and velocity.
  p.x=pose.x;p.z=pose.z;p.h=pose.h;p.vx=clamp(carryMotion.vx,-72,72);p.vz=clamp(carryMotion.vz,-52,52);p.vh=clamp(carryMotion.vh,-45,45);
  dirtyPositions=true;picked=null;pickInfo=null;resetCarry();wiggle=0;slip=true;lastResult={ok:false,reason,type:p.type};
  sound('slip');note(reason==='top'?'GRIP SHOOK LOOSE AT THE TOP':reason==='travel'?'SLIPPED BEFORE THE CHUTE':'SLIPPED - AIM CLOSER TO CENTRE',4)
 }
 function settle(dt){
  const movable=live().filter(p=>p!==picked&&p!==heldAnim?.p);
  for(const p of movable){
   if(p.h>0||Math.abs(p.vh)>.1){p.vh-=dt*112;p.h+=p.vh*dt;if(p.h<=0){p.h=0;const impact=Math.abs(p.vh);p.vh=impact>8?-p.vh*.19:0;p.vx*=.58;p.vz*=.58;if(impact>18){sound('impact');for(const b of movable){if(p===b||b.h>2)continue;const dx=b.x-p.x,dz=b.z-p.z,n=Math.max(.8,Math.hypot(dx,dz)),reach=clawPrizeDef(p.type).radius+clawPrizeDef(b.type).radius+2;if(n<reach){const force=Math.min(18,impact*.25)*(1-n/reach);b.vx+=dx/n*force;b.vz+=dz/n*force;}}}dirtyPositions=true}}
   if(Math.abs(p.vx)+Math.abs(p.vz)>.08){p.x+=p.vx*dt;p.z+=p.vz*dt;const drag=Math.pow(p.h>1?.92:.14,dt);p.vx*=drag;p.vz*=drag;dirtyPositions=true}
   const at=p.h>1?{x:clamp(p.x,7,93),z:clamp(p.z,6,58)}:clawFloorPosition(p.x,p.z,clawPrizeDef(p.type).radius);if(at.x!==p.x)p.vx*=-.38;if(at.z!==p.z)p.vz*=-.38;Object.assign(p,at);
  }
  // Stable pairwise collisions in the tray plane. Low count, bounded, no
  // randomness. The normalized depth coordinate is the second floor axis.
  for(let i=0;i<movable.length;i++)for(let j=i+1;j<movable.length;j++){
   const a=movable[i],b=movable[j];if(a.h>2||b.h>2)continue;
   const ra=clawPrizeDef(a.type).radius,rb=clawPrizeDef(b.type).radius,dx=b.x-a.x,dz=(b.z-a.z)*1.16,d=Math.hypot(dx,dz),min=ra+rb;
   if(d>=min)continue;const nx=d<.001?(i%2?1:-1):dx/d,nz=d<.001?0:dz/d/1.16,push=(min-d)*.42;
   if(Math.abs(push)>.025){Object.assign(a,clawFloorPosition(a.x-nx*push,a.z-nz*push,ra));Object.assign(b,clawFloorPosition(b.x+nx*push,b.z+nz*push,rb));dirtyPositions=true}
  }
 }
 // The descending open fingers and closing jaws sweep the nearest loose
 // objects gently aside; the properly centred candidate remains grippable.
 function nudgeClaw(dt,firmness){
  if(descent<.72)return;
  const h=hook(),centered=clawGripTarget(live(),h.x,h.z)?.p;
  for(const p of live()){
   if(p===picked||p===centered||p.h>2)continue;
   const def=clawPrizeDef(p.type),dx=p.x-h.x,dz=(p.z-h.z)*1.16,d=Math.hypot(dx,dz),reach=def.radius+lerp(6.6,2.1,close);
   if(d>=reach)continue;
   const nx=d>.001?dx/d:1,nz=d>.001?dz/d/1.16:0;
   const push=(reach-d)*55*firmness*dt/Math.max(.5,def.mass);
   p.vx+=nx*push;p.vz+=nz*push;dirtyPositions=true;
  }
 }
 const setTarget=(sx,sy)=>{
  if(sx>=8&&sx<=169&&sy>=176&&held().length){retryHeld();return true}
  if(sx<10||sx>291||sy<72||sy>171)return false;
  // A tap on an icon chooses the corresponding floor location. The trolley
  // still moves there visibly and A drops only at its *current* position.
  let nearest=null,d=Infinity;for(const p of live()){const q=project(p.x,p.z,10+p.h),di=Math.hypot(sx-q.x,sy-q.y);if(di<d){d=di;nearest=p}}
  target=nearest&&d<12?{x:nearest.x,z:nearest.z}:inverse(sx,sy);return true
 };
 function tick(dt,input){
  if(mode!=='playing')return;time+=dt;noticeTime=Math.max(0,noticeTime-dt);settle(dt);
  if(phase==='aim'){
   const beforeX=x,beforeZ=z,dx=Number(input.x)||0,dz=Number(input.y)||0,mag=Math.hypot(dx,dz);
   if(mag>.13){target=null;const s=(precision?.32:1)/Math.max(1,mag);x=clamp(x+dx*s*34*dt,7,93);z=clamp(z+dz*s*29*dt,6,58)}
   else if(target){const ax=target.x-x,az=target.z-z,d=Math.hypot(ax,az);if(d<.05){x=target.x;z=target.z;target=null}else{const k=Math.min(1,40*dt/d);x+=ax*k;z+=az*k}}
   aimVx=(x-beforeX)/dt;aimVz=(z-beforeZ)/dt;if(Math.hypot(aimVx,aimVz)>3&&time-lastAimSound>.28){lastAimSound=time;sound('aim');}pendulum(dt,aimVx,aimVz);if(Math.hypot(aimVx,aimVz)<.001){aimQuiet+=dt;if(aimQuiet>=.85)resetDropSwing();}else aimQuiet=0;lastAim={x,z};if(dirtyPositions&&live().every(still)&&((settleClock+=dt)>.3)){synchronize(true);settleClock=0}
   return
  }
  elapsed+=dt;
  if(phase==='lowering'){const beforeX=x,beforeZ=z;if(elapsed<=.25){const dx=Number(input.x)||0,dz=Number(input.y)||0,mag=Math.hypot(dx,dz);if(mag>.13){const speed=(precision?.32:1)/Math.max(1,mag);x=clamp(x+dx*34*speed*dt,7,93);z=clamp(z+dz*29*speed*dt,6,58);}}pendulum(dt,(x-beforeX)/dt,(z-beforeZ)/dt);descent=smooth(clamp(elapsed/.98,0,1));nudgeClaw(dt,.7);if(elapsed>=.98){descent=1;phase='closing';elapsed=0;sound('close')}}
  else if(phase==='closing'){pendulum(dt);const t=clamp(elapsed/.36,0,1);close=t<.55?smooth(t/.55)*.82:t<.75?.82:.82+smooth((t-.75)/.25)*.18;nudgeClaw(dt,1.1);if(elapsed>=.36){close=1;chooseOnClose();phase='lifting';elapsed=0;sound('lift')}}
  else if(phase==='lifting'){
   pendulum(dt);const t=clamp(elapsed/.8,0,1);descent=1-smooth(t);
   if(pickInfo)pickInfo.centering=smooth(Math.min(1,t*2));
   if(picked&&slipOutcome==='top'&&t>.64){softenGrip((t-.64)*.88);if(t>.75)note('HOLDING ON...',1);}
   sampleCarry(dt);
   if(elapsed>=.8){
    descent=0;phase='top';elapsed=0;
    // A small motor-stop impulse lets the whole supported load swing.
    if(picked){const side=Math.sign(pickInfo?.slipX)||1;dropSwing.vx+=side*(slipOutcome==='top'?5.6:2.1);dropSwing.vz+=(pickInfo?.slipZ||.2)*2.6;}
   }
  }else if(phase==='top'){
   pendulum(dt);const t=clamp(elapsed/TOP_SETTLE,0,1);
   if(picked&&slipOutcome==='top')softenGrip(.31+.69*t);
   sampleCarry(dt);
   if(elapsed>=TOP_SETTLE){if(picked&&slipOutcome==='top')releaseFall(picked,'top');phase='travel';elapsed=0;sound('travel');travelFrom={x,z};}
  }else if(phase==='travel'){
   const t=clamp(elapsed/1.2,0,1),tx=clamp(t/.84,0,1),tz=clamp((t-.16)/.84,0,1),oldX=x,oldZ=z;
   x=lerp(travelFrom.x,chute.x,smooth(tx));z=lerp(travelFrom.z,chute.z,smooth(tz));pendulum(dt,(x-oldX)/dt,(z-oldZ)/dt);
   if(picked&&slipOutcome==='travel'&&t>.22){softenGrip((t-.22)/.30);if(t>.32)note('GRIP WOBBLING...',1);}
   if(picked&&pickInfo&&!slipOutcome){
    const sway=Math.hypot(dropSwing.x,dropSwing.z)/2.8,gripLoss=pickInfo.error*.94+Math.max(0,pickInfo.def.mass-.75)*.16+sway*.15;
    if(elapsed>.36&&t<.76&&gripLoss>1.06&&!pickInfo.weakening)pickInfo.weakening=dt;
    else if(pickInfo.weakening)pickInfo.weakening+=dt;
    if(pickInfo.weakening)softenGrip(pickInfo.weakening/.18);
   }
   sampleCarry(dt);
   if(picked&&slipOutcome==='travel'&&t>=.52)releaseFall(picked,'travel');
   else if(picked&&!slipOutcome&&pickInfo?.weakening>=.18)releaseFall(picked);
   if(elapsed>=1.2){phase='release';elapsed=0;sound('release');releaseClose=close;openAt();}
  }else if(phase==='release'){
   pendulum(dt);close=lerp(releaseClose,0,smooth(clamp(elapsed/.27,0,1)));fallProgress=clamp(elapsed/.82,0,1);
   if(elapsed>=.82){
    if(heldAnim){
     const win=heldAnim.p;heldAnim=null;
     if(stillHere()){
      const result=reserveClawPrize(game,owner,record,win.id);if(result.ok){sound('tray');lastResult={type:win.type,qty:win.qty,ok:true,reserved:true};note('PRIZE ARRIVED - X TO CLAIM',5)}else note('PRIZE RETURNED TO BED',3);
      // If owner cannot collect (dead/left/stale), keep the physical prize.
      const q=record.entries.find(p=>p.id===win.id);if(q?.status!=='stock'){win.status=q?.status||'claimed';bodies=bodies.filter(p=>p!==win)}
      else {Object.assign(win,clawFloorPosition(29,52,clawPrizeDef(win.type).radius));win.h=0;win.vx=2;dirtyPositions=true}
     }
    }
    phase='home';elapsed=0;travelFrom={x,z};close=0
   }
  }else if(phase==='home'){
   const t=smooth(clamp(elapsed/.30,0,1)),ox=x,oz=z;x=lerp(travelFrom.x,home.x,t);z=lerp(travelFrom.z,home.z,t);pendulum(dt,(x-ox)/dt,(z-oz)/dt);
   if(elapsed>=.30){x=home.x;z=home.z;phase='aim';elapsed=0;sound('home');descent=close=0;settleClock=0;synchronize(true);if(!live().length){if(held().length)note('PRIZE IN TRAY - X TO CLAIM',8);else{mode='won';sound('win');note('EMPTY • NEW ADVENTURE RESTOCKS',8)}}else if(!lastResult&&!slip)note('AIM THE SHADOW',3)}
  }
 }
 function openAt(){if(picked){const pose=gripPose();heldAnim={p:picked,from:pose.screen,size:Math.round(clawPrizeDef(picked.type).size*(.93+pose.z/200))};picked=null;pickInfo=null;resetCarry();fallProgress=0}}
 let titleTime=0;
 function update(dt,input={}){
  if(mode==='title'){titleTime=(titleTime+Math.max(0,Math.min(.05,Number(dt)||0)))%600;return state();}
  if(disposed||!validMode.has(mode)||mode!=='playing')return state();
  if(!stillHere()){mode='lost';note('ADVENTURE CLOSED');notify(true);return state()}
  const act=!!(input.action||input.fire),special=!!input.secondary,tap=!!input.pointerTap;
  if(phase==='aim'){if(tap&&!wasTap)setTarget(Number(input.pointerX),Number(input.pointerY));if(special&&!wasSpecial){if(held().length)retryHeld();else{precision=!precision;sound('mode');note(precision?'PRECISION AIM ON • STEADY THE SHADOW':'PRECISION AIM OFF • NORMAL SPEED',3)}}if(act&&!wasAction)prepDrop()}
  wasAction=act;wasSpecial=special;wasTap=tap;
  acc+=clamp(Number(dt)||0,0,.25);while(acc>=1/60&&mode==='playing'){tick(1/60,input);acc-=1/60}
  notify();return state()
 }
 // Cabinet save can restore the operator's last settled aim and precision
 // setting. The expedition owns stock and receipts, not this file. Never
 // recreate in-flight prizes: an interrupted grab is a cancelled attempt.
 function exportSave(){return {version:1,kind:'prize-claw',owner:ownerId,runId:record?.runId??null,mode,precision,attempts,
  aim:{...lastAim},elapsed:time,result:lastResult?.ok?{...lastResult}:null};}
 function importSave(data){
  if(disposed||!data||data.version!==1||data.kind!=='prize-claw'||data.owner!==ownerId||!ownerId||!stillHere())return false;
  precision=data.precision===true;
  if(data.runId!==record.runId){score=ownedScore();best=Math.max(best,score);notify(true);return true;}
  if(data.aim&&Number.isFinite(data.aim.x)&&Number.isFinite(data.aim.z))lastAim={x:clamp(data.aim.x,7,93),z:clamp(data.aim.z,6,58)};
  attempts=Number.isSafeInteger(data.attempts)?clamp(data.attempts,0,100000):0;
  time=Number.isFinite(data.elapsed)?clamp(data.elapsed,0,360000):0;
  bodies=record.entries.filter(p=>p.status==='stock').map(settledBody);resetMechanism();score=ownedScore();best=Math.max(best,score);
  lastResult=null;
  // A saved win may only be shown if that claim is still present in native stock.
  if(data.result?.ok&&ownerClaims().some(p=>p.type===data.result.type&&p.qty===data.result.qty))lastResult={type:data.result.type,qty:data.result.qty,ok:true};else if(held().length)lastResult={type:held()[0].type,qty:held()[0].qty,ok:true,reserved:true};
  mode=!live().length&&!held().length?'won':['playing','paused'].includes(data.mode)?'paused':'title';pausedFrom='playing';
  note(precision?'PRECISION MODE • AIM CAREFULLY':'CLAW PARKED OVER CHUTE',3.5);notify(true);return true;
 }
 function fill(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
 function poly(points,c){ctx.beginPath();for(let i=0;i<points.length;i++){const [x,y]=points[i];if(i)ctx.lineTo(Math.round(x),Math.round(y));else ctx.moveTo(Math.round(x),Math.round(y))}ctx.closePath();ctx.fillStyle=c;ctx.fill()}
 function line(x1,y1,x2,y2,c,w=1){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(Math.round(x1)+.5,Math.round(y1)+.5);ctx.lineTo(Math.round(x2)+.5,Math.round(y2)+.5);ctx.stroke()}
 function text(s,x,y,c='#f2e1b7',n=9,align='left'){ctx.font='bold '+n+'px monospace';ctx.fillStyle=c;ctx.textAlign=align;ctx.textBaseline='top';ctx.fillText(String(s),Math.round(x),Math.round(y))}
 function frame(x,y,w,h,a='#6a5476',b='#191e2b'){fill(x,y,w,h,a);fill(x+1,y+1,w-2,h-2,b)}
 function glass(a=.14){ctx.save();ctx.globalAlpha=a;poly([[17,33],[49,33],[17,161]],'#d6f7ff');poly([[267,34],[281,34],[236,167],[223,167]],'#c4efff');ctx.restore()}
 function drawPrize(p,pos=null,carried=false,overrideSize=null){
  const def=clawPrizeDef(p.type),s=pos||project(p.x,p.z,10+p.h),size=overrideSize??Math.round(def.size*(.93+p.z/200));
  // Shadows are painted together before the pile; overlapping silhouettes retain one opacity.
  drawClawEssenceGlow(ctx,p,s.x,s.y,size,time);
  if(!drawSolidClawPrize(ctx,p,s.x,s.y,size)){
   const col=ITEMS[p.type]?.color||'#d1bc86';
   fill(s.x-6,s.y-7,12,16,'#483b48');fill(s.x-6,s.y-10,12,15,col);fill(s.x-3,s.y-12,6,3,'#e9d5a9');fill(s.x-4,s.y-6,2,8,'#d6c8b5')
  }
  if(p.qty>1){fill(s.x+size/2-7,s.y+size/2-7,8,8,'#253043');text(p.qty,s.x+size/2-3,s.y+size/2-6,'#ffeab7',8,'center')}
 }
 // Drop opening inset into the bed itself, with a beveled floor, a deep
 // black shaft and a clear raised lip that keeps loose prizes in the well.
 function chuteCorners(l=CLAW_CHUTE.left,r=CLAW_CHUTE.right,b=CLAW_CHUTE.back,f=CLAW_CHUTE.front,h=0){
  return [[l,b],[r,b],[r,f],[l,f]].map(([a,z])=>{const p=project(a,z,h);return [p.x,p.y]})
 }
 function drawChute(){
  const outer=chuteCorners(1,21,43,60),rim=chuteCorners(2,20,44,59,3),inner=chuteCorners(4,18,46,57,2);
  poly(outer,'#4d3f50');poly(rim,'#aebcc1');poly(inner,'#121722');
  const deep=chuteCorners(6,16,48,56,-3);poly(deep,'#0a1019');
  line(inner[0][0],inner[0][1],inner[1][0],inner[1][1],'#46586c',2);
  line(rim[0][0],rim[0][1],rim[1][0],rim[1][1],'#c7d9da',2);
  // Raised translucent glass lip around the back/right, not an aim outline.
  ctx.save();ctx.globalAlpha=.55;
  const raised=chuteCorners(2,20,44,59,8);
  poly([rim[0],rim[1],raised[1],raised[0]],'#78a0b0');poly([rim[1],rim[2],raised[2],raised[1]],'#688c9d');
  ctx.restore();
  line(raised[0][0],raised[0][1],raised[1][0],raised[1][1],'#b2d8d8');
  line(raised[1][0],raised[1][1],raised[2][0],raised[2][1],'#aecbd2');
 }
 // Reusable native-size mask: one alpha for floor shadow union, and the
 // crane shadow is clipped to actual material pixels on the top faces.
 let surfaceMask=null;
 function pathShadow(c,x,y,sx,sy){
  c.moveTo(x-sx,y);c.lineTo(x-sx+2,y-sy);c.lineTo(x+sx-2,y-sy);c.lineTo(x+sx,y);c.lineTo(x+sx-2,y+sy);c.lineTo(x-sx+2,y+sy);c.closePath();
 }
 function pileShadows(prizes,shadow){
  ctx.save();ctx.globalAlpha=.48;ctx.fillStyle='#151725';ctx.beginPath();
  for(const p of prizes){const def=clawPrizeDef(p.type),size=Math.round(def.size*(.93+p.z/200)),sh=project(p.x,p.z,0);pathShadow(ctx,sh.x,sh.y,size*(def.kind==='weapon'?.38:.30),def.kind==='weapon'?2:3);}
  if(!clawChuteContains(x,z))pathShadow(ctx,shadow.x,shadow.y,8,3);ctx.fill();ctx.restore();
 }
 function craneShadowFaces(prizes,shadow){
  if(clawChuteContains(x,z)||typeof document==='undefined')return;
  const near=prizes.filter(p=>Math.abs(project(p.x,p.z,0).x-shadow.x)<21&&Math.abs(project(p.x,p.z,0).y-shadow.y)<12);
  if(!near.length)return;
  if(!surfaceMask){surfaceMask=document.createElement('canvas');surfaceMask.width=384;surfaceMask.height=216;}
  const c=surfaceMask.getContext('2d');c.clearRect(0,0,384,216);c.globalCompositeOperation='source-over';
  for(const p of near){const def=clawPrizeDef(p.type),q=project(p.x,p.z,10+p.h),size=Math.round(def.size*(.93+p.z/200));drawSolidClawPrize(c,p,q.x,q.y,size);}
  c.globalCompositeOperation='source-in';c.fillStyle='#1a2231';c.beginPath();pathShadow(c,shadow.x,shadow.y-8,8,4);c.fill();
  c.globalCompositeOperation='source-over';ctx.save();ctx.globalAlpha=.31;ctx.drawImage(surfaceMask,0,0);ctx.restore();
 }
 function drawChuteFront(){
  const rim=chuteCorners(2,20,44,59,3),floor=chuteCorners(2,20,44,59);
  poly([rim[3],rim[2],floor[2],floor[3]],'#776477');
  line(rim[3][0],rim[3][1],rim[2][0],rim[2][1],'#d0d4c6',2);
 }
 function drawCollection(){
  // Collection pocket below the floor, directly underneath the drop tube.
  frame(4,175,168,38,'#997f70','#282333');fill(5,176,166,2,'#ccb099');
  poly([[10,182],[103,182],[109,208],[9,208]],'#101923');
  poly([[13,187],[100,187],[103,205],[12,205]],'#1b2b35');
  fill(13,187,87,2,'#43525a');fill(12,205,94,3,'#6e636b');
  fill(12,207,94,1,'#b1a090');
  // Short curved tunnel visible in the front fascia. It shares the
  // horizontal alignment of the black opening above.
  poly([[21,176],[57,176],[62,184],[59,189],[23,189],[18,184]],'#141d27');
  line(22,177,56,177,'#59666a');line(23,188,59,188,'#52606a');
  const waiting=held();
  ctx.save();ctx.beginPath();ctx.rect(10,178,97,29);ctx.clip();
  for(let i=0;i<Math.min(3,waiting.length);i++)drawPrize(waiting[i],{x:26+i*29,y:197},true,23);
  if(heldAnim&&fallProgress>=.57){
   const t=smooth(clamp((fallProgress-.57)/.43,0,1));
   const endX=26+Math.min(2,waiting.length)*29;
   drawPrize(heldAnim.p,{x:lerp(40,endX,t),y:lerp(177,197,t)+Math.sin(t*Math.PI)*3},true,23)
  }
  ctx.restore();
  if(!waiting.length&&!heldAnim)text('PRIZE POCKET',59,195,'#73848c',7,'center');
  if(waiting.length>3)text('+'+(waiting.length-3),101,182,'#f4d1a4',7,'right');
  frame(112,182,53,24,waiting.length?'#c6a87e':'#665669',waiting.length?'#725040':'#352d3c');
  text(waiting.length?'X CLAIM':'CLAIM',138,186,waiting.length?'#ffe6b7':'#97939b',8,'center');
  text(waiting.length?waiting.length+' WAITING':'EMPTY',138,196,waiting.length?'#f3d8a6':'#939ba6',6,'center');
 }
 function smallNotice(s,x,y,max=30){
  const words=String(s||'').replace(/[^ -~]/g,' ').split(/\s+/),lines=[];let line='';
  for(const word of words){if((line+' '+word).trim().length>max&&line){lines.push(line);line=word}else line=(line+' '+word).trim()}
  if(line)lines.push(line);
  for(let i=0;i<Math.min(2,lines.length);i++)text(lines[i].slice(0,max),x,y+i*9,'#eed1aa',7);
 }
 function clawPosition(){
  const h=hook(),q=project(h.x,h.z,0),cart=project(x,z,0),top=railY(z),tip=lerp(top+22,q.y-22,descent);
  return {x:q.x,y:tip,top,cartX:cart.x}
 }
 function render(){
  if(!ctx||disposed)return false;
  ctx.imageSmoothingEnabled=false;if(mode==='title'){drawArcadeTitleArt(ctx,'prize-claw',titleTime);return true;}fill(0,0,384,216,'#171522');
  // Cabinet marquee, glass well, chrome/aluminium side rails and coin-free prize chute.
  fill(0,0,384,20,'#271f33');fill(0,19,384,1,'#d09967');
  fill(5,3,4,13,'#e7a360');fill(11,3,2,13,'#f7d5a2');
  text('PRIZE CLAW',18,3,'#ffe3a2',13);text('FELIX’S ARCADE',285,6,'#b4dbd5',8,'right');fill(296,3,2,13,'#65bdb5');text('1G/DROP '+arcadeGold(owner)+'G',377,5,'#a4d7c2',8,'right');
  frame(4,22,289,150,'#a9825f','#1c2434');fill(7,25,283,145,'#202c3e');
  // Lit alloy bevels and small structural corner fasteners stay stationary
  // when the trolley moves. The little rear glass corner is inset.
  fill(4,22,289,2,'#e2bd94');fill(4,169,289,3,'#604956');
  for(const xx of [6,289])for(const yy of [24,169]){fill(xx-1,yy-1,3,3,'#cbb88e');fill(xx,yy,1,1,'#4c4f5d');}
  // Rear wall, patterned tiles and reflective glass side walls.
  fill(13,30,274,73,'#334255');for(let j=0;j<6;j++)for(let i=0;i<18;i++){const a=13+i*15,b=31+j*12;fill(a,b,14,11,(i+j)%2?'#35485c':'#2e4155');fill(a,b,14,1,'#42586e')}
  // Recessed enamel back panel and individual lamp lenses. Warm light is
  // anchored to the crane chamber; glass doesn't repaint the item silhouettes.
  fill(43,52,216,4,'#19283b');fill(45,50,212,3,'#c5bfa8');fill(45,53,212,1,'#756176');
  for(let i=0;i<14;i++){const pulse=Math.sin(time*3+i*.8)>.15;fill(47+i*15,51,6,1,pulse?'#ffe9b4':'#a0c5c2')}
  frame(113,61,77,21,'#887f92','#263345');text('FELIX',151,63,'#d3e4d8',9,'center');text('PRIZE WORKS',151,74,'#b8bac2',6,'center');
  poly([[13,30],[43,31],[43,103],[8,168]],'#364d5d');poly([[259,31],[287,29],[293,168],[259,103]],'#283d50');
  // Perspective checker-floor, joins, shallow plush suede from the original arcade palette.
  poly([[41,103],[261,103],[290,168],[12,168]],'#635065');poly([[42,103],[261,103],[262,107],[39,107]],'#443746');
  for(let j=0;j<6;j++)for(let i=0;i<10;i++){const x0=i*10,x1=x0+10,z0=j*10,z1=z0+10;const a=project(x0,z0),b=project(x1,z0),c=project(x1,z1),d=project(x0,z1);poly([[a.x,a.y],[b.x,b.y],[c.x,c.y],[d.x,d.y]],(i+j)%2?'#746074':'#65566a');line(a.x,a.y,b.x,b.y,'#89768b');if((i+j)%3===0){const mid=project(x0+4,z0+5);fill(mid.x,mid.y,2+j*.18,1,'#9b8796')}}
  // The steel boundary is visible at floor level, distinct from the glass.
  line(41,103,12,166,'#b5a1b0',2);line(261,103,290,166,'#bdabba',2);
  drawChute();
  const h=hook(),shadow=project(h.x,h.z);
  // The full footprint is a single nonzero winding union with one alpha.
  const pile=live().filter(p=>p!==picked&&p!==heldAnim?.p).sort((a,b)=>a.z-b.z);
  pileShadows(pile,shadow);for(const p of pile)drawPrize(p);craneShadowFaces(pile,shadow);
  // Crane rails, trolley and tension cable. Floor shadow moves separately from crane depth.
  line(42,27,12,46,'#a3bec7',3);line(261,27,290,46,'#a3bec7',3);line(42,27,261,27,'#bdd7d8',2);line(12,46,290,46,'#718995',2);
  const q=clawPosition(),depthWidth=BACK_W+z*.96;
  line(CX-depthWidth/2,q.top,CX+depthWidth/2,q.top,'#526f82',5);line(CX-depthWidth/2,q.top-2,CX+depthWidth/2,q.top-2,'#c6d6d7',2);
  frame(q.cartX-8,q.top-5,16,10,'#d2b17d','#678297');fill(q.cartX-6,q.top-4,12,2,'#f2db9d');fill(q.cartX-5,q.top+3,10,3,'#354857');
  line(q.cartX,q.top+6,q.x,q.y-5,'#182535',2);line(q.cartX+1,q.top+6,q.x+1,q.y-5,'#bbd4d4');
  const spread=lerp(12,4,close);
  // A third/rear finger first, then the visible front jaws; the close
  // silhouette changes with the actual motor phases instead of a scale trick.
  line(q.x,q.y-1,q.x+Math.round(spread*.42),q.y+3,'#8998a7',3);
  line(q.x+Math.round(spread*.42),q.y+3,q.x+2,q.y+11,'#506779',2);
  frame(q.x-6,q.y-7,12,8,'#d8c3a1','#788e93');fill(q.x-4,q.y-7,8,2,'#f5dfb7');
  if(picked){const pose=gripPose();drawPrize(picked,pose.screen,true,Math.round(clawPrizeDef(picked.type).size*(.93+pose.z/200)));}
  for(const sign of [-1,1]){line(q.x+sign*5,q.y,q.x+sign*spread,q.y+6,'#d6d4c6',3);line(q.x+sign*spread,q.y+6,q.x+sign*(spread-2),q.y+14,'#a9bec0',2);line(q.x+sign*(spread-2),q.y+14,q.x+sign*(spread-5),q.y+15,'#f7e4ba',2)}

  if(heldAnim&&fallProgress<.57){
   const target=project(chute.x,chute.z,0),t=clamp(fallProgress/.57,0,1),fy=lerp(heldAnim.from?.y??q.y+GRIP_HANG,target.y+22,t*t),fx=lerp(heldAnim.from?.x??target.x,target.x,smooth(t));
   // The shaft occludes the descending prize before the front pocket
   // reveals it, so it cannot draw straight through the floor or fascia.
   ctx.save();ctx.beginPath();ctx.rect(8,29,280,target.y+5-29);ctx.clip();
   drawPrize(heldAnim.p,{x:fx,y:fy},true,heldAnim.size);ctx.restore()
  }
  drawChuteFront();
  glass(.09);ctx.save();ctx.globalAlpha=.06+Math.abs(x-50)*.001;poly([[12+x*.16,29],[18+x*.16,29],[42+z*.24,168],[35+z*.24,168]],'#ecf7ff');ctx.restore();fill(7,27,3,143,'#71939e');fill(288,27,3,143,'#71939e');fill(9,27,280,2,'#91b3bf');fill(9,168,280,2,'#d3bd94');
  // Simple score/status panel, no target selection hint. The full collection
  // tray occupies the front compartment instead of the old text strip.
  frame(299,22,81,150,'#8b665e','#272737');
  text('IN MACHINE',339,27,'#d7bf9a',8,'center');text(safeCount(record,'stock'),339,39,'#ffe5ac',22,'center');fill(305,63,69,1,'#6a5369');
  text(precision?'FINE AIM':'CRANE',339,69,'#c9d6c7',8,'center');
  const status=phase==='aim'?'READY':phase==='release'?'DROPPING':phase==='home'?'PARKING':phase==='top'?'HOLDING':phase.toUpperCase();
  text(status,339,82,'#e6c99a',8,'center');
  fill(305,96,69,1,'#6a5369');
  text('YOUR PRIZES',339,104,'#dbbea1',8,'center');text(held().length,339,116,'#f1ca91',18,'center');
  text('CLAIMED '+ownerClaims().length,339,141,'#c1c8c5',7,'center');text('TRIES '+attempts,339,155,'#b7bdc5',7,'center');
  drawCollection();
  frame(177,175,203,38,'#735961','#221d30');
  text('STICK AIM    A DROP    X CLAIM',183,179,'#c5d7c8',7);
  text('X FINE AIM WHEN TRAY EMPTY',183,189,'#9bb0b8',6);
  smallNotice(noticeTime>0?notice:held().length?'PRIZE READY IN POCKET':'1 GOLD / DROP - AIM THE SHADOW',183,199,44);
  if(mode==='title'){ctx.save();ctx.globalAlpha=.78;fill(37,47,228,26,'#201527');ctx.restore();text('A START  •  TOUCH AIM',151,55,'#ffe2a6',12,'center')}
  if(mode==='paused'){ctx.save();ctx.globalAlpha=.8;fill(0,0,384,216,'#181322');ctx.restore();frame(84,76,216,59,'#b39576','#282235');text('PAUSED',192,84,'#ffe3ae',18,'center');text('RESUME OR EXIT',192,112,'#b8d8cb',10,'center')}
  if(mode==='won'||mode==='lost'){ctx.save();ctx.globalAlpha=.78;fill(0,0,384,216,'#181322');ctx.restore();frame(46,75,292,65,'#b39576','#282235');text(mode==='won'?'MACHINE EMPTY':'NO ACTIVE ADVENTURE',192,83,'#ffe2ad',15,'center');text(mode==='won'?'RESTOCKS IN A NEW ADVENTURE':'RETURN TO WILDBOUND',192,112,'#b8d8cb',10,'center')}
  return true
 }
 function dispose(){
  if(disposed)return;sound('stop'); // No payout during close, cancellation, reload or paused carry.
  // Only settle loose bodies. Any in-flight held prize remains in its last saved stock slot.
  const savedPicked=picked;const savedHeld=heldAnim?.p;
  if(savedHeld)savedHeld.status='stock';
  if(stillHere()){
   const excluded=new Set([savedPicked,savedHeld]);let changed=false;for(const b of live())if(!excluded.has(b)){const p=record.entries.find(e=>e.id===b.id&&e.status==='stock');if(p){const at=clawFloorPosition(b.x,b.z,clawPrizeDef(b.type).radius);if(Math.abs(at.x-p.x)>.01||Math.abs(at.z-p.z)>.01){p.x=at.x;p.z=at.z;changed=true}}}if(changed)game.persist?.()
  }
  disposed=true;picked=null;heldAnim=null;bodies=[];ctx=null;
 }
 return {start,restart,setPaused,dispose,draw:render,update,getState:state,exportSave,importSave,assetsReady:Promise.resolve([])};
}





