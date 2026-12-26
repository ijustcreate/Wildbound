const TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const ease=v=>v*v*(3-2*v),mix=(a,b,t)=>a+(b-a)*t;
const wrap=v=>Math.atan2(Math.sin(v),Math.cos(v));
const hash=(x,y)=>{const n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n);};
const angle=(x,y)=>Math.atan2(y,x);
const SPEED=96,TURN=1.35;
// Sample the actual unbroken beach-rock crown, not the prop's center marker.
// beach-props uses this identical seed-based cliff vertical scale.
export function pelicanRockPerch(p){
 if(!p?.coastal||p.kind!=='rock'||p.size<125||p.depleted||p.chipped||p.harvest)return null;
 const rootY=p.rootY??p.y+p.size*.19,seed=hash(p.artSourceX??p.x,p.artSourceRootY??rootY);
 const vertical=p.beachCliff?.76+.26*hash(seed,4):1;
 return {id:p.id,x:p.x,y:rootY,height:(p.beachCliff?59:31)*p.size/96*vertical};
}
function orbitTarget(a,s){
 const t=s.orbit,along=Math.cos(t)*170,off=Math.sin(t)*96;
 return {x:a.homeX+a.tx*along+a.ty*off,y:a.homeY+a.ty*along-a.tx*off};
}
function face(a,s,heading){
 s.heading=heading;a.faceX=Math.cos(heading);a.faceY=Math.sin(heading);
}
function startFlight(a,s){
 s.mode='flight';s.elapsed=0;s.nextPerch=14+(a.phase%TAU)*2.5;s.rock=null;
}
function approach(a,s,rock){
 s.mode='approach';s.elapsed=0;s.rock=rock;
 const dx=rock.x-a.x,dy=rock.y-a.y,d=Math.hypot(dx,dy);
 s.from={x:a.x,y:a.y,height:a.flightHeight};
 // Bézier's starting tangent continues the bird's velocity. Ease into a
 // landing from above, with the final tangent aligned over the stone crown.
 s.duration=clamp(d/78+1.1,1.5,5.5);
 const thrust=Math.min(95,s.duration*SPEED/3);
 s.c1={x:a.x+a.faceX*thrust,y:a.y+a.faceY*thrust};
 const reach=Math.min(55,d*.25),heading=angle(dx,dy);
 s.c2={x:rock.x-Math.cos(heading)*reach,y:rock.y-Math.sin(heading)*reach};
}
function cubic(a,b,c,d,t){const u=1-t;return u*u*u*a+3*u*u*t*b+3*u*t*t*c+t*t*t*d;}
export function tickPelicanFlight(a,dt,rocks=[]){
 dt=clamp(dt,0,.1);
 let s=a.pelicanFlight;
 if(!s){s=a.pelicanFlight={mode:'flight',elapsed:0,orbit:a.phase||0,heading:angle(a.tx||1,a.ty||0),speed:SPEED,nextPerch:9+(a.phase||0)*2};a.flightHeight=66;face(a,s,s.heading);}
 s.elapsed+=dt;
 const live=s.rock&&rocks.find(r=>r.id===s.rock.id);
 if(live&&!pelicanRockPerch(live)){s.mode='takeoff';s.elapsed=0;s.fromHeight=a.flightHeight;s.speed=0;s.rock=null;}
 const oldX=a.x,oldY=a.y;
 if(s.mode==='perched'){
  a.x=s.rock.x;a.y=s.rock.y;a.flightHeight=s.rock.height;
  a.moving=false;a.animationAction='idle';delete a.playerFrame;
  if(s.elapsed>=s.perchFor){s.mode='takeoff';s.elapsed=0;s.fromHeight=a.flightHeight;s.speed=0;}
  return;
 }
 if(s.mode==='approach'){
  const t=clamp(s.elapsed/s.duration,0,1),r=s.rock;
  a.x=cubic(s.from.x,s.c1.x,s.c2.x,r.x,t);a.y=cubic(s.from.y,s.c1.y,s.c2.y,r.y,t);
  const safe=Math.max(s.from.height,r.height+24);
  // Climb first if the selected cliff is taller than the cruise altitude.
  a.flightHeight=t<.44?mix(s.from.height,safe,ease(t/.44)):mix(safe,r.height,ease((t-.44)/.56));
  if(t>=1){a.flightHeight=r.height;a.x=r.x;a.y=r.y;s.mode='perched';s.elapsed=0;s.perchFor=5+(a.phase%TAU)*.75;a.moving=false;a.animationAction='idle';delete a.playerFrame;return;}
 }else if(s.mode==='takeoff'){
  const t=clamp(s.elapsed/1.4,0,1);s.speed=SPEED*ease(t);
  a.x+=a.faceX*s.speed*dt;a.y+=a.faceY*s.speed*dt;
  a.flightHeight=mix(s.fromHeight,Math.max(82,s.fromHeight+24),ease(t));
  if(t>=1)startFlight(a,s);
 }else{
  // Constant forward speed, look-ahead steering around a broad shoreline
  // ellipse. The bounded yaw rate avoids flip-flopping at the old sine apex.
  s.orbit+=dt*.48;
  const target=orbitTarget(a,s);
  if(Math.hypot(target.x-a.x,target.y-a.y)<55)s.orbit+=dt*.35;
  const heading=angle(target.x-a.x,target.y-a.y);
  face(a,s,s.heading+clamp(wrap(heading-s.heading),-TURN*dt,TURN*dt));
  s.speed=mix(s.speed,SPEED,Math.min(1,dt*2));
  a.x+=a.faceX*s.speed*dt;a.y+=a.faceY*s.speed*dt;
  const altitude=76+Math.sin(s.orbit*1.8)*11;
  a.flightHeight=mix(a.flightHeight,altitude,Math.min(1,dt*1.3));
  if(s.elapsed>s.nextPerch){
   const candidates=rocks.map(pelicanRockPerch).filter(r=>r&&Math.hypot(r.x-a.homeX,r.y-a.homeY)<410&&Math.hypot(r.x-a.x,r.y-a.y)<320);
   const rock=candidates.sort((l,r)=>Math.hypot(l.x-a.x,l.y-a.y)-Math.hypot(r.x-a.x,r.y-a.y))[0];
   if(rock)approach(a,s,rock);else s.nextPerch=s.elapsed+7;
  }
 }
 if(s.mode==='approach'&&Math.hypot(a.x-oldX,a.y-oldY)>.001){
  const desired=angle(a.x-oldX,a.y-oldY);face(a,s,s.heading+clamp(wrap(desired-s.heading),-2.1*dt,2.1*dt));
 }
 a.moving=true;a.animationAction='fly';
 s.wingAge=(s.wingAge||0)+dt;
 // A few decisive wingbeats followed by extended-wing glides. Use the
 // existing native fly clip's neutral extended-wing sample; no new sprite.
 const beat=s.wingAge%5,gliding=s.mode==='flight'&&beat>=2||s.mode==='approach'&&s.elapsed>s.duration*.35;
 a.playerFrame=gliding?0:(s.mode==='flight'?beat:s.wingAge)*6%12;
 // Preserve the phase as a diagnostic and keep the original animator.
 s.gliding=gliding;
}
export function pelicanShadow(c,a){
 const perched=a.pelicanFlight?.mode==='perched',h=a.flightHeight||0;
 c.save();c.globalAlpha*=perched?.24:clamp(.30-h*.0018,.08,.21);
 c.fillStyle='#1c3838';c.beginPath();
 c.ellipse(Math.round(a.x+2),Math.round(a.y-(perched?h:0)+3),perched?8:16-h*.035,perched?3:5-h*.009,0,0,TAU);c.fill();c.restore();
}

