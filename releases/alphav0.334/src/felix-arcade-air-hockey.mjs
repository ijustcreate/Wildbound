import {mountArcadeMarquee} from './felix-arcade-optics.mjs';
import {handheldProfile} from './handheld-profile.mjs';
import {arcadeManaged,arcadePlayerPane,prepareArcadeWindow,registerArcadeView,blockingArcadeDialog,arcadeDeviceDialog} from './felix-arcade-session-view.mjs';
/*! @license Portions adapted from AirHockey, commit 354cf3c7dd8938edf88b45482156b16400bcb699.
MIT License

Copyright (c) 2026 Harish K R Agarwal

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
/* Felix's Arcade: original air-hockey simulation and physical tabletop overlay.
   The adventure owns timing/gamepad polling. No private RAF, audio, network or save mutations. */
import {createArcadeQuestion,isActiveArcadeRound,isArcadeExitRequest} from './felix-arcade-question.mjs';
import {applyCelShading} from './cel-shading.mjs';
import {expeditionPlayers,expeditionRoom,expeditionReality} from './expedition-player-layers.mjs';
import {paidArcadeStart,arcadeGold} from './felix-arcade-credit.mjs';
import {stationaryChess} from './chess-suspension.mjs';
import {readArcadeSave,writeArcadeSave,recordArcadeScore,readArcadeBest,arcadeProfileKey,beginArcadeRecordRun,restoreArcadeRecordRun,arcadeRecordRun,recordArcadeCompletedRun,arcadeContinuationSlots,freshArcadeSaveSlot,rememberArcadeInitials,arcadeResumable,arcadeDisplayedSaveCode} from './felix-arcade-persistence.mjs';
import {HOCKEY_CASTLE_TARGETS,castleRules,drawHockeyCastle} from './felix-arcade-hockey-castle.mjs';
import {updateHockeySlide,playHockeyEffect,stopHockeyEffects} from './felix-arcade-audio.mjs';
import {showArcadeProfileEditor} from './felix-arcade-profile.mjs';
import {drawHockeyLobbyArt} from './felix-arcade-title-art.mjs';
import {drawPixelChatText,pixelChatTextWidth} from './pixel-chat-font.mjs';
import {drawHockeyStick,drawHockeySkate} from './hockey-gear-art.mjs';
import {FELIX_ARCADE_DIALOG,cabinetPadVector,cabinetMenuDirection,cabinetVector} from './felix-arcade-cabinet-input.mjs';

