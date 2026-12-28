const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const delta=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
/** Local ocean pursuit. Heading is actual swim direction, never an
 * arbitrary orbit phase. Speed approaches its target with inertia. */
export function steerOceanWhale(hunt,p,dt,{retreat=false,water=()=>true}={}){
 const dx=p.x-hunt.x,dy=p.y-hunt.y,d=Math.hypot(dx,dy);
 const age=hunt.age||0,rise=clamp((age-13.5)/4,0,1);
 if(!Number.isFinite(hunt.angle))hunt.angle=Math.atan2(dy,dx);
 // Approach the swimmer's current course, but gradually reduce the
 // stand-off before the telegraphed jaws actually arrive.
 const desiredDistance=rise?0:150-74*clamp((age-3)/10.5,0,1);
 const face=Math.atan2(dy,dx);
 const error=Math.max(0,d-desiredDistance);
 const wanted=retreat?0:Math.min(rise?125:105,error*(rise?1.9:1.2));
 const speed=Number.isFinite(hunt.speed)?hunt.speed:0;
 hunt.speed=speed+(wanted-speed)*(1-Math.exp(-dt*(retreat?1.5:2.2)));
 if(!retreat&&d>5)hunt.angle+=clamp(delta(face,hunt.angle),-dt*(rise?2.25:1.45),dt*(rise?2.25:1.45));
 const step=Math.min(hunt.speed*dt,retreat?Infinity:Math.max(0,error));
 const x=hunt.x+Math.cos(hunt.angle)*step,y=hunt.y+Math.sin(hunt.angle)*step;
 if(step>0&&water(x,y)){hunt.x=x;hunt.y=y;}
 else if(step>0)hunt.speed*=.75;
 return d;
}
export function initialWhalePursuit(p,water=()=>true){
 const heading=Math.atan2(p.faceY||0,p.faceX||1);
 for(const turn of [Math.PI,Math.PI*.75,-Math.PI*.75,Math.PI*.5,-Math.PI*.5,0]){
  const bearing=heading+turn,x=p.x+Math.cos(bearing)*300,y=p.y+Math.sin(bearing)*300;
  if(water(x,y))return {x,y,angle:bearing+Math.PI,speed:25};
 }
 return {x:p.x+150,y:p.y,angle:Math.PI,speed:0};
}
