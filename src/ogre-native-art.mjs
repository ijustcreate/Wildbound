import {projectPoint} from './player-motion.mjs';
import {solveTwoBone} from './ik.mjs';
import {pixelPolygon,pixelLine} from './pixel-shapes.mjs';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const ease=t=>{t=clamp(t);return t*t*(3-2*t);};
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),scale=(a,s)=>a.map(x=>x*s),mix=(a,b,t)=>add(scale(a,1-t),scale(b,t)),norm=v=>scale(v,1/(Math.hypot(...v)||1)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const skin={ink:'#38282a',base:'#ba754b',light:'#da945e',shine:'#edb477',dark:'#774536'};
const wood={ink:'#342c2c',base:'#72513e',light:'#a37a4e',shine:'#c5a16c',dark:'#4e392e'};
const hide={ink:'#36282a',base:'#5d4a3a',light:'#8d7150',shine:'#b69865',dark:'#41362f'};
const bone='#e5d4ad';
export function ogreClubPose(p,action,t){
 const h=p.handR,fore=norm(sub(h,p.elbowR));
 // The shaft passes through the same closed right fist in every pose. A
 // raised backswing rolls down into a forward contact then rests naturally.
 let angle=action==='windup'||action==='special'?-0.22-1.45*t:action==='attack'?-1.55+2.65*t:action==='recover'?1.05-0.95*t:.09+fore[1]*.28;
 if(action==='death')angle=.95;
 let dir=norm([fore[0]*.25,.25+Math.cos(angle),-Math.sin(angle)]);
 if(action==='club_hold')dir=norm([.06,-.25+.20*t,.65+.35*t]);
 if(action==='club_slam'){const a=-Math.PI*.5+Math.PI*.83*t;dir=norm([.04,Math.cos(a)+.15,-Math.sin(a)]);}
 if(action==='club_swipe'){const a=-1.34+2.64*t;dir=norm([Math.sin(a),Math.cos(a),.16+.16*Math.sin(t*Math.PI)]);}
 return {grip:h,base:add(h,scale(dir,-4)),tip:add(h,scale(dir,22)),axis:dir};
}
export function ogreArtPose(source,action,t){
 const p=Object.fromEntries(Object.entries(source).map(([k,v])=>[k,v.slice()]));
 // Re-proportion the existing editable heavy rig; rest follows the
 // agreed cyclops concept with a real pelvis, long thighs/shins, plantigrade
 // feet and seated shoulder cuffs. Only renderer pose changes, not collision.
 const moving=['walk','run'].includes(action),stride=action==='run'?8.0:5.5;
 const crouch=action==='club_slam'?4.0*Math.sin(Math.PI*clamp(t)):(action==='special'||action==='windup')?1.2*Math.sin(Math.PI*clamp(t)):0;
 const lift=action==='death'?0:4.5-crouch,phase=((t%1)+1)%1;
 for(const [k,v]of Object.entries(p))if(!/^(foot|knee|hip)/.test(k))v[2]+=lift;
 const support=(u)=>u<.66?[(.5-u/.66)*stride,0]:[(-.5+(u-.66)/.34)*stride,Math.sin((u-.66)/.34*Math.PI)*(action==='run'?2.1:1.3)];
 for(const [side,sign]of [['L',-1],['R',1]]){
  const hip=p['hip'+side],foot=p['foot'+side],sh=p['shoulder'+side],el=p['elbow'+side],hand=p['hand'+side];
  hip[0]=sign*6.7;hip[2]+=lift;const cycle=(phase+(sign>0?.5:0))%1,[dy,dz]=moving?support(cycle):[0,0];
  if(action!=='death'){
   foot[0]=sign*7.3;foot[1]=moving?hip[1]+3+dy:hip[1]+3;foot[2]=1+dz;
   const upper=9.2,lower=9.2,v=sub(foot,hip),len=Math.min(upper+lower-.02,Math.hypot(...v)||.001),u=norm(v),ahead=[0,1,0],dot=u[1],bend=norm(sub(ahead,scale(u,dot))),mid=add(hip,add(scale(u,len/2),scale(bend,Math.sqrt(Math.max(0,upper*upper-len*len/4)))));
   p['knee'+side]=mid;
  }
  sh[0]+=sign*1.7;el[0]+=sign*.85;hand[0]+=sign*.6;
  if(moving){const swing=-dy*.65;hand[1]+=swing;el[1]+=swing*.38;hand[2]+=Math.abs(dy)*.10;}
 }
 if(action==='club_hold'||action==='club_slam'){
  const rise=action==='club_hold'?Math.min(1,t*1.4):1-Math.min(1,t*1.28),head=p.head,body=p.chest;
  const h=[body[0]+1.5,body[1]+4+13*(1-rise),head[2]+10*rise-10*(1-rise)];
  for(const side of ['R','L']){
   const target=side==='R'?h:add(p.handR,scale(ogreClubPose(p,action,t).axis,-3.2));
   const a=p['shoulder'+side],b=p['elbow'+side],old=p['hand'+side],lengths=[Math.hypot(...sub(a,b)),Math.hypot(...sub(b,old))],fit=solveTwoBone(a,b,old,target,lengths);
   p['elbow'+side]=fit.mid;p['hand'+side]=fit.end;
  }
 }
 return p;
}
function paintOgreNative(c,model,p,d,action,t){
 const P=x=>projectPoint(x,d),poly=(v,ink)=>pixelPolygon(c,v.map(P),ink),line=(a,b,ink,w=1)=>pixelLine(c,P(a),P(b),ink,w),q=[];
 const queue=(v,fn,bias=0)=>q.push({z:P(v).depth+bias,fn});
 function limb(a,b,w1,w2,colors=skin,bias=0,detail){
  const f=norm(sub(b,a)),s=norm(cross(f,Math.abs(f[2])>.9?[0,1,0]:[0,0,1])),u=norm(cross(s,f));
  const ring=(v,w)=>[[.7,1],[-.7,1],[-1,0],[-.7,-1],[.7,-1],[1,0]].map(([x,z])=>add(v,add(scale(s,x*w),scale(u,z*w*.80))));
  const r1=ring(a,w1),r2=ring(b,w2);
  queue(mix(a,b,.5),()=>{
   // Depth-sorted convex faceted cross-sections; each limb uses connected
   // outline, muscle faces and a one-pixel lit ridge, not separate balls.
   const pts=[...r1,...r2].map(P).sort((a,b)=>a.x-b.x||a.y-b.y),turn=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x),lo=[],hi=[];
   for(const v of pts){while(lo.length>1&&turn(lo.at(-2),lo.at(-1),v)<=0)lo.pop();lo.push(v);}for(const v of pts.slice().reverse()){while(hi.length>1&&turn(hi.at(-2),hi.at(-1),v)<=0)hi.pop();hi.push(v);}const h=lo.slice(0,-1).concat(hi.slice(0,-1));if(h.length<3)return;
   const m=h.reduce((a,b)=>({x:a.x+b.x/h.length,y:a.y+b.y/h.length}),{x:0,y:0});
   pixelPolygon(c,h.map(v=>{const n=Math.hypot(v.x-m.x,v.y-m.y)||1;return{x:v.x+(v.x-m.x)/n*.8,y:v.y+(v.y-m.y)/n*.8}}),colors.ink);
   pixelPolygon(c,h,colors.base);
   const strips=r1.map((v,i)=>{const j=(i+1)%r1.length,pts=[r1[i],r1[j],r2[j],r2[i]];return {pts,i,z:pts.reduce((s,v)=>s+P(v).depth/4,0)};});
   for(const strip of strips.sort((a,b)=>a.z-b.z))poly(strip.pts,strip.i===0?colors.light:strip.i===2||strip.i===3?colors.dark:colors.base);
   if(detail)detail(a,b,s,u);
  },bias);
 }
 const body=p.chest,waist=p.pelvis;
 for(const side of ['L','R']){
  const hip=p['hip'+side],knee=p['knee'+side],foot=p['foot'+side],shoulder=p['shoulder'+side],elbow=p['elbow'+side],hand=p['hand'+side];
  limb(hip,knee,6.25,4.5,skin,0,(a,b,s,u)=>line(mix(a,b,.28),mix(a,b,.73),skin.light,.8));limb(mix(hip,knee,.90),foot,4.5,3.8);limb(add(foot,[0,-1,1]),add(foot,[0,6,.7]),4.15,3.65,skin,.15,(a,b,s,u)=>{for(const x of [-2.5,0,2.5])line(add(b,[x,-1,1]),add(b,[x,1,1]),skin.dark,.7);line(add(a,[-2,1,2]),add(b,[-1,-2,1]),skin.shine,.7);});
  const root=mix(body,shoulder,.76),jointed={...skin,ink:skin.dark};
  limb(root,mix(shoulder,elbow,.38),8.2,6.9,jointed,.05);
  limb(shoulder,elbow,7.5,5.3,jointed,.1);limb(mix(shoulder,elbow,.88),hand,5.45,4.2,jointed,.12,(a,b,s,u)=>line(mix(a,b,.3),mix(a,b,.72),skin.light,.85));limb(add(hand,[0,0,1]),add(hand,[0,2,-1]),4.2,3.2,skin,.3);
  // A shoulder cap shares the torso colour ramp, covering the internal seam.
  queue(root,()=>{line(mix(body,shoulder,.72),mix(shoulder,elbow,.19),skin.base,7);line(mix(body,shoulder,.78),mix(shoulder,elbow,.13),skin.light,2);},.28);
 }
 limb(waist,body,11.7,13.8,skin,0,(a,b,s,u)=>{
  for(const sign of [-1,1]){const p=mix(a,b,.73);line(add(p,[sign*3,4,0]),add(p,[sign*8,3,1]),skin.light,.9);line(add(p,[sign*1,-5,1]),add(p,[sign*7,-5,-2]),skin.dark,.7);}
 });
 // Large hanging belly laid over the ribcage, a simple leather loincloth
 // cinched around the pelvis with a front and back hem. Real depth sorting.
 limb(add(waist,[0,3,0]),add(body,[0,4,-1]),10.4,10.8,{...skin,base:'#c58a58',dark:'#986346'},.6);
 for(const sign of [-1,1]){
  const h=waist,f=sign*6;
  queue(add(h,[0,f,-1]),()=>{
   poly([add(h,[-9,f,2]),add(h,[9,f,2]),add(h,[7,f,-7]),add(h,[1,f+sign,-10]),add(h,[-7,f,-8])],hide.ink);
   poly([add(h,[-7,f+sign,1]),add(h,[7,f+sign,1]),add(h,[6,f+sign,-6]),add(h,[3,f+sign,-4]),add(h,[1,f+sign,-9]),add(h,[-2,f+sign,-6]),add(h,[-5,f+sign,-8]),add(h,[-6,f+sign,-5])],hide.base);
   line(add(h,[-7,f+sign,0]),add(h,[7,f+sign,0]),hide.light,1.5);line(add(h,[-8,f+sign,2]),add(h,[8,f+sign,2]),hide.dark,1.0);
   line(add(h,[-2,f+sign,-1]),add(h,[-1,f+sign,-6]),hide.dark);
   if(sign===1){const p=P(add(h,[0,f+sign,1]));c.fillStyle=bone;c.fillRect(Math.round(p.x)-1,Math.round(p.y)-1,3,2);}
  },.6);
 }
 const neck=p.neck||mix(body,p.head,.4),h=p.head;
 limb(body,neck,6.0,4.6);limb(neck,h,4.5,5.3);
 queue(h,()=>{
  const v=(x,y,z)=>add(h,[x,y,z]),frontness=Math.cos(d*Math.PI/4);
  // Original Garrlok cyclops identity: strong jaw, brow, small central horn,
  // single inset eye, thick cheek silhouette and asymmetric broken tusk.
  const head=[v(-6,-2,-4),v(-8,-1,0),v(-7,0,5),v(-4,1,7),v(4,1,7),v(7,0,5),v(8,-1,0),v(6,1,-4),v(3,3,-6),v(-3,3,-6)];
  const opposite=head.map(x=>add(x,[0,-5,0]));const pts=[...head,...opposite].map(P);
  // Two solid projected faces plus side shell; no through holes toward rear.
  poly(opposite,skin.ink);poly(opposite.map(x=>mix(add(h,[0,-5,0]),x,.88)),skin.dark);
  for(let i=0;i<head.length;i++){const j=(i+1)%head.length;poly([opposite[i],opposite[j],head[j],head[i]],skin.ink);poly([opposite[i],opposite[j],head[j],head[i]].map(x=>mix(add(h,[0,-2.5,0]),x,.91)),i<5?skin.base:skin.dark);}
  if(frontness>-.5){poly(head,skin.ink);poly(head.map(x=>mix(h,x,.87)),skin.base);}
  poly([v(-5,-1,4),v(-3,0,6),v(2,0,6),v(5,0,3),v(4,2,1),v(-4,2,2)],skin.light);
  const horn=[v(-2,2,5),v(1,2,5),v(2,1,10),v(0,-1,12),v(-1,0,8)];poly(horn,skin.ink);poly(horn.map(x=>mix(v(0,2,7),x,.7)),wood.light);
  if(frontness>-.5){
   poly([v(-5,4,2),v(-3,5,4),v(3,5,4),v(5,4,2),v(3,5,0),v(-3,5,0)],skin.ink);
   poly([v(-3.5,5.5,2),v(-2.3,5.5,3.4),v(2.3,5.5,3.4),v(3.5,5.5,1),v(2.1,5.5,.2),v(-2.2,5.5,.2)],bone);line(v(-3.6,5.6,3.5),v(3.5,5.6,3.5),skin.dark,.8);
   const eye=P(v(0,5.7,1.6));c.fillStyle='#ad7c39';c.fillRect(Math.round(eye.x)-1,Math.round(eye.y)-1,2,2);c.fillStyle=skin.ink;c.fillRect(Math.round(eye.x),Math.round(eye.y),1,1);
   line(v(-4.5,5,-2.7),v(4.5,5,-2.7),skin.ink,2.1);line(v(-2.8,5.3,-3.1),v(2.8,5.3,-3.1),bone,.8);line(v(-5,4,0),v(-6,3,-2),skin.dark,.8);line(v(5,4,0),v(6,3,-2),skin.dark,.8);
   for(const side of [-1,1])poly([v(side*4,4,-4),v(side*2.5,4.5,-4),v(side*3.6,5.2,side===1?-1:-.25)],bone);
  }else line(v(-3,-4,4),v(3,-4,4),skin.dark,1);
 },1.6);
 const club=ogreClubPose(p,action,t),shaftMid=mix(club.base,club.tip,.63);
 limb(club.base,shaftMid,1.8,2.9,wood,1);
 limb(shaftMid,club.tip,3.5,5.8,wood,1.4,(a,b,s,u)=>{
  for(const t of [.20,.50,.76]){const v=mix(a,b,t),n=2.7+t*1.1;line(add(v,scale(s,-n)),add(v,scale(s,n)),wood.dark,1);}
  line(mix(a,b,.2),mix(a,b,.85),wood.shine,1);
 });
 // Fist wraps the handle, not painted permanently behind/in front of the whole
 // actor. This near-grip pass only redraws knuckles.
 queue(club.grip,()=>{const h=P(club.grip);c.fillStyle=skin.ink;c.fillRect(Math.round(h.x)-3,Math.round(h.y)-2,6,4);c.fillStyle=skin.base;c.fillRect(Math.round(h.x)-2,Math.round(h.y)-2,5,3);for(const x of [-2,0,2]){c.fillStyle=skin.light;c.fillRect(Math.round(h.x)+x,Math.round(h.y)-2,1,1);}},2);
 if(action==='club_hold'||action==='club_slam')queue(p.handL,()=>{const h=P(p.handL);c.fillStyle=skin.dark;c.fillRect(Math.round(h.x)-2,Math.round(h.y)-2,5,4);c.fillStyle=skin.base;c.fillRect(Math.round(h.x)-2,Math.round(h.y)-1,4,3);c.fillStyle=skin.light;c.fillRect(Math.round(h.x)-1,Math.round(h.y)-1,2,1);},2);
 q.sort((a,b)=>a.z-b.z);for(const j of q)j.fn();
 return club;
}

let sharpOgreSurface;
export function drawOgreNative(c,model,p,d,action,t){
 const canvas=sharpOgreSurface??=(typeof OffscreenCanvas==='function'?new OffscreenCanvas(256,256):document.createElement('canvas'));if(canvas.width!==256||canvas.height!==256)canvas.width=canvas.height=256;
 const pen=canvas.getContext('2d');pen.setTransform(1,0,0,1,0,0);pen.clearRect(0,0,256,256);pen.setTransform(2,0,0,2,128,128);pen.__humanoidDetail=true;
 const club=paintOgreNative(pen,model,p,d,action,t);pen.__humanoidDetail=false;c.save();c.imageSmoothingEnabled=false;c.drawImage(canvas,-64,-64,128,128);c.restore();return club;
}