export const HOCKEY_SPEED_SCALE=.9; export const HOCKEY_CONTROLLER_SCALE=.9;
export const HOCKEY_DASH=Object.freeze({duration:.15,cooldown:.82,speedScale:1.65,boostDuration:.22,boostScale:.10});
export const AIR_HOCKEY=Object.freeze({width:640,height:360,goal:122,puckRadius:16,malletRadius:21,win:7,substep:1/240,maxPuckSpeed:727.5*HOCKEY_SPEED_SCALE,maxMalletSpeed:465*HOCKEY_SPEED_SCALE});
export const HOCKEY_DIFFICULTIES=Object.freeze([
 Object.freeze({id:'rookie',name:'EASY',speed:AIR_HOCKEY.maxMalletSpeed*HOCKEY_CONTROLLER_SCALE*.9,react:.28,accuracy:.42,serve:165*HOCKEY_SPEED_SCALE,desc:'Practise the angles'}),
 Object.freeze({id:'classic',name:'CLASSIC',speed:315*HOCKEY_SPEED_SCALE,react:.065,accuracy:.88,serve:195*HOCKEY_SPEED_SCALE,desc:'Quick counters and banks'}),
 Object.freeze({id:'ace',name:'ACE',speed:416.25*HOCKEY_SPEED_SCALE,react:.022,accuracy:.98,serve:236.25*HOCKEY_SPEED_SCALE,desc:'Tournament-speed returns'})
]);
const appearanceOf=id=>id==='skaters'?'skaters':'mallets';
const appearanceKey=hero=>'wildbound-air-hockey-appearance-v1:'+encodeURIComponent(arcadeProfileKey(hero)||'local');
export function readHockeyAppearance(hero){try{return appearanceOf(globalThis.localStorage?.getItem(appearanceKey(hero)));}catch{return 'mallets';}}
export function writeHockeyAppearance(hero,value){try{globalThis.localStorage?.setItem(appearanceKey(hero),appearanceOf(value));}catch{}}
const difficultyPrefKey=hero=>'wildbound-air-hockey-difficulty-v1:'+encodeURIComponent(arcadeProfileKey(hero)||'local');
function savedDifficulty(hero){try{return globalThis.localStorage?.getItem(difficultyPrefKey(hero))??readArcadeSave('air-hockey',hero)?.state?.difficulty;}catch{return null;}}
function rememberDifficulty(hero,value){try{globalThis.localStorage?.setItem(difficultyPrefKey(hero),value);}catch{}}
const difficultyOf=id=>HOCKEY_DIFFICULTIES.find(d=>d.id===id)||HOCKEY_DIFFICULTIES[0];
const C=AIR_HOCKEY,W=C.width,H=C.height,R=C.puckRadius,M=C.malletRadius,CX=W/2,CY=H/2,G0=CY-C.goal/2,G1=CY+C.goal/2;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)); const finite=v=>Number.isFinite(v)?v:0;
const hypot=Math.hypot, unit=(x,y)=>{const d=hypot(x,y)||1;return {x:x/d,y:y/d};};
const sideBounds=i=>i===0?[M+3,CX]:[CX,W-M-3];
const paddle=(i)=>({x:i===0?W*.19:W*.81,y:CY,vx:0,vy:0});
function limit(obj,max){const l=hypot(obj.vx,obj.vy);if(l>max){obj.vx*=max/l;obj.vy*=max/l;}}
function safeTarget(i,x,y){const [min,max]=sideBounds(i);return {x:clamp(finite(x),min,max),y:clamp(finite(y),M+3,H-M-3)};}
// MIT AirHockey@354cf3c fixture: relative normal velocity / momentum reflection
// and center-directed corner recovery adapted from Harish K R Agarwal. Replaced
// discrete overlap-only collision with continuous swept TOI, bounded host clock
// substeps, goal-post collisions, reflection, tangential transfer, and cap.
// Relative swept-circle impact with two moving centers; solve first contact in this bounded substep.
export function sweptCircle(p,v,center,centerV,r,dt){
  const x=p.x-center.x,y=p.y-center.y,vx=v.x-centerV.x,vy=v.y-centerV.y;
  const c=x*x+y*y-r*r;if(c<=0)return 0;
  const a=vx*vx+vy*vy,b=2*(x*vx+y*vy),disc=b*b-4*a*c;
  if(a<1e-8||b>=0||disc<0)return null;
  const t=(-b-Math.sqrt(disc))/(2*a);return t>=0&&t<=dt?t:null;
}
const freshDash=i=>({left:0,cooldown:0,dx:0,dy:0,lastX:i===0?1:-1,lastY:0,boosted:false});
export function createFelixAirHockeyEngine({seed=2026,onSound=null}={}){
 const soundAt=new Map(),emit=(id,interval=.07)=>{const now=state.time||0,prior=soundAt.get(id)??-Infinity;if(now-prior<interval)return;soundAt.set(id,now);try{onSound?.(id)}catch{}};
  let rng=Number(seed)>>>0; const rand=()=>((rng=(Math.imul(rng,1664525)+1013904223)>>>0)/4294967296);
  let state={mode:'lobby',match:'solo',rules:'classic',dashes:[freshDash(0),freshDash(1)],puckBoost:0,castleHP:[20,20],castleContacts:[false,false,false,false],castleHit:null,appearance:'mallets',scores:[0,0],puck:{x:CX,y:CY,vx:0,vy:0},mallets:[paddle(0),paddle(1)],serve:0,serveTo:0,goalSide:null,winner:null,time:0,rally:0,bestRally:0,lastHit:null,impact:null,pausedFrom:'playing',stuck:0,difficulty:'rookie',bankShots:[0,0],fastestShot:0,spin:0};
  let stuckRefX=CX,stuckRefY=CY,stuckFrames=0,aiClock=0,aiAim=null;const railArmed=[true,true],stickSwings=[null,null];
  const targets=[null,null],vectors=[{x:0,y:0},{x:0,y:0}],effects=[],skateMarks=[],markFrom=[null,null];
  const clearControls=()=>{targets[0]=targets[1]=null;vectors[0]=vectors[1]={x:0,y:0};};
  function resetPuck(to=0){
    state.puckBoost=0;for(const d of state.dashes){d.left=0;d.boosted=false;}
    state.puck={x:CX,y:CY,vx:0,vy:0};state.serve=1.05;state.serveTo=to;
    state.mallets=[paddle(0),paddle(1)];railArmed[0]=railArmed[1]=true;stickSwings[0]=stickSwings[1]=null;state.lastHit=null;state.rally=0;state.stuck=0;state.spin=0;aiClock=0;aiAim=null;state.goalSide=null;stuckRefX=CX;stuckRefY=CY;stuckFrames=0;
    skateMarks.length=0;markFrom.fill(null);clearControls();
  }
  function start(match='solo',difficulty=state.difficulty,rules=state.rules){state={...state,mode:'playing',rules:castleRules(rules),dashes:[freshDash(0),freshDash(1)],puckBoost:0,castleHP:[20,20],castleContacts:[false,false,false,false],castleHit:null,match:match==='duo'?'duo':'solo',difficulty:match==='duo'?'classic':difficultyOf(difficulty).id,scores:[0,0],winner:null,time:0,bestRally:0,bankShots:[0,0],fastestShot:0,spin:0,impact:null,pausedFrom:'playing'};effects.length=0;soundAt.clear();resetPuck(rand()>.5?1:0);}
  function menu(){state.mode='lobby';for(const d of state.dashes)d.left=0;clearControls();}
  function pause(){if(state.mode==='playing'){state.pausedFrom='playing';state.mode='paused';clearControls();return true;}return false;}
  function resume(){if(state.mode==='paused'){state.mode=state.pausedFrom;clearControls();return true;}return false;}
  const setRules=value=>{if(state.mode==='lobby')state.rules=castleRules(value);return state.rules;};
  const setAppearance=value=>{state.appearance=appearanceOf(value);return state.appearance;};
  const setTarget=(side,x,y)=>{if(side===0||side===1)targets[side]=safeTarget(side,x,y);};
  const releaseTarget=side=>{if(side===0||side===1)targets[side]=null;};
  const setVector=(side,x,y,controller=false)=>{if(side===0||side===1){const v=cabinetVector(x,y),f=controller?HOCKEY_CONTROLLER_SCALE:1;vectors[side]={x:v.x*f,y:v.y*f};}};
  const puckCap=()=>C.maxPuckSpeed*(1+HOCKEY_DASH.boostScale*clamp(state.puckBoost/HOCKEY_DASH.boostDuration,0,1));
  function dash(side,vector){
    if(state.mode!=='playing'||(side!==0&&side!==1)||(side===1&&state.match==='solo'))return false;
    const d=state.dashes[side];if(d.cooldown>0||d.left>0)return false;
    const dir=hypot(vector?.x||0,vector?.y||0)>.1?unit(vector.x,vector.y):unit(d.lastX,d.lastY);
    d.dx=dir.x;d.dy=dir.y;d.left=HOCKEY_DASH.duration;d.cooldown=HOCKEY_DASH.cooldown;d.boosted=false;emit('hockey-dash');return true;
  }
  function aiTarget(){
    const p=state.puck,m=state.mallets[1];let x=W*.88,y=CY;
    if(state.serve>0)return {x,y};
    if(state.rules==='castle'&&p.x>CX&&p.vx>0){
      const target=HOCKEY_CASTLE_TARGETS.find(t=>t.side===1&&Math.abs(t.y-p.y)<42);
      if(target&&p.x<target.x+20)return safeTarget(1,Math.max(CX,target.x-34),target.y);
    }
    if(state.difficulty==='rookie'&&p.x<CX+12){
      // Easy follows the puck too eagerly instead of guarding the mouth.
      x=p.vx>75?W*.74:W*.59;y=CY+(p.y-CY)*(p.vx>75?.65:.95);
      return safeTarget(1,x,y);
    }
    if(p.x>CX+12&&p.vx<315*HOCKEY_SPEED_SCALE&&p.x<W-32){
      // Get behind the puck; a low or returning strike can be intercepted.
      x=Math.min(W-M-4,p.x+R+M+3);
      y=p.y+Math.sin(state.time*2.5)*18;
      if(Math.abs(m.y-p.y)<38&&m.x>p.x+4){x=p.x-R-M-2;y=p.y;}
    }else if(p.vx>25){
      const t=clamp((W*.85-p.x)/p.vx,0,1.05),period=2*(H-2*R);
      const raw=((p.y+p.vy*t-R)%period+period)%period;
      y=R+(raw>H-2*R?period-raw:raw);
      y=CY+(y-CY)*difficultyOf(state.difficulty).accuracy; x=state.difficulty==='rookie'?W*.76:W*.88;
    }else if(p.x>CX){x=clamp(p.x+R+M+2,CX,W-M-3);y=p.y;}
    else y=CY+Math.sin(state.time*1.7)*28;
    return safeTarget(1,x,y);
  }
  function nextMallet(i,dt){
    const m=state.mallets[i],cpu=i===1&&state.match==='solo',difficulty=difficultyOf(state.difficulty),vec=vectors[i];
    if(cpu){aiClock-=dt;if(!aiAim||aiClock<=0){aiAim=aiTarget();aiClock=difficulty.react;}}
    const target=cpu?aiAim:targets[i],speed=cpu?difficulty.speed:target?620*HOCKEY_SPEED_SCALE:C.maxMalletSpeed;
    let nx=m.x,ny=m.y;const dash=state.dashes[i];
    if(!cpu&&dash.left>0){const speed=C.maxMalletSpeed*HOCKEY_CONTROLLER_SCALE*HOCKEY_DASH.speedScale;nx+=dash.dx*speed*dt;ny+=dash.dy*speed*dt;}
    else if(target){const dx=target.x-m.x,dy=target.y-m.y,len=hypot(dx,dy),f=len?Math.min(1,speed*dt/len):0;nx+=dx*f;ny+=dy*f;}
    else{nx+=vec.x*speed*dt;ny+=vec.y*speed*dt;}
    const safe=safeTarget(i,nx,ny);
    const vx=safe.x-m.x,vy=safe.y-m.y;if(!cpu&&dash.left<=0&&hypot(vx,vy)>.01){const n=unit(vx,vy);dash.lastX=n.x;dash.lastY=n.y;}
    return {x:safe.x,y:safe.y,vx:(safe.x-m.x)/dt,vy:(safe.y-m.y)/dt};
  }
  function strike(p,v,m,mv,side,t){
    let dx=p.x-m.x,dy=p.y-m.y,dist=hypot(dx,dy);
    const normal=dist>.00001?{x:dx/dist,y:dy/dist}:{x:side===0?1:-1,y:0};
    p.x=m.x+normal.x*(R+(side===null?5:M)+.045);
    p.y=m.y+normal.y*(R+(side===null?5:M)+.045);
    const rvx=v.x-mv.x,rvy=v.y-mv.y,along=rvx*normal.x+rvy*normal.y;
    if(along<-.01){
      const restitution=side===null?.86:.98;
      v.x-=(1+restitution)*along*normal.x;v.y-=(1+restitution)*along*normal.y;
      if(side===null&&-along>30)emit('hockey-wall',.09);
      if(side!==null){
        // Only a small tangential transfer, so fast drag does not create infinite acceleration.
        const tx=-normal.y,ty=normal.x,transfer=(mv.x*tx+mv.y*ty)*.13;
        v.x+=tx*transfer;v.y+=ty*transfer;state.spin=clamp(transfer*.10,-8,8);
        const d=state.dashes[side],boost=d.left>0&&!d.boosted&&hypot(mv.x,mv.y)>C.maxMalletSpeed*.9;
        if(boost){d.boosted=true;state.puckBoost=HOCKEY_DASH.boostDuration;v.x+=normal.x*38;v.y+=normal.y*38;effects.push({x:p.x,y:p.y,t:.28,side,dash:true});if(effects.length>8)effects.shift();emit('hockey-dash-hit');}else if(-along>30)emit(-along>210?'hockey-strike':'hockey-tap',.075);
        state.fastestShot=Math.max(state.fastestShot,Math.min(puckCap(),hypot(v.x,v.y)));
        if(state.lastHit!==side){state.rally++;state.bestRally=Math.max(state.bestRally,state.rally);}
        state.lastHit=side;if(!stickSwings[side]||stickSwings[side].t<.06)stickSwings[side]={x:normal.x,y:normal.y,t:.24};
        if(hypot(v.x,v.y)>115){state.impact={x:p.x,y:p.y,side,t:.16};effects.push({x:p.x,y:p.y,t:.18,side});if(effects.length>8)effects.shift();}
      }
      limit({get vx(){return v.x},set vx(x){v.x=x},get vy(){return v.y},set vy(y){v.y=y}},puckCap());
    }
  }
  function damageCastle(side,amount,index=-1){
    state.castleHP[side]=Math.max(0,state.castleHP[side]-amount);state.castleHit={index,t:.45};if(index>=0)emit('hockey-target',.10);
    if(!state.castleHP[side]){state.mode='won';state.winner=1-side;state.puck.vx=state.puck.vy=0;emit(state.winner===0||state.match==='duo'?'hockey-win':'hockey-loss');clearControls();}
  }
  function castleTargets(){
    if(state.rules!=='castle'||state.mode!=='playing')return;
    const p=state.puck;
    for(let i=0;i<HOCKEY_CASTLE_TARGETS.length;i++){
      const t=HOCKEY_CASTLE_TARGETS[i],d=hypot(p.x-t.x,p.y-t.y);
      if(d>R+t.r+3)state.castleContacts[i]=false;
      else if(d<=R+t.r&&!state.castleContacts[i]){
        state.castleContacts[i]=true;damageCastle(t.side,1,i);
        effects.push({x:t.x,y:t.y,t:.18,side:t.side});if(effects.length>8)effects.shift();
        if(state.mode==='won')break;
      }
    }
  }
  function score(who){
    state.scores[who]++;state.goalSide=who;emit('hockey-goal');state.bestRally=Math.max(state.bestRally,state.rally);
    if(state.rules==='castle'){damageCastle(1-who,5);if(state.mode==='won')return;state.castleContacts.fill(false);resetPuck(1-who);state.goalSide=who;state.serve=1.4;return;}
    if(state.scores[who]>=C.win){state.mode='won';state.winner=who;state.puck.vx=state.puck.vy=0;emit(who===0||state.match==='duo'?'hockey-win':'hockey-loss');clearControls();return;}
    resetPuck(1-who);state.goalSide=who;state.serve=1.4;
  }
  function integrate(dt){
    const p=state.puck;limit(p,puckCap());const old=state.mallets,next=[nextMallet(0,dt),nextMallet(1,dt)];
    // The virtual centers can travel to the stripe. If both players approach the same point, retain real disc separation.
    const dy=next[1].y-next[0].y,minimum=Math.sqrt(Math.max(0,(2*M)*(2*M)-dy*dy)),gap=next[1].x-next[0].x;
    if(minimum>gap){const overlap=minimum-gap;next[0].x-=overlap*.5;next[1].x+=overlap*.5;for(let i=0;i<2;i++)next[i].vx=(next[i].x-old[i].x)/dt;}
    state.mallets=next;
    if(state.serve>0){
      state.serve=Math.max(0,state.serve-dt);
      if(state.serve===0){
        const angle=(rand()-.5)*.82,speed=state.match==='solo'?difficultyOf(state.difficulty).serve:195*HOCKEY_SPEED_SCALE;p.vx=(state.serveTo===0?-1:1)*speed*Math.cos(angle);p.vy=speed*Math.sin(angle);state.goalSide=null;
      }
      return;
    }
    // Slight brush spin transfers sideways over time; it is deliberately
    // weaker than the controlled impact so a straight drive remains straight.
    const magn=hypot(p.vx,p.vy),turn=state.spin*dt*.045,cs=Math.cos(turn),sn=Math.sin(turn);
    const v={x:p.vx*cs-p.vy*sn,y:p.vx*sn+p.vy*cs};state.spin*=Math.exp(-2.4*dt);
    let left=dt,elapsed=0;
    const posts=[{x:0,y:G0},{x:0,y:G1},{x:W,y:G0},{x:W,y:G1}];
    for(let iter=0;iter<6&&left>1e-7;iter++){
      let best=left+1,coll=null;
      for(let i=0;i<2;i++){
        const mv={x:next[i].vx,y:next[i].vy},m={x:old[i].x+mv.x*elapsed,y:old[i].y+mv.y*elapsed};
        const t=sweptCircle(p,v,m,mv,R+M,left);
        if(t!=null&&t<best){best=t;coll={m,mv,side:i};}
      }
      for(const m of posts){
        const mv={x:0,y:0},t=sweptCircle(p,v,m,mv,R+5,left);
        if(t!=null&&t<best){best=t;coll={m,mv,side:null};}
      }
      if(!coll){p.x+=v.x*left;p.y+=v.y*left;left=0;break;}
      p.x+=v.x*best;p.y+=v.y*best;
      const m={x:coll.m.x+coll.mv.x*best,y:coll.m.y+coll.mv.y*best};strike(p,v,m,coll.mv,coll.side,best);
      elapsed+=best;left-=best;
      if(best<1e-6){const eps=Math.min(left,.00001);p.x+=v.x*eps;p.y+=v.y*eps;elapsed+=eps;left-=eps;}
    }
    if(left>0){p.x+=v.x*left;p.y+=v.y*left;}
    if(p.y>R+4)railArmed[0]=true;if(p.y<H-R-4)railArmed[1]=true;
    if(p.y<R||p.y>H-R){const top=p.y<R;p.y=top?R:H-R;if(top?v.y<0:v.y>0){if(Math.abs(v.y)>35)emit('hockey-wall',.09);v.y*=-.94;state.spin*=-.7;const rail=top?0:1;if(railArmed[rail]&&state.lastHit!=null&&Math.abs(v.y)>12)state.bankShots[state.lastHit]++;railArmed[rail]=false;if(magn>260){effects.push({x:p.x,y:p.y,t:.16,side:state.lastHit??0,bank:true});if(effects.length>8)effects.shift();}}}
    // Rails stop the disc outside the real goal mouth; posts cover corner glances.
    const mouth=p.y>=G0+R+5&&p.y<=G1-R-5;
    if(!mouth&&p.x<R){p.x=R;if(v.x<0){if(Math.abs(v.x)>35)emit('hockey-wall',.09);v.x*=-.93;}}
    if(!mouth&&p.x>W-R){p.x=W-R;if(v.x>0){if(Math.abs(v.x)>35)emit('hockey-wall',.09);v.x*=-.93;}}
    if(mouth&&p.x<-R){score(1);return;}if(mouth&&p.x>W+R){score(0);return;}
    const drag=Math.exp(-.23*dt);p.vx=v.x*drag;p.vy=v.y*drag;limit(p,puckCap());
    // Adapted corner/stall recovery from MIT AirHockey@354cf3c (Harish K R Agarwal).
    // In Wildbound coordinates the table is rotated; measure seconds rather than frames.
    const movedDx=p.x-stuckRefX,movedDy=p.y-stuckRefY;
    const nearWall=p.x-R<M||p.x+R>W-M||p.y-R<M||p.y+R>H-M;
    if(nearWall&&movedDx*movedDx+movedDy*movedDy<60*60){
      stuckFrames+=dt;
      if(stuckFrames>1.15){
        const d=unit(CX-p.x,CY-p.y);
        // Free the puck from a corner pin before applying a gentle inward
        // restart. Find the nearest legal centerward gap, not a point inside
        // the mallet that would immediately bounce against the wall again.
        const clear=(x,y)=>state.mallets.every(m=>hypot(x-m.x,y-m.y)>R+M+1);
        if(!clear(p.x,p.y)){for(let n=3;n<=84;n+=3){const x=clamp(p.x+d.x*n,R,W-R),y=clamp(p.y+d.y*n,R,H-R);if(clear(x,y)){p.x=x;p.y=y;break;}}}
        p.vx=d.x*176.25*HOCKEY_SPEED_SCALE;p.vy=d.y*176.25*HOCKEY_SPEED_SCALE;stuckFrames=0;stuckRefX=p.x;stuckRefY=p.y;
      }
    }else{stuckFrames=0;stuckRefX=p.x;stuckRefY=p.y;}
    if(hypot(p.vx,p.vy)<22){state.stuck+=dt;if(state.stuck>2.25){p.vx=(p.x<CX?1:-1)*78.75*HOCKEY_SPEED_SCALE;p.vy=(rand()-.5)*48.75*HOCKEY_SPEED_SCALE;state.stuck=0;}}
    else state.stuck=0;castleTargets();
  }
  function tick(seconds){
    if(state.mode!=='playing')return;
    const dt=clamp(finite(seconds),0,.05);if(!dt)return;
    const n=Math.ceil(dt/C.substep),step=dt/n;
    for(let i=0;i<n&&state.mode==='playing';i++){state.time+=step;integrate(step);for(const d of state.dashes){d.left=Math.max(0,d.left-step);d.cooldown=Math.max(0,d.cooldown-step);}state.puckBoost=Math.max(0,state.puckBoost-step);}
    limit(state.puck,puckCap());
    if(state.castleHit){state.castleHit.t-=dt;if(state.castleHit.t<=0)state.castleHit=null;}
    if(state.impact)state.impact.t=Math.max(0,state.impact.t-dt);for(let i=0;i<2;i++)if(stickSwings[i]){stickSwings[i].t-=dt;if(stickSwings[i].t<=0)stickSwings[i]=null;}
    for(let j=skateMarks.length-1;j>=0;j--){skateMarks[j].life-=dt;if(skateMarks[j].life<=0)skateMarks.splice(j,1);}
    for(let i=0;i<2;i++){
      const m=state.mallets[i],prev=markFrom[i],speed=hypot(m.vx,m.vy);
      if(state.appearance!=='skaters'||speed<40){markFrom[i]=null;continue;}
      if(!prev){markFrom[i]={x:m.x,y:m.y};continue;}
      const d=hypot(m.x-prev.x,m.y-prev.y);if(d<7)continue;
      if(d<28){const nx=-(m.y-prev.y)/d,ny=(m.x-prev.x)/d;
        skateMarks.push({x:prev.x,y:prev.y,x2:m.x,y2:m.y,nx,ny,life:1.15});
        if(skateMarks.length>128)skateMarks.shift();}
      markFrom[i]={x:m.x,y:m.y};
    }
    for(let i=effects.length-1;i>=0;i--){effects[i].t-=dt;if(effects[i].t<=0)effects.splice(i,1);}
  }
  function exportSave(){
    return {version:3,kind:'air-hockey',state:JSON.parse(JSON.stringify(state)),rng: rng>>>0,stuckRefX,stuckRefY,stuckFrames,aiClock,
      aiAim:aiAim?{...aiAim}:null,railArmed:[...railArmed]};
  }
  function importSave(data){
    const m=data?.state,legacy=data?.version===1,oldSpeed=data?.version<3,maxSpeed=legacy?970:oldSpeed?727.5:C.maxPuckSpeed*(1+HOCKEY_DASH.boostScale),within=(n,a,b)=>Number.isFinite(n)&&n>=a&&n<=b;
    if(![1,2,3].includes(data?.version)||data.kind!=='air-hockey'||!m||!['playing','paused','won'].includes(m.mode)||!['solo','duo'].includes(m.match)||!HOCKEY_DIFFICULTIES.some(d=>d.id===m.difficulty)||
      !Array.isArray(m.scores)||m.scores.length!==2||!m.scores.every(v=>Number.isInteger(v)&&within(v,0,C.win))||!Array.isArray(m.bankShots)||m.bankShots.length!==2||!m.bankShots.every(v=>Number.isInteger(v)&&within(v,0,1000000))||
      ![m.time,m.rally,m.bestRally,m.fastestShot,m.spin,m.serve,m.stuck].every(Number.isFinite)||!within(m.time,0,360000)||!within(m.spin,-8,8)||!within(m.serve,0,2)||!within(m.rally,0,1000000)||!within(m.bestRally,m.rally,1000000)||!within(m.fastestShot,0,maxSpeed+.001)||!within(m.stuck,0,3)||
      ![null,0,1].includes(m.winner)||![null,0,1].includes(m.lastHit)||![null,0,1].includes(m.goalSide)||![0,1].includes(m.serveTo)||!Number.isInteger(data.rng)||!within(data.rng,0,0xffffffff))return false;
    const dashState=m.dashes??[freshDash(0),freshDash(1)];
    if(!Array.isArray(dashState)||dashState.length!==2||dashState.some(d=>!d||!within(d.left,0,HOCKEY_DASH.duration)||!within(d.cooldown,0,HOCKEY_DASH.cooldown)||![d.dx,d.dy,d.lastX,d.lastY].every(v=>within(v,-1,1))||typeof d.boosted!=='boolean'||d.left>0&&Math.abs(hypot(d.dx,d.dy)-1)>.001||Math.abs(hypot(d.lastX,d.lastY)-1)>.001)||!within(m.puckBoost??0,0,HOCKEY_DASH.boostDuration))return false;
    const rules=castleRules(m.rules),castleHP=rules==='castle'?m.castleHP:[20,20];
    if(rules==='castle'){if(!Array.isArray(castleHP)||castleHP.length!==2||!castleHP.every(v=>Number.isInteger(v)&&v>=0&&v<=20)||!Array.isArray(m.castleContacts)||m.castleContacts.length!==4||!m.castleContacts.every(v=>typeof v==='boolean'))return false;if(m.mode==='won'?(m.winner===null||castleHP[1-m.winner]!==0||castleHP[m.winner]===0):(m.winner!==null||castleHP.includes(0)))return false;}else if(m.mode==='won'?(m.winner===null||m.scores[m.winner]!==C.win):(m.winner!==null||m.scores.some(s=>s===C.win)))return false;
    const body=(p,x0,x1,y0,y1)=>p&&within(p.x,x0,x1)&&within(p.y,y0,y1)&&within(p.vx,-maxSpeed,maxSpeed)&&within(p.vy,-maxSpeed,maxSpeed)?{x:p.x,y:p.y,vx:p.vx,vy:p.vy}:null;
    const puck=body(m.puck,-R-6,W+R+6,-R,H+R),mallets=Array.isArray(m.mallets)&&m.mallets.length===2?m.mallets.map((p,i)=>body(p,...sideBounds(i),M+3,H-M-3)):null;
    if(!puck||!mallets||mallets.some(p=>!p))return false;
    if(legacy){puck.vx*=.75*HOCKEY_SPEED_SCALE;puck.vy*=.75*HOCKEY_SPEED_SCALE;limit(puck,C.maxPuckSpeed);puck.y=clamp(puck.y,R,H-R);const inMouth=puck.y>=G0+R+5&&puck.y<=G1-R-5;if(!inMouth)puck.x=clamp(puck.x,R,W-R);for(const b of mallets){b.vx*=.75*HOCKEY_SPEED_SCALE;b.vy*=.75*HOCKEY_SPEED_SCALE;const dx=puck.x-b.x,dy=puck.y-b.y;if(hypot(dx,dy)<R+M+.1){const n=unit(dx||1,dy);puck.x=b.x+n.x*(R+M+.1);puck.y=clamp(b.y+n.y*(R+M+.1),R,H-R);}}if(!inMouth)puck.x=clamp(puck.x,R,W-R);if(mallets.some(b=>hypot(puck.x-b.x,puck.y-b.y)<R+M)){const original={x:puck.x,y:puck.y};let best=null,dist=Infinity;for(const b of mallets)for(let i=0;i<32;i++){const a=i*Math.PI/16,x=clamp(b.x+Math.cos(a)*(R+M+.5),R,W-R),y=clamp(b.y+Math.sin(a)*(R+M+.5),R,H-R);if(mallets.some(m=>hypot(x-m.x,y-m.y)<R+M))continue;const d=hypot(x-original.x,y-original.y);if(d<dist){dist=d;best={x,y};}}if(best)Object.assign(puck,best);}}
    if(oldSpeed&&!legacy){puck.vx*=HOCKEY_SPEED_SCALE;puck.vy*=HOCKEY_SPEED_SCALE;for(const b of mallets){b.vx*=HOCKEY_SPEED_SCALE;b.vy*=HOCKEY_SPEED_SCALE;}}
    state={mode:m.mode==='playing'?'paused':m.mode,match:m.match,rules,dashes:dashState.map(d=>({...d})),puckBoost:m.puckBoost??0,castleHP:[...castleHP],castleContacts:rules==='castle'?[...m.castleContacts]:[false,false,false,false],castleHit:null,difficulty:m.difficulty,appearance:appearanceOf(m.appearance),scores:[...m.scores],puck,mallets,serve:m.serve,serveTo:m.serveTo,goalSide:m.goalSide,winner:m.winner,time:m.time,rally:m.rally,bestRally:m.bestRally,lastHit:m.lastHit,impact:null,pausedFrom:'playing',stuck:m.stuck,bankShots:[...m.bankShots],fastestShot:oldSpeed?Math.min(C.maxPuckSpeed,m.fastestShot*(legacy?.75:1)*HOCKEY_SPEED_SCALE):m.fastestShot,spin:legacy?m.spin*.75:m.spin};
    rng=data.rng>>>0;stuckRefX=within(data.stuckRefX,-20,W+20)?data.stuckRefX:puck.x;stuckRefY=within(data.stuckRefY,-20,H+20)?data.stuckRefY:puck.y;stuckFrames=within(data.stuckFrames,0,2)?data.stuckFrames:0;
    aiClock=within(data.aiClock,-1,.2)?data.aiClock:0;aiAim=data.aiAim&&Number.isFinite(data.aiAim.x)&&Number.isFinite(data.aiAim.y)?safeTarget(1,data.aiAim.x,data.aiAim.y):null;
    railArmed[0]=data.railArmed?.[0]!==false;railArmed[1]=data.railArmed?.[1]!==false;stickSwings[0]=stickSwings[1]=null;effects.length=0;skateMarks.length=0;markFrom.fill(null);soundAt.clear();clearControls();return true;
  }
  return {start,menu,pause,resume,restart:()=>start(state.match),tick,dash,setRules,setAppearance,setTarget,releaseTarget,setVector,clearControls,getState:()=>state,getEffects:()=>effects,getSkateMarks:()=>skateMarks,getStickSwings:()=>stickSwings.map(v=>v?{...v}:null),exportSave,importSave};
}

