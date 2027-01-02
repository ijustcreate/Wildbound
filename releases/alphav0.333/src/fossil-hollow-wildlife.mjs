import {FOSSIL_HOLLOW,FOSSIL_ART_SCALE,FOSSIL_RIB_PATHS,FOSSIL_SPINE,FOSSIL_DAISIES,fossilSupportDepth} from './fossil-hollow-art.mjs';
import {drawEasterButterfly} from './woodland-butterfly-art.mjs';

const scale=FOSSIL_ART_SCALE,site=FOSSIL_HOLLOW;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const mix=(a,b,u)=>a+(b-a)*u;
const ease=u=>u*u*(3-2*u);
const sq=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2;
const hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return (h>>>0)/4294967296;};
const world=([x,y])=>({x:site.x+x*scale,y:site.y+y*scale});
const local=(a,pad=0)=>Math.abs(a.x-site.x)<=345+pad&&Math.abs(a.y-site.y)<=180+pad;
export const fossilWildlifeSurface=g=>!!(g.trainTest?.design?.wildLands&&!g.trainTest.design.activeRoom&&!g.trainTest.activeTwilightReality&&!g.trainTest.wildLandsOverview);
export const FOSSIL_SQUIRREL_SLOTS=Object.freeze([
 Object.freeze({key:'squirrel-fossil:west',points:Object.freeze([[-78,31],[-57,42],[-97,2]].map(world))}),
 Object.freeze({key:'squirrel-fossil:east',points:Object.freeze([[23,55],[52,54],[70,25],[75,57]].map(world))}),
]);
const prefix='fossil-';
export const fossilSquirrelState=s=>typeof s?.phase==='string'&&s.phase.startsWith(prefix);
const paths=new Map();
function addPath(id,points,lifts,side=null,rib=-1){
 let total=0;
 const nodes=points.map((p,i)=>{
  const xy=world(p),lift=lifts[i],n={x:xy.x,y:xy.y+lift,lift,screenY:xy.y};
  if(i)total+=Math.hypot((p[0]-points[i-1][0])*scale,(p[1]-points[i-1][1])*scale);
  return {...n,at:total};
 });
 paths.set(id,{id,side,rib,nodes,length:total});
}
for(const rib of FOSSIL_RIB_PATHS){
 // Both halves start on the grounded tip and rise into the matching spine
 // joint. Foot coordinates inherit the painted path exactly; lift describes
 // the physical elevation and is NOT added to the projected line twice.
 if(rib.front)addPath('front:'+rib.index,[...rib.front].reverse(),[2,3,7,15,29,37,45],'front',rib.index);
 addPath('back:'+rib.index,[...rib.back].reverse(),[2,4,10,24,36,45],'back',rib.index);
}
addPath('spine',FOSSIL_SPINE,[2,4,6,12,18,28,45,45,45,45,41,35,25]);
export const FOSSIL_WILDLIFE_PATHS=Object.freeze([...paths.values()].map(p=>Object.freeze({...p,nodes:Object.freeze(p.nodes.map(Object.freeze))})));
export function fossilSquirrelPathPoint(id,u){
 const path=paths.get(id);if(!path)return null;
 const d=clamp(u,0,1)*path.length;
 const i=Math.max(1,path.nodes.findIndex(n=>n.at>=d));
 const a=path.nodes[i-1],b=path.nodes[i],t=clamp((d-a.at)/(b.at-a.at||1),0,1);
 return {x:mix(a.x,b.x,t),y:mix(a.y,b.y,t),lift:mix(a.lift,b.lift,t),screenY:mix(a.screenY,b.screenY,t)};
}
function tipGround(g,a,path,h,safePoint){
 const tip=path.nodes[0],dy=path.side==='back'?-1:1;
 for(const [dx,off] of [[0,21],[-14,25],[14,25],[-22,13],[22,13],[0,35]]){
  const p={x:tip.x+dx,y:tip.y+dy*off};
  if(safePoint(p.x,p.y)&&h(p))return p;
 }
 return null;
}
function approach(g,a,h,safePoint,threat){
 let best=null;
 for(const path of paths.values()){
  if(!path.side)continue;
  const ground=tipGround(g,a,path,h,safePoint);if(!ground)continue;
  const d=Math.sqrt(sq(a,ground));if(d>190)continue;
  const threatPenalty=threat?Math.max(0,Math.sqrt(sq(a,threat))-Math.sqrt(sq(ground,threat)))*2:0;
  const cost=d+threatPenalty+(a.squirrelTree?.lastFossil===path.id?30:0);
  if(!best||cost<best.cost)best={path:path.id,ground,cost};
 }
 return best;
}
function setPhase(s,phase,duration){s.phase=prefix+phase;s.elapsed=0;s.duration=Math.max(.12,duration);delete s.angle;}
function direction(a,dx,dy){if(Math.hypot(dx,dy)>.01){a.faceX=dx/Math.hypot(dx,dy);a.faceY=dy/Math.hypot(dx,dy);}}
function timers(a,dt){for(const key of ['frozen','stun','rooted','hit','flash','cooldown','invuln'])a[key]=Math.max(0,(a[key]||0)-dt);}
function pose(a,action,moving){a.animationAction=action;a.moving=moving;a.walking=action==='walk';a.state=moving?'roam':'idle';a.attack=0;delete a.poseTime;}
function plant(a,p){a.x=p.x;a.y=p.y;a.groundHeight=Math.max(0,p.lift);a.jumpHeight=0;a.jumpVelocity=0;a.swimming=false;}
function fromActor(a){return {x:a.x,y:a.y,lift:a.groundHeight||0,screenY:a.y-(a.groundHeight||0)};}
function rememberGround(s,path,ground){s.anchor={kind:'fossil',root:ground,tree:'fossil-hollow',path};s.ground=ground;}
function walkPath(a,s,start,end){
 s.start=start;s.end=end;setPhase(s,'climb',Math.abs(end-start)*paths.get(s.path).length/64);
}
function hop(a,s,next,u,ground,arc=16){
 s.from=fromActor(a);s.to=fossilSquirrelPathPoint(next,u);s.next=next;s.nextU=u;s.nextGround=ground;s.arc=arc;
 setPhase(s,'hop',clamp(Math.hypot(s.to.x-s.from.x,s.to.screenY-s.from.screenY)/118,.26,.68));
}
function hopChoice(g,a,s,h,safePoint,threat){
 const path=paths.get(s.path),u=s.u??.65;let best=null;
 for(const p of paths.values()){
  if(!p.side||p.id===s.path||p.id===s.lastPath)continue;
  if(path.side&&(p.side!==path.side||Math.abs(p.rib-path.rib)>1))continue;
  const nextU=clamp(u+(hash(a.id+':'+p.id+':'+s.serial)-.5)*.3,.40,.87);
  const point=fossilSquirrelPathPoint(p.id,nextU),distance=Math.hypot(point.x-a.x,point.screenY-(a.y-a.groundHeight));
  if(distance<16||distance>84)continue;
  const ground=tipGround(g,a,p,h,safePoint);if(!ground)continue;
  const cost=distance-(threat?Math.min(90,Math.sqrt(sq(point,threat))-Math.sqrt(sq(a,threat)))*1.5:0);
  if(!best||cost<best.cost)best={path:p.id,u:nextU,ground,cost};
 }
 return best;
}
function spineChoice(a,s){
 const here=fromActor(a);let best=null;
 for(let i=0;i<=40;i++){
  const u=i/40,p=fossilSquirrelPathPoint('spine',u),d=Math.hypot(here.x-p.x,here.screenY-p.screenY);
  if(!best||d<best.d)best={u,d};
 }
 return best?.d<=24?best:null;
}
function rest(a,s,wait,threat=null){
 const serial=s.serial+1,lastFossil=s.path;
 // Hand a threatened squirrel back to the existing genuine ground escape
 // routine. It runs away for a while instead of climbing the same rib again.
 a.squirrelTree=threat?{phase:'escape',elapsed:0,duration:1.45,serial,lastFossil,escapeAngle:Math.atan2(a.y-threat.y,a.x-threat.x)}:{phase:'ground',wait,serial,lastFossil,fossilWait:wait};
 a.groundHeight=0;a.jumpHeight=0;a.jumpVelocity=0;delete a.poseTime;a.animationAction=null;a.moving=false;
}
function drop(g,a,s,h,safePoint,threat){
 const path=paths.get(s.path),options=path?.side?[s.ground,tipGround(g,a,path,h,safePoint)]:[s.ground];
 for(const r of [20,32,48,66])for(let i=0;i<8;i++){
  const angle=i*Math.PI/4;options.push({x:a.x+r*Math.cos(angle),y:a.y+r*Math.sin(angle)});
 }
 const good=options.filter(p=>p&&h(p)&&safePoint(p.x,p.y)).sort((p,q)=>
  sq(a,p)-sq(a,q)+(threat?Math.max(0,sq(a,threat)-sq(p,threat))-Math.max(0,sq(a,threat)-sq(q,threat)):0));
 const landing=good[0]||s.ground;
 if(!landing)return false;
 s.from=fromActor(a);s.to={...landing,lift:0};s.arc=10;setPhase(s,'drop',clamp(Math.hypot(landing.x-a.x,landing.y-a.y)/110,.35,.78));return true;
}
/** Own the frame only during locally preferred bone exploration. No new
 * actor classification, global spawn loop, terrain collision bypass on ground,
 * or fake render-only squirrels. Existing native wildlife handles fallback. */
