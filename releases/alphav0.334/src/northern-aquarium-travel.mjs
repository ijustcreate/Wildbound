import {aquariumPoint} from './northern-rail-layout.mjs';
import {northernAquariumRoute,northernAquariumTube,squidWaterBlocked,NORTHERN_TUBE_HALF_WIDTH,tunnelProjection,resetFooting} from './northern-squid-water.mjs';
import {railwaySurface} from './railway-water.mjs';
import {BREATH_SECONDS,tickSwimBreath,splashOnWaterLanding} from './swimming.mjs';
import {washAshore} from './whale.mjs';
import {trainWorld,trainLocal} from './train-track.mjs';
import {spellTransition} from './portal-transition.mjs';
import {controlledFollower,syncControlledFollower} from './follower-control.mjs';

const TUBE_INSET=24, MOUTH_RANGE=62;
export {tunnelProjection} from './northern-squid-water.mjs';
export const AQUARIUM_DIVE_SECONDS=3;
const diveHolds=new WeakMap();
const surface=t=>t?.design?.wildLands&&!t.design.activeRoom&&!t.activeTwilightReality;
const canTransfer=p=>p.hp>0&&!p.stun&&!p.frozen&&!p.sleeping&&!p.room&&!p.trainRide&&!p.pirateRide&&!p.vehicleId&&!p.broomMount&&!p.wingHover&&!p.ui&&!p.nothingDesktop&&!p.controlledFollowerId;
const length=(x,y)=>Math.hypot(x,y);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const tubeFor=t=>northernAquariumTube(northernAquariumRoute(t));
const validWater=(t,x,y)=>aquariumPoint({x,y})&&railwaySurface(t.design,x,y)==='water'&&!squidWaterBlocked(t,x,y,8);
const mouths=t=>{const tube=tubeFor(t);return tube.length>1?[{q:tube[0],sign:1},{q:tube.at(-1),sign:-1}]:[];};

