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
import {expeditionPlayers,expeditionRoom,expeditionReality} from './expedition-player-layers.mjs';
import {stationaryChess} from './chess-suspension.mjs';
import {FELIX_ARCADE_DIALOG,cabinetPadVector,cabinetMenuDirection,cabinetVector} from './felix-arcade-cabinet-input.mjs';

export const AIR_HOCKEY=Object.freeze({width:640,height:360,goal:122,puckRadius:8,malletRadius:21,win:7,substep:1/240,maxPuckSpeed:970,maxMalletSpeed:620});
const C=AIR_HOCKEY,W=C.width,H=C.height,R=C.puckRadius,M=C.malletRadius,CX=W/2,CY=H/2,G0=CY-C.goal/2,G1=CY+C.goal/2;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)); const finite=v=>Number.isFinite(v)?v:0;
const hypot=Math.hypot, unit=(x,y)=>{const d=hypot(x,y)||1;return {x:x/d,y:y/d};};
const sideBounds=i=>i===0?[M+3,CX-M-3]:[CX+M+3,W-M-3];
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
export function createFelixAirHockeyEngine({seed=2026}={}){
  let rng=Number(seed)>>>0; const rand=()=>((rng=(Math.imul(rng,1664525)+1013904223)>>>0)/4294967296);
  let state={mode:'lobby',match:'solo',scores:[0,0],puck:{x:CX,y:CY,vx:0,vy:0},mallets:[paddle(0),paddle(1)],serve:0,serveTo:0,goalSide:null,winner:null,time:0,rally:0,bestRally:0,lastHit:null,impact:null,pausedFrom:'playing',stuck:0};
  let stuckRefX=CX,stuckRefY=CY,stuckFrames=0;
  const targets=[null,null],vectors=[{x:0,y:0},{x:0,y:0}],effects=[];
  const clearControls=()=>{targets[0]=targets[1]=null;vectors[0]=vectors[1]={x:0,y:0};};
  function resetPuck(to=0){
    state.puck={x:CX,y:CY,vx:0,vy:0};state.serve=1.05;state.serveTo=to;
    state.mallets=[paddle(0),paddle(1)];state.lastHit=null;state.rally=0;state.stuck=0;state.goalSide=null;stuckRefX=CX;stuckRefY=CY;stuckFrames=0;
    clearControls();
  }
  function start(match='solo'){state={...state,mode:'playing',match:match==='duo'?'duo':'solo',scores:[0,0],winner:null,time:0,bestRally:0,impact:null,pausedFrom:'playing'};effects.length=0;resetPuck(rand()>.5?1:0);}
  function menu(){state.mode='lobby';clearControls();}
  function pause(){if(state.mode==='playing'){state.pausedFrom='playing';state.mode='paused';clearControls();return true;}return false;}
  function resume(){if(state.mode==='paused'){state.mode=state.pausedFrom;clearControls();return true;}return false;}
  const setTarget=(side,x,y)=>{if(side===0||side===1)targets[side]=safeTarget(side,x,y);};
  const releaseTarget=side=>{if(side===0||side===1)targets[side]=null;};
  const setVector=(side,x,y)=>{if(side===0||side===1)vectors[side]=cabinetVector(x,y);};
  function aiTarget(){
    const p=state.puck,m=state.mallets[1];let x=W*.88,y=CY;
    if(state.serve>0)return {x,y};
    if(p.x>CX+12&&p.vx<420&&p.x<W-32){
      // Get behind the puck; a low or returning strike can be intercepted.
      x=Math.min(W-M-4,p.x+26);
      y=p.y+Math.sin(state.time*2.5)*18;
      if(Math.abs(m.y-p.y)<38&&m.x>p.x+4){x=p.x-25;y=p.y;}
    }else if(p.vx>25){
      const t=clamp((W*.85-p.x)/p.vx,0,1.05),period=2*(H-2*R);
      const raw=((p.y+p.vy*t-R)%period+period)%period;
      y=R+(raw>H-2*R?period-raw:raw);
      y=CY+(y-CY)*.88; x=W*.88;
    }else if(p.x>CX){x=clamp(p.x+23,CX+M+3,W-M-3);y=p.y;}
    else y=CY+Math.sin(state.time*1.7)*28;
    return safeTarget(1,x,y);
  }
  function nextMallet(i,dt){
    const m=state.mallets[i],target=i===1&&state.match==='solo'?aiTarget():targets[i],vec=vectors[i];
    const speed=i===1&&state.match==='solo'?420:C.maxMalletSpeed;
    let nx=m.x,ny=m.y;
    if(target){const dx=target.x-m.x,dy=target.y-m.y,len=hypot(dx,dy),f=len?Math.min(1,speed*dt/len):0;nx+=dx*f;ny+=dy*f;}
    else{nx+=vec.x*speed*dt;ny+=vec.y*speed*dt;}
    const safe=safeTarget(i,nx,ny);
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
      if(side!==null){
        // Only a small tangential transfer, so fast drag does not create infinite acceleration.
        const tx=-normal.y,ty=normal.x,transfer=(mv.x*tx+mv.y*ty)*.13;
        v.x+=tx*transfer;v.y+=ty*transfer;
        if(state.lastHit!==side){state.rally++;state.bestRally=Math.max(state.bestRally,state.rally);}
        state.lastHit=side;
        if(hypot(v.x,v.y)>115){state.impact={x:p.x,y:p.y,side,t:.16};effects.push({x:p.x,y:p.y,t:.18,side});if(effects.length>8)effects.shift();}
      }
      limit({get vx(){return v.x},set vx(x){v.x=x},get vy(){return v.y},set vy(y){v.y=y}},C.maxPuckSpeed);
    }
  }
  function score(who){
    state.scores[who]++;state.goalSide=who;state.bestRally=Math.max(state.bestRally,state.rally);
    if(state.scores[who]>=C.win){state.mode='won';state.winner=who;state.puck.vx=state.puck.vy=0;clearControls();return;}
    resetPuck(1-who);state.goalSide=who;state.serve=1.4;
  }
  function integrate(dt){
    const p=state.puck,old=state.mallets,next=[nextMallet(0,dt),nextMallet(1,dt)];
    state.mallets=next;
    if(state.serve>0){
      state.serve=Math.max(0,state.serve-dt);
      if(state.serve===0){
        const angle=(rand()-.5)*.82;p.vx=(state.serveTo===0?-1:1)*260*Math.cos(angle);p.vy=260*Math.sin(angle);state.goalSide=null;
      }
      return;
    }
    const v={x:p.vx,y:p.vy};let left=dt,elapsed=0;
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
    if(p.y<R){p.y=R;if(v.y<0)v.y*=-.94;}if(p.y>H-R){p.y=H-R;if(v.y>0)v.y*=-.94;}
    // Rails stop the disc outside the real goal mouth; posts cover corner glances.
    const mouth=p.y>G0+R*.65&&p.y<G1-R*.65;
    if(!mouth&&p.x<R){p.x=R;if(v.x<0)v.x*=-.93;}
    if(!mouth&&p.x>W-R){p.x=W-R;if(v.x>0)v.x*=-.93;}
    if(mouth&&p.x<-R){score(1);return;}if(mouth&&p.x>W+R){score(0);return;}
    const drag=Math.exp(-.23*dt);p.vx=v.x*drag;p.vy=v.y*drag;limit(p,C.maxPuckSpeed);
    // Adapted corner/stall recovery from MIT AirHockey@354cf3c (Harish K R Agarwal).
    // In Wildbound coordinates the table is rotated; measure seconds rather than frames.
    const movedDx=p.x-stuckRefX,movedDy=p.y-stuckRefY;
    const nearWall=p.x-R<M||p.x+R>W-M||p.y-R<M||p.y+R>H-M;
    if(nearWall&&movedDx*movedDx+movedDy*movedDy<60*60){
      stuckFrames+=dt;
      if(stuckFrames>1.15){const d=unit(CX-p.x,CY-p.y);p.vx=d.x*235;p.vy=d.y*235;stuckFrames=0;stuckRefX=p.x;stuckRefY=p.y;}
    }else{stuckFrames=0;stuckRefX=p.x;stuckRefY=p.y;}
    if(hypot(p.vx,p.vy)<22){state.stuck+=dt;if(state.stuck>2.25){p.vx=(p.x<CX?1:-1)*105;p.vy=(rand()-.5)*65;state.stuck=0;}}
    else state.stuck=0;
  }
  function tick(seconds){
    if(state.mode!=='playing')return;
    const dt=clamp(finite(seconds),0,.05);if(!dt)return;
    const n=Math.ceil(dt/C.substep),step=dt/n;
    for(let i=0;i<n&&state.mode==='playing';i++){state.time+=step;integrate(step);}
    if(state.impact)state.impact.t=Math.max(0,state.impact.t-dt);
    for(let i=effects.length-1;i>=0;i--){effects[i].t-=dt;if(effects[i].t<=0)effects.splice(i,1);}
  }
  return {start,menu,pause,resume,restart:()=>start(state.match),tick,setTarget,releaseTarget,setVector,clearControls,getState:()=>state,getEffects:()=>effects};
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
 rect(ctx,0,0,W,H,'#dbebe4');
 // Subtle ice geometry with crisp perforated air holes; no expensive effects per animation frame.
 for(let y=0;y<H;y+=8){rect(ctx,0,y,W,1,y%32===0?'#c4ddd8':'#d1e5df');}
 for(let y=6;y<H;y+=12)for(let x=6;x<W;x+=12)rect(ctx,x+(y%24?0:2),y,1,1,'#b9d5d2');
 rect(ctx,0,0,W,2,'#8ebbb8');rect(ctx,0,H-2,W,2,'#9dbdb7');
 rect(ctx,CX-1,0,3,H,'#66b6bd');const hLine=(x,y,r,col,w)=>{ctx.strokeStyle=col;ctx.lineWidth=w;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.stroke();};
 hLine(CX,CY,53,'#6db7bb',3);hLine(CX,CY,43,'#b3d6d4',1);
 polyCircle(ctx,CX,CY,5,'#6cabb1',12);
 for(const side of [0,1]){
   const x=side===0?0:W;const col=side===0?'#d16781':'#3599a8';ctx.strokeStyle=col;ctx.lineWidth=3;ctx.beginPath();ctx.arc(x,CY,75,side===0?-Math.PI/2:Math.PI/2,side===0?Math.PI/2:3*Math.PI/2);ctx.stroke();
   rect(ctx,side===0?0:W-8,G0,8,C.goal,side===0?'#91415c':'#166c7f');rect(ctx,side===0?0:W-4,G0+3,4,C.goal-6,'#152f40');
   for(let y=G0+7;y<G1-4;y+=9)rect(ctx,side===0?0:W-4,y,4,2,col);
   for(const yy of [G0,G1])polyCircle(ctx,x,yy,5,'#304f5a',12);
   // 80s tabletop chevrons and service dots are printed below the air holes.
   const sx=side===0?W*.23:W*.77;
   for(const yy of [CY-95,CY+95]){hLine(sx,yy,12,col,2);polyCircle(ctx,sx,yy,3,col,12);}
 }
 // Lettering is decorative only; readable scores and interaction text are physical HUD.
 ctx.textAlign='center';ctx.font='bold 15px monospace';ctx.fillStyle='#7ba9a8';ctx.fillText('FELIX',CX,CY-16);ctx.font='bold 10px monospace';ctx.fillText('AIR / 1986',CX,CY+25);
 surfaceCache.set(canvas,art);return art;
}
export function drawFelixAirHockey(canvas,engine,portrait=false){
 const s=engine.getState(),ctx=canvas.getContext('2d'),w=portrait?H:W,h=portrait?W:H;
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
 ctx.imageSmoothingEnabled=false;ctx.clearRect(0,0,w,h);ctx.save();
 if(portrait){ctx.translate(0,W);ctx.rotate(-Math.PI/2);}
 ctx.drawImage(surfaceCache.get(canvas)||makeSurface(canvas),0,0);
 const p=s.puck;
 if(s.mode==='playing'&&!s.serve&&hypot(p.vx,p.vy)>340){
  const u=unit(p.vx,p.vy);for(let z=3;z>=1;z--){const n=z*8;polyCircle(ctx,p.x-u.x*n,p.y-u.y*n,Math.max(2,6-z),'#87b5b5',12);}
 }
 if(s.mode!=='lobby'){
   polyCircle(ctx,p.x+2,p.y+3,R+1,'#87aeb0',16);polyCircle(ctx,p.x,p.y,R,'#1e303c',16);polyCircle(ctx,p.x,p.y-1,R-2,'#344c54',16);line(ctx,p.x-3,p.y-3,p.x+2,p.y-3,'#9fc5c2',1);
 }
 for(let i=0;i<2;i++){
  const m=s.mallets[i];polyCircle(ctx,m.x+2,m.y+4,M+1,'#93b5b5');
  polyCircle(ctx,m.x,m.y,M,dark[i]);polyCircle(ctx,m.x,m.y-2,M-2,palette[i]);
  polyCircle(ctx,m.x,m.y-4,M-6,bright[i]);polyCircle(ctx,m.x,m.y-4,M-8,palette[i]);
  polyCircle(ctx,m.x,m.y-5,10,dark[i]);polyCircle(ctx,m.x,m.y-6,8,palette[i]);line(ctx,m.x-4,m.y-10,m.x+4,m.y-10,bright[i],2);
 }
 for(const e of engine.getEffects()){const q=(.18-e.t)*125;ctx.globalAlpha=clamp(e.t/.18,0,1);for(let i=0;i<6;i++){const a=i*Math.PI/3;rect(ctx,e.x+Math.cos(a)*(q+6),e.y+Math.sin(a)*(q+6),3,3,bright[e.side]);}ctx.globalAlpha=1;}
 ctx.restore();
}