// World-to-panel transform. Logical player 1 is left, shown at bottom in portrait.
export function hockeyPanelToWorld(x,y,rect,portrait=false){
  const sw=portrait?H:W,sh=portrait?W:H,px=clamp((x-rect.left)/Math.max(1,rect.width),0,1)*sw,py=clamp((y-rect.top)/Math.max(1,rect.height),0,1)*sh;
  return portrait?{x:W-py,y:px}:{x:px,y:py};
}
export function hockeyPanelVector(x,y,portrait=false){return portrait?{x:-y,y:x}:{x,y};}

const palette=['#e06f86','#48c7c9'],bright=['#ffe0d2','#c8ffea'],dark=['#91415c','#166c7f'];
function polyCircle(ctx,x,y,r,fill,sides=20){
  ctx.fillStyle=fill;ctx.beginPath();
  for(let i=0;i<sides;i++){const a=i*Math.PI*2/sides,px=Math.round(x+Math.cos(a)*r),py=Math.round(y+Math.sin(a)*r);if(i)ctx.lineTo(px,py);else ctx.moveTo(px,py);}
  ctx.closePath();ctx.fill();
}
function line(ctx,x1,y1,x2,y2,c,w=2){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();}
function rect(ctx,x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));}
const surfaceCache=new WeakMap();
function makeSurface(canvas){
 const art=document.createElement('canvas');art.width=W;art.height=H;const ctx=art.getContext('2d');
 rect(ctx,0,0,W,H,'#d8ede5');
 // Mint enamel deck, beveled brushed-alloy channels and an art-deco
 // pinstripe made of coherent stepped pixel clusters instead of noise.
 for(let y=0;y<H;y+=12){rect(ctx,0,y,W,12,y%24?'#d9ebe3':'#d5e9e2');}
 for(const side of [0,1]){
  const x=side?W-114:0;
  rect(ctx,x,0,114,H,side?'#c6e0dd':'#e1d8d6');
  rect(ctx,side?W-116:114,0,2,H,side?'#aacccf':'#d1b8bd');
 }
 // Subtle ice geometry with crisp perforated air holes; no expensive effects per animation frame.
 for(let y=0;y<H;y+=8){rect(ctx,0,y,W,1,y%32===0?'#c4ddd8':'#d1e5df');}
 for(let y=6;y<H;y+=12)for(let x=6;x<W;x+=12)rect(ctx,x+(y%24?0:2),y,1,1,'#b9d5d2');
 for(const yy of [0,H-9]){
   rect(ctx,0,yy,W,9,'#769493');rect(ctx,0,yy+1,W,2,'#b6d3c9');rect(ctx,0,yy+4,W,2,'#405f68');rect(ctx,0,yy+7,W,1,'#f1f7df');
   for(let i=20;i<W-20;i+=33)rect(ctx,i,yy+3,4,3,'#263f4b');
 }
 // Playfield edge guides; center and circles share a restrained teal.
 rect(ctx,1,9,1,H-18,'#83a2a0');rect(ctx,W-2,9,1,H-18,'#83a2a0');
 rect(ctx,CX-1,0,3,H,'#66b6bd');const hLine=(x,y,r,col,w)=>{ctx.strokeStyle=col;ctx.lineWidth=w;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.stroke();};
 hLine(CX,CY,53,'#6db7bb',3);hLine(CX,CY,43,'#b3d6d4',1);hLine(CX,CY,63,'#b4d5d0',1);
 polyCircle(ctx,CX,CY,5,'#6cabb1',12);
 for(const side of [0,1]){
   const x=side===0?0:W;const col=side===0?'#d16781':'#3599a8';ctx.strokeStyle=col;ctx.lineWidth=3;ctx.beginPath();ctx.arc(x,CY,75,side===0?-Math.PI/2:Math.PI/2,side===0?Math.PI/2:3*Math.PI/2);ctx.stroke();
   const gx=side===0?0:W-18,lip=side===0?17:W-18,inside=side===0?0:W-12;
   rect(ctx,gx,G0-5,18,C.goal+10,side===0?'#6b334c':'#245e70');
   rect(ctx,gx,G0-3,18,3,col);rect(ctx,gx,G1,18,3,col);
   rect(ctx,inside,G0+4,12,C.goal-8,'#102533');
   rect(ctx,side===0?0:W-8,G0+8,8,C.goal-16,'#091724');
   rect(ctx,lip,G0+5,1,C.goal-10,'#8eafb0');
   for(let i=0;i<5;i++){const yy=G0+13+i*24;rect(ctx,side===0?2:W-6,yy,4,3,col);rect(ctx,side===0?3:W-5,yy,2,1,'#e9dfc4');}
   for(const yy of [G0-5,G1]){rect(ctx,gx,yy,18,5,'#304f5a');rect(ctx,gx,yy,18,1,'#e6f1df');rect(ctx,side===0?13:W-17,yy+1,4,3,col);}
   for(const yy of [G0,G1]){polyCircle(ctx,x,yy,5,'#304f5a',12);polyCircle(ctx,x,yy-1,3,'#c5ded7',12);}
   // 80s tabletop chevrons and service dots are printed below the air holes.
   const sx=side===0?W*.23:W*.77;
   for(const yy of [CY-95,CY+95]){hLine(sx,yy,12,col,2);polyCircle(ctx,sx,yy,3,col,12);}
 }
 // Lettering is decorative only; readable scores and interaction text are physical HUD.
 
 // Symmetrical checker crests are screen-printed into the deck, deliberately
 // desaturated so neither a puck nor a mallet gets lost.
 for(const y of [CY-62,CY+59]){for(let i=0;i<8;i++)for(let j=0;j<2;j++)if((i+j)%2===0)rect(ctx,CX-24+i*6,y+j*4,6,4,'#a3c5c3');}
 for(const side of [0,1]){const x=side?W-44:44;
  for(let j=-1;j<=1;j++){const yy=CY+26*j;line(ctx,x,yy,x+(side?-5:5),yy-4,side?'#8dbbc1':'#caa0a8',2);line(ctx,x+(side?-5:5),yy-4,x+(side?-10:10),yy,side?'#8dbbc1':'#caa0a8',2);}
 }
 surfaceCache.set(canvas,art);return art;
}
// Upright miniature skaters face the opposing goal in screen space,
// rather than rotating their entire body sideways/down onto the ice.
export function hockeySkaterPose(m,i,s,portrait=false,swing=null){
 const velocity=hypot(m.vx,m.vy),speed=clamp(velocity/C.maxMalletSpeed,0,1),moving=velocity>16;
 const idle=Math.sin(s.time*3+i*Math.PI*.67),stride=moving?Math.sin(s.time*12)*3.2*speed:idle*.7,lean=moving?-1.8*speed:idle*.7;
 const direction=portrait?{x:0,y:i===0?-1:1}:{x:i===0?1:-1,y:0};
 const hit=swing?(portrait?{x:swing.y,y:-swing.x}:{x:swing.x,y:swing.y}):direction;
 const phase=swing?clamp(1-swing.t/.24,0,1):0;
 const angle=Math.atan2(hit.y,hit.x)+(swing?Math.sin(phase*Math.PI*1.5)*.65:idle*.09);
 return {stride,lean,speed,direction,angle,swing:!!swing};
}
function drawHockeySkater(ctx,m,i,s,portrait=false,swing=null){
 const pose=hockeySkaterPose(m,i,s,portrait,swing),{stride,lean,direction,angle}=pose,face=direction.x;
 ctx.save();ctx.globalAlpha=.45;polyCircle(ctx,m.x+2,m.y+4,M+1,'#87a9aa',20);polyCircle(ctx,m.x,m.y,M,dark[i],24);polyCircle(ctx,m.x,m.y,M-2,i===0?'#e0c3c9':'#b4d9d8',24);ctx.restore();
 ctx.save();ctx.translate(m.x,m.y);if(portrait)ctx.rotate(Math.PI/2);ctx.scale(1.13,1.13);
 const skate=i===0?'hockey_skates_pink':'hockey_skates_teal';
 // Readable upright torso, opposite goal visor, skating legs and light
 // breathing movement when stopped. All art remains cosmetic to the hitbox.
 rect(ctx,-8,5+stride,6,9,'#2a303d');rect(ctx,2,5-stride,6,9,'#2a303d');
 drawHockeySkate(ctx,skate,{x:-6,y:11+stride},4,-1);drawHockeySkate(ctx,skate,{x:6,y:11-stride},4,1);
 polyCircle(ctx,0,lean+1,10,dark[i],12);rect(ctx,-10,lean-4,20,9,palette[i]);rect(ctx,-8,lean-4,16,2,bright[i]);
 rect(ctx,-11,lean-3,4,8,palette[i]);rect(ctx,7,lean-3,4,8,palette[i]);rect(ctx,-10,lean+2,3,3,'#25313b');rect(ctx,7,lean+2,3,3,'#25313b');
 rect(ctx,-5,lean+4,10,2,'#ece1d0');rect(ctx,-1,lean,2,3,'#ece1d0');
 polyCircle(ctx,0,lean-8,7,'#222f3a',16);polyCircle(ctx,0,lean-10,6,bright[i],16);rect(ctx,-4,lean-13,8,2,palette[i]);
 if(face){const fx=face*4;rect(ctx,fx-2,lean-9,4,4,'#eec6a5');rect(ctx,fx-2,lean-9,4,1,'#25333d');rect(ctx,fx+face,lean-7,2,2,'#dce6e4');}
 else if(direction.y>0){rect(ctx,-5,lean-8,10,4,'#d4ae91');rect(ctx,-4,lean-8,8,1,'#23323d');rect(ctx,-3,lean-6,1,1,'#26323c');rect(ctx,3,lean-6,1,1,'#26323c');}
 else{rect(ctx,-3,lean-8,6,2,palette[i]);rect(ctx,-2,lean-6,4,2,'#273743');}
 const hx=face?face*7:7,hy=lean+2,dx=Math.cos(angle),dy=Math.sin(angle),bladeX=hx+dx*13,bladeY=hy+dy*13;
 line(ctx,hx,hy,bladeX,bladeY,'#23313c',3);line(ctx,hx,hy-1,bladeX,bladeY-1,i===0?'#ffc5ce':'#a0e1e9',1.5);
 line(ctx,bladeX,bladeY,bladeX-dy*5,bladeY+dx*5,'#27333e',4);line(ctx,bladeX,bladeY-1,bladeX-dy*5,bladeY+dx*5-1,i===0?'#d7869d':'#6db6d0',2);
 rect(ctx,hx-1,hy-1,3,3,'#25313b');ctx.restore();
}
export function drawFelixAirHockey(canvas,engine,portrait=false,attractTime=0){
 const s=engine.getState(),ctx=canvas.getContext('2d'),w=portrait?H:W,h=portrait?W:H;
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
 ctx.imageSmoothingEnabled=false;ctx.clearRect(0,0,w,h);if(s.mode==='lobby'){drawHockeyLobbyArt(ctx,w,h,attractTime);applyCelShading(ctx);return;}ctx.save();
 if(portrait){ctx.translate(0,W);ctx.rotate(-Math.PI/2);}
 ctx.drawImage(surfaceCache.get(canvas)||makeSurface(canvas),0,0);
 ctx.save();ctx.translate(CX,CY);if(portrait)ctx.rotate(Math.PI/2);ctx.textAlign='center';ctx.font='bold 15px monospace';ctx.fillStyle='#658f91';ctx.fillText('AIR',0,-18);ctx.font='bold 14px monospace';ctx.fillText('HOCKEY',0,29);ctx.restore();
 if(s.appearance==='skaters'){ctx.save();ctx.strokeStyle='#5c9398';ctx.lineWidth=1;
  for(const m of engine.getSkateMarks?.()||[]){ctx.globalAlpha=.30*Math.min(1,m.life/.7);for(const side of [-1,1]){
    const x=m.nx*side*4,y=m.ny*side*4;ctx.beginPath();ctx.moveTo(m.x+x,m.y+y);ctx.quadraticCurveTo((m.x+m.x2)*.5+x+m.nx*.9,(m.y+m.y2)*.5+y+m.ny*.9,m.x2+x,m.y2+y);ctx.stroke();}}
  ctx.restore();}
 const p=s.puck;
 if(s.rules==='castle')drawHockeyCastle(ctx,s);
 // Real goal-side lamps and rail glow. Never move or obscure the playfield.
 if(s.goalSide!=null&&s.serve>0.85){const goal=s.goalSide===0?W-7:7,t=clamp((s.serve-.85)/.55,0,1),u=1-t,col=bright[s.goalSide];ctx.save();ctx.globalAlpha=t*.8;rect(ctx,goal-5,G0+7,10,C.goal-14,col);for(const sign of [-1,1]){const yy=CY+sign*(10+u*45);line(ctx,goal-4,yy,goal+4,yy,'#fff1c5',2);}ctx.globalAlpha=t*.65;for(let j=0;j<10;j++){const yy=G0+12+j*11;rect(ctx,goal+(s.goalSide===0?-1:1)*(12+u*20+(j%3)*4),yy,3,2,col);}ctx.restore();ctx.save();ctx.translate(s.goalSide===0?W-64:64,CY);if(portrait)ctx.rotate(Math.PI/2);ctx.globalAlpha=t;ctx.fillStyle='#263a46';ctx.font='bold 16px monospace';ctx.textAlign='center';ctx.fillText('GOAL!',0,0);ctx.restore();}
 if(s.rally>=5&&s.mode==='playing'&&!s.serve){ctx.fillStyle='#486d70';ctx.font='bold 13px monospace';ctx.textAlign='center';ctx.fillText('RALLY '+s.rally,CX,CY+78);}
 if(s.mode==='playing'&&!s.serve&&hypot(p.vx,p.vy)>340){
  const u=unit(p.vx,p.vy);for(let z=5;z>=1;z--){const n=z*8;ctx.globalAlpha=(6-z)*.12;polyCircle(ctx,p.x-u.x*n,p.y-u.y*n,Math.max(2,7-z),s.lastHit!=null?palette[s.lastHit]:'#87b5b5',12);}ctx.globalAlpha=1;
 }
 if(s.mode!=='lobby'){
   polyCircle(ctx,p.x+2,p.y+3,R+1,'#87aeb0',16);polyCircle(ctx,p.x,p.y+1,R,'#162936',16);polyCircle(ctx,p.x,p.y-1,R-1,'#253e48',16);polyCircle(ctx,p.x,p.y-2,R-4,'#40616b',12);polyCircle(ctx,p.x,p.y-2,R-8,'#344a55',16);line(ctx,p.x-7,p.y-7,p.x+5,p.y-7,'#9fc5c2',2);line(ctx,p.x-5,p.y-5,p.x+4,p.y-5,'#6b8b92',1);if(s.lastHit!=null)rect(ctx,p.x-5,p.y+7,10,2,palette[s.lastHit]);
 }
 for(let i=0;i<2;i++){
  const m=s.mallets[i],dash=s.dashes?.[i];
  if(dash?.left>0){
   const nx=-dash.dy,ny=dash.dx;
   for(let j=3;j>=1;j--){ctx.globalAlpha=(4-j)*.16;polyCircle(ctx,m.x-dash.dx*j*9,m.y-dash.dy*j*9,M-4,bright[i],12);}
   ctx.globalAlpha=.65;for(const side of [-1,1])line(ctx,m.x+nx*side*11-dash.dx*18,m.y+ny*side*11-dash.dy*18,m.x+nx*side*11-dash.dx*37,m.y+ny*side*11-dash.dy*37,palette[i],2);ctx.globalAlpha=1;
  }
  if(s.appearance==='skaters'){drawHockeySkater(ctx,m,i,s,portrait,engine.getStickSwings?.()[i]);continue;}polyCircle(ctx,m.x+2,m.y+5,M+2,'#93b5b5');polyCircle(ctx,m.x+1,m.y+3,M+1,'#709a9f');
  polyCircle(ctx,m.x,m.y,M,dark[i]);polyCircle(ctx,m.x,m.y-2,M-2,palette[i]);
  polyCircle(ctx,m.x,m.y-4,M-6,bright[i]);polyCircle(ctx,m.x,m.y-4,M-8,palette[i]);
  polyCircle(ctx,m.x,m.y-5,10,dark[i]);polyCircle(ctx,m.x,m.y-6,8,palette[i]);line(ctx,m.x-4,m.y-10,m.x+4,m.y-10,bright[i],2);for(let q=-1;q<=1;q++)rect(ctx,m.x-3+q*5,m.y+M-5,3,2,bright[i]);
 }
 for(const e of engine.getEffects()){const life=e.dash?.28:.18,q=(life-e.t)*(e.dash?155:125);ctx.globalAlpha=clamp(e.t/life,0,1);for(let i=0;i<(e.dash?10:6);i++){const a=i*Math.PI*2/(e.dash?10:6);rect(ctx,e.x+Math.cos(a)*(q+6),e.y+Math.sin(a)*(q+6),e.dash?4:3,e.dash?3:2,e.dash&&i%2?'#fff1b2':bright[e.side]);}ctx.globalAlpha=1;}
 ctx.restore();
 applyCelShading(ctx);
}

