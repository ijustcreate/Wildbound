import {jumpMotion,releaseJump,startJump,tickJump} from './jumping.mjs';
import {tickWingFlight} from './wing-flight.mjs';
import {canTurnFromMovement} from './ranged-aim.mjs';
import {
 REDWOOD_GUIDE,REDWOOD_HEIGHTS,REDWOOD_HOLLOWS,REDWOOD_SITE,
 inRedwood,redwoodDeckAt,redwoodGroundBlocked,redwoodHomeBlocked,redwoodLandingRailBlocked,
} from './redwood-layout.mjs';

const guides=new WeakMap();
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const mix=(a,b,t)=>a+(b-a)*t;
const eligible=(t,p)=>t?.design.wildLands&&
 !(t.expeditionRoomActors&&p.wildLandsRoom!==undefined?p.wildLandsRoom:t.design.activeRoom)&&
 !p.trainRide&&!p.pirateRide&&!p.vehicleId&&!p.room;
const atTier=(tier,p)=>tier===0||redwoodDeckAt(tier,p.x,p.y,5);
const safeFooting=(tier,p)=>atTier(tier,p)&&!redwoodHomeBlocked(tier,p.x,p.y,4)&&!redwoodLandingRailBlocked(tier,p.x,p.y,4);
function nearbyFooting(tier,p){for(let r=6;r<=90;r+=6)for(let i=0;i<16;i++){const a=i*Math.PI/8,q={x:p.x+Math.cos(a)*r,y:p.y+Math.sin(a)*r};if(safeFooting(tier,q))return q;}return null;}


export function redwoodTier(t,p){
 return eligible(t,p)&&REDWOOD_HEIGHTS[p.redwoodTier]>0?p.redwoodTier:0;
}

export function redwoodCanopyActive(t,p){
 return eligible(t,p)&&!!(p.redwoodFall||redwoodTier(t,p)&&inRedwood(REDWOOD_SITE,p.x,p.y,4));
}

export function redwoodViewerLift(t,p){
 const tier=redwoodTier(t,p);
 return eligible(t,p)&&p.redwoodFall?Math.max(0,p.jumpHeight||0):REDWOOD_HEIGHTS[tier]||0;
}

function place(p,x,y,tier){
 const lift=REDWOOD_HEIGHTS[tier];
 Object.assign(p,{x,y,redwoodTier:tier,trainGround:lift,trainVisualLift:lift,
  groundHeight:0,jumpHeight:0,jumpVelocity:0,jumpHeld:false,jumpCut:false,wingHover:false,
  swimming:false,diveDepth:0,trainDeck:false,underBridge:false});
 delete p.redwoodFall;
}

export function restoreRedwoodFooting(t,p){
 if(!eligible(t,p)||!inRedwood(REDWOOD_SITE,p.x,p.y,4)){delete p.redwoodTier;delete p.redwoodFall;return false;}
 if(p.redwoodFall){const safe=redwoodCheckpointPlayer(t,p);Object.assign(p,safe);delete p.redwoodFall;}
 const tier=redwoodTier(t,p);
 if(!tier)return false;
 if(safeFooting(tier,p)){
  place(p,p.x,p.y,tier);
  return true;
 }
 const hollow=REDWOOD_HOLLOWS.find(link=>link.upper===tier),safe=nearbyFooting(tier,p)||hollow?.b;
 if(!safe)return false;
 place(p,safe.x,safe.y,tier);
 return true;
}

export function redwoodCheckpointPlayer(t,p){
 const tier=p.redwoodFall?.tier||redwoodTier(t,p);
 if(!eligible(t,p)||!tier||!REDWOOD_HEIGHTS[tier])return p;
 if(!p.redwoodFall&&safeFooting(tier,p))return p;
 const saved={...p},fall=p.redwoodFall;
 const last=fall?{x:fall.lastX,y:fall.lastY}:null;
 const safe=last&&safeFooting(tier,last)?last:nearbyFooting(tier,last||p)||REDWOOD_HOLLOWS.find(link=>link.upper===tier).b;
 place(saved,safe.x,safe.y,tier);
 return saved;
}

function nearbyHollow(t,p){
 if(!eligible(t,p)||p.hp<=0||p.redwoodFall||p.jumpHeight>0||p.swimming||
  !inRedwood(REDWOOD_SITE,p.x,p.y,4))return null;
 const tier=redwoodTier(t,p);
 let best=null,closest=28;
 for(const link of REDWOOD_HOLLOWS){
  if(tier!==link.lower&&tier!==link.upper)continue;
  const up=tier===link.lower,from=up?link.a:link.b,to=up?link.b:link.a;
  const d=distance(from,p);
  if(d<closest){closest=d;best={to,tier:up?link.upper:link.lower,up};}
 }
 return best;
}

export function redwoodClimbPrompt(t,p){
 const hollow=nearbyHollow(t,p);
 return hollow?(hollow.up?'CLIMB UP':'CLIMB DOWN'):'';
}

export function interactRedwoodClimb(g,p){
 const hollow=nearbyHollow(g.trainTest,p);
 if(!hollow)return false;
 place(p,hollow.to.x,hollow.to.y,hollow.tier);
 g.persist?.();
 return true;
}

function startDrop(p,tier,lastX,lastY){
 p.redwoodFall={tier,lastX,lastY};
 p.jumpHeight=REDWOOD_HEIGHTS[tier]+Math.max(.01,p.jumpHeight||0);
 p.jumpVelocity=Math.min(35,p.jumpVelocity||0);
 p.trainGround=0;p.trainVisualLift=0;p.redwoodTier=0;
}

