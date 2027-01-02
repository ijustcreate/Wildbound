import {ashenRigSample,ashenVariantKeyPose} from './ashen-warden-variants.mjs';
import {capeRows} from './cape-motion.mjs';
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
function makeSprite(s,time,dir,sample){
 const cv=document.createElement('canvas');cv.width=WIDTH;cv.height=HEIGHT;const c=cv.getContext('2d');
 const b=s.boss,p=ashenVariantKeyPose(s,time,sample),angle=dir*TAU/8,fx=Math.cos(angle),fy=Math.sin(angle),sx=-fy,sy=fx;
 const [accent,bright]=COLORS[(s.phase-1)%4];
 const heavyHuman=p.armor?.form==='human',mass=heavyHuman?1.32:1,waistMass=heavyHuman?1.24:1;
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
 const plate=(o,pts,color,outline=INK,a=0,wide=mass,tall=1)=>polyR(o,pts.map(([x,y])=>[x*wide,y*tall]),color,outline,a);
 const clothScale=2.0,unscale=q=>q.map(v=>v/clothScale),clothProject=q=>P(q.map(v=>v*clothScale));
 const drawCape=()=>{
  const top=unscale([C[0],C[1]-3,C[2]+5]),bottom=unscale(p.cape),
   pins={left:unscale(p.absolute?.shoulderL||[C[0]-11,C[1]-2,C[2]+4]),right:unscale(p.absolute?.shoulderR||[C[0]+11,C[1]-2,C[2]+4])};
  const cloth=capeRows(top,bottom,{...b,walking:b.moving&&s.mode!=='strike',animationAction:s.mode==='strike'&&s.move?.name==='lunge'?'dash':b.moving?'walk':'idle'},time,'nightcourt',pins,{direction:(dir+6)%8,length:1});
  for(let row=1;row<cloth.length;row++){
   const a=cloth[row-1],z=cloth[row],L=clothProject(a.left),R=clothProject(a.right),l=clothProject(z.left),r=clothProject(z.right);
   polygon(c,[L,R,r,l],'#392d45',null);
   const at=(x,y,t)=>offset(x,(y.x-x.x)*t,(y.y-x.y)*t);
   for(const [u,v,col] of [[0,.21,'#62475d'],[.34,.49,'#4e3b53'],[.68,.87,'#70495b']]){
    polygon(c,[at(L,R,u),at(L,R,v),at(l,r,v),at(l,r,u)],col,null);
   }
   if(row===cloth.length-1){polygon(c,[at(L,R,.03),at(L,R,.97),r,l],'#8b6a6b',null);}
  }
 };
 if(front)drawCape();
 function leg(i){
  const foot=P(i<0?p.lf:p.rf),knee=P(i<0?p.lk:p.rk),hip=P(p.absolute?.['hip'+(i<0?'L':'R')]||[p.hip[0]+i*6,p.hip[1],p.hip[2]-1]);
  limb(c,hip,knee,5.0*mass,DARK,MID);limb(c,knee,foot,4.2*mass,SHAD,MID);
  plate(knee,[[-5,-3],[0,-5],[5,-3],[5,2],[1,6],[-4,3]],'#718089');
  plate(knee,[[-3,-3],[0,-4],[3,-3],[2,-1],[-3,0]],'#c0c5bf',null);
  rect(c,knee.x-1,knee.y+1,3,1,BRONZE);
  if(heavyHuman){plate(knee,[[-5,1],[-3,5],[0,7],[3,5],[5,1],[3,2],[0,4],[-3,2]],BRONZE,null);}
  // Grounded pointed sabatons turn with facing rather than symmetrical cubes.
  const toe=p.absolute?.['toe'+(i<0?'L':'R')]?P(p.absolute['toe'+(i<0?'L':'R')]):offset(foot,fx*6,fy*3);
  polygon(c,[offset(foot,-4*mass,-5),offset(foot,4*mass,-5),offset(toe,5*mass,0),offset(toe,2*mass,3),offset(toe,-3*mass,3),offset(foot,-5*mass,2)],DARK);
  polygon(c,[offset(foot,-3*mass,-4),offset(foot,2*mass,-4),offset(toe,3*mass,-1),offset(toe,-3*mass,0)],MID,null);
  rect(c,toe.x-2,toe.y+1,5,1,EDGE);
 }
 const depth=v=>v[0]*sy+v[1]*fy;const farLeg=depth(p.lf)<depth(p.rf)?-1:1;leg(farLeg);leg(-farLeg);
 const limbInfo=i=>{
  const A=i===1?p.right:p.left;
  const side=i===1?'R':'L',q=p.absolute;return q?{shoulder:P(q['shoulder'+side]),elbow:P(q['elbow'+side]),hand:P(q['hand'+side])}:{shoulder:body(i*12,0,3+(i===1?1:0)),elbow:body(A[0],A[1],A[2]),hand:body(A[3],A[4],A[5])};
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
  limb(c,sh,e,4.6*mass,DARK,MID);limb(c,e,hand,4.2*mass,SHAD,LIGHT);
  // Gauntlet plates follow the forearm, and hilt crosses the real palm.
  plate(e,[[-3,-4],[3,-4],[4,0],[1,4],[-3,3]],MID);
  rect(c,e.x-2,e.y-3,4,1,EDGE);
  if(gear)pauldron(i);
  if(i===1)weapon(hand);
  plate(hand,[[-4,-3],[1,-4],[4,-2],[5,1],[2,4],[-3,3]],DARK);
  rect(c,hand.x-2,hand.y-2,4,1,LIGHT);rect(c,hand.x+1,hand.y,2,1,BRONZE);
  if(heavyHuman){plate(hand,[[-4,-2],[-3,-4],[3,-3],[4,0],[2,1],[-3,1]],MID,null);rect(c,hand.x-2,hand.y-3,4,1,EDGE);}
  if(i===-1&&p.spell>.2){
   const count=4+Math.round(p.spell*2.5);
   for(let k=0;k<count;k++){const a=k*TAU/count+time*2,d=4+p.spell*2+(k%2)*2;rect(c,hand.x+Math.cos(a)*d,hand.y+Math.sin(a)*d,1+k%2,1+k%2,k%3?accent:bright);}
  }
 }
 function pauldron(i){
   const sh=arms[(i+1)/2].shoulder;
   const wide=p.armor?.pauldron||7,pauldronTilt=tilt+(i===1?.13:-.12);
   polyR(sh,[[-wide,-3],[-wide+2,-7],[-1,-9],[wide-1,-6],[wide+2,-2],[wide,4],[3,6],[-wide+1,4]],DARK,INK,pauldronTilt);
   polyR(sh,[[-wide+2,-4],[-3,-7],[3,-6],[wide,-3],[wide-2,1],[-wide+2,1]],MID,null,pauldronTilt);
   polyR(sh,[[-wide+3,-4],[-2,-7],[4,-5],[2,-3],[-wide+3,-1]],LIGHT,null,pauldronTilt);
   polyR(sh,[[-wide+2,2],[wide-1,1],[wide-2,3],[-wide+3,4]],BRONZE,null,pauldronTilt);
   const riv=rel(sh,i*wide*.65,-2,pauldronTilt);rect(c,riv.x,riv.y,2,2,accent);
   if(i===1){const not=rel(sh,wide-2,-7,pauldronTilt);rect(c,not.x,not.y,2,2,SHAD);}
   if(heavyHuman){
    // Forged overlapping shoulder lames, not a scaled human shoulder cap.
    polyR(sh,[[-wide,-3],[-wide+2,-9],[-4,-11],[4,-10],[wide-1,-6],[wide+2,-2],[wide-1,1],[-wide+1,1]],DARK,INK,pauldronTilt);
    polyR(sh,[[-wide+2,-6],[-4,-9],[3,-8],[wide-2,-5],[wide-3,-2],[-wide+2,-1]],MID,null,pauldronTilt);
    polyR(sh,[[-wide+3,-6],[-4,-9],[1,-8],[wide-6,-5],[-4,-4],[-wide+3,-3]],LIGHT,null,pauldronTilt);
    polyR(sh,[[-wide,1],[-wide+2,5],[-2,8],[wide-1,5],[wide,1],[wide-3,3],[-2,5],[-wide+3,3]],BRONZE,INK,pauldronTilt);
    const badge=rel(sh,i*(wide-3),-5,pauldronTilt);rect(c,badge.x-1,badge.y,2,2,accent);
   }

 }
 // Front view: both shoulder plates are in front of the breastplate;
 // rear/profile far plate remains correctly behind the torso.
 const frontal=bodyF[1]>.54;
 armDraw(far,!frontal);
 // Tapered corslet, layered pointed breast plates, embossed brass ridge.
 const waist=H,span=(p.armor?.width||1)*(8+Math.abs(bodyF[1])*7);
 plate(waist,[[-12,-5],[12,-5],[14,5],[7,13],[0,8],[-7,13],[-13,5]],DARK,INK,tilt*.6,waistMass);
 for(let i=-1;i<=1;i++){const center=rel(waist,i*7*waistMass,1,tilt*.6);plate(center,[[-3,-4],[3,-4],[4,5],[0,9],[-3,7]],i===0?MID:DARK,INK,tilt*.6,waistMass);rect(c,center.x-2,center.y-3,4,1,BRONZE);}
 polygon(c,[rel(T,-span,-9,tilt),rel(T,-span-2,-2,tilt),rel(T,-9*waistMass,10,tilt),rel(waist,-8*waistMass,0,tilt),rel(waist,8*waistMass,0,tilt),rel(T,9*waistMass,9,tilt),rel(T,span+2,-2,tilt),rel(T,span,-9,tilt)],DARK);
 polyR(T,[[-span+1,-9],[0,-12],[span-1,-9],[span-3,-2],[8,6],[0,12],[-8,6],[-span+3,-2]],MID,INK,tilt);
 polyR(T,[[-span+4,-8],[-3,-9],[-1,-2],[-6,6],[-10,2]],LIGHT,null,tilt);
 polyR(T,[[2,-8],[span-4,-8],[span-3,-1],[8,4],[2,7]],SHAD,null,tilt);
 polyR(T,[[-span+3,0],[-8,6],[0,11],[8,6],[span-3,0],[8,8],[0,13],[-8,8]],BRONZE,null,tilt);
 if(heavyHuman){
   // Full-depth chest cuirass with side flanges and layered abdominal plates.
   const w=span+1,inner=w*.58;
   polyR(T,[[-w,-10],[-inner,-12],[0,-9],[inner,-12],[w,-10],[w+1,-2],[inner+2,5],[0,12],[-inner-2,5],[-w-1,-2]],DARK,INK,tilt);
   polyR(T,[[-w+3,-8],[-inner,-10],[-2,-7],[-3,1],[-inner,5],[-w+2,-2]],MID,null,tilt);
   polyR(T,[[2,-7],[inner,-10],[w-3,-8],[w-2,-2],[inner,5],[3,1]],MID,null,tilt);
   polyR(T,[[-w+4,-7],[-inner,-9],[-3,-6],[-4,-3],[-inner,-4],[-w+4,-3]],LIGHT,null,tilt);
   polyR(T,[[3,-6],[inner,-9],[w-4,-7],[w-4,-4],[inner,-5],[4,-3]],'#85939a',null,tilt);
   polyR(T,[[-w+1,-1],[-inner,5],[0,10],[inner,5],[w-1,-1],[inner,8],[0,14],[-inner,8]],BRONZE,null,tilt);
   for(let i=0;i<2;i++){const z=rel(waist,0,-8+i*4,tilt*.6);plate(z,[[-8,-2],[0,0],[8,-2],[8,0],[0,3],[-8,0]],i?DARK:MID,INK,tilt*.6,waistMass);}
 }
 if(front){
   if(p.armor?.form==='captain')polyR(T,[[-span,-8],[0,-5],[span,-8],[span-2,-5],[0,-2],[-span+2,-5]],BRONZE,null,tilt);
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
 plate(waist,[[-8,-3],[8,-3],[8,0],[-8,0]],INK,null,tilt*.6,waistMass);const buckle=rel(waist,0,-2,tilt*.6);rect(c,buckle.x-3,buckle.y-1,6,3,BRONZE);rect(c,buckle.x-1,buckle.y-1,2,2,EDGE);
 // The cape is closest to the camera when we see his back. Shoulders and
 // near arm still layer in front, while the cape covers the back plate.
 if(!front)drawCape();
 // Helmet is an independent head landmark: follows target even as shoulders
 // turn, chin dips on contact, swept tarnished horns frame the black visor.
 const headTilt=tilt*.35+p.headRoll*Math.max(.45,Math.abs(fx));
 const headFront=fy>=-.30;
 if(frontal)pauldron(far);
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
 }else{
  polyR(head,[[-6,-8],[-4,-12],[2,-12],[6,-8],[6,2],[3,7],[-3,7],[-6,2]],SHAD,null,headTilt);
  polyR(head,[[-4,-9],[0,-11],[4,-8],[4,1],[0,5],[-4,1]],MID,null,headTilt);
  polyR(head,[[-4,-8],[-2,-10],[-1,2],[-4,1]],LIGHT,null,headTilt);
  polyR(head,[[-5,3],[0,5],[5,3],[4,6],[0,8],[-4,6]],BRONZE,null,headTilt);
  polyR(head,[[-1,-10],[1,-10],[1,4],[-1,4]],DARK,null,headTilt);
  for(const e of [-1,1]){const q=rel(head,e*4,1,headTilt);rect(c,q.x,q.y,1,2,EDGE);}
 }
 armDraw(near);
 if(b.flash>0){c.globalCompositeOperation='source-atop';c.fillStyle='#fff4d385';c.fillRect(0,0,WIDTH,HEIGHT);c.globalCompositeOperation='source-over';}
 const img=c.getImageData(0,0,WIDTH,HEIGHT),data=img.data;for(let i=3;i<data.length;i+=4)data[i]=data[i]<110?0:255;c.putImageData(img,0,0);
 return cv;
}
export function drawAshenWardenPixel(c,s,time=0,x=s.boss.x,y=s.boss.y,alpha=1){
 const b=s.boss,d=direction(b),n=s.move?.name||s.lastMove||'',duration=Math.max(.001,s.phaseDuration||1),q=Math.round(clamp(1-(s.timer||0)/duration)*12);
 const gait=b.moving?Math.floor((b.step||0)/(.13*62)*16)%16:Math.floor(time*4)%4;
 const sample=ashenRigSample(s,time);const k=[sample.key,d,s.phase,s.mode,n,s.move?.swing||0,q,gait,b.flash>0?1:0,s.performance?.pose||'',Math.round((s.performance?.beatProgress??s.performance?.progress??0)*12)].join(':');
 let sprite=cache.get(k);if(!sprite){sprite=makeSprite(s,time,d,sample);cache.set(k,sprite);if(cache.size>MAX)cache.delete(cache.keys().next().value);}
 const scale=s.config.size/85;
 c.save();c.globalAlpha*=alpha;c.imageSmoothingEnabled=false;c.drawImage(sprite,Math.round(x-ORIGIN_X*scale),Math.round(y-(b.jumpHeight||0)-ORIGIN_Y*scale),Math.round(WIDTH*scale),Math.round(HEIGHT*scale));c.restore();
}
