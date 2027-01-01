import {createArcadeFoley} from './felix-arcade-audio.mjs';
import {createArcadeQuestion} from './felix-arcade-question.mjs';
import {cabinetOwnerPane,cabinetPadVector} from './felix-arcade-cabinet-input.mjs';
import {drawPixelChatText,pixelChatTextWidth} from './pixel-chat-font.mjs';
import {controllerButtonNames} from './controls.mjs';
// Physical, deterministic local Skee-Ball. Lane coordinates are native world
// pixels: x is lateral, s is up-lane distance, z is height. The exit prompt
// is a small, player-owned world overlay; the actual round stays in simulation.
import {FELIX_ARCADE_ROOM,FELIX_ARCADE_SKEEBALL,arcadeCabinetAccess,nearestArcadeSkeeBall,FELIX_ARCADE_SKEEBALL_LANES} from './felix-arcade-layout.mjs';
import {expeditionRoom,expeditionPlayers} from './expedition-player-layers.mjs';
import {paidArcadeStart} from './felix-arcade-credit.mjs';
import {arcadeRecordRun,recordArcadeScore,recordArcadeCompletedRun} from './felix-arcade-persistence.mjs';

export const SKEE_BALL=Object.freeze({width:50,radius:2.4,balls:8,ramp:69,depth:128,targetHeight:8,gravity:185,step:1/180});
export const SKEE_BALL_TARGETS=Object.freeze([
 Object.freeze({x:-16,s:116,r:5.6,score:100}),Object.freeze({x:16,s:116,r:5.6,score:100}),
 Object.freeze({x:0,s:110,r:5.2,score:50}),Object.freeze({x:0,s:99,r:6.2,score:40}),
 Object.freeze({x:0,s:88,r:7.3,score:30}),Object.freeze({x:-13,s:89,r:5.3,score:20}),
 Object.freeze({x:13,s:89,r:5.3,score:20}),
]);
const C=SKEE_BALL,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
// A single fixed-step tap stays below the catch; a deliberate short hold
// develops useful launch force quickly. The upper throw scale is unchanged.
export function skeeBallEffectiveCharge(value){const p=clamp(Number(value)||0,0,1);if(p<=.034)return p;if(p<.058)return .034+(p-.034)/.024*.186;if(p<.25)return .22+(p-.058)/.192*.03;return p;}
const tenTarget=Object.freeze({x:0,s:76,r:6,score:10});
export const SKEE_BALL_RACK=Object.freeze({x:-30.5,start:8,spacing:7.6,entry:72,loadTravel:.62,loadStagger:.085,transfer:.25});
const rack=SKEE_BALL_RACK,loadingDuration=rack.loadTravel+(C.balls-1)*rack.loadStagger;
// Single native visual inventory. Loading creates exactly eight distinct
// travelling reserves; a committed roll removes one and slides the rest down.
export function skeeBallRackView(st){
 if(!st||st.left<=0)return [];
 const result=[];
 for(let i=0;i<st.left;i++){
  let s=rack.start+i*rack.spacing,spin=0;
  if(st.mode==='loading'){
   const age=st.loadAge-i*rack.loadStagger;if(age<0)continue;
   const u=clamp(age/rack.loadTravel,0,1),t=1-(1-u)**2,from=rack.entry;
   s=from+(s-from)*t;if(result.length)s=Math.max(s,result.at(-1).s+rack.spacing);
   if(s>from+.001)continue;spin=(from-s)/C.radius;
  }else if(st.mode==='launch'){
   const t=ease(st.ball.age/rack.transfer);s+=rack.spacing*(1-t);spin=rack.spacing*t/C.radius;
  }
  result.push({x:rack.x,s,z:0,spin});
 }
 return result;
}
export function skeeBallLaunchView(st){
 if(st?.mode!=='launch')return null;
 const t=ease(st.ball.age/rack.transfer);
 return {x:rack.x*(1-t),s:rack.start+(5-rack.start)*t+Math.sin(t*Math.PI)*2,z:0,spin:Math.abs(rack.x)*t/C.radius};
}
// Rounded lips follow the visible pocket outline in lane coordinates. The
// ball may ride the outer bevel (the tight scoring cups are not hard pegs),
// but its center stays outside the opening unless it lands cleanly from flight.
const deckEdge=C.width/2-C.radius,rims=SKEE_BALL_TARGETS.map(t=>({t,
 rx:(t.r+.8)/(1-t.s*.001),rs:(t.r*.61+.8)/.88}));