export function tickFossilSquirrel(g,a,dt,{threat,alert,safePoint,dryGround,groundStep,cancelForage}){
 const s=a.squirrelTree,h=p=>dryGround(g,p.x,p.y);
 if(!fossilWildlifeSurface(g)||!local(a,95))return false;
 if(!fossilSquirrelState(s)){
  if(s.phase!=='ground'||a.groundHeight>0||a.jumpHeight>0||a.swimming||a.hit||a.flash||a.frozen||a.stun||a.rooted||s.wait>0||s.retry>0||!local(a,55))return false;
  // Nearby woodland animals occasionally discover the bones too; native
  // habitat residents are much more likely to climb without a scare.
  const resident=a.squirrelHomeKey?.startsWith('squirrel-fossil:');
  s.fossilWait=Math.max(0,(s.fossilWait??(resident?1+hash(a.id)*2:7+hash(a.id)*9))-dt);
  if(!threat&&s.fossilWait>0)return false;
  const selected=approach(g,a,h,safePoint,threat);
  if(!selected){s.fossilWait=3;s.retry=2.5;return false;}
  cancelForage(a);
  Object.assign(s,selected,{serial:(s.serial||0)+1,stuck:0,hops:0,u:0,age:0,danger:0});
  rememberGround(s,selected.path,selected.ground);setPhase(s,'approach',4);
 }
 // Once we have opted into a route, do not let a second forest navigation
 // or forage pass override the same actor's movement/animation.
 s.age=(s.age||0)+dt;
 const impaired=a.frozen>0||a.stun>0||a.rooted>0,hit=a.hit>0||a.flash>0;
 timers(a,dt);
 if((impaired||hit)&&s.phase!==prefix+'drop'){
  if(a.groundHeight>0){if(!drop(g,a,s,h,safePoint,threat))rest(a,s,5,threat);}
  else{rest(a,s,4,threat);return false;}
 }
 s.elapsed+=dt;
 let u=clamp(s.elapsed/s.duration,0,1);
 if(s.phase===prefix+'approach'){
  const dx=s.ground.x-a.x,dy=s.ground.y-a.y,d=Math.hypot(dx,dy),step=Math.min(d,(a.speed||112)*dt*(threat?1.05:.68));
  if(d<2.5){
   s.from=fromActor(a);s.to=fossilSquirrelPathPoint(s.path,0);s.arc=10;setPhase(s,'mount',.30);
  }else if(!groundStep(g,a,a.x+dx/d*step,a.y+dy/d*step,false)){rest(a,s,4,threat);return false;}
  else{
   const moved=g.moveActor?.(a,dx/d*step,dy/d*step)||0;
   s.stuck=moved<step*.18?s.stuck+dt:0;direction(a,dx,dy);pose(a,'scamper',moved>0);
   if(s.stuck>.45||u===1){rest(a,s,4,threat);return false;}
  }
  return true;
 }
 if([prefix+'mount',prefix+'hop',prefix+'dismount',prefix+'drop'].includes(s.phase)){
  const t=ease(u),arc=Math.sin(u*Math.PI)*s.arc;
  plant(a,{x:mix(s.from.x,s.to.x,t),y:mix(s.from.y,s.to.y,t),lift:mix(s.from.lift,s.to.lift,t)+arc});
  direction(a,s.to.x-s.from.x,s.to.y-s.from.y);pose(a,'leap',true);a.poseTime=u;
  if(u===1){
   if(s.phase===prefix+'mount'){walkPath(a,s,0,.70+hash(a.id+':'+s.serial)*.22);}
   else if(s.phase===prefix+'hop'){
    s.lastPath=s.path;s.path=s.next;s.u=s.nextU;
    if(s.nextGround)rememberGround(s,s.path,s.nextGround);
    if(s.path==='spine'){
     const end=clamp(s.u+(hash(a.id+':spine:'+s.serial)>.5?.18:-.18),.12,.91);
     walkPath(a,s,s.u,end);
    }else walkPath(a,s,s.u,clamp(s.u+(s.hops%2?.22:-.18),.38,.95));
   }else{rest(a,s,5+hash(a.id+':rest:'+s.serial)*7,threat);}
  }
  return true;
 }
 if(s.phase===prefix+'climb'){
  const previous=fromActor(a);s.u=mix(s.start,s.end,u);
  const point=fossilSquirrelPathPoint(s.path,s.u);plant(a,point);
  const dx=point.x-previous.x,dy=point.screenY-previous.screenY;
  if(Math.abs(dx)>.05||Math.abs(dy)>.05){if(Math.abs(dx)>.05)a.faceX=Math.sign(dx);else if(!a.faceX)a.faceX=1;a.faceY=0;s.angle=Math.atan2(dy,Math.max(.15,Math.abs(dx)))*(a.faceX>=0?1:-1);}
  pose(a,'scamper',true);
  if(u===1){
   if(s.end===0){
    s.from=fromActor(a);s.to={...s.ground,lift:0};s.arc=7;setPhase(s,'dismount',.3);
   }else{setPhase(s,'perch',.65+hash(a.id+':groom:'+s.serial+':'+s.hops)*1.2);}
  }
  return true;
 }
 if(s.phase===prefix+'perch'){
  pose(a,u>.38&&u<.78?'idle_groom':'freeze',false);if(u<1)return true;
  const path=paths.get(s.path);
  if(s.age<22&&s.hops<3){
   // On a high rib, step across its connection onto the actual spine.
   if(path.side&&s.u>.76&&s.hops===1&&hash(a.id+':spine:'+s.serial)>.48){
    const q=spineChoice(a,s);if(q){s.hops++;hop(a,s,'spine',q.u,null,6);return true;}
   }
   // The far rib opens onto the back slope; this also uses a different
   // grounded landing so a squirrel can cross the whole cage.
   if(path.side&&s.hops===1){
    const alternate=paths.get((path.side==='front'?'back:':'front:')+path.rib);
    if(alternate){const ground=tipGround(g,a,alternate,h,safePoint),point=fossilSquirrelPathPoint(alternate.id,.9);
     if(ground&&Math.hypot(point.x-a.x,point.screenY-(a.y-a.groundHeight))<80){
      s.hops++;hop(a,s,alternate.id,.90,ground);return true;
     }}
   }
   // Crossing a real gap is a short leap, not an interpolated ground walk.
   const next=hopChoice(g,a,s,h,safePoint,threat||alert);
   if(next){s.hops++;hop(a,s,next.path,next.u,next.ground);return true;}
  }
  if(path.side&&safePoint(s.ground.x,s.ground.y)){walkPath(a,s,s.u,0);return true;}
  if(drop(g,a,s,h,safePoint,threat))return true;
  // A temporarily occupied ground contact is not grounds to teleport.
  setPhase(s,'perch',.75);return true;
 }
 rest(a,s,5);return false;
}
export function fossilSquirrelDepth(a,depth){return fossilSquirrelState(a?.squirrelTree)&&a.groundHeight>0?fossilSupportDepth(a.x,Math.max(depth,a.y+.3)):depth;}
export function fossilSquirrelAngle(a){return a?.squirrelTree?.phase===prefix+'climb'?a.squirrelTree.angle||0:0;}
/** Four native woodland butterflies; phases are staggered so this is not
 * a synchronized orbit. Day/dusk only, around the landmark's real daisies. */
