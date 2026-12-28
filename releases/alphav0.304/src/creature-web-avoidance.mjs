import {webClosestPoint,webDistance,webPathDistance,webReach} from './spider-colony-webs.mjs';
// Soft, local AI-only avoidance. Physical web movement drag remains independent.
const CELL=256,LOOK=28,cache=new WeakMap(),steering=new WeakMap();
const exempt=new Set(['spider','tarantula','baby_spider','bat','bee','wasp','tsetse','dragonfly','fairy','bird','pelican','raven','crow','grave_moth','butterfly','spider_egg']);
function index(g){
 const webs=g.webs;if(!webs?.length)return null;
 const tick=Math.floor((g.time||0)*4);
 let info=cache.get(g);if(info?.webs===webs&&info.count===webs.length&&info.tick===tick)return info.buckets;
 const buckets=new Map();
 for(const w of webs){
  if(w.clearStartedAt!=null||!Number.isFinite(w.radius)||w.radius<=0)continue;
  // Radius grows very slowly; an extra four units cover the short cache life.
  const r=w.radius+LOOK+48;
  for(let y=Math.floor((w.y-r)/CELL);y<=Math.floor((w.y+r)/CELL);y++)
   for(let x=Math.floor((w.x-r)/CELL);x<=Math.floor((w.x+r)/CELL);x++){
    const id=x+':'+y;if(!buckets.has(id))buckets.set(id,[]);buckets.get(id).push(w);
   }
 }
 cache.set(g,{webs,count:webs.length,tick,buckets});return buckets;
}
const score=(a,w,ux,uy,look)=>{
 const x=w.x-a.x,y=w.y-a.y,t=Math.max(0,Math.min(look,x*ux+y*uy));
 return Math.hypot(x-ux*t,y-uy*t);
};
export function steerAroundCreatureWeb(g,a,dx,dy,radius=8,clear=()=>true){
 const length=Math.hypot(dx,dy);
 if(!length||length>40||!a.kind||exempt.has(a.kind)||a.flying||a.flightHeight||a.roostHeight||
    a.impFlightHeight||a.succubusFlightHeight||a.jumpHeight>2||a.vehicleId||a.trainRide||
    a.hp<=0||a.state==='snared'||a.state==='attack'||a.state==='charge'||a.state==='dash')return null;
 const candidates=index(g)?.get(Math.floor(a.x/CELL)+':'+Math.floor(a.y/CELL));if(!candidates?.length)return null;
 const ux=dx/length,uy=dy/length,look=LOOK+length;
 let hit=null,nearest=Infinity;
 for(const w of candidates){
  if(w.clearStartedAt!=null)continue;
  const safe=webReach(w)+Math.min(38,radius)+4,d=webDistance(w,a.x,a.y),s=w.wildColonyLink?webPathDistance(w,a.x,a.y,a.x+ux*look,a.y+uy*look):score(a,w,ux,uy,look);
  if(s>=safe||d>safe+look||d>=safe&&s>=d-.1)continue;
  const priority=d-safe;if(priority<nearest){nearest=priority;hit={w,d,safe};}
 }
 if(!hit){steering.delete(a);return null;}
 const {w,d,safe}=hit,near=webClosestPoint(w,a.x,a.y),reach=webReach(w);
 const span=w.wildColonyLink?Math.hypot(w.bx-w.ax,w.by-w.ay):0;
 const sign=(Number(a.id)||0)%2?1:-1;
 const rx=d>.001?(a.x-near.x)/d:span>1e-6?(w.by-w.ay)/span*sign:ux,ry=d>.001?(a.y-near.y)/d:span>1e-6?-(w.bx-w.ax)/span*sign:uy;
 // Legacy actors may already be inside: head toward the nearest edge, not
 // along its perimeter. Outside, choose and remember the tangent until clear.
 const tangent= -ry*ux+rx*uy;
 const prior=steering.get(a),preferred=prior?.w===w?prior.side:Math.abs(tangent)>.08?Math.sign(tangent):(Number(a.id)||0)%2?1:-1;
 for(const side of [preferred,-preferred]){
  const push=d<reach ? 1.2 : d<safe ? .35 : -.04;
  const tx=-ry*side+rx*push,ty=rx*side+ry*push;
  const vx=d<reach ? rx+.3*tx:tx,vy=d<reach?ry+.3*ty:ty,n=Math.hypot(vx,vy)||1;
  const sx=vx/n,sy=vy/n;
  if(!clear(a.x+sx*Math.min(12,look),a.y+sy*Math.min(12,look)))continue;
  steering.set(a,{w,side});return {dx:sx*length,dy:sy*length};
 }
 // Never turn a soft preference into an impassable corridor.
 return null;
}