const rimDistance=(r,x,s)=>Math.hypot((x-r.t.x)/r.rx,(s-r.t.s)/r.rs);
const rimInside=(x,s)=>rims.find(r=>rimDistance(r,x,s)<1-1e-7);
const rimPoint=(r,angle)=>({x:r.t.x+Math.cos(angle)*(r.rx+.015),s:r.t.s+Math.sin(angle)*(r.rs+.015),r});
const rimFree=p=>Math.abs(p.x)<=deckEdge&&p.s<=C.depth-3&&!rimInside(p.x,p.s);
// Touching rings can share a clearance boundary. Find the nearest exterior
// arc rather than applying conflicting pushes through the adjacent pocket.
function deckContact(b,x,s){
 const hit=rimInside(x,s);if(!hit){b.x=x;b.s=s;return null;}
 const angle=Math.atan2((s-hit.t.s)/hit.rs,(x-hit.t.x)/hit.rx),direct=rimPoint(hit,angle);
 let p=rimFree(direct)?direct:null;
 if(!p){
  let best=Infinity;
  for(const r of rims){if(rimDistance(r,x,s)>2.5)continue;
   for(let i=0;i<72;i++){const q=rimPoint(r,i*Math.PI/36);if(!rimFree(q))continue;
    const d=(q.x-x)**2+(q.s-s)**2;if(d<best){p=q;best=d;}
   }
  }
 }
 if(!p)return hit; // a valid previous deck position remains intact
 b.x=p.x;b.s=p.s;
 const nx0=(p.x-p.r.t.x)/(p.r.rx*p.r.rx),ns0=(p.s-p.r.t.s)/(p.r.rs*p.r.rs),n=Math.hypot(nx0,ns0),nx=nx0/n,ns=ns0/n;
 const incoming=b.vx*nx+b.vs*ns;
 if(incoming<0){b.vx-=nx*incoming*1.12;b.vs-=ns*incoming*1.12;}
 // An exact head-on contact would otherwise balance on the top of a ring.
 // Give a tiny deterministic sideways roll, then gravity carries it around.
 if(ns>.3&&Math.abs(b.vx)<4)b.vx=(Math.sign(b.vx)||Math.sign(b.x-p.r.t.x)||Math.sign(b.x)||1)*6;
 b.rimContact={target:p.r.t,x:p.r.t.x+nx*p.r.rx,s:p.r.t.s+ns*p.r.rs,fade:1};
 return p.r;
}
// The adjoining bevels can form a shallow notch. If a ball stalls there,
// resolve it along the nearest unobstructed edge instead of letting it jam
// for the rest of the round. The static clearance field has exits across the
// full width of the deck; it never aims for the scoring cup.
const guideStep=.5,guideCols=91,guideRows=101,guideBottom=75;
const guidePoint=i=>({x:(i%guideCols-45)*guideStep,s:guideBottom+Math.floor(i/guideCols)*guideStep});
const guideNeighbors=i=>{const x=i%guideCols,y=Math.floor(i/guideCols),out=[];for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if((dx||dy)&&x+dx>=0&&x+dx<guideCols&&y+dy>=0&&y+dy<guideRows)out.push(i+dx+dy*guideCols);return out;};
const clearDeckSegment=(x,s,X,S)=>{for(let j=1;j<=4;j++)if(rimInside(x+(X-x)*j/4,s+(S-s)*j/4))return false;return true;};
let guideField;
function deckGuideField(){
 if(guideField)return guideField;
 const size=guideCols*guideRows,dist=new Int16Array(size).fill(-1),free=new Uint8Array(size),queue=[];
 for(let i=0;i<size;i++){const p=guidePoint(i);free[i]=!rimInside(p.x,p.s);if(i<guideCols&&free[i]){dist[i]=0;queue.push(i);}}
 for(let k=0;k<queue.length;k++){const i=queue[k],p=guidePoint(i);for(const j of guideNeighbors(i)){if(!free[j]||dist[j]>=0)continue;const q=guidePoint(j);if(clearDeckSegment(p.x,p.s,q.x,q.s)){dist[j]=dist[i]+1;queue.push(j);}}}
 return guideField=dist;
}
function startDeckGuide(b){
 const field=deckGuideField(),cx=Math.round(b.x/guideStep)+45,cy=Math.round((b.s-guideBottom)/guideStep);let best=-1,bestCost=Infinity;
 for(let y=Math.max(0,cy-3);y<=Math.min(guideRows-1,cy+3);y++)for(let x=Math.max(0,cx-3);x<=Math.min(guideCols-1,cx+3);x++){
  const i=y*guideCols+x,p=guidePoint(i),d=Math.hypot(b.x-p.x,b.s-p.s);if(field[i]<0||d>1.6||!clearDeckSegment(b.x,b.s,p.x,p.s))continue;
  const cost=d*3+field[i]*.025;if(cost<bestCost){bestCost=cost;best=i;}
 }
 if(best>=0)b.deckGuide=best;
}
function deckGuideMotion(b,dt){
 if(!Number.isInteger(b.deckGuide))return false;
 const field=deckGuideField();let p=guidePoint(b.deckGuide),dx=p.x-b.x,ds=p.s-b.s,d=Math.hypot(dx,ds);
 if(d<.07){const next=guideNeighbors(b.deckGuide).filter(i=>field[i]>=0&&field[i]<field[b.deckGuide]&&clearDeckSegment(b.x,b.s,guidePoint(i).x,guidePoint(i).s)).sort((a,z)=>field[a]-field[z])[0];
  if(next===undefined){delete b.deckGuide;return false;}b.deckGuide=next;p=guidePoint(next);dx=p.x-b.x;ds=p.s-b.s;d=Math.hypot(dx,ds);
 }
 const step=Math.min(d,dt*22);if(d>0){b.vx=dx/d*step/dt;b.vs=ds/d*step/dt;b.x+=b.vx*dt;b.s+=b.vs*dt;}
 if(b.s<=76)delete b.deckGuide;return true;
}
const freshBall=()=>({x:0,s:5,z:0,vx:0,vs:0,vz:0,spin:0,phase:'ready',age:0,bounces:0});
export function createSkeeBallRound({onSound,onScore,onComplete}={}){
 const state={mode:'loading',score:0,left:C.balls,aim:0,charge:0,charging:false,ball:null,flash:0,award:null,results:[],time:0,loadAge:0};
 let accumulator=0,soundAt=-Infinity;
 const emit=id=>{if(id==='hit'&&state.time-soundAt<.09)return;soundAt=state.time;try{onSound?.(id)}catch{}};
 function aimBy(x,dt){if(state.mode==='ready')state.aim=clamp(state.aim+clamp(Number(x)||0,-1,1)*dt*.58,-.42,.42);}
 function charge(dt){if(state.mode!=='ready')return;state.charging=true;state.charge=clamp(state.charge+Math.max(0,dt)*.83,0,1);}
 function roll(power=state.charge){
  if(state.mode!=='ready'||state.left<=0)return false;
  const speed=38+skeeBallEffectiveCharge(power)*120;
  state.ball={...freshBall(),vx:Math.sin(state.aim)*speed,vs:Math.cos(state.aim)*speed,phase:'feed'};
  state.mode='launch';state.left--;state.charging=false;state.charge=0;state.award=null;emit('launch');return true;
 }
 function award(score,target=null){
  if(state.mode==='return'||state.mode==='finished')return;
  score=Math.max(0,Math.floor(score));state.score+=score;state.results.push(score);
  state.award={score,target};state.flash=1;state.mode='return';state.ball.phase='return';state.ball.age=0;
  emit(score===100?'jackpot':score>0?'score':'drain');onScore?.(state.score,score);
 }
 function sink(target){const b=state.ball;b.phase='sink';b.sinkTarget=target;b.sinkProgress=0;b.age=0;b.vx=0;b.vs=0;b.vz=0;b.z=C.targetHeight;}
 function landAtCatch(){const b=state.ball;b.s=tenTarget.s;b.z=C.targetHeight;b.vs=0;b.phase='gutter';b.vx=0;b.age=0;if(Math.abs(b.x)<=tenTarget.r-C.radius)sink(tenTarget);}
 function bounce(){
  const b=state.ball,edge=C.width/2-C.radius;
  if(Math.abs(b.x)>edge){b.x=Math.sign(b.x)*edge;b.vx*=-.62;emit('hit');}
 }
 function substep(dt){
  const b=state.ball;state.time+=dt;
  state.flash=Math.max(0,state.flash-dt*.85);
  if(state.mode==='loading'){
   state.loadAge=Math.min(loadingDuration,state.loadAge+dt);
   if(state.loadAge>=loadingDuration){state.mode='ready';emit('rack');}
   return;
  }
  if(state.mode==='ready'||state.mode==='finished')return;
  b.age+=dt;
  if(b.rimContact){b.rimContact.fade-=dt*5;if(b.rimContact.fade<=0)b.rimContact=null;}
  if(state.mode==='launch'){
   if(b.age>=rack.transfer){state.mode='rolling';b.phase='rolling';b.age=0;emit('roll');}
   return;
  }
  if(state.mode==='return'){
   if(b.age>=1.15){
    if(state.left===0){state.mode='finished';state.ball.phase='finished';emit('finish');onComplete?.(state.score);}
    else{state.mode='ready';state.ball=null;emit('return');}
   }return;
  }
  if(b.phase==='sink'){
   b.sinkProgress=clamp(b.age/.23,0,1);b.z=C.targetHeight-7*b.sinkProgress;
   if(b.sinkProgress>=1)award(b.sinkTarget.score,b.sinkTarget);return;
  }
  if(b.phase==='gutter'){
   const step=Math.min(Math.abs(b.x),dt*(26+Math.abs(b.x)*.6));b.x-=Math.sign(b.x)*step;b.spin+=step/C.radius;
   if(Math.abs(b.x)<=tenTarget.r-C.radius)sink(tenTarget);return;
  }
  if(b.age>12&&b.phase!=='deck'){b.phase='deck';b.vs=-24;b.vz=0;b.age=0;}
  const oldS=b.s;
  b.spin+=Math.hypot(b.vx,b.vs)*dt/Math.max(1,C.radius);
  if(b.phase==='rolling'){
   b.x+=b.vx*dt;b.s+=b.vs*dt;bounce();
   // Rolling resistance, gradual climb of the wooden ramp, and a
   // tangent-derived launch. Slow shots drain without reaching targets.
   const drag=Math.exp(-.31*dt);b.vx*=drag;b.vs*=drag;
   b.z=clamp((b.s-54)/15,0,1)*C.targetHeight;
   if(oldS<C.ramp&&b.s>=C.ramp){
    b.phase='flight';emit('ramp');b.vz=b.vs*.43;b.z=C.targetHeight;
   }else if(b.vs<9||b.s<0){b.phase='deck';b.vs=-8;b.vx*=.4;b.catch10=false;}
  }else if(b.phase==='flight'){
   const prevZ=b.z;b.x+=b.vx*dt;b.s+=b.vs*dt;b.z+=b.vz*dt;b.vz-=C.gravity*dt;
   bounce();
   // A bank off the rear rail is legal, but cannot leave the machine.
   if(b.s>C.depth-3){b.s=C.depth-3;b.vs*=-.53;emit('hit');}
   if(b.vz<0&&prevZ>=C.targetHeight&&b.z<=C.targetHeight){
    b.z=C.targetHeight;
    // Score only a clean center landing where the ball has usable clearance.
    // A rim hit visibly bounces off the raised lip before rolling down.
    const target=SKEE_BALL_TARGETS.find(t=>Math.hypot(b.x-t.x,b.s-t.s)<=t.r-C.radius*.72);
    if(target){sink(target);return;}
    const rim=rimInside(b.x,b.s);
    b.catch10=b.s>=tenTarget.s&&b.s<=125;b.phase=rim?'rim':'deck';b.vs=-Math.max(14,Math.abs(b.vs)*.4);b.vx*=.45;b.vz=rim?18:0;
    if(rim)deckContact(b,b.x,b.s);emit('hit');
   }
  }else if(b.phase==='rim'){
   const nextX=b.x+b.vx*dt;if(Math.abs(nextX)>deckEdge){b.vx*=-.62;emit('hit');}
   if(deckContact(b,clamp(nextX,-deckEdge,deckEdge),b.s+b.vs*dt))emit('hit');
   b.z+=b.vz*dt;b.vz-=C.gravity*dt;bounce();
   if(b.z<=C.targetHeight&&b.vz<0){b.z=C.targetHeight;b.vz=0;b.phase='deck';if(b.catch10&&b.s<=tenTarget.s)landAtCatch();}
  }else if(b.phase==='deck'){
   // The landing deck slopes down toward a full-width lower channel. The
   // ball must visibly roll to the bottom and then toward the 10-point hole.
   if(!deckGuideMotion(b,dt)){
    const nextX=b.x+b.vx*dt,nextS=b.s+b.vs*dt;
    b.vx*=Math.exp(-1.6*dt);b.vs=(b.vs-38*dt)*Math.exp(-.7*dt);
    if(Math.abs(nextX)>deckEdge){b.vx*=-.62;emit('hit');}
    if(deckContact(b,clamp(nextX,-deckEdge,deckEdge),nextS))emit('hit');
    b.deckJam=b.rimContact&&oldS-b.s<.013?(b.deckJam||0)+dt:Math.max(0,(b.deckJam||0)-dt*2);
    if(b.deckJam>.24){startDeckGuide(b);b.deckJam=0;}
   }
   b.z=clamp((b.s-54)/15,0,1)*C.targetHeight;
   if(b.catch10&&b.s<=tenTarget.s){landAtCatch();return;}
   if(b.s<=5){b.s=5;award(0);}
  }
 }
 function step(dt){accumulator=Math.min(.15,accumulator+Math.max(0,Number(dt)||0));while(accumulator>=C.step){substep(C.step);accumulator-=C.step;}}
 return {state,aimBy,charge,roll,step};
}