export function fossilButterflySubjects(g,bounds,time){
 // Match the native 480-second outdoor clock without importing the full
 // lighting graph from within the early creature/navigation module graph.
 const day=((g.sky?.elapsed||0)%480+480)%480;
 if(!fossilWildlifeSurface(g)||day>=289.2&&day<=455.4)return [];
 const result=[];
 for(const [i,point] of [FOSSIL_DAISIES[0],FOSSIL_DAISIES[2],FOSSIL_DAISIES[3],FOSSIL_DAISIES[5]].entries()){
  const origin=world(point),k=(time+i*3.41)%15,fly=k<10.5,envelope=fly?Math.min(ease(Math.min(1,k/1.5)),ease(Math.min(1,(10.5-k)/1.5))):0;
  const angle=time*(.83+i*.11)+i*2.17;
  const x=origin.x+Math.sin(angle)*(22+7*Math.sin(time*.37+i))*envelope;
  const y=origin.y+Math.cos(angle*1.53)*12*envelope;
  const altitude=13+(13+7*Math.sin(angle*2.9))*envelope;
  if(x<bounds.left-16||x>bounds.right+16||y-altitude<bounds.top-16||y-altitude>bounds.bottom+16)continue;
  const actor={x,y,altitude,phase:time*22+i*4.3,heading:Math.cos(angle),flying:fly};
  result.push({fossilHollow:true,part:'butterfly',depth:y+.2,actor});
 }
 return result;
}
export const drawFossilButterfly=(c,subject)=>drawEasterButterfly(c,subject.actor);