// Modal bridge: same host ID as Midnight Hunt; whole tabletop shared by local
// participants, including a second independent pad without an adventure avatar.
let active=null;
const KEYS={KeyW:[0,-1],KeyS:[0,1],KeyA:[-1,0],KeyD:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;};
function btn(cls,text,label,cb){const e=el('button',cls,text);e.type='button';e.setAttribute('aria-label',label??text);e.addEventListener('click',cb);return e;}
const open=state=>!!state&&!state.closed&&!!state.dialog.open;
const sidePlayer=(s,id)=>(!arcadeManaged(s.world)?expeditionPlayers(s.world).some(p=>p.id===id&&!p.spectator&&p.hp>0&&!p.device?.startsWith('net:')):s.hero.id===id||s.secondHero?.id===id||s.invite?.id===id);
export function isFelixAirHockeyOpen(playerId){return open(active)&&(playerId==null||sidePlayer(active,playerId));}
export function felixAirHockeyOwnsPad(index){return open(active)&&active.padSlots.includes(index);}
export function felixAirHockeyPartnerCanMove(){return false;}
export function felixAirHockeyWorldCanSleep(world,dialog){return open(active)&&active.world===world&&active.dialog===dialog&&valid(active,world)&&stationaryChess(world,active.hero,'felix-arcade-air-hockey');}
function valid(s,world){return s.world===world&&world.phase==='play'&&expeditionPlayers(world).includes(s.hero)&&s.hero.hp>0&&!s.hero.spectator&&s.hero.device===s.ownerDevice&&expeditionRoom(world,s.hero)===s.room&&expeditionReality(world,s.hero)===s.reality;}
function clearInput(s){
  s.keys.clear();s.padVectors=[{x:0,y:0},{x:0,y:0}];s.padDirection.clear();s.engine.clearControls();
  const ids=[...s.pointers.keys()];s.pointers.clear();
  for(const id of ids)try{if(s.canvas.hasPointerCapture?.(id))s.canvas.releasePointerCapture(id);}catch{}
}
// Solo saves belong to the selected Explorer profile. Couch matches do
// not leak a second player's state into that profile. Only an identified
// winner can earn a two-player local result.
export function hockeyRankScore(m){
 if(m.mode!=='won'||m.winner==null)return 0;const margin=m.rules==='castle'?Math.ceil(m.castleHP[m.winner]*.35):m.scores[m.winner]-m.scores[1-m.winner];
 const base=m.match==='solo'?(HOCKEY_DIFFICULTIES.findIndex(d=>d.id===m.difficulty)+1)*1000:600;
 return base+margin*100+Math.min(99,Math.max(0,m.bestRally));
}
function persistHockey(s,force=false){
 const m=s.engine.getState();
 const runId=arcadeRecordRun(s,m.mode);
 if(m.mode==='won'&&s.finalState!==m){
   s.finalState=m;
   const partner=s.secondHero,identified=partner&&expeditionPlayers(s.world).includes(partner)&&!partner.spectator&&partner.hp>0&&expeditionRoom(s.world,partner)===s.room&&expeditionReality(s.world,partner)===s.reality&&(partner.device===s.secondDevice||s.padSlots[1]!=null&&partner.device==='pad:'+s.padSlots[1]);
   const winner=m.winner===0?s.hero:m.match==='duo'&&identified?partner:null;
   if(winner){recordArcadeScore('air-hockey',winner,hockeyRankScore(m));recordArcadeCompletedRun('air-hockey',winner,hockeyRankScore(m),runId);}
 }
 if(s.noCheckpoint||m.match!=='solo'||!['playing','paused','won'].includes(m.mode))return;
 if(force||s.savedMode!==m.mode||Math.abs(m.time-s.savedTime)>1.25){
   if(writeArcadeSave('air-hockey',s.hero,m.mode==='won'?null:s.engine.exportSave(),s.profileSlot??'legacy',runId)){if(s.profileSlot!=='legacy')rememberArcadeInitials('air-hockey',s.hero,s.profileSlot);s.savedTime=m.time;s.savedMode=m.mode;}
 }
}
function pauseState(s){if(s.question)return;updateHockeySlide(null);stopHockeyEffects();if(s.engine.pause()){clearInput(s);persistHockey(s,true);sync(s,true);}}
function closeState(s,why){
  if(s.closed)return;s.question?.close();s.question=null;updateHockeySlide(null);stopHockeyEffects();persistHockey(s,true);s.closed=true;clearInput(s);s.abort.abort();if(active===s)active=null;s.unregister?.();
  for(const p of expeditionPlayers(s.world))if(sidePlayer(s,p.id)){
    p.consumeInput=true;p.interactUsed=true;p.moving=false;p.charge=0;p.previousInput={};
  }
  if(s.dialog.open)s.dialog.close();s.dialog.remove();
  try{s.onClose?.(why);}finally{if(s.prevFocus?.isConnected&&!blockingArcadeDialog())s.prevFocus.focus?.({preventScroll:true});}
}
export function closeFelixAirHockey(reason='leave'){if(!active)return false;const s=active;if(isArcadeExitRequest(reason)&&isActiveArcadeRound(s.engine.getState().mode)){if(!s.question){clearInput(s);updateHockeySlide(null);stopHockeyEffects();const reset=()=>{s.question=null;clearInput(s);for(const p of s.padSlots)if(p!=null)s.padRelease.add(p);};s.question=createArcadeQuestion(s.dialog,{yes:()=>{reset();closeState(s,'confirmed-exit');},no:reset});}return true;}closeState(s,reason);return true;}
function place(s){
 const view=globalThis.visualViewport,visible={left:view?.offsetLeft||0,top:view?.offsetTop||0,width:view?.width||innerWidth,height:view?.height||innerHeight};const pane=arcadePlayerPane(s.world,s.hero.id,visible);const v={offsetLeft:pane?.x??visible.left,offsetTop:pane?.y??visible.top},ww=pane?.w??visible.width,hh=pane?.h??visible.height,portrait=hh>ww;
 const model=s.engine.getState(),soloPlay=!!handheldProfile()&&!pane?.split&&ww>=440&&hh>=350
  &&expeditionPlayers(s.world).filter(p=>!p.spectator&&p.hp>0).length===1
  &&model.match==='solo'&&model.mode!=='lobby';
 const margin=soloPlay?4:ww<450||hh<500?7:13;
 // Keep the real scoreboard, not the decorative marquee. Explicit table
 // bounds preserve both native orientations and pointer coordinates.
 const tallMarquee=!soloPlay&&!pane?.split&&!portrait&&ww>=900&&hh>=650;
 const chrome=(soloPlay?(portrait?118:77):portrait?(hh<620?164:166):(hh<500?103:135))+(tallMarquee?48:0);
 const ratio=portrait?H/W:W/H;
 const unitW=portrait?9:16,unitH=portrait?16:9;
 const tableW=soloPlay?unitW*Math.floor(Math.min((ww-2*margin-12)/unitW,(hh-2*margin-chrome)/unitH))
  :Math.max(140,Math.floor(Math.min(ww-2*margin-22,(hh-2*margin-chrome)*ratio,portrait?500:1000)));
 const sig=[portrait,tableW,ww,hh,v?.offsetLeft||0,v?.offsetTop||0,soloPlay].join('|');
 if(s.layout===sig)return;s.layout=sig;
 if(s.portrait!==portrait){clearInput(s);s.portrait=portrait;}
 s.dialog.dataset.approvedMarqueeTall=String(tallMarquee);
 s.dialog.dataset.portrait=String(portrait);s.dialog.dataset.compact=String(hh<620||ww<360);
 s.dialog.classList.toggle('handheld-air-hockey-play',soloPlay);
 if(soloPlay){s.stage.style.width=tableW+'px';s.stage.style.height=Math.round(tableW/ratio)+'px';s.dialog.style.width=tableW+12+'px';}
 else {s.stage.style.removeProperty('width');s.stage.style.removeProperty('height');s.dialog.style.removeProperty('width');}
 s.dialog.style.setProperty('--ah-table-w',tableW+'px');
 s.dialog.style.left=Math.round((v?.offsetLeft||0)+ww/2)+'px';s.dialog.style.top=Math.round((v?.offsetTop||0)+hh/2)+'px';
}
function select(s,idx){const items=s.menuButtons; if(!items.length)return;s.selected=(idx+items.length)%items.length;
 items.forEach((b,i)=>{b.classList.toggle('ah-selected',i===s.selected);b.setAttribute('aria-current',String(i===s.selected));});items[s.selected]?.focus({preventScroll:true});}