function landDrop(p,previousHeight){
 const height=p.jumpHeight||0;
 for(let tier=p.redwoodFall.tier-1;tier>0;tier--){
  const lift=REDWOOD_HEIGHTS[tier];
  if(previousHeight>=lift&&height<=lift&&redwoodDeckAt(tier,p.x,p.y,3)&&
   !redwoodHomeBlocked(tier,p.x,p.y,6)){
   place(p,p.x,p.y,tier);p.landTime=.22;
   return true;
  }
 }
 if(height>0)return false;
 if(redwoodGroundBlocked(p.x,p.y,8)){
  const landing=[[0,28],[0,-28],[30,0],[-30,0],[0,52],[52,0],[-52,0],[0,-52],[0,78]]
   .map(([x,y])=>({x:p.x+x,y:p.y+y})).find(q=>!redwoodGroundBlocked(q.x,q.y,8));
  if(landing){p.x=landing.x;p.y=landing.y;}
  else {p.x=p.redwoodFall.lastX;p.y=p.redwoodFall.lastY+60;}
 }
 place(p,p.x,p.y,0);p.landTime=.22;
 return true;
}

function stepAcross(p,tier,x,y,airborne){
 if(!inRedwood(REDWOOD_SITE,x,y,2))return false;
 if(p.redwoodFall)return !redwoodGroundBlocked(x,y,6,p.jumpHeight||0);
 if(redwoodHomeBlocked(tier,x,y,6))return false;
 if(!p.wingHover&&(p.jumpHeight||0)<18&&redwoodLandingRailBlocked(tier,x,y,6,p))return false;
 if(!redwoodDeckAt(tier,x,y,2)&&!p.wingHover&&!airborne)return false;
 return true;
}

export function moveRedwoodCanopy(g,p,input,old,dt,mx,my,speed){
 const t=g.trainTest;
 if(!redwoodCanopyActive(t,p)||dt<=0)return false;
 const tier=redwoodTier(t,p),previousHeight=p.jumpHeight||0,startX=p.x,startY=p.y;
 if(input.jump&&!old.jump&&!p.redwoodFall)startJump(p);
 if(!input.jump)releaseJump(p);
 p.jumpHeld=!!input.jump;
 if(p.redwoodFall||!tickWingFlight(g,p,input,dt,0))tickJump(p,dt,g);
 const stride=jumpMotion(p,mx,my,speed,dt)||{dx:mx*speed*dt,dy:my*speed*dt};
 const airborne=p.jumpHeight>=11&&p.jumpVelocity>-95;
 const steps=Math.max(1,Math.ceil(Math.hypot(stride.dx,stride.dy)/5));
 for(let i=0;i<steps;i++){
  const dx=stride.dx/steps,dy=stride.dy/steps;
  if(stepAcross(p,tier,p.x+dx,p.y,airborne))p.x+=dx;
  if(stepAcross(p,tier,p.x,p.y+dy,airborne))p.y+=dy;
 }
 const movement=Math.hypot(p.x-startX,p.y-startY);
 p.moving=movement>.02;p.moveSpeed=movement/dt;
 p.walking=p.moving&&Math.hypot(mx,my)<.75;
 p.movementGait=p.moving?(p.walking?'walk':'run'):'idle';
 p.step=(p.step||0)+movement*.13;
 p.locomotionTransition=null;
 delete p.playerFrame;
 delete p.poseTime;
 if(p.moving&&canTurnFromMovement(p,input)){
  p.faceX=(p.x-startX)/movement;p.faceY=(p.y-startY)/movement;
 }
 if(p.redwoodFall){
  if(landDrop(p,previousHeight))g.persist?.();
 }else if(!p.wingHover&&!redwoodDeckAt(tier,p.x,p.y,2)){
  startDrop(p,tier,startX,startY);
 }else{
  p.trainGround=REDWOOD_HEIGHTS[tier];p.trainVisualLift=p.trainGround;
 }
 return true;
}

export function tickRedwoodGuide(t,p,dt){
 if(!eligible(t,p)||!inRedwood(REDWOOD_SITE,p.x,p.y,42))return;
 let guide=guides.get(p);
 if(!guide||guide.runtime!==t){
  const tier=redwoodTier(t,p);
  const index=tier===0?0:REDWOOD_GUIDE.findIndex(point=>point.tier===tier);
  guide={runtime:t,index:index<0?REDWOOD_GUIDE.length-1:index,age:0};
  guides.set(p,guide);
 }
 const current=REDWOOD_GUIDE[guide.index],next=REDWOOD_GUIDE[guide.index+1];
 if(!next)return;
 const tier=redwoodTier(t,p);
 if(next.tier!==current.tier&&tier===next.tier&&distance(p,next)<105){
  guide.index++;guide.age=0;return;
 }
 if(tier!==current.tier||next.tier!==tier)return;
 if(guide.age===0&&distance(p,current)>44)return;
 guide.age+=dt;
 if(guide.age>=distance(current,next)/102){guide.index++;guide.age=0;}
}

export function redwoodGuideActor(t,p){
 const guide=guides.get(p);
 if(!guide||guide.runtime!==t||!eligible(t,p)||!inRedwood(REDWOOD_SITE,p.x,p.y,42))return null;
 const from=REDWOOD_GUIDE[guide.index],to=REDWOOD_GUIDE[guide.index+1];
 const moving=guide.age>0&&from.tier===to?.tier;
 const length=moving?distance(from,to):1,progress=moving?Math.min(1,guide.age*102/length):0;
 return {...from,x:mix(from.x,to?.x??from.x,progress),y:mix(from.y,to?.y??from.y,progress),
  faceX:moving?(to.x-from.x)/length:Math.sign(p.x-from.x)||1,
  moving,hop:moving?Math.abs(Math.sin(guide.age*16))*6:0};
}
