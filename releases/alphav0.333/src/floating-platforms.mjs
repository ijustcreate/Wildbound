import {wildHomestead,frontierHome} from './wild-homestead-layout.mjs';

// Fixed water footprints (native world units). Nearby dry/shallow edges
// provide the first step; two logs at each site form short optional routes.
export const WILD_FLOATING_LOGS=Object.freeze([
 {id:'redwood-log-west',site:'Redwood Lake',kind:'log',x:15324,y:5410,rx:34,ry:13},
 {id:'redwood-log-east',site:'Redwood Lake',kind:'log',x:15296,y:5468,rx:36,ry:13},
 {id:'lagoon-log-west',site:'Mermaid Lagoon',kind:'log',x:17304,y:5306,rx:39,ry:14},
 {id:'lagoon-log-east',site:'Mermaid Lagoon',kind:'log',x:17404,y:5340,rx:36,ry:14},
 {id:'reedwatch-log-west',site:'Reedwatch',kind:'log',x:13287,y:2516,rx:36,ry:13},
 {id:'reedwatch-log-east',site:'Reedwatch',kind:'log',x:13332,y:2570,rx:32,ry:13},
].map(Object.freeze));
const poolCache=new WeakMap(),motion=new WeakMap();
const onCourt=t=>!!t?.finalGame?.neighborhood&&!t.finalGame.opened&&!t.design.activeRoom;
function poolFloat(d){
 if(frontierHome(d))return null;
 if(poolCache.has(d))return poolCache.get(d);
 const pool=wildHomestead(d)?.pools.find(p=>p.w>=108&&p.h>=70);
 const float=pool?Object.freeze({id:'backyard-pool-float',kind:'raft',site:'Garden Villa pool',
  x:Math.round(pool.x+pool.w*.72),y:Math.round(pool.y+pool.h*.52),rx:Math.min(31,Math.floor(pool.w*.2)),ry:Math.min(23,Math.floor(pool.h*.28))}):null;
 poolCache.set(d,float);return float;
}
export function floatingPlatforms(t){
 if(!t?.design?.wildLands||t.design.activeRoom||t.wildLandsOverview||t.activeTwilightReality)return [];
 const raft=poolFloat(t.design);
 return onCourt(t)?(raft?[raft]:[]):raft?[...WILD_FLOATING_LOGS,raft]:WILD_FLOATING_LOGS;
}
export function floatingFootprint(f,x,y,padding=0){
 const dx=Math.abs(x-f.x),dy=Math.abs(y-f.y);
 if(f.kind==='raft')return (dx/(f.rx+padding))**2+(dy/(f.ry+padding))**2<=1;
 const r=f.ry+padding;
 return Math.hypot(Math.max(0,dx-(f.rx-f.ry)),dy)<=r;
}
function eligible(a){return !!a&&a.hp>0&&!a.kind&&!a.room&&!a.trainRide&&!a.pirateRide&&!a.broomMount&&!a.wingHover&&!a.vehicleId&&!a.stableHorseId&&!a.controlledFollowerId&&!a.mapleWest;}
export function floatingPlatformAt(t,a){
 if(!eligible(a))return null;
 return floatingPlatforms(t).find(f=>floatingFootprint(f,a.x,a.y,-1))||null;
}
function phase(id){let n=0;for(const ch of id)n=(n*31+ch.charCodeAt(0))>>>0;return (n%1000)/1000*Math.PI*2;}
export function floatingPlatformHeight(g,f){
 const t=g.trainTest,now=t.time||0;let map=motion.get(t);if(!map){map=new Map();motion.set(t,map);}
 let state=map.get(f.id);if(!state||now<state.time){state={time:now,load:0};map.set(f.id,state);}
 const elapsed=Math.max(0,now-state.time);
 if(elapsed){
  const riders=(g.players||[]).filter(a=>eligible(a)&&a.floatingPlatformId===f.id&&!a.jumpHeight&&floatingFootprint(f,a.x,a.y,-1)).length;
  const target=Math.min(4.5,riders*2.9);
  state.load+=(target-state.load)*(1-Math.exp(-8*elapsed));state.time=now;
 }
 return Math.max(3,8+Math.sin(now*2.1+phase(f.id))*1.25-state.load);
}
export function floatingSupport(g,a){
 const f=floatingPlatformAt(g?.trainTest,a);
 // Swimming under a log does not automatically stand the swimmer on it.
 return f&&(a.jumpHeight>0||a.floatingPlatformId===f.id)?{platform:f,height:floatingPlatformHeight(g,f)}:null;
}
export function floatingRider(t,a){
 const f=floatingPlatformAt(t,a);
 return !!f&&a.floatingPlatformId===f.id&&!a.jumpHeight;
}
export function syncFloatingPlatform(g,a){
 if(!a.floatingPlatformId)return;
 const f=floatingPlatformAt(g.trainTest,a);
 if(!a.jumpHeight&&f?.id===a.floatingPlatformId){
  a.groundHeight=floatingPlatformHeight(g,f);a.swimming=false;return;
 }
 delete a.floatingPlatformId;
 if(!a.jumpHeight&&a.groundHeight>0&&eligible(a)){
  a.jumpHeight=a.jumpPeakHeight=a.groundHeight;a.groundHeight=0;a.jumpVelocity=0;
  a.jumpAge=.1;a.jumpMoveInitialized=false;a.jumpFallAge=0;a.landTime=0;
 }
}
export function landOnFloatingPlatform(g,a,support){
 const f=floatingPlatformAt(g?.trainTest,a);
 if(f&&support>0&&Math.abs(floatingPlatformHeight(g,f)-support)<.001){
  a.floatingPlatformId=f.id;a.swimming=false;return true;
 }
 return false;
}