function modeButton(s,cls,title,desc,cb){
 const b=btn('ah-choice '+cls,'',title,cb);b.append(el('strong','',title),el('small','',desc));
 b.addEventListener('focus',()=>{const i=s.menuButtons.indexOf(b);if(i>=0){s.selected=i;s.menuButtons.forEach((v,k)=>v.classList.toggle('ah-selected',i===k));}});
 s.menuButtons.push(b);s.menu.append(b);return b;
}
function clearSecondPlayer(s){s.secondHero=null;s.secondDevice=null;const pad=s.padSlots[1];s.padRelease.delete(pad);s.padSlots[1]=null;}
function transition(s,fn){persistHockey(s,true);clearInput(s);fn();persistHockey(s,true);sync(s,true);}
function chargeHockey(s,begin){
 const previous=s.profileSlot,previousFull=s.noCheckpoint;s.profileSlot=freshArcadeSaveSlot('air-hockey',s.hero,{preferLegacy:true});s.noCheckpoint=s.profileSlot==null;
 const result=paidArcadeStart(s.world,s.hero,()=>beginArcadeRecordRun(s,begin),{creditAnchor:s.stage,onDenied:()=>{},onPaid:()=>{s.creditDenied=false;}});if(!result){s.profileSlot=previous;s.noCheckpoint=previousFull;}return result;
}
function paidHockeyTransition(s,begin){
 persistHockey(s,true);
 if(!chargeHockey(s,begin))return false;
 clearInput(s);persistHockey(s,true);sync(s,true);return true;
}
function answerInvite(s,yes){
 const invited=s.invite;if(!invited)return;if(yes&&arcadeDeviceDialog(s.world,invited.device)&&arcadeDeviceDialog(s.world,invited.device)!==s.dialog){yes=false;}
 s.invite=null;clearInput(s);
 if(!chargeHockey(s,()=>{
  if(yes){
   s.secondDevice=invited.device;s.secondHero=invited;
   const pad=invited.device?.startsWith('pad:')?Number(invited.device.slice(4)):null;
   s.padSlots[1]=pad;if(pad!=null)s.padRelease.add(pad);
   s.engine.start('duo');
  }else{s.secondDevice=null;s.secondHero=null;s.padSlots[1]=null;s.engine.start('solo',s.difficulty);}
 })){clearSecondPlayer(s);s.phase='';sync(s,true);return;}
 persistHockey(s,true);sync(s,true);
}
/* Retained, native-pixel tournament art for actual completed matches. Pure
   presentation; the host still owns all credit, records and menu actions. */
