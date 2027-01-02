import {hiveBodyMotion} from './bee-hive-motion.mjs';
import {paintWildEye} from './night-wildlife.mjs';
import {projectPoint,facingIndex} from './player-motion.mjs';
const frames=new Map();
// A tiny camera-depth raster is used only while baking the existing frame cache.
// All geometry, including transparent wing struts, uses the same depth origin.
function depthPen(c){
 const pixels=new Map();
 const put=(x,y,depth,color,alpha=1)=>{x=Math.round(x);y=Math.round(y);const key=(x+64)*128+y+64;let list=pixels.get(key);if(!list)pixels.set(key,list=[]);if(alpha<1){const prior=list.find(q=>q.color===color&&q.alpha===alpha);if(prior){prior.depth=Math.max(prior.depth,depth);return;}}list.push({x,y,depth,color,alpha});};
 const line=(a,b,color,width=1,alpha=1)=>{const steps=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y));for(let i=0;i<=steps;i++){const t=i/Math.max(1,steps),x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t,z=a.depth+(b.depth-a.depth)*t;for(let dy=0;dy<width;dy++)for(let dx=0;dx<width;dx++)put(x+dx-Math.floor(width/2),y+dy-Math.floor(width/2),z,color,alpha);}};
 const flush=()=>{c.save();const base=c.globalAlpha;for(const list of pixels.values()){list.sort((a,b)=>a.depth-b.depth);let first=0;for(let i=list.length-1;i>=0;i--)if(list[i].alpha===1){first=i;break;}for(let i=first;i<list.length;i++){const q=list[i];c.globalAlpha=base*q.alpha;rect(c,q.x,q.y,1,1,q.color);}}c.restore();};
 return {put,line,flush};
}
const flapIndex=(time,id)=>((Math.floor(time*24+(Number.isFinite(Number(id))?Number(id):0)*.17)%4)+4)%4;
const rect=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
function line(c,a,b,color,width=1){const steps=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y));for(let i=0;i<=steps;i++)rect(c,a.x+(b.x-a.x)*i/Math.max(1,steps),a.y+(b.y-a.y)*i/Math.max(1,steps),width,width,color);}
function volume(pen,d,center,rx,ry,rz,stripes=false){
 const a=d*Math.PI/4,co=Math.cos(a),si=Math.sin(a),anchor=projectPoint(center,d),lim=Math.ceil(Math.max(rx,ry)+rz+2);
 for(let sy=-lim;sy<=lim;sy++)for(let sx=-lim;sx<=lim;sx++){
  const bx=sx*co,by=-sx*si,bz=-sy,A=si*si/rx**2+co*co/ry**2+.25/rz**2,B=2*(bx*si/rx**2+by*co/ry**2+bz*.5/rz**2),C=bx**2/rx**2+by**2/ry**2+bz**2/rz**2-1,disc=B*B-4*A*C;if(disc<0)continue;
  const depth=(-B+Math.sqrt(disc))/(2*A),x=bx+si*depth,y=by+co*depth,z=bz+.5*depth;
  const dark=stripes&&Math.floor((y+ry)/3)%2===0,light=(-x/rx-y/ry+z/rz*2.5)/3;
  const color=Math.sqrt(disc)/A<1.3?'#2b2528':dark?light>.3?'#4a4243':'#24242a':light>.55?'#f7d884':light>.0?'#dba64c':'#9c672f';
  pen.put(Math.round(anchor.x)+sx,Math.round(anchor.y)+sy,anchor.depth+depth,color);
 }
}
export function drawBeePose(c,actor,time){
 const d=facingIndex(actor.faceX,actor.faceY),flap=flapIndex(time,actor.id),dead=actor.hp<=0,sting=actor.attack>0||actor.state==='sting';
 const p=v=>projectPoint(v,d),pen=depthPen(c);
 // Wing pairs sit behind the fuzzy thorax; four silhouettes beat at 24 Hz.
 if(!dead)for(const side of [-1,1])for(let wing=0;wing<2;wing++){
  const span=[9,13,10,5][flap],root=p([side*3,wing?0:5,12]),tip=p([side*span,wing?-6:9,12+[3,5,1,-1][flap]]);
  pen.line({...root,y:root.y-1},{...tip,y:tip.y-1},'#abc6c5',4,.55);pen.line({...root,depth:root.depth+.05},{...tip,depth:tip.depth+.05},'#dfe9d6',2,.75);pen.line({...root,x:root.x+side,depth:root.depth+.1},{...tip,depth:tip.depth+.1},'#6d9295');
 }
 for(const side of [-1,1])for(let i=0;i<3;i++){
  const swing=dead?2:Math.sin(time*8+i*1.7+side)*1,root=p([side*4,5-i*4,7]),knee=p([side*7,5-i*5+swing,4]),foot=p([side*(dead?5:9),6-i*6+swing,dead?4:2]);pen.line(root,knee,'#3c3030',2);pen.line(knee,foot,'#665142');
 }
 volume(pen,d,[0,-4,sting?7:9],6.5,9,4.5,true);volume(pen,d,[0,6,10],5.5,5,4);
 const head=p([0,12,9]);volume(pen,d,[0,12,9],4,3.5,3);
 for(const side of [-1,1]){
  const eye=p([side*2.5,14,10]);for(let sy=0;sy<2;sy++)for(let sx=0;sx<2;sx++)pen.put(eye.x+sx,eye.y+sy,eye.depth+.4,sx===0&&sy===0?(actor.nightWildEyes?'#f7d784':'#e9f0d4'):'#24252a');
  const base=p([side*2,14,10]),tip=p([side*5,19,11+(dead?-3:Math.sin(time*4+side))]);pen.line(base,tip,'#39302c');pen.put(tip.x,tip.y,tip.depth+.1,'#9c672f');pen.put(tip.x+1,tip.y,tip.depth+.1,'#9c672f');
 }
 const tail=p([0,-12,7]),tip=p([0,-16,sting?2:6]);pen.line(tail,tip,'#33282a',sting?2:1);
 // Tiny chitin/fur highlights, never a luminous or translucent body.
 const collar=p([-2,6,14]);for(let i=0;i<3;i++)pen.put(collar.x+i,collar.y,collar.depth+.4,'#f3d892');pen.flush();
}
export function drawBee(c,a,time,size=34){
 const d=facingIndex(a.faceX,a.faceY),flap=flapIndex(time,a.id),sting=a.attack>0||a.state==='sting',dead=a.hp<=0,key=[d,flap,sting,dead,!!a.nightWildEyes].join(':');let image=frames.get(key);
 if(!image&&globalThis.document){image=document.createElement('canvas');image.width=image.height=64;const ctx=image.getContext('2d');ctx.translate(32,32);drawBeePose(ctx,{...a,id:0},flap/24);if(frames.size>=128)frames.delete(frames.keys().next().value);frames.set(key,image);}
 const launch=a.hp>0?a.hiveLaunch:null,u=launch?Math.max(0,Math.min(1,launch.remaining/.24)):0;
 const x=a.x+(launch?.dx||0)*u*u,y=a.y+(launch?.dy||0)*u*u;
 const lift=(a.beeLift||0)*(1-u)+((launch?.lift)||0)*u;
 const bob=dead?0:Math.round(Math.sin(time*7+(a.id||0))*1.5*(1-u)-lift);
 c.save();c.globalAlpha*=dead?1:Math.max(0,Math.min(1,(1-u)*4))*(a.beeHiveVisibility??1);c.imageSmoothingEnabled=false;
 if(image)c.drawImage(image,Math.round(x-size*2/3),Math.round(y-size*2/3-8+bob),size*4/3,size*4/3);
 else {c.translate(x,y-8+bob);c.scale(size/48,size/48);drawBeePose(c,a,time);}
 c.restore();
}
// Stock skep raster, native 1px silhouettes. Bands follow round projected
// cross-sections rather than horizontal rectangles; two cached flash variants.
const hiveImages=new Map();
const HIVE_PALETTE=['#63442c','#805832','#a2733e','#bb8c4a','#d2a65e','#e7c480','#f2d697'];
function hivePixels(c,flash){
 for(let y=-42;y<=-3;y++){
  const t=(y+42)/39,width=20*Math.pow(Math.sin(Math.PI*t),.59)*(0.83+.23*t);
  const prev=20*Math.pow(Math.max(0,Math.sin(Math.PI*(t-1/39))),.59)*(.83+.23*(t-1/39));
  const next=20*Math.pow(Math.max(0,Math.sin(Math.PI*(t+1/39))),.59)*(.83+.23*(t+1/39));
  for(let x=-Math.floor(width);x<=Math.floor(width);x++){
   const nx=x/Math.max(1,width),depth=Math.sqrt(Math.max(0,1-nx*nx));
   const contour=Math.abs(x)>Math.min(prev,next)-.25||Math.abs(nx)>.94;
   const curved=(y+42+(1-depth)*3.0+.15*x+60)%6.2;
   const weave=(((x+Math.floor((y+42)/6.2)*3)%7)+7)%7;
   let value=Math.round(2.1+depth*2.4-nx*1.15+(1-t)*.75);
   if(curved<1.1)value-=1.45;else if(curved<2.3)value+=.85;
   if(weave===1&&curved>2.3&&curved<4.6)value-=.75;
   const color=contour?HIVE_PALETTE[0]:HIVE_PALETTE[Math.max(1,Math.min(6,Math.round(value)))];
   rect(c,x,y,1,1,flash&&!contour?'#f1d598':color);
  }
 }
 // The little round entry is inset into the curved lower shoulder. A
 // recessed charcoal center and light lip communicate an actual opening.
 for(let y=-17;y<=-7;y++)for(let x=-6;x<=6;x++){
  const r=Math.hypot((x-1)/5.2,(y+12)/5.0);
  if(r<=1.13)rect(c,x,y,1,1,r>.83?(y>=-12?'#d6ad66':'#71492e'):r>.62?'#4d3829':'#252322');
 }
 rect(c,-1,-43,3,4,'#765234');rect(c,-1,-43,1,3,'#c49e62');
}
function hiveImage(flash){
 if(!globalThis.document)return null;
 let v=hiveImages.get(flash);if(v)return v;
 v=document.createElement('canvas');v.width=48;v.height=48;
 const c=v.getContext('2d');c.translate(24,46);hivePixels(c,flash);hiveImages.set(flash,v);return v;
}
export function drawBeeHive(c,a,time,size=48){
 c.save();c.translate(Math.round(a.x),Math.round(a.y-(a.hp>0?a.hiveLift||0:0)));c.scale(size/48,size/48);
 const hanging=a.hp>0&&a.hiveLift>0;
 if(a.hp<=0){rect(c,-18,-2,36,4,'#7e653f');rect(c,-11,-7,22,6,'#6e5439');for(let i=0;i<9;i++){const x=-19+(i*11)%37,y=-3-(i%3)*3;rect(c,x,y,6,3,i%2?'#c7974e':'#8c642f');rect(c,x+1,y-1,4,1,'#e2bc76');}c.restore();return;}
 const m=hiveBodyMotion(a,time);
 if(hanging){
  // Branch attachment follows the existing shared tree breeze. The body
  // swings beneath the fixed knot, instead of the knot moving off its twig.
  c.translate(m.dx,m.dy);rect(c,-12,-52,24,3,'#635441');rect(c,-10,-52,20,1,'#a3915f');
  c.translate(0,-51);c.rotate(m.sway);rect(c,-1,0,2,11,'#876842');rect(c,0,0,1,10,'#c1a56d');c.translate(0,51);
 }
 const pivot=hanging?-42:-4;c.translate(0,pivot);c.scale(m.sx,m.sy);c.translate(0,-pivot);
 c.imageSmoothingEnabled=false;const image=hiveImage(a.flash>0);if(image)c.drawImage(image,-24,-46);else hivePixels(c,a.flash>0);
 c.restore();
}