// Only the solid inflatable pool raft is a surface-water volume. Logs and
// other platforms retain their original support behavior. Allow a body that
// starts inside an enlarged ellipse to move out (old saves/edge contact).
export function poolFloatContact(t,x,y,radius,from){
 if(!t?.design?.wildLands||t.design.activeRoom||t.wildLandsOverview||t.activeTwilightReality||from?.mapleWest)return false;
 const f=poolFloat(t.design);if(!f||!floatingFootprint(f,x,y,radius))return false;
 if(!from)return true;
 const measure=(px,py)=>((px-f.x)/(f.rx+radius))**2+((py-f.y)/(f.ry+radius))**2;
 return !(floatingFootprint(f,from.x,from.y,radius)&&measure(x,y)>measure(from.x,from.y)+1e-7);
}
export function poolFloatSurfaceBlocked(t,x,y,radius,actor,height){
 return !!actor?.swimming&&!actor.room&&!actor.vehicleId&&!actor.trainRide&&!actor.pirateRide&&!actor.wingHover&&!actor.broomMount&&
  !(height>0)&&!(actor.diveDepth>.12)&&poolFloatContact(t,x,y,radius,actor);
}
// Releasing dive under the solid hull should not magically surface through
// it. Keep underwater until the swimmer's center has cleared the footprint.
export function poolFloatUnderwaterCeiling(t,actor){
 if(!actor?.swimming||!(actor.diveDepth>.12)||!t?.design?.wildLands||t.design.activeRoom||t.wildLandsOverview||t.activeTwilightReality||actor.mapleWest)return false;
 const f=poolFloat(t.design);
 return !!f&&floatingFootprint(f,actor.x,actor.y,5);
}

// The underwater swimmer silhouette belongs beneath the raft's raised art.
export function poolFloatSwimmerDepth(t,actor,depth){
 if(!poolFloatUnderwaterCeiling(t,actor))return depth;
 const f=poolFloat(t.design);
 return Math.min(depth,f.y-f.ry-1-.01);
}