function resultArtwork(m){
 const c=document.createElement('canvas');c.width=188;c.height=100;
 const p=c.getContext('2d'),put=(ink,x,y,w,h)=>{p.fillStyle=ink;p.fillRect(x,y,w,h);};
 const say=(str,x,y,ink='#ffe6bd')=>drawPixelChatText(p,str,Math.floor(x-pixelChatTextWidth(str)/2),y,ink);
 const winner=m.winner===0?'PLAYER 1':m.match==='solo'?'CPU':'PLAYER 2',loss=m.match==='solo'&&m.winner===1;
 const side=m.winner??0,accent=palette[side],dim=side===0?'#793e56':'#24616a';
 put('#17202e',0,0,188,100);put('#594955',2,2,184,96);put('#d1a77a',4,4,180,92);put('#162632',6,6,176,88);
 put('#304750',8,8,172,84);put('#192c38',9,9,170,82);
 // Raised miniature rink, split goal boxes, and supports.
 put('#21404b',15,20,158,28);put('#47636b',15,19,158,1);put('#47636b',15,48,158,1);
 put('#66818a',93,20,2,29);put('#7d6373',15,27,9,13);put('#507a7c',164,27,9,13);
 put('#263d47',54,19,80,30);put('#12212c',57,19,74,28);
 // Winning ribbon and segmented trophy. A CPU victory uses a silver cup.
 put(dim,79,39,30,4);put(accent,84,37,20,6);put('#13212a',87,45,14,3);
 const rim=loss?'#c1d8dc':'#ffe3a0',metal=loss?'#839da8':'#e8b65e',shadow=loss?'#496474':'#ae744a';
 put(shadow,83,24,22,12);put(shadow,79,24,4,10);put(shadow,105,24,4,10);
 put(rim,78,23,6,2);put(rim,104,23,6,2);put(metal,81,26,4,6);put(metal,103,26,4,6);
 put(rim,85,20,18,3);put(metal,85,23,18,10);put(rim,86,23,3,8);put(shadow,100,24,3,9);
 put(metal,88,33,12,3);put(shadow,91,36,6,4);put(rim,92,36,2,3);put(metal,86,40,16,2);
 for(const [x,i] of [[38,0],[150,1]]){
  const hue=palette[i],light=bright[i],base=dark[i];
  if(m.rules==='castle'){
   put(base,x-9,25,18,13);for(let j=0;j<3;j++)put(hue,x-9+j*7,22,4,4);
   put(hue,x-7,26,14,10);put('#172a34',x-2,31,4,7);put(light,x-7,26,2,8);
  }else{
   put('#13212b',x-11,32,22,6);put(base,x-10,27,20,9);put(hue,x-8,24,16,9);
   put(light,x-5,24,10,2);put(base,x-4,21,8,6);put(hue,x-3,20,6,4);
  }
 }
 for(const x of [68,120]){put('#cfb07f',x,28,1,5);put('#cfb07f',x-2,30,5,1);}
 say(loss?'MATCH OVER':'MATCH COMPLETE',94,11,'#f6e7bc');
 say(winner+' WINS',94,51,loss?'#c8e2df':'#ffe5a2');
 const values=m.rules==='castle'?m.castleHP:m.scores;
 for(const [x,i] of [[12,0],[98,1]]){
  put('#142630',x,62,78,21);put(i===side?palette[i]:'#527079',x,62,78,2);
  say(i===0?'P1':m.match==='solo'?'CPU':'P2',x+17,67,bright[i]);
  say(String(values[i])+(m.rules==='castle'?' HP':''),x+51,67,i===side?'#fff0bf':bright[i]);
 }
 say(m.rules==='castle'?'CASTLE HEALTH':'FINAL SCORE',94,85,'#c5d9d4');
 const img=el('img','ah-result-art');img.alt=(loss?'Match over. ':'Match complete. ')+winner+' wins. '+(m.rules==='castle'?'Castle health: ':'Final score: ')+values.join(' to ');img.src=c.toDataURL('image/png');img.width=c.width;img.height=c.height;return img;
}
function renderHockeyResult(s,m){
 const info=el('section','ah-result-card');info.append(resultArtwork(m));
 const winner=m.winner===0?'PLAYER 1':m.match==='solo'?'CPU':'PLAYER 2';
 info.append(el('h2','ah-sr',winner+' WINS'));
 const stats=el('div','ah-result-stats'),time=Math.floor(m.time),duration=Math.floor(time/60)+':'+String(time%60).padStart(2,'0');
 for(const [label,value] of [['BEST RALLY',m.bestRally],['BANKS',m.bankShots.join(' / ')],['TIME',duration],[m.match==='duo'?'WINNER RANK':'RANK POINTS',m.match==='solo'&&m.winner===1?'--':hockeyRankScore(m)]]){
  const stat=el('div','ah-result-stat');stat.append(el('span','',label),el('strong','',String(value)));stats.append(stat);
 }
 info.append(stats);s.menu.append(info);
 modeButton(s,'ah-blue','PLAY AGAIN','1 gold / same opponent',()=>paidHockeyTransition(s,()=>s.engine.restart()));
 if(m.match==='solo'&&m.winner===0&&m.difficulty!=='ace')modeButton(s,'ah-gold','NEXT LEVEL','1 gold / face a faster opponent',()=>paidHockeyTransition(s,()=>{s.difficulty=HOCKEY_DIFFICULTIES[HOCKEY_DIFFICULTIES.findIndex(d=>d.id===m.difficulty)+1].id;rememberDifficulty(s.hero,s.difficulty);s.engine.start('solo',s.difficulty);}));
 modeButton(s,'','CHANGE MODE','Choose solo or versus',()=>transition(s,()=>s.engine.menu()));
 const actions=el('div','ah-result-actions');for(const b of s.menuButtons)actions.append(b);s.menu.append(actions);
}
function sync(s,force=false){
 const m=s.engine.getState(),phase=m.mode+'|'+m.match+'|'+m.winner+'|'+(s.invite?.id??'')+'|'+s.difficulty+'|'+m.appearance+'|'+m.rules+'|'+!!s.profileEditing;
 s.dialog.dataset.match=m.mode==='lobby'?'lobby':m.match;s.dialog.dataset.phase=m.mode;s.dialog.dataset.rules=m.rules;
 s.tag.textContent=(m.match==='duo'&&m.mode!=='lobby'?'VERSUS':difficultyOf(m.mode==='lobby'?s.difficulty:m.difficulty).name)+(m.rules==='castle'?' / CASTLE / ':' / 7 / ')+arcadeGold(s.hero)+'G'+(m.mode==='lobby'?'':s.noCheckpoint?' · UNSAVED':s.profileSlot?' · '+arcadeDisplayedSaveCode('air-hockey',s.hero,s.profileSlot):'');
 s.scoreEls[0].textContent=String(m.rules==='castle'?m.castleHP[0]:m.scores[0])+(m.rules==='castle'?' HP':'');s.scoreEls[1].textContent=String(m.rules==='castle'?m.castleHP[1]:m.scores[1])+(m.rules==='castle'?' HP':'');
 s.nameEls[1].textContent=m.match==='solo'&&m.mode!=='lobby'?'CPU':'PLAYER 2';
 s.sideHints[0].textContent='P1  •  DRAG TO MOVE';s.sideHints[1].textContent=m.match==='solo'&&m.mode!=='lobby'?'CPU OPPONENT':'P2  •  DRAG TO MOVE';
 const serve=m.mode==='playing'&&m.serve>0;
 s.banner.hidden=!serve;s.banner.textContent=m.goalSide!=null&&m.serve>.85?'GOAL!  '+(m.goalSide===0?'P1':m.match==='solo'?'CPU':'P2'):'SERVE '+Math.max(1,Math.ceil(m.serve*2));
 s.pauseBtn.disabled=m.mode==='lobby'||m.mode==='won';s.pauseBtn.textContent=m.mode==='paused'?'▶ RESUME':'Ⅱ PAUSE';
 if(phase!==s.phase){
   s.phase=phase;if(m.match==='solo'&&m.mode!=='lobby'){s.padRelease.delete(s.padSlots[1]);s.padSlots[1]=null;}s.menu.replaceChildren();s.menuButtons=[];s.profileEditor=null;s.selected=0;s.menu.hidden=m.mode==='playing';s.stage.dataset.phase=m.mode;
   if(m.mode==='lobby'&&s.invite){
     const name=s.invite.name||'Player 2';
     s.menu.append(el('span','ah-card-kicker','AIR HOCKEY / INVITATION'),el('h2','ah-card-title','JOIN THE MATCH?'),el('p','ah-card-sub',name+', '+(s.hero.name||'Player 1')+' invited you to play.'));
     modeButton(s,'ah-blue',name+' — JOIN','Play against each other',()=>answerInvite(s,true));
     modeButton(s,'ah-red',name+' — DECLINE','Player 1 plays against CPU',()=>answerInvite(s,false));
     s.menu.append(el('p','ah-card-tip',s.invite.device?.startsWith('pad:')?'Invited player: A join · B decline':'Invited player: Enter join · N decline'));
   }else if(m.mode==='lobby'){
     const slots=arcadeContinuationSlots('air-hockey',s.hero);
     if(s.profileEditing&&slots.length){
      s.profileEditor=showArcadeProfileEditor({container:s.menu,gameId:'air-hockey',hero:s.hero,current:slots[0],purpose:'continue',allowedSlots:slots,onChoose:slot=>{
        const saved=readArcadeSave('air-hockey',s.hero,slot);if(!arcadeResumable('air-hockey',saved))return false;
        const old=s.profileSlot,full=s.noCheckpoint;s.profileSlot=slot;s.noCheckpoint=false;
        if(!restoreArcadeRecordRun(s,saved,()=>s.engine.importSave(saved))){s.profileSlot=old;s.noCheckpoint=full;return false;}
        s.profileEditing=false;clearInput(s);s.difficulty=saved.state.difficulty;writeHockeyAppearance(s.hero,s.engine.getState().appearance);s.engine.resume();persistHockey(s,true);s.phase='';sync(s,true);return true;
      },onBack:()=>{s.profileEditing=false;s.phase='';sync(s,true);}});
     }else{
     s.profileEditing=false;
     s.menu.append(el('span','ah-card-kicker','FELIX’S ARCADE / TABLE 02'),el('h2','ah-card-title','AIR HOCKEY'),el('p','ah-card-sub',m.rules==='castle'?'Protect your castle: target hit -1 HP, goal -5 HP.':'First to seven goals wins · Best '+readArcadeBest('air-hockey',s.hero)));
     modeButton(s,'ah-red','NEW GAME','1 PLAYER · 1 gold · Challenge '+difficultyOf(s.difficulty).name,()=>paidHockeyTransition(s,()=>{clearSecondPlayer(s);s.engine.start('solo',s.difficulty);}));
     if(slots.length)modeButton(s,'ah-gold','CONTINUE','Select a three-letter local save code',()=>{s.profileEditing=true;s.phase='';sync(s,true);});
     modeButton(s,'ah-blue','2 PLAYERS','1 gold / same screen, each side',()=>{
       if(s.availableInvite&&(!arcadeDeviceDialog(s.world,s.availableInvite.device)||arcadeDeviceDialog(s.world,s.availableInvite.device)===s.dialog)){s.invite=s.availableInvite;s.availableInvite=null;const pad=s.invite.device?.startsWith('pad:')?Number(s.invite.device.slice(4)):null;if(pad!=null)s.padRelease.add(pad);s.phase='';sync(s,true);}
       else paidHockeyTransition(s,()=>{clearSecondPlayer(s);s.engine.start('duo');});
     });
     modeButton(s,'','RULES: '+(m.rules==='castle'?'CASTLE':'CLASSIC'),m.rules==='castle'?'20 HP each; hit towers or score goals':'First to seven goals',()=>{s.engine.setRules(m.rules==='castle'?'classic':'castle');sync(s,true);select(s,s.menuButtons.length-3);});
     modeButton(s,'','CPU: '+difficultyOf(s.difficulty).name,difficultyOf(s.difficulty).desc,()=>{const i=HOCKEY_DIFFICULTIES.findIndex(d=>d.id===s.difficulty);s.difficulty=HOCKEY_DIFFICULTIES[(i+1)%3].id;rememberDifficulty(s.hero,s.difficulty);sync(s,true);select(s,s.menuButtons.length-2);});
     modeButton(s,'','STRIKERS: '+(m.appearance==='skaters'?'SKATERS':'MALLETS'),m.appearance==='skaters'?'Miniature skates and hockey stick':'Traditional red and blue mallets',()=>{const v=s.engine.setAppearance(m.appearance==='skaters'?'mallets':'skaters');writeHockeyAppearance(s.hero,v);sync(s,true);select(s,s.menuButtons.length-1);});
     s.menu.append(el('p','ah-card-tip','Drag your striker • WASD / arrows • two controllers'));
     }
   }else if(m.mode==='paused'){
     s.menu.append(el('span','ah-card-kicker','MATCH PAUSED'),el('h2','ah-card-title','TAKE A BREATHER'));
     modeButton(s,'ah-blue','RESUME','Return to the table',()=>transition(s,()=>s.engine.resume()));
     modeButton(s,'ah-red','RESTART','1 gold / reset both scores',()=>paidHockeyTransition(s,()=>s.engine.restart()));
     modeButton(s,'','CHANGE MODE','Back to opponent selection',()=>transition(s,()=>s.engine.menu()));
   }else if(m.mode==='won'){
     renderHockeyResult(s,m);
   }
   if(!s.menu.hidden&&s.creditDenied){const n=el('p','ah-card-tip','NOT ENOUGH GOLD - 1 GOLD PER MATCH');n.setAttribute('role','alert');s.menu.append(n);}
   if(s.menu.hidden)s.canvas.focus({preventScroll:true});else if(!s.profileEditor)select(s,0);
   s.status.textContent=m.mode==='won'?(m.winner===0?'Player 1':m.match==='solo'?'CPU':'Player 2')+' wins.':m.mode==='lobby'?'Choose one or two players.':m.mode==='paused'?'Match paused.':(m.rules==='castle'?'Protect your castle.':'First to seven goals wins.');
 }
 const p1=s.padSlots[0],p2=s.padSlots[1],tag=(p,side)=>p!=null?'PAD '+(p+1)+(m.mode==='playing'?(m.dashes[side].cooldown>0?' / DASH ...':' / X DASH'):''):side===0?'WASD / TOUCH':'ARROWS / TOUCH';
 s.controlEls[0].textContent=tag(p1,0);s.controlEls[1].textContent=m.match==='solo'&&m.mode!=='lobby'?'AUTO':tag(p2,1);
 if(force)drawFelixAirHockey(s.canvas,s.engine,s.portrait,s.attractTime);
}
function canUsePad(s,pad,previous,mapping){
 let slot=s.padSlots.indexOf(pad.index);
 const m=s.engine.getState(),vec=cabinetPadVector(pad),edge=i=>!!pad.buttons?.[i]?.pressed&&!previous?.[i];
 if(slot<0){
   const used=edge(mapping.confirm??0)||Math.hypot(vec.x,vec.y)>.35;
   if(!used)return -1;
   const partnerAdventure=expeditionPlayers(s.world).some(p=>p!==s.hero&&p.device==='pad:'+pad.index&&!p.spectator&&p.hp>0);
   if(m.match==='duo'&&m.mode!=='lobby'&&s.padSlots[1]==null&&partnerAdventure){slot=1;s.padSlots[1]=pad.index;}
   else if(s.padSlots[0]==null){slot=0;s.padSlots[0]=pad.index;}
   else if(m.match==='duo'&&m.mode!=='lobby'&&s.padSlots[1]==null){slot=1;s.padSlots[1]=pad.index;}
   else return -1;
   // An initial join press is not an accidental Start/exit.
   s.padRelease.add(pad.index);
   if(slot===1){s.secondHero=expeditionPlayers(s.world).find(p=>p!==s.hero&&p.device==='pad:'+pad.index&&p.profileId&&!p.spectator&&p.hp>0&&expeditionRoom(s.world,p)===s.room&&expeditionReality(s.world,p)===s.reality)||null;}
 }
 return slot;
}
function inputSetup(s){
 const d=s.dialog,c=s.canvas,signal=s.abort.signal;
 const nav=e=>{
   if(!open(s)||e.defaultPrevented)return;
   const m=s.engine.getState();
   if(s.invite){
     if(s.invite.device==='keyboard'&&['Enter','KeyY','KeyN','Escape','Backspace'].includes(e.code)){e.preventDefault();e.stopPropagation();if(!e.repeat)answerInvite(s,['Enter','KeyY'].includes(e.code));return;}
     if(['Enter','Space','KeyZ','KeyY','KeyN',...Object.keys(KEYS)].includes(e.code)){e.preventDefault();e.stopPropagation();return;}
   }
   if(s.profileEditor){
     if(e.code==='Escape'||e.code==='Backspace'){e.preventDefault();e.stopPropagation();if(!e.repeat)s.profileEditor.back();return;}
     if(/^Key[A-Z]$/.test(e.code)){e.preventDefault();e.stopPropagation();if(!e.repeat)s.profileEditor.type(e.code.slice(3));return;}
     if(KEYS[e.code]){e.preventDefault();e.stopPropagation();if(!e.repeat)s.profileEditor.navigate(KEYS[e.code][1]||KEYS[e.code][0],{x:KEYS[e.code][0],y:KEYS[e.code][1]});return;}
     if(['Enter','Space'].includes(e.code)){e.preventDefault();e.stopPropagation();if(!e.repeat)s.profileEditor.activate();return;}
   }
   if(e.code==='Escape'||e.code==='Backspace'){e.preventDefault();e.stopPropagation();if(!e.repeat)closeFelixAirHockey('keyboard-exit');return;}
   if(e.code==='KeyP'){e.preventDefault();if(!e.repeat){if(m.mode==='playing')pauseState(s);else if(m.mode==='paused')transition(s,()=>s.engine.resume());}return;}
   if(KEYS[e.code]){e.preventDefault();
     if(m.mode==='playing')s.keys.add(e.code);
     else if(!e.repeat)select(s,s.selected+(KEYS[e.code][1]||KEYS[e.code][0]));
   }else if(['Enter','Space','KeyZ'].includes(e.code)&&m.mode!=='playing'){
     e.preventDefault();e.stopPropagation();if(!e.repeat)(e.target?.matches?.('button')?e.target:s.menuButtons[s.selected])?.click();
   }
 };
 d.addEventListener('keydown',nav,{signal});d.addEventListener('keyup',e=>{s.keys.delete(e.code);},{signal});
 d.addEventListener('cancel',e=>{e.preventDefault();closeFelixAirHockey('cancel');},{signal});
 function pointerMove(e){
  const side=s.pointers.get(e.pointerId);if(side===undefined)return;
  e.preventDefault();e.stopPropagation();
  const q=hockeyPanelToWorld(e.clientX,e.clientY,c.getBoundingClientRect(),s.portrait);s.engine.setTarget(side,q.x,q.y);
 }
 c.addEventListener('pointerdown',e=>{
  if(s.engine.getState().mode!=='playing'||e.button!==0)return;
  const q=hockeyPanelToWorld(e.clientX,e.clientY,c.getBoundingClientRect(),s.portrait),side=q.x<CX?0:1;
  if(side===1&&s.engine.getState().match==='solo'||[...s.pointers.values()].includes(side))return;
  // Same-device independent pointer IDs and captures, including non-primary touch.
  // Adapted from upstream MIT AirHockey pointerMap, adding per-side ownership.
  e.preventDefault();e.stopPropagation();s.pointers.set(e.pointerId,side);
  try{c.setPointerCapture(e.pointerId);}catch{}
  pointerMove(e);
 },{signal});
 c.addEventListener('pointermove',pointerMove,{signal});
 const release=e=>{const side=s.pointers.get(e.pointerId);if(side===undefined)return;s.pointers.delete(e.pointerId);s.engine.releaseTarget(side);try{if(c.hasPointerCapture?.(e.pointerId))c.releasePointerCapture(e.pointerId);}catch{}};
 for(const name of ['pointerup','pointercancel','lostpointercapture'])c.addEventListener(name,release,{signal});
 globalThis.addEventListener?.('blur',()=>pauseState(s),{signal});
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')pauseState(s);},{signal});
 // Also expose an explicit join gesture so Electron's native controller claim
 // can hand the edge to this dialog without requiring a second explorer.
 d.felixAirHockeyJoinGesture=(pad,prev,map={confirm:0})=>s.padSlots.includes(pad.index)||!!pad.buttons?.[map.confirm??0]?.pressed||hypot(...(pad.axes||[]).slice(0,2))>.35;
 d.stepFelixArcadeController=(pad,previous=[],mapping={confirm:0,back:1})=>{
   if(!open(s))return false;
   if(s.question)return s.question.routePad(pad,previous,mapping);
   const edge=i=>!!pad.buttons?.[i]?.pressed&&!previous[i],vec=cabinetPadVector(pad),m=s.engine.getState();
   if(s.invite){
     const invitedIndex=s.invite.device?.startsWith('pad:')?Number(s.invite.device.slice(4)):null;
     if(pad.index===invitedIndex){
       if(s.padRelease.has(pad.index)){if(!pad.buttons.some(b=>b.pressed)&&hypot(vec.x,vec.y)<.24)s.padRelease.delete(pad.index);return true;}
       if(edge(mapping.confirm??0))answerInvite(s,true);
       else if(edge(mapping.back??1))answerInvite(s,false);
     }else if(pad.index===s.padSlots[0]&&edge(mapping.back??1))closeFelixAirHockey('owner-cancelled-invite');
     return true;
   }
   const side=canUsePad(s,pad,previous,mapping);
   if(side<0)return true;
   if(s.padRelease.has(pad.index)){
     if(!pad.buttons.some(b=>b.pressed)&&hypot(vec.x,vec.y)<.24)s.padRelease.delete(pad.index);else return true;
   }
   if(m.mode==='playing'){
     s.padVectors[side]=vec;
     if(edge(2))s.engine.dash(side,hockeyPanelVector(vec.x,vec.y,s.portrait));
     if(edge(9)){pauseState(s);return true;}
     if(edge(mapping.back??1)){closeFelixAirHockey('controller-exit');return true;}
   }else{
     const direction=cabinetMenuDirection(vec),last=s.padDirection.get(pad.index);
     if(direction&&direction!==last){if(s.profileEditor)s.profileEditor.navigate(direction,vec);else select(s,s.selected+direction);}s.padDirection.set(pad.index,direction);
     if(edge(mapping.back??1)){if(s.profileEditor){s.profileEditor.back();return true;}closeFelixAirHockey('controller-exit');return true;}
     if(edge(mapping.confirm??0)||edge(9)){if(s.profileEditor)s.profileEditor.activate();else s.menuButtons[s.selected]?.click();}
   }
   return true;
 };
}
export function openFelixAirHockey({game,playerId,controllerIndex,onClose,seed,match='lobby',secondControllerIndex,secondDevice}={}){
 if(typeof document==='undefined'||!game||game.phase!=='play'||open(active)||blockingArcadeDialog())return false;
 const hero=expeditionPlayers(game).find(p=>p.id===playerId);
 if(!hero||hero.hp<=0||hero.spectator||hero.device?.startsWith('net:'))return false;
 const ownerDevice=hero.device||'keyboard';if(controllerIndex!=null&&ownerDevice!=='pad:'+controllerIndex)return false;
 const d=el('dialog','wb-felix-air-hockey');prepareArcadeWindow(d,game,FELIX_ARCADE_DIALOG,playerId);d.dataset.ownerDevice=ownerDevice;d.dataset.game='air-hockey';d.setAttribute('aria-label','Felix’s Arcade — Air Hockey');
 const shell=el('div','ah-shell'),head=el('header','ah-head'),brand=el('div','ah-brand');brand.append(el('span','','FELIX’S ARCADE'),el('strong','','AIR HOCKEY'));
 const label=el('span','ah-tag','FIRST TO 7');head.append(brand,label);mountArcadeMarquee(head,'air-hockey');
 const frame=el('div','ah-frame'),stage=el('div','ah-stage'),canvas=el('canvas','ah-table');canvas.width=W;canvas.height=H;canvas.tabIndex=0;canvas.setAttribute('aria-label','Air hockey table. With two players, drag from your own end.');
 const banner=el('div','ah-banner');banner.hidden=true;const menu=el('div','ah-menu');const sideHints=[el('span','ah-side-hint ah-side1'),el('span','ah-side-hint ah-side2')];
 stage.append(canvas,...sideHints,banner,menu);frame.append(stage);
 const scorebar=el('div','ah-scorebar'),scoreEls=[],nameEls=[],controlEls=[];
 for(let i=0;i<2;i++){
  const col=el('div','ah-score ah-team'+i),copy=el('div','ah-player');const name=el('strong','',i?'PLAYER 2':'PLAYER 1'),control=el('small','','');copy.append(name,control);const score=el('span','ah-digits','0');nameEls.push(name);controlEls.push(control);scoreEls.push(score);col.append(copy,score);scorebar.append(col);
 }
 const deck=el('footer','ah-deck'),pauseBtn=btn('ah-small-button','Ⅱ PAUSE','Pause or resume match',()=>{if(s.engine.getState().mode==='playing')pauseState(s);else transition(s,()=>s.engine.resume());});
 const modeBtn=btn('ah-small-button','MODE','Change match mode',()=>transition(s,()=>s.engine.menu()));
 const exit=btn('ah-small-button ah-exit','✕ EXIT','Exit air hockey',()=>closeFelixAirHockey('table-exit'));
 deck.append(pauseBtn,modeBtn,exit);
 const status=el('p','ah-sr');status.setAttribute('aria-live','polite');shell.append(head,scorebar,frame,deck,status);d.append(shell);
 const prevFocus=document.activeElement;document.body.append(d);
 const primary=controllerIndex??(ownerDevice.startsWith('pad:')?Number(ownerDevice.slice(4)):null);
 const room=expeditionRoom(game,hero),reality=expeditionReality(game,hero);
 const invite=match==='lobby'?expeditionPlayers(game).filter(p=>p!==hero&&p.hp>0&&!p.spectator&&p.device&&!p.device.startsWith('net:')&&expeditionRoom(game,p)===room&&expeditionReality(game,p)===reality&&hypot((p.x??0)-(hero.x??0),(p.y??0)-(hero.y??0))<180).sort((a,b)=>hypot(a.x-hero.x,a.y-hero.y)-hypot(b.x-hero.x,b.y-hero.y))[0]:null;
 const invitedPad=invite?.device?.startsWith('pad:')?Number(invite.device.slice(4)):null;
 const secondary=secondControllerIndex??(secondDevice?.startsWith('pad:')?Number(secondDevice.slice(4)):null);
 const s={world:game,hero,room:expeditionRoom(game,hero),reality:expeditionReality(game,hero),ownerDevice,secondDevice,invite:null,availableInvite:invite,profileSlot:'legacy',attractTime:0,onClose,dialog:d,canvas,menu,stage,banner,sideHints,scoreEls,nameEls,controlEls,pauseBtn,status,prevFocus,tag:label,difficulty:difficultyOf(savedDifficulty(hero)).id,secondHero:expeditionPlayers(game).find(p=>p!==hero&&p.device&&(p.device===secondDevice||secondary!=null&&p.device==='pad:'+secondary)&&p.profileId)||null,savedTime:-2,savedMode:'',finalState:null,
  engine:createFelixAirHockeyEngine({seed:seed??Math.floor(Math.random()*0x7fffffff),onSound:playHockeyEffect}),keys:new Set(),pointers:new Map(),padSlots:[primary,match==='duo'&&secondary!==primary?secondary:null],padVectors:[{x:0,y:0},{x:0,y:0}],padRelease:new Set([primary,match==='duo'?secondary:null].filter(v=>v!=null)),padDirection:new Map(),menuButtons:[],selected:0,phase:'',portrait:false,layout:'',abort:new AbortController(),closed:false};
 active=s;s.unregister=registerArcadeView({world:game,dialog:d,ownsPlayer:id=>sidePlayer(s,id),ownsDevice:device=>device===s.ownerDevice||device===s.secondDevice||device===s.invite?.device||s.padSlots.includes(Number(device.startsWith('pad:')?device.slice(4):-1))});s.engine.setAppearance(readHockeyAppearance(hero));
 d.addEventListener('close',()=>closeState(s,'native-close'),{once:true});
 try{
  inputSetup(s);
  for(const p of expeditionPlayers(game))if(sidePlayer(s,p.id)){p.consumeInput=true;p.moving=false;p.interactUsed=true;p.charge=0;}
  if(d.dataset.arcadeManaged)d.show();else d.showModal();place(s);if(match==='solo'||match==='duo')chargeHockey(s,()=>s.engine.start(match));persistHockey(s,true);sync(s,true);return true;
 }catch(e){console.error('Air hockey could not start',e);closeState(s,'open-failed');return false;}
}
export function tickFelixAirHockey(game,renderer,dt=0){
 const s=active;if(!s)return false;
 if(!open(s)||!valid(s,game)){closeState(s,'world-changed');return false;}
 place(s);
 if(s.invite&&(!expeditionPlayers(game).includes(s.invite)||s.invite.hp<=0||s.invite.spectator||expeditionRoom(game,s.invite)!==s.room||expeditionReality(game,s.invite)!==s.reality))answerInvite(s,false);
 if((blockingArcadeDialog()&&blockingArcadeDialog()!==s.dialog)||document.visibilityState==='hidden'){pauseState(s);return true;}
 if(s.question)return true;
 const m=s.engine.getState();
 if(m.mode==='playing'){
   for(let i=0;i<2;i++){
     let x=0,y=0;
     for(const k of s.keys){
       const side=m.match==='duo'&&s.secondDevice==='keyboard'&&s.ownerDevice!=='keyboard'?1:(k.startsWith('Arrow')&&m.match==='duo'&&!s.secondDevice?1:0);
       if(side===i){x+=KEYS[k]?.[0]||0;y+=KEYS[k]?.[1]||0;}
     }
     let vec=cabinetVector(x,y),pad=s.padVectors[i];
     const controller=hypot(pad.x,pad.y)>hypot(vec.x,vec.y);if(controller)vec=pad;
     vec=hockeyPanelVector(vec.x,vec.y,s.portrait);s.engine.setVector(i,vec.x,vec.y,controller);
   }
   s.engine.tick(dt);
 }
 s.attractTime=(s.attractTime+Math.max(0,Math.min(.05,Number(dt)||0)))%600;updateHockeySlide(m);persistHockey(s);sync(s);drawFelixAirHockey(s.canvas,s.engine,s.portrait,s.attractTime);return true;
}

export function joinFelixAirHockey(game,p){const s=active;if(!open(s)||s.world!==game)return null;const mode=s.engine.getState().mode;if(mode!=='lobby'&&!s.invite)return 'next';if(s.secondHero)return 'next';s.invite=p;answerInvite(s,true);return 'joined';}
