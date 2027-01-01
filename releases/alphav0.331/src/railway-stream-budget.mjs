// Runtime-only pressure for background preparation. It never changes the
// simulation, visible terrain resolution, lighting, art, saves or input.
const samples=new WeakMap();
const tiers=Object.freeze([
 Object.freeze({level:0,specGap:0,shoulder:900,poseLimit:20,batch:6,batchPixels:512*1024,planMs:150}),
 Object.freeze({level:1,specGap:65,shoulder:640,poseLimit:9,batch:3,batchPixels:256*1024,planMs:190}),
 Object.freeze({level:2,specGap:130,shoulder:480,poseLimit:5,batch:2,batchPixels:160*1024,planMs:225})
]);
export function observeRailwayFrame(t,elapsed,now=performance.now(),target=globalThis.wildboundHandheld?.enabled?(globalThis.wildboundHandheld.targetFps||30):60){
 if(!t?.design?.wildLands||t.preparing||!Number.isFinite(elapsed)||elapsed<=0)return;
 let s=samples.get(t);
 if(!s||elapsed>=1||now-s.at>1500){s={debt:0,level:0,at:now};samples.set(t,s);if(elapsed>=1)return;}
 s.at=now;
 const ms=elapsed*1000,ideal=1000/Math.max(24,Math.min(60,target));
 s.debt=Math.max(0,Math.min(24,s.debt+(ms>Math.max(50,ideal*1.65)?4:ms>ideal*1.3?2:ms<ideal*1.08?-1:0)));
 // Multiple misses enter pressure; sustained headroom releases it slowly.
 if(s.level===0&&s.debt>=8)s.level=1;
 if(s.level===1&&s.debt>=16)s.level=2;
 if(s.level===2&&s.debt<=9)s.level=1;
 if(s.level===1&&s.debt<=2)s.level=0;
}
export function railwayWorkBudget(t,now=performance.now()){
 const s=samples.get(t);return !t?.preparing&&s&&now-s.at<1200?tiers[s.level]:tiers[0];
}
// Earliest intersection of a moving camera rectangle with a static tile.
// A swept rectangle corridor (not the huge diagonal bounding box) keeps
// truly approaching floor/water/regions ahead of unrelated speculation.
export function railwayArrival(bounds,x,y,size,vx,vy,horizon=2.5){
 let enter=0,leave=horizon;
 for(const [lo,hi,q,v]of [[bounds.left,bounds.right,x,vx],[bounds.top,bounds.bottom,y,vy]]){
  if(Math.abs(v)<1){if(q+size<=lo||q>=hi)return Infinity;continue;}
  const a=(q-hi)/v,b=(q+size-lo)/v;
  enter=Math.max(enter,Math.min(a,b));leave=Math.min(leave,Math.max(a,b));
  if(enter>leave)return Infinity;
 }
 return enter<=horizon&&leave>=0?enter:Infinity;
}
export const railwaySpeculative=(stream,job)=>job.priority<160&&!stream.pinned.has(job.key)&&(job.args.prefetch||stream.baseline.has(job.key));
