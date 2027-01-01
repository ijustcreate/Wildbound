import {ashenWardenKeyPose} from './ashen-warden-keyposes.mjs';
// Authored native-pixel armored duelist: eight facings, a weighted continuous
// animation, and a real oversized blade carried in his right gauntlet.
// This is render-only; the encounter's collision, timing and damage are untouched.
const TAU=Math.PI*2,clamp=t=>Math.max(0,Math.min(1,t)),lerp=(a,b,t)=>a+(b-a)*t;
const direction=b=>(Math.round(Math.atan2(b.faceY||0,b.faceX||0)*4/Math.PI)+8)%8;
const COLORS=[['#d69b5d','#ffda9c'],['#af79c9','#edc5ff'],['#e18458','#ffd191'],['#75bdbd','#c8f6e7']];
const INK='#171722',SHAD='#2b2b39',DARK='#424950',MID='#66717a',LIGHT='#a6aeb1',EDGE='#d4ccaf',BRONZE='#8a684c';
const cache=new Map(),MAX=56;
function polygon(c,pts,fill,outline=INK){c.beginPath();for(let i=0;i<pts.length;i++){const p=pts[i];i?c.lineTo(Math.round(p.x),Math.round(p.y)):c.moveTo(Math.round(p.x),Math.round(p.y));}c.closePath();c.fillStyle=fill;c.fill();if(outline){c.strokeStyle=outline;c.lineWidth=1;c.stroke();}}
function rect(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));}
function offset(p,x,y){return{x:p.x+x,y:p.y+y};}
function limb(c,a,b,w,fill,light=MID){
 const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1,nx=-dy/d*w,ny=dx/d*w;
 polygon(c,[offset(a,nx,ny),offset(b,nx*.74,ny*.74),offset(b,-nx*.74,-ny*.74),offset(a,-nx,-ny)],fill);
 polygon(c,[offset(a,nx*.55,ny*.55),offset(b,nx*.4,ny*.4),offset(b,nx*.13,ny*.13),offset(a,nx*.14,ny*.14)],light,null);
}
function blade(c,hand,tip,accent,bright){
 const dx=tip.x-hand.x,dy=tip.y-hand.y,d=Math.hypot(dx,dy)||1,ux=dx/d,uy=dy/d,nx=-uy,ny=ux;
 const p=(t,n)=>offset(hand,ux*t+nx*n,uy*t+ny*n);
 polygon(c,[p(-6,-2.2),p(3,-2.2),p(3,2.2),p(-6,2.2)],BRONZE);
 polygon(c,[p(0,-8),p(5,-5),p(6,0),p(5,5),p(0,8),p(2,0)],EDGE);
 polygon(c,[p(5,-4),p(d*.77,-4.8),p(d,-.6),p(d*.78,4.4),p(5,4)],MID);
 polygon(c,[p(6,-3),p(d*.77,-3.4),p(d,-.6),p(d*.78,.6),p(6,.6)],LIGHT,null);
 polygon(c,[p(8,.2),p(d*.81,.3),p(d,-.6),p(d*.78,2.2),p(8,2.2)],accent,null);
 for(let i=0;i<4;i++){const q=p(12+i*5,0);rect(c,q.x,q.y,1,1,bright);}
}
const WIDTH=176,HEIGHT=164,ORIGIN_X=88,ORIGIN_Y=136;
function makeSprite(s,time,dir){
 const cv=document.createElement('canvas');cv.width=WIDTH;cv.height=HEIGHT;const c=cv.getContext('2d');
 const b=s.boss,p=ashenWardenKeyPose(s,time),angle=dir*TAU/8,fx=Math.cos(angle),fy=Math.sin(angle),sx=-fy,sy=fx;
 const [accent,bright]=COLORS[(s.phase-1)%4];
 const proj=(x,y,z)=>({x:ORIGIN_X+x*sx+y*fx,y:ORIGIN_Y+(x*sy+y*fy)*.43-z});
 const P=v=>proj(...v),rot=(x,y,a)=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];
 const C=p.chest,T=P(C),H=P(p.hip),head=P(p.head);
 const bodyForward=rot(0,1,p.yaw),bodyF=[bodyForward[0]*sx+bodyForward[1]*fx,bodyForward[0]*sy+bodyForward[1]*fy];
 const side=rot(1,0,p.yaw),sideScreen=[side[0]*sx+side[1]*fx,side[0]*sy+side[1]*fy];
 const front=bodyF[1]>=-.30,near=sideScreen[1]>=0?1:-1,far=-near;
 const body=(x,y,z)=>{const q=rot(x,y,p.yaw);return proj(C[0]+q[0],C[1]+q[1],C[2]+z+x*p.roll*7);};
 // Screen-plane contour follows the tilted shoulder/hip line, in addition
 // to the actual 3D torso twist. Artist-authored material motifs stay attached.
 const tilt=Math.max(-.48,Math.min(.48,Math.atan2(T.x-H.x,Math.max(13,H.y-T.y))*.8));
 const rel=(o,x,y,a=0)=>{const q=rot(x,y,a);return offset(o,q[0],q[1]);};
 const polyR=(o,pts,color,outline=INK,a=0)=>polygon(c,pts.map(([x,y])=>rel(o,x,y,a)),color,outline);
 const cloakTop=P([C[0],C[1]-7,C[2]+5]),cloakBottom=P(p.cape),flare=p.flare;
 const cl=11+flare*.6;
 polygon(c,[offset(cloakTop,-11,1),offset(cloakTop,12,1),offset(cloakBottom,cl+4,0),offset(cloakBottom,cl-1,6),offset(cloakBottom,cl-6,3),offset(cloakBottom,2,9),offset(cloakBottom,-4,5),offset(cloakBottom,-cl+5,8),offset(cloakBottom,-cl-4,3)],'#312b41');
 polygon(c,[offset(cloakTop,-10,3),offset(cloakTop,-4,5),offset(cloakBottom,-cl+5,4),offset(cloakBottom,-cl-2,2)],'#60425a',null);
 polygon(c,[offset(cloakTop,0,3),offset(cloakTop,4,5),offset(cloakBottom,7,6),offset(cloakBottom,2,8)],'#4a3b53',null);
 polygon(c,[offset(cloakTop,8,3),offset(cloakTop,11,3),offset(cloakBottom,cl+2,0),offset(cloakBottom,cl-5,3)],'#70495b',null);
 for(let i=0;i<5;i++){const q=i/5;rect(c,cloakTop.x+(cloakBottom.x-cloakTop.x)*q-6,cloakTop.y+(cloakBottom.y-cloakTop.y)*q+3,2,1,'#98706e');}
 function leg(i){
  const foot=P(i<0?p.lf:p.rf),knee=P(i<0?p.lk:p.rk),hip=P([p.hip[0]+i*6,p.hip[1],p.hip[2]-1]);
  limb(c,hip,knee,5.0,DARK,MID);limb(c,knee,foot,4.2,SHAD,MID);
  polyR(knee,[[-5,-3],[0,-5],[5,-3],[5,2],[1,6],[-4,3]],'#718089');
  polyR(knee,[[-3,-3],[0,-4],[3,-3],[2,-1],[-3,0]],'#c0c5bf',null);
  rect(c,knee.x-1,knee.y+1,3,1,BRONZE);
  // Grounded pointed sabatons turn with facing rather than symmetrical cubes.
  const toe=offset(foot,fx*6,fy*3);
  polygon(c,[offset(foot,-4,-5),offset(foot,4,-5),offset(toe,5,0),offset(toe,2,3),offset(toe,-3,3),offset(foot,-5,2)],DARK);
  polygon(c,[offset(foot,-3,-4),offset(foot,2,-4),offset(toe,3,-1),offset(toe,-3,0)],MID,null);
  rect(c,toe.x-2,toe.y+1,5,1,EDGE);
 }
 leg(far);leg(near);
 const limbInfo=i=>{
  const A=i===1?p.right:p.left;
  return {shoulder:body(i*12,0,3+(i===1?1:0)),elbow:body(A[0],A[1],A[2]),hand:body(A[3],A[4],A[5])};
 };
 const arms=[limbInfo(-1),limbInfo(1)];
 function weapon(hand){
  const v=p.blade,len=Math.hypot(...v)||1;
  let vx=v[0]*sx+v[1]*fx,vy=(v[0]*sy+v[1]*fy)*.43-v[2];
  const l=Math.hypot(vx,vy)||1,scale=Math.max(20/l,37/len);
  const tip=offset(hand,vx*scale,vy*scale);
  blade(c,hand,tip,accent,bright);
 }
 function armDraw(i,gear=true){
  const {shoulder:sh,elbow:e,hand}=arms[(i+1)/2];
  limb(c,sh,e,4.6,DARK,MID);limb(c,e,hand,4.2,SHAD,LIGHT);
  // Gauntlet plates follow the forearm, and hilt crosses the real palm.
  polyR(e,[[-3,-4],[3,-4],[4,0],[1,4],[-3,3]],MID);
  rect(c,e.x-2,e.y-3,4,1,EDGE);
  if(gear){
   const wide=i===1?9:7,pauldronTilt=tilt+(i===1?.13:-.12);
   polyR(sh,[[-wide,-3],[-wide+2,-7],[-1,-9],[wide-1,-6],[wide+2,-2],[wide,4],[3,6],[-wide+1,4]],DARK,INK,pauldronTilt);
   polyR(sh,[[-wide+2,-4],[-3,-7],[3,-6],[wide,-3],[wide-2,1],[-wide+2,1]],MID,null,pauldronTilt);
   polyR(sh,[[-wide+3,-4],[-2,-7],[4,-5],[2,-3],[-wide+3,-1]],LIGHT,null,pauldronTilt);
   polyR(sh,[[-wide+2,2],[wide-1,1],[wide-2,3],[-wide+3,4]],BRONZE,null,pauldronTilt);
   const riv=rel(sh,i*wide*.65,-2,pauldronTilt);rect(c,riv.x,riv.y,2,2,accent);
   if(i===1){const not=rel(sh,6,-7,pauldronTilt);rect(c,not.x,not.y,2,3,SHAD);}
  }
  if(i===1)weapon(hand);
  polyR(hand,[[-4,-3],[1,-4],[4,-2],[5,1],[2,4],[-3,3]],DARK);
  rect(c,hand.x-2,hand.y-2,4,1,LIGHT);rect(c,hand.x+1,hand.y,2,1,BRONZE);
  if(i===-1&&p.spell>.2){
   const count=4+Math.round(p.spell*2.5);
   for(let k=0;k<count;k++){const a=k*TAU/count+time*2,d=4+p.spell*2+(k%2)*2;rect(c,hand.x+Math.cos(a)*d,hand.y+Math.sin(a)*d,1+k%2,1+k%2,k%3?accent:bright);}
  }
 }
 armDraw(far);
 // Tapered corslet, layered pointed breast plates, embossed brass ridge.
 const waist=H,span=8+Math.abs(bodyF[1])*7;
 polyR(waist,[[-12,-5],[12,-5],[14,5],[7,13],[0,8],[-7,13],[-13,5]],DARK,INK,tilt*.6);
 for(let i=-1;i<=1;i++){const center=rel(waist,i*7,1,tilt*.6);polyR(center,[[-3,-4],[3,-4],[4,5],[0,9],[-3,7]],i===0?MID:DARK,INK,tilt*.6);rect(c,center.x-2,center.y-3,4,1,BRONZE);}
 polygon(c,[rel(T,-span,-9,tilt),rel(T,-span-2,-2,tilt),rel(T,-9,10,tilt),rel(waist,-8,0,tilt),rel(waist,8,0,tilt),rel(T,9,9,tilt),rel(T,span+2,-2,tilt),rel(T,span,-9,tilt)],DARK);
 polyR(T,[[-span+1,-9],[0,-12],[span-1,-9],[span-3,-2],[8,6],[0,12],[-8,6],[-span+3,-2]],MID,INK,tilt);
 polyR(T,[[-span+4,-8],[-3,-9],[-1,-2],[-6,6],[-10,2]],LIGHT,null,tilt);
 polyR(T,[[2,-8],[span-4,-8],[span-3,-1],[8,4],[2,7]],SHAD,null,tilt);
 polyR(T,[[-span+3,0],[-8,6],[0,11],[8,6],[span-3,0],[8,8],[0,13],[-8,8]],BRONZE,null,tilt);
 if(front){
   polyR(T,[[0,-6],[4,-1],[2,5],[0,7],[-3,3],[-4,-2]],'#59424b',INK,tilt);
   polyR(T,[[0,-5],[2,-1],[0,4],[-2,-1]],accent,null,tilt);
   const q=rel(T,0,-2,tilt);rect(c,q.x,q.y,1,3,bright);
   for(const i of [-1,1]){const j=rel(T,i*7,-4,tilt);rect(c,j.x,j.y,1,1,EDGE);}
 }else{
   polyR(T,[[-span+4,-7],[-3,-9],[0,7],[-8,2]],'#4e5964',null,tilt);
   polyR(T,[[3,-9],[span-3,-7],[8,2],[0,7]],SHAD,null,tilt);
   const q=rel(T,0,-6,tilt);rect(c,q.x-1,q.y,2,14,BRONZE);
   for(let i=0;i<3;i++){const r=rel(T,-6,-4+i*4,tilt);rect(c,r.x,r.y,12,1,DARK);}
 }
 polyR(waist,[[-8,-3],[8,-3],[8,0],[-8,0]],INK,null,tilt*.6);const buckle=rel(waist,0,-2,tilt*.6);rect(c,buckle.x-3,buckle.y-1,6,3,BRONZE);rect(c,buckle.x-1,buckle.y-1,2,2,EDGE);
 // Helmet is an independent head landmark: follows target even as shoulders
 // turn, chin dips on contact, swept tarnished horns frame the black visor.
 const headTilt=tilt*.35+p.headRoll*Math.max(.45,Math.abs(fx));
 const headFront=fy>=-.30;
 polyR(head,[[-7,-10],[-5,-14],[1,-15],[6,-13],[8,-8],[9,0],[5,7],[1,9],[-5,7],[-8,1]],'#343d48',INK,headTilt);
 polyR(head,[[-5,-12],[-1,-14],[4,-12],[6,-9],[2,-6],[-5,-6]],MID,null,headTilt);
 polyR(head,[[-5,-12],[-2,-13],[2,-12],[0,-10],[-5,-9]],LIGHT,null,headTilt);
 for(const i of [-1,1]){
  const root=rel(head,i*6,-8,headTilt);
  polygon(c,[offset(root,0,2),offset(root,i*4,-2),offset(root,i*8,-9),offset(root,i*9,-8),offset(root,i*7,-1),offset(root,i*3,3)],'#766047');
  rect(c,root.x+i*7,root.y-6,1,2,EDGE);
 }
 if(headFront){
  const shift=fx*.9;
  polyR(head,[[-6+shift,-4],[6+shift,-5],[5+shift,0],[-5+shift,1]],INK,null,headTilt);
  const a=rel(head,-3+shift,-3,headTilt),b=rel(head,2+shift,-3,headTilt);rect(c,a.x,a.y,2,1,bright);rect(c,b.x,b.y,2,1,bright);
  polyR(head,[[-5,2],[5,1],[3,6],[0,8],[-3,6]],MID,null,headTilt);rect(c,head.x,head.y+3,1,3,SHAD);
 }else{polyR(head,[[-5,-7],[0,-11],[5,-7],[5,3],[0,6],[-5,3]],SHAD,null,headTilt);const q=rel(head,0,-8,headTilt);rect(c,q.x-1,q.y,2,12,BRONZE);}
 armDraw(near);
 if(b.flash>0){c.globalCompositeOperation='source-atop';c.fillStyle='#fff4d385';c.fillRect(0,0,WIDTH,HEIGHT);c.globalCompositeOperation='source-over';}
 const img=c.getImageData(0,0,WIDTH,HEIGHT),data=img.data;for(let i=3;i<data.length;i+=4)data[i]=data[i]<110?0:255;c.putImageData(img,0,0);
 return cv;
}
export function drawAshenWardenPixel(c,s,time=0,x=s.boss.x,y=s.boss.y,alpha=1){
 const b=s.boss,d=direction(b),n=s.move?.name||s.lastMove||'',duration=Math.max(.001,s.phaseDuration||1),q=Math.round(clamp(1-(s.timer||0)/duration)*12);
 const gait=b.moving?Math.floor((b.step||0)*2)%12:Math.floor(time*4)%4;
 const k=[d,s.phase,s.mode,n,s.move?.swing||0,q,gait,b.flash>0?1:0,s.performance?.pose||'',Math.round((s.performance?.beatProgress??s.performance?.progress??0)*12)].join(':');
 let sprite=cache.get(k);if(!sprite){sprite=makeSprite(s,time,d);cache.set(k,sprite);if(cache.size>MAX)cache.delete(cache.keys().next().value);}
 const scale=s.config.size/85;
 c.save();c.globalAlpha*=alpha;c.imageSmoothingEnabled=false;c.drawImage(sprite,Math.round(x-ORIGIN_X*scale),Math.round(y-(b.jumpHeight||0)-ORIGIN_Y*scale),Math.round(WIDTH*scale),Math.round(HEIGHT*scale));c.restore();
}
