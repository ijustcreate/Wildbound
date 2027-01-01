// A bounded route around a nearby obstruction. This is a fallback for real
// actor footprints, not the global planner; all returned edges sample the
// same collision predicate the walker owns. No simulation state or saves.
const offsets=[16,24,32,48,64,88];
export function boundedSideRoute(a,b,blocked,limit=192,preferred=1){
 const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);
 if(!Number.isFinite(d)||d<8||d>limit||blocked(b.x,b.y))return [];
 const nx=-dy/d,ny=dx/d;
 let used=1;const closed=(x,y)=>++used>224||blocked(x,y);
 const open=(p,q)=>{const n=Math.max(1,Math.ceil(Math.hypot(q.x-p.x,q.y-p.y)/3));for(let i=1;i<=n;i++)if(closed(p.x+(q.x-p.x)*i/n,p.y+(q.y-p.y)*i/n))return false;return true;};
 for(const offset of offsets){
  if(used>=224)break;
  for(const sign of [preferred,-preferred]){
   const x=nx*offset*sign,y=ny*offset*sign,s={x:a.x+x,y:a.y+y},t={x:b.x+x,y:b.y+y};
   if(closed(s.x,s.y)||closed(t.x,t.y)||!open(a,s)||!open(s,t)||!open(t,b))continue;
   // Keep the exact checked turn points, allowing a diagonal only when the
   // shorter edge is collision-clear. This adapts to root/rock curvature.
   // A blocked *body* may occupy an otherwise open direct ray. Keep
   // the actual side route in that case; do not collapse it into the jam.
   if(open(a,b))return [s,t,{x:b.x,y:b.y}];
   const points=[];if(!open(a,t))points.push(s);
   if(!open(points.at(-1)||a,b))points.push(t);
   return [...points,{x:b.x,y:b.y}];
  }
 }
 return [];
}