// Modal bridge: same host ID as Midnight Hunt; whole tabletop shared by local
// participants, including a second independent pad without an adventure avatar.
let active=null;
const KEYS={KeyW:[0,-1],KeyS:[0,1],KeyA:[-1,0],KeyD:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;};
function btn(cls,text,label,cb){const e=el('button',cls,text);e.type='button';e.setAttribute('aria-label',label??text);e.addEventListener('click',cb);return e;}
const open=state=>!!state&&!state.closed&&!!state.dialog.open;
const sidePlayer=(s,id)=>expeditionPlayers(s.world).some(p=>p.id===id&&!p.spectator&&p.hp>0&&!p.device?.startsWith('net:'));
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
function pauseState(s){if(s.engine.pause()){clearInput(s);sync(s,true);}}
function closeState(s,why){
  if(s.closed)return;s.closed=true;clearInput(s);s.abort.abort();if(active===s)active=null;
  for(const p of expeditionPlayers(s.world))if(!p.spectator&&!p.device?.startsWith('net:')){
    p.consumeInput=true;p.interactUsed=true;p.moving=false;p.charge=0;p.previousInput={};
  }
  if(s.dialog.open)s.dialog.close();s.dialog.remove();
  try{s.onClose?.(why);}finally{if(s.prevFocus?.isConnected&&!document.querySelector('dialog[open]'))s.prevFocus.focus?.({preventScroll:true});}
}
export function closeFelixAirHockey(reason='leave'){if(!active)return false;closeState(active,reason);return true;}
function place(s){
 const v=globalThis.visualViewport,ww=v?.width||innerWidth,hh=v?.height||innerHeight,portrait=hh>ww;
 const margin=ww<450||hh<500?7:13;
 // Allocate only small physical score/control bars; the table takes remaining viewport.
 const chrome=portrait?(hh<620?164:166):(hh<500?103:135);
 const ratio=portrait?H/W:W/H;
 const tableW=Math.max(140,Math.floor(Math.min(ww-2*margin-22,(hh-2*margin-chrome)*ratio,portrait?500:1000)));
 const sig=[portrait,tableW,ww,hh,v?.offsetLeft||0,v?.offsetTop||0].join('|');
 if(s.layout===sig)return;s.layout=sig;
 if(s.portrait!==portrait){clearInput(s);s.portrait=portrait;}
 s.dialog.dataset.portrait=String(portrait);s.dialog.dataset.compact=String(hh<620||ww<360);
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
function transition(s,fn){clearInput(s);fn();sync(s,true);}
function answerInvite(s,yes){
 const invited=s.invite;if(!invited)return;
 s.invite=null;clearInput(s);
 if(yes){
   s.secondDevice=invited.device;
   const pad=invited.device?.startsWith('pad:')?Number(invited.device.slice(4)):null;
   s.padSlots[1]=pad;if(pad!=null)s.padRelease.add(pad);
   s.engine.start('duo');
 }else{s.secondDevice=null;s.padSlots[1]=null;s.engine.start('solo');}
 sync(s,true);
}
function sync(s,force=false){
 const m=s.engine.getState(),phase=m.mode+'|'+m.match+'|'+m.winner+'|'+(s.invite?.id??'');
 s.scoreEls[0].textContent=String(m.scores[0]);s.scoreEls[1].textContent=String(m.scores[1]);
 s.nameEls[1].textContent=m.match==='solo'&&m.mode!=='lobby'?'CPU':'PLAYER 2';
 s.sideHints[0].textContent='P1  •  DRAG TO MOVE';s.sideHints[1].textContent=m.match==='solo'&&m.mode!=='lobby'?'CPU OPPONENT':'P2  •  DRAG TO MOVE';
 const serve=m.mode==='playing'&&m.serve>0;
 s.banner.hidden=!serve;s.banner.textContent=m.goalSide!=null?'GOAL!  '+(m.goalSide===0?'P1':m.match==='solo'?'CPU':'P2'):'READY...';
 s.pauseBtn.disabled=m.mode==='lobby'||m.mode==='won';s.pauseBtn.textContent=m.mode==='paused'?'▶ RESUME':'Ⅱ PAUSE';
 if(phase!==s.phase){
   s.phase=phase;if(m.match==='solo'&&m.mode!=='lobby'){s.padRelease.delete(s.padSlots[1]);s.padSlots[1]=null;}s.menu.replaceChildren();s.menuButtons=[];s.selected=0;s.menu.hidden=m.mode==='playing';s.stage.dataset.phase=m.mode;
   if(m.mode==='lobby'&&s.invite){
     const name=s.invite.name||'Player 2';
     s.menu.append(el('span','ah-card-kicker','AIR HOCKEY / INVITATION'),el('h2','ah-card-title','JOIN THE MATCH?'),el('p','ah-card-sub',name+', '+(s.hero.name||'Player 1')+' invited you to play.'));
     modeButton(s,'ah-blue',name+' — JOIN','Play against each other',()=>answerInvite(s,true));
     modeButton(s,'ah-red',name+' — DECLINE','Player 1 plays against CPU',()=>answerInvite(s,false));
     s.menu.append(el('p','ah-card-tip',s.invite.device?.startsWith('pad:')?'Invited player: A join · B decline':'Invited player: Enter join · N decline'));
   }else if(m.mode==='lobby'){
     s.menu.append(el('span','ah-card-kicker','FELIX’S ARCADE / TABLE 02'),el('h2','ah-card-title','AIR HOCKEY'),el('p','ah-card-sub','First to seven goals wins. Choose your opponent.'));
     modeButton(s,'ah-red','1 PLAYER','Challenge the CPU',()=>transition(s,()=>s.engine.start('solo')));
     modeButton(s,'ah-blue','2 PLAYERS','Same screen • each side',()=>transition(s,()=>s.engine.start('duo')));
     s.menu.append(el('p','ah-card-tip','Drag your mallet • WASD / arrows • two controllers'));
   }else if(m.mode==='paused'){
     s.menu.append(el('span','ah-card-kicker','MATCH PAUSED'),el('h2','ah-card-title','TAKE A BREATHER'));
     modeButton(s,'ah-blue','RESUME','Return to the table',()=>transition(s,()=>s.engine.resume()));
     modeButton(s,'ah-red','RESTART','Reset both scores',()=>transition(s,()=>s.engine.restart()));
     modeButton(s,'','CHANGE MODE','Back to opponent selection',()=>transition(s,()=>s.engine.menu()));
   }else if(m.mode==='won'){
     s.menu.append(el('span','ah-card-kicker','FINAL SCORE '+m.scores.join(' : ')),el('h2','ah-card-title',m.winner===0?'PLAYER 1 WINS':m.match==='solo'?'CPU WINS':'PLAYER 2 WINS'),el('p','ah-card-sub','Best rally: '+m.bestRally+' exchanges'));
     modeButton(s,'ah-blue','PLAY AGAIN','Same opponent',()=>transition(s,()=>s.engine.restart()));
     modeButton(s,'','CHANGE MODE','Choose solo or versus',()=>transition(s,()=>s.engine.menu()));
   }
   if(s.menu.hidden)s.canvas.focus({preventScroll:true});else select(s,0);
   s.status.textContent=m.mode==='won'?(m.winner===0?'Player 1':'Player 2')+' wins.':m.mode==='lobby'?'Choose one or two players.':m.mode==='paused'?'Match paused.':'First to seven goals wins.';
 }
 const p1=s.padSlots[0],p2=s.padSlots[1],tag=(p,side)=>p!=null?'PAD '+(p+1):side===0?'WASD / TOUCH':'ARROWS / TOUCH';
 s.controlEls[0].textContent=tag(p1,0);s.controlEls[1].textContent=m.match==='solo'&&m.mode!=='lobby'?'AUTO':tag(p2,1);
 if(force)drawFelixAirHockey(s.canvas,s.engine,s.portrait);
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
     if(edge(9)){pauseState(s);return true;}
     if(edge(mapping.back??1)){if(side===0)closeFelixAirHockey('controller-exit');else pauseState(s);return true;}
   }else{
     const direction=cabinetMenuDirection(vec),last=s.padDirection.get(pad.index);
     if(direction&&direction!==last)select(s,s.selected+direction);s.padDirection.set(pad.index,direction);
     if(edge(mapping.back??1)){if(m.mode==='paused')transition(s,()=>s.engine.resume());else closeFelixAirHockey('controller-exit');return true;}
     if(edge(mapping.confirm??0)||edge(9))s.menuButtons[s.selected]?.click();
   }
   return true;
 };
}
export function openFelixAirHockey({game,playerId,controllerIndex,onClose,seed,match='lobby',secondControllerIndex,secondDevice}={}){
 if(typeof document==='undefined'||!game||game.phase!=='play'||open(active)||document.querySelector('dialog[open]'))return false;
 const hero=expeditionPlayers(game).find(p=>p.id===playerId);
 if(!hero||hero.hp<=0||hero.spectator||hero.device?.startsWith('net:'))return false;
 const ownerDevice=hero.device||'keyboard';if(controllerIndex!=null&&ownerDevice!=='pad:'+controllerIndex)return false;
 const d=el('dialog','wb-felix-air-hockey');d.id=FELIX_ARCADE_DIALOG;d.dataset.game='air-hockey';d.setAttribute('aria-label','Felix’s Arcade — Air Hockey');
 const shell=el('div','ah-shell'),head=el('header','ah-head'),brand=el('div','ah-brand');brand.append(el('span','','FELIX’S ARCADE'),el('strong','','AIR HOCKEY'));
 const label=el('span','ah-tag','FIRST TO 7');head.append(brand,label);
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
 const s={world:game,hero,room:expeditionRoom(game,hero),reality:expeditionReality(game,hero),ownerDevice,secondDevice,invite,onClose,dialog:d,canvas,menu,stage,banner,sideHints,scoreEls,nameEls,controlEls,pauseBtn,status,prevFocus,
  engine:createFelixAirHockeyEngine({seed:seed??Math.floor(Math.random()*0x7fffffff)}),keys:new Set(),pointers:new Map(),padSlots:[primary,invite?invitedPad:match==='duo'&&secondary!==primary?secondary:null],padVectors:[{x:0,y:0},{x:0,y:0}],padRelease:new Set([primary,invite?invitedPad:match==='duo'?secondary:null].filter(v=>v!=null)),padDirection:new Map(),menuButtons:[],selected:0,phase:'',portrait:false,layout:'',abort:new AbortController(),closed:false};
 active=s;
 d.addEventListener('close',()=>closeState(s,'native-close'),{once:true});
 try{
  inputSetup(s);
  for(const p of expeditionPlayers(game))if(!p.spectator&&!p.device?.startsWith('net:')){p.consumeInput=true;p.moving=false;p.interactUsed=true;p.charge=0;}
  d.showModal();place(s);if(match==='solo'||match==='duo')s.engine.start(match);sync(s,true);return true;
 }catch(e){console.error('Air hockey could not start',e);closeState(s,'open-failed');return false;}
}
export function tickFelixAirHockey(game,renderer,dt=0){
 const s=active;if(!s)return false;
 if(!open(s)||!valid(s,game)){closeState(s,'world-changed');return false;}
 place(s);
 if(s.invite&&(!expeditionPlayers(game).includes(s.invite)||s.invite.hp<=0||s.invite.spectator||expeditionRoom(game,s.invite)!==s.room||expeditionReality(game,s.invite)!==s.reality))answerInvite(s,false);
 if([...document.querySelectorAll('dialog[open]')].at(-1)!==s.dialog||document.visibilityState==='hidden'){pauseState(s);return true;}
 const m=s.engine.getState();
 if(m.mode==='playing'){
   for(let i=0;i<2;i++){
     let x=0,y=0;
     for(const k of s.keys){
       const side=m.match==='duo'&&s.secondDevice==='keyboard'&&s.ownerDevice!=='keyboard'?1:(k.startsWith('Arrow')&&m.match==='duo'&&!s.secondDevice?1:0);
       if(side===i){x+=KEYS[k]?.[0]||0;y+=KEYS[k]?.[1]||0;}
     }
     let vec=cabinetVector(x,y),pad=s.padVectors[i];
     if(hypot(pad.x,pad.y)>hypot(vec.x,vec.y))vec=pad;
     vec=hockeyPanelVector(vec.x,vec.y,s.portrait);s.engine.setVector(i,vec.x,vec.y);
   }
   s.engine.tick(dt);
 }
 sync(s);drawFelixAirHockey(s.canvas,s.engine,s.portrait);return true;
}