// The reef has always occupied the identical x/y coordinate space as the Wilds.
// That gives exact world <-> reef correspondence except where the glass or
// a reef boulder occupies the destination (nearest clear water is used).
export function nearestReefSwimPoint(t,p){
 if(validWater(t,p.x,p.y))return {x:p.x,y:p.y};
 for(let radius=8;radius<=200;radius+=8)for(let i=0;i<24;i++){
  const a=i*Math.PI/12,x=p.x+Math.cos(a)*radius,y=p.y+Math.sin(a)*radius;
  if(validWater(t,x,y))return {x,y};
 }
 return null;
}
function clearSquidLift(g,p){
 const squid=g.enemies?.find(e=>e.northernSquid);
 if(squid?.lift?.id===p.id)delete squid.lift;
}
function transfer(g,p){p.consumeInput=true;spellTransition(g,[p],{effect:'aquarium'});}
export function tryAquariumDive(g,p,input={},dt=0){
 const t=g.trainTest;
 if(togetherParty(g)||!surface(t)||!canTransfer(p)||p.northernAquarium||p.northernTunnel||!p.swimming||!input.attack||p.consumeInput||
  !aquariumPoint(p)||t.time<(p.reefDiveAfter||0)||controlledFollower(g,p)){diveHolds.delete(p);return false;}
 const step=Math.max(0,Math.min(.1,dt)),prior=diveHolds.get(p);
 const age=(prior?.t===t&&t.time>=prior.at&&t.time-prior.at<=step+.12?prior.age:0)+step;
 diveHolds.set(p,{t,at:t.time,age});
 if(age<AQUARIUM_DIVE_SECONDS-1e-6||p.diveDepth<=.12)return false;
 diveHolds.delete(p);
 const point=nearestReefSwimPoint(t,p);
 if(!point)return false;
 resetFooting(p);
 Object.assign(p,point,{northernAquarium:true,swimming:true,diveDepth:1,breath:p.breath,breathVisible:1,drownClock:p.drownClock||0});
 transfer(g,p);g.persist?.();return true;
}
export function surfaceAquariumSwimmer(g,p){
 const t=g.trainTest,point=nearestReefSwimPoint(t,p);
 if(!point)return false;
 clearSquidLift(g,p);delete p.northernAquarium;
 resetFooting(p);
 Object.assign(p,point,{swimming:true,diveDepth:0,reefDiveAfter:t.time+1,breathVisible:1,drownClock:0});
 delete p.divedOnHold;
 splashOnWaterLanding(g,p);transfer(g,p);g.persist?.();return true;
}
function nearbyMouth(t,p){
 if(!surface(t)||!canTransfer(p)||p.swimming||p.jumpHeight>2||t.time<(p.tunnelMouthAfter||0))return null;
 for(const mouth of mouths(t)){
  const local=trainLocal(mouth.q,p),seen=trainLocal(mouth.q,{x:p.x,y:p.y+mouth.q.z});
  if(Math.abs(seen.y)<=48&&Math.abs(seen.x)<=MOUTH_RANGE)return mouth;
  if(Math.abs(local.y)<=48&&Math.abs(local.x)<=MOUTH_RANGE)return mouth;
 }
 return null;
}
export function tunnelEntrancePrompt(g,p){
 const t=g.trainTest;
 if(p.northernTunnel&&surface(t)){
  return mouths(t).some(({q})=>length(q.x-p.x,q.y-p.y)<70)?'Leave glass tunnel':'';
 }
 return aquariumPoint(p)&&nearbyMouth(t,p)?'Enter glass tunnel':'';
}
import {togetherParty} from './party-travel.mjs';
export function tryEnterNorthernTunnel(g,p,input,explicit=false){
 if(togetherParty(g))return false;
 const t=g.trainTest;
 if(p.northernTunnel||p.northernAquarium||!aquariumPoint(p))return false;
 const mouth=nearbyMouth(t,p);
 if(!mouth||controlledFollower(g,p))return false;
 const {q,sign}=mouth;
 const actual=trainLocal(q,p),projected=trainLocal(q,{x:p.x,y:p.y+q.z}),local=Math.abs(actual.y)<Math.abs(projected.y)?actual:projected,toward=sign*(Math.cos(q.a)*(input.x||0)+Math.sin(q.a)*(input.y||0));
 if(!explicit&&(toward<.25||sign*local.x<-14))return false;
 const point=trainWorld(q,sign*TUBE_INSET,0);
 resetFooting(p);
 Object.assign(p,point,{northernTunnel:true,northernTunnelZ:q.z,swimming:false,diveDepth:0,breath:BREATH_SECONDS,breathVisible:0});
 p.trainVisualLift=q.z;
 transfer(g,p);g.persist?.();return true;
}
function leaveTunnel(g,p,mouth){
 const {q,sign}=mouth,t=g.trainTest;
 const points=[42,64,90,120,160].map(d=>trainWorld(q,-sign*d,0));
 const point=points.find(q=>railwaySurface(t.design,q.x,q.y)==='grass')||points.at(-1);
 delete p.northernTunnel;delete p.northernTunnelZ;
 resetFooting(p);
 Object.assign(p,point,{swimming:railwaySurface(t.design,point.x,point.y)==='water',diveDepth:0,tunnelMouthAfter:t.time+1});
 transfer(g,p);g.persist?.();return true;
}
// No passive water entry through intact glass. Only a deliberate outward
// attack while beside a submerged pane can open this short-lived escape.
export function aquariumGlassExit(t,p,aimX=p.faceX,aimY=p.faceY){
 const q=tunnelProjection(t,p.x,p.y);
 if(!q||q.z>=-18||q.distance<NORTHERN_TUBE_HALF_WIDTH-25||q.distance>NORTHERN_TUBE_HALF_WIDTH-10)return null;
 const nx=-Math.sin(q.a),ny=Math.cos(q.a),side=Math.sign((p.x-q.x)*nx+(p.y-q.y)*ny);
 if(!side||side*(nx*(aimX||0)+ny*(aimY||0))<.35)return null;
 for(let d=NORTHERN_TUBE_HALF_WIDTH+12;d<=NORTHERN_TUBE_HALF_WIDTH+62;d+=6){
  const point={x:q.x+nx*side*d,y:q.y+ny*side*d};
  if(validWater(t,point.x,point.y))return {point,x:q.x+nx*side*NORTHERN_TUBE_HALF_WIDTH,y:q.y+ny*side*NORTHERN_TUBE_HALF_WIDTH,z:q.z,side,segment:q.segment,a:q.a};
 }
 return null;
}
function shatterTunnelPane(g,p,aimX,aimY){
 const t=g.trainTest,exit=aquariumGlassExit(t,p,aimX,aimY);
 if(!exit)return false;
 if(togetherParty(g)){t.notice='Use the tunnel mouth to leave together, or switch to separate views.';t.noticeUntil=t.time+5;return true;}
 const {point,...pane}=exit;t.aquariumGlassBreach={...pane,at:t.time};
 delete p.northernTunnel;delete p.northernTunnelZ;
 resetFooting(p);Object.assign(p,point,{northernAquarium:true,swimming:true,diveDepth:1,breath:BREATH_SECONDS,breathVisible:1,drownClock:0,consumeInput:true});
 g.onSound?.('glassBreak',{x:pane.x,y:pane.y});splashOnWaterLanding(g,p,'deep');
 t.notice='Glass shattered. Swim alongside the aquarium; the glass seals behind you.';t.noticeUntil=t.time+5;g.persist?.();return true;
}
function walkTunnel(g,p,input,old,dt){
 const t=g.trainTest,blocked=p.stun>0||p.frozen>0||p.sleeping>0||p.ui||p.hp<=0;
 const mx=blocked?0:clamp(input.x||0,-1,1),my=blocked?0:clamp(input.y||0,-1,1),norm=Math.max(1,length(mx,my));
 const speed=133,dx=mx*speed*dt/norm,dy=my*speed*dt/norm;
 const use=input.interact&&!old.interact;
 if(!blocked&&input.attack&&!old.attack&&shatterTunnelPane(g,p,length(mx,my)>.2?mx/norm:p.faceX,length(mx,my)>.2?my/norm:p.faceY))return true;
 for(const mouth of mouths(t)){
  const {q,sign}=mouth,local=trainLocal(q,p);
  const toward=sign*(Math.cos(q.a)*mx+Math.sin(q.a)*my);
  if(Math.abs(local.y)<=50&&Math.abs(local.x)<70&&(use&&!blocked||toward<-.2&&sign*local.x<10))return leaveTunnel(g,p,mouth);
 }
 const start={x:p.x,y:p.y};
 const allowed=(x,y)=>{
  const path=tunnelProjection(t,x,y);if(!path||path.distance>NORTHERN_TUBE_HALF_WIDTH-12)return false;
  for(const {q,sign} of mouths(t))if(sign*trainLocal(q,{x,y}).x<0&&length(q.x-x,q.y-y)<90)return false;
  return true;
 };
 if(dx&&allowed(p.x+dx,p.y))p.x+=dx;
 if(dy&&allowed(p.x,p.y+dy))p.y+=dy;
 const path=tunnelProjection(t,p.x,p.y);
 if(path){p.northernTunnelZ=path.z;p.trainVisualLift=path.z;}
 const moved=length(p.x-start.x,p.y-start.y);
 p.moving=moved>.01;p.walking=length(mx,my)<.75;p.step=(p.step||0)+moved*.13;p.moveSpeed=moved/Math.max(dt,.001);
 p.swimming=false;p.diveDepth=0;p.charge=0;p.breath=Math.min(BREATH_SECONDS,(p.breath??BREATH_SECONDS)+dt*16);
 if(p.moving){p.faceX=mx/norm;p.faceY=my/norm;}
 syncControlledFollower(g,p,dt);
 return true;
}
function swimReef(g,p,input,old,dt,interact,strike){
 const t=g.trainTest;
 if(input.jump&&!old.jump&&!p.ui&&p.hp>0)return surfaceAquariumSwimmer(g,p);
 if(p.hp<=0)return drownReef(g,p);
 const blocked=p.stun>0||p.frozen>0||p.sleeping>0||p.ui;
 const mx=blocked?0:clamp(input.x||0,-1,1),my=blocked?0:clamp(input.y||0,-1,1),norm=Math.max(1,length(mx,my));
 // Identical 0.58 multiplier to core.moveActor normal deep-water movement.
 const dx=mx*133*.58*dt/norm,dy=my*133*.58*dt/norm,ox=p.x,oy=p.y;
 if(dx&&validWater(t,p.x+dx,p.y))p.x+=dx;
 if(dy&&validWater(t,p.x,p.y+dy))p.y+=dy;
 const moved=length(p.x-ox,p.y-oy);
 p.moving=moved>.01;p.walking=false;p.step=(p.step||0)+moved*.13;p.moveSpeed=moved/Math.max(dt,.001);
 if(p.moving){p.faceX=mx/norm;p.faceY=my/norm;}
 p.swimming=true;p.diveDepth=1;p.charge=0;
 if(!blocked&&input.interact&&!old.interact)interact?.();
 if(!blocked)strike?.();
 // The reef has no air. Releasing the dive button doesn't refill breath;
 // use Jump to return to the surface, then breathe normally.
 if(p.northernAquarium){
  tickSwimBreath(g,p,{attack:true},dt);p.diveDepth=1;
  if(p.breath<=0)return drownReef(g,p);
 }
 return true;
}
function drownReef(g,p){
 clearSquidLift(g,p);
 delete p.northernAquarium;delete p.northernTunnel;delete p.northernTunnelZ;
 p.hp=0;
 return washAshore(g,p,true,{source:'aquarium'});
}
export function tickNorthernAquariumScene(g,p,input,old,dt,interact,strike){
 if(!surface(g.trainTest)){
  delete p.northernTunnel;delete p.northernTunnelZ;delete p.northernAquarium;
  return false;
 }
 if(p.northernTunnel){const q=tunnelProjection(g.trainTest,p.x,p.y);if(!q||q.distance>100){delete p.northernTunnel;delete p.northernTunnelZ;return false;}return walkTunnel(g,p,input,old,dt);}
 if(p.northernAquarium&&p.diveDepth<=.12&&!p.northernSquidLift){delete p.northernAquarium;return false;}
 if(p.northernAquarium&&p.swimming&&!p.northernSquidLift)return swimReef(g,p,input,old,dt,interact,strike);
 return false;
}