const rounds=new WeakMap();
const laneMap=g=>{let m=rounds.get(g);if(!m){m=new Map();rounds.set(g,m);}return m;};
export const arcadeSkeeBallSession=(g,laneId=FELIX_ARCADE_SKEEBALL.id)=>{const m=rounds.get(g),s=m?.get(laneId);if(s&&!valid(g,s)){closeQuestion(s);sound(g,'stop',s.owner);m.delete(laneId);return null;}return s||null;};
export const arcadeSkeeBallView=(g,laneId=FELIX_ARCADE_SKEEBALL.id)=>arcadeSkeeBallSession(g,laneId)?.round.state||null;
const ownerSession=(g,p)=>p?FELIX_ARCADE_SKEEBALL_LANES.map(t=>arcadeSkeeBallSession(g,t.id)).find(s=>s?.owner===p)||null:null;
export const arcadeSkeeBallOwnsPlayer=(g,p)=>!!ownerSession(g,p);
// Use the existing native reaching pose only for the first beat of the
// physical roll. A presentation proxy never mutates equipment or combat.
export function arcadeSkeeBallActor(g,p){
 const s=ownerSession(g,p),b=s?.round.state.ball;
 if(s?.owner!==p||!b||!['feed','rolling'].includes(b.phase)||b.age>.35)return p;
 const progress=b.phase==='feed'?b.age/rack.transfer*.48:.48+b.age/.35*.52;
 return {...p,animationAction:'interact',interactAnimation:Math.max(.01,.35*(1-progress)),animationProgress:progress};
}
const laneEffects=new WeakMap();
function sound(g,id,p){if(!p)return;let fx=laneEffects.get(p);if(id==='stop'){fx?.('stop');laneEffects.delete(p);return;}if(!fx){fx=createArcadeFoley('skee-ball');laneEffects.set(p,fx);}fx(id);}
function valid(g,session){const p=session?.owner;return !!p&&expeditionPlayers(g).includes(p)&&p.hp>0&&!p.spectator&&!p.lobbyDisconnected&&!p.room&&!p.ui&&expeditionRoom(g,p)===FELIX_ARCADE_ROOM&&p.device===session.device&&Math.hypot(p.x-session.lane.x,p.y-(session.lane.y+session.lane.hy+12))<25;}
function leave(g,p,session){closeQuestion(session);sound(g,'stop',p);laneMap(g).delete(session.lane.id);p.consumeInput=true;p.interactUsed=true;p.charge=0;p.moving=false;p.walking=false;p.moveSpeed=0;}
export function startArcadeSkeeBall(g,p){
 const lane=nearestArcadeSkeeBall(p);if(!lane||expeditionRoom(g,p)!==FELIX_ARCADE_ROOM)return false;
 const old=arcadeSkeeBallSession(g,lane.id);
 if(old&&valid(g,old)&&old.owner!==p){g.message?.('Skee-Ball is occupied.');return true;}
 if(old&&old.owner===p&&old.round.state.mode!=='finished')return true;
 const next={owner:p,device:p.device,lane,releaseGate:true,run:{},round:null};
 const spot=arcadeCabinetAccess(lane);
 const accepted=paidArcadeStart(g,p,()=>{
  const runId=arcadeRecordRun(next.run,'playing');
  next.round=createSkeeBallRound({
   onSound:id=>sound(g,id,p),
   onScore:(score)=>recordArcadeScore('skee-ball',p,score),
   onComplete:score=>recordArcadeCompletedRun('skee-ball',p,score,runId),
  });laneMap(g).set(lane.id,next);return true;
 },{onDenied:msg=>g.message?.(msg)});
 if(accepted){p.x=spot.x;p.y=spot.y;p.faceX=0;p.faceY=-1;p.moving=false;p.walking=false;p.moveSpeed=0;p.charge=0;p.consumeInput=true;p.interactUsed=true;}
 return true;
}
export const SKEE_BALL_EXIT_TITLE='Are you sure you want to leave Skee-Ball?';
const questionHosts=new Map();
function closeQuestion(session){
 const entry=questionHosts.get(session);if(entry){entry.question.close();entry.host.remove();questionHosts.delete(session);}
}
function resetQuestion(session){session.exitQuestion=false;session.exitYes=false;session.exitDir=0;session.exitNeutral=false;session.releaseGate=true;closeQuestion(session);}
function chooseQuestion(g,session,yes){
 if(!session.exitQuestion||ownerSession(g,session.owner)!==session)return false;
 if(yes)leave(g,session.owner,session);else resetQuestion(session);
 return true;
}
// Called beside world rendering, rather than creating a global dialog which
// would consume co-op inputs. Both lanes may show their own popup at once.
export function syncArcadeSkeeBallQuestions(g,renderer){
 if(typeof document==='undefined')return;
 const sessions=g?.phase==='play'&&!document.querySelector('dialog[open]')?FELIX_ARCADE_SKEEBALL_LANES.map(t=>arcadeSkeeBallSession(g,t.id)).filter(s=>s?.exitQuestion):[];
 for(const session of [...questionHosts.keys()])if(!sessions.includes(session))closeQuestion(session);
 if(!sessions.length)return;
 const view=globalThis.visualViewport,viewport={left:view?.offsetLeft||0,top:view?.offsetTop||0,width:view?.width||globalThis.innerWidth||640,height:view?.height||globalThis.innerHeight||480};
 for(const [i,session] of sessions.entries()){
  let entry=questionHosts.get(session);
  if(!entry){
   const host=document.createElement('div');host.className='skee-ball-exit-host';host.dataset.skeeBallOwner=String(session.owner.id);host.dataset.lane=session.lane.id;
   Object.assign(host.style,{position:'fixed',zIndex:'85',pointerEvents:'none',boxSizing:'border-box'});
   document.body.append(host);
   const question=createArcadeQuestion(host,{device:session.device,title:SKEE_BALL_EXIT_TITLE,autoFocus:false,yes:()=>chooseQuestion(g,session,true),no:()=>chooseQuestion(g,session,false)});
   const box=host.querySelector('.cab-exit-question');box.setAttribute('aria-modal','false');box.style.background='transparent';box.style.padding='0';box.style.pointerEvents='none';host.querySelector('.cab-question-frame').style.pointerEvents='auto';
   if(g.players?.length>1){
    const owner=String(session.owner.name||'Player').slice(0,24),canvas=document.createElement('canvas');canvas.width=pixelChatTextWidth(owner)+2;canvas.height=7;drawPixelChatText(canvas.getContext('2d'),owner,1,0,session.owner.color||'#86d6c5');
    const label=document.createElement('img');label.alt=owner;label.className='skee-ball-question-owner';label.src=canvas.toDataURL('image/png');Object.assign(label.style,{display:'block',width:canvas.width*2+'px',height:'auto',maxWidth:'100%',margin:'-4px auto 8px',imageRendering:'pixelated'});host.querySelector('.cab-question-card').prepend(label);
   }
   if(session.device==='keyboard')host.addEventListener('focusin',e=>{const button=e.target.closest?.('button');if(button)session.exitYes=button.getAttribute('aria-label')==='Yes';});
   else for(const button of host.querySelectorAll('button'))button.tabIndex=-1;
   entry={host,question,selected:null,placement:''};questionHosts.set(session,entry);
  }
  const pane=cabinetOwnerPane(renderer,session.owner.id,viewport),stacked=!pane.split&&sessions.length>1&&pane.w<660;
  const count=!pane.split?sessions.length:1,columns=stacked?1:count,rows=stacked?count:1;
  const cellW=pane.w/columns,cellH=pane.h/rows,width=Math.min(332,cellW-16),height=Math.min(215,cellH-12);
  const x=pane.x+cellW*(pane.split ? .5 : stacked ? .5 : i+.5)-width/2;
  const y=pane.y+cellH*(stacked?i+.5:.5)-height/2;
  const placement=[x,y,width,height].map(Math.round).join(',');
  if(entry.placement!==placement){entry.placement=placement;Object.assign(entry.host.style,{left:Math.round(x)+'px',top:Math.round(y)+'px',width:Math.round(width)+'px',height:Math.round(height)+'px'});}
  const selected=session.exitYes?1:0;
  if(entry.selected!==selected){entry.selected=selected;entry.question.select(selected,false);}
 }
}
export function arcadeSkeeBallPrompt(g,p){
 const session=ownerSession(g,p);
 if(!session)return '';
 const st=session.round.state,pad=p.device?.startsWith('pad:'),touch=!pad&&globalThis.document?.body?.classList.contains('touch-input-playing');
 const names=pad?controllerButtonNames(p.controllerFamily||'xbox'):null;
 const exit=pad?names[1].toUpperCase()+' EXIT':touch?'DASH EXIT':'ESC/I EXIT',roll=pad?[names[0],names[2],names[3]].join('/').toUpperCase():touch?'INTERACT/ATTACK/JUMP':'E/F/J';
 // The owner-scoped popup replaces the ordinary world flavor text entirely.
 if(session.exitQuestion)return '';
 if(st.mode==='finished')return roll+' NEW GAME / '+exit;
 if(st.mode==='loading')return 'LOADING 8 BALLS / '+exit;
 if(st.mode==='ready')return 'HOLD TO ROLL ('+roll+') / '+exit;
 return 'ROLLING / '+exit;
}
// Route the physical table directly so D-pad selection is not interpreted as
// the world map/board/loot shortcut (and A/B do not depend on combat remaps).
export function arcadeSkeeBallPadInput(pad){
 const pressed=i=>!!pad.buttons?.[i]?.pressed,{x,y}=cabinetPadVector(pad);
 return {x,y,next:pressed(15),prev:pressed(14),up:pressed(12),down:pressed(13),
  use:pressed(0),close:pressed(1),store:pressed(2),offhand:pressed(3)};
}
function rollHeld(p,i){return p.device?.startsWith('pad:')&&typeof i.use==='boolean'?!!(i.use||i.store||i.dropOne||i.offhand||i.sockets):!!(i.interact||i.attack||i.jump);}
function confirmHeld(p,i){return !!(i.use||rollHeld(p,i));}
function exitHeld(p,i){return !!(i.close||(!p.device?.startsWith('pad:')&&(i.inventory||i.dodge)));}
function questionDirection(input){
 const digital=Number(!!input.next||!!input.down)-Number(!!input.prev||!!input.up);
 return digital|| (Math.abs(input.x||0)>.4?Math.sign(input.x):Math.abs(input.y||0)>.4?Math.sign(input.y):0);
}
export function tickArcadeSkeeBall(g,p,input,old,dt){
 const session=ownerSession(g,p);
 if(!session)return false;
 const held=rollHeld(p,input),wasHeld=rollHeld(p,old);
 p.moving=false;p.walking=false;p.charge=0;p.attack=0;p.moveSpeed=0;p.faceX=0;p.faceY=-1;p.consumeInput=true;p.blocking=false;p.bowAiming=false;
 const round=session.round,st=round.state;
 if(exitHeld(p,input)&&!exitHeld(p,old)){
  if(session.exitQuestion)resetQuestion(session);
  else if(st.mode==='finished')leave(g,p,session);
  else{session.exitQuestion=true;session.exitYes=false;session.exitDir=0;session.exitNeutral=false;}
  return true;
 }
 if(session.exitQuestion){
  const dir=questionDirection(input),confirm=confirmHeld(p,input),oldConfirm=confirmHeld(p,old);
  if(dir&&dir!==session.exitDir)session.exitYes=dir>0;session.exitDir=dir;
  // Require release of the entry/throw button only, not a centered stick.
  // Holding a direction while releasing B must still be able to select Yes.
  if(!session.exitNeutral){if(!confirm&&!exitHeld(p,input))session.exitNeutral=true;return true;}
  if(confirm&&!oldConfirm)chooseQuestion(g,session,session.exitYes);
  return true;
 }
 if(session.releaseGate){if(!held&&!confirmHeld(p,input))session.releaseGate=false;}
 else if(st.mode==='finished'){
  if(held&&!wasHeld)startArcadeSkeeBall(g,p);
 }else if(st.mode==='ready'){
  round.aimBy(input.x,dt);
  if(held)round.charge(dt);
  else if(st.charging&&wasHeld)round.roll();
 }
 round.step(dt);return true;
}
