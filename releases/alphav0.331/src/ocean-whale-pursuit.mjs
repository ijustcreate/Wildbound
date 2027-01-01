const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const delta=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
export const WHALE_PURSUIT=Object.freeze({speed:49,breachSpeed:69,commitDistance:66,settleAge:2.4,escapeDistance:405,timeout:19,swallowAt:1.12,breachTimeout:1.8});
function wetLine(water,x,y,tx,ty){
 const n=Math.max(1,Math.ceil(Math.hypot(tx-x,ty-y)/24));
 for(let i=1;i<=n;i++)if(!water(x+(tx-x)*i/n,y+(ty-y)*i/n))return false;
 return true;
}
/** Spawn away from the swimmer's course, in genuinely connected deep water.
 * No fake dry fallback; a narrow/invalid inlet simply cannot host a whale. */
export function initialWhalePursuit(p,water=()=>true){
 const heading=Math.atan2(p.faceY||0,p.faceX||1);
 // Offset behind and beside the swimmer, favor a readable horizontal entry.
 const offsets=[Math.PI,Math.PI*.78,-Math.PI*.78,Math.PI*.5,-Math.PI*.5,0];
 for(const radius of [252,220,184])for(const turn of offsets){
  const bearing=heading+turn,x=p.x+Math.cos(bearing)*radius,y=p.y+Math.sin(bearing)*radius;
  if(water(x,y)&&wetLine(water,x,y,p.x,p.y))return {x,y,angle:Math.atan2(p.y-y,p.x-x),speed:18,spawnDistance:radius};
 }
 return null;
}
/** Water-constrained local pursuit, with committed heading on breach.
 * Normal swimming is 133*.58=77.14 world px/s; even joystick walking is
 * 55.5 px/s. This approach is intentionally below both speeds. */
export function steerOceanWhale(hunt,p,dt,{retreat=false,water=()=>true}={}){
 const dx=p.x-hunt.x,dy=p.y-hunt.y,d=Math.hypot(dx,dy),breach=hunt.phase==='breach';
 const face=Math.atan2(dy,dx);
 if(!Number.isFinite(hunt.angle))hunt.angle=face;
 const limit=breach?2.4:1.55;
 const target=retreat?0:Math.min(breach?WHALE_PURSUIT.breachSpeed:WHALE_PURSUIT.speed,d*2);
 const speed=Number.isFinite(hunt.speed)?Math.max(0,hunt.speed):0;
 hunt.speed=speed+(target-speed)*(1-Math.exp(-dt*(retreat?1.4:2.6)));
 const desired=retreat?hunt.angle:hunt.angle+clamp(delta(face,hunt.angle),-dt*limit,dt*limit);
 const step=Math.min(hunt.speed*dt,retreat?Infinity:Math.max(0,d-(breach?12:0)));
 // Probe just ahead, then prefer a shallow clockwise/counterclockwise
 // deflection; never cross dry cells to reach a later wet endpoint.
 for(const offset of [0,.25,-.25,.5,-.5]){
  const angle=hunt.angle+clamp(delta(desired+offset,hunt.angle),-dt*limit,dt*limit);
  const x=hunt.x+Math.cos(angle)*step,y=hunt.y+Math.sin(angle)*step;
  if(step>0&&wetLine(water,hunt.x,hunt.y,x,y)&&water(x,y)){hunt.x=x;hunt.y=y;hunt.angle=angle;return d;}
 }
 hunt.angle=desired;hunt.speed*=.68;return d;
}
