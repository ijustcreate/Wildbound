// Original Wildbound drowned reefspawn. Eight-way amphibian rig painted in
// native 1px cells, with a bounded shared pose raster cache. No image downloads,
// copied franchise sprites, WebGL, per-frame readbacks or global game state.
const TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),round=Math.round;
const PALETTE=Object.freeze({ink:'#252b3b',deep:'#343d4d',bruise:'#5c526e',skinShade:'#477476',skin:'#689494',skinLit:'#9abbb1',skinTop:'#bdcec0',bone:'#ded3a7',boneShade:'#a49d85',finDark:'#6f465d',fin:'#b77580',finLight:'#dc9c91',kelp:'#4c665b',kelpLit:'#89945d',eye:'#e9e6ba',eyeDark:'#526e69',mouth:'#303746'});
export const DROWNED_REEF_ART=Object.freeze({kind:'drowned_reef',name:'Drowned Reefspawn',width:64,height:64,anchor:[32,45],size:47,cacheLimit:48});
const cache=new Map();
export function drownedReefFacing(a={}){
 const x=Number(a.faceX)||0,y=Number(a.faceY)||0;
 return Math.hypot(x,y)<.001?0:((round(Math.atan2(x,y)/TAU*8)%8)+8)%8;
}
export function drownedReefPose(a={},time=0){
 let action='idle',frame=0;
 const phase=a.animationAction||a.drownedReefPhase||a.state||'';
 if(a.dead||Number.isFinite(a.hp)&&a.hp<=0||phase==='death'){action='death';frame=clamp(Math.floor((Number(a.deathTimer)||0)*9),0,5);}
 else if(a.hit>.025||a.flash>.025||phase==='hit'){action='hit';frame=clamp(Math.floor((.30-clamp(Math.max(a.hit||0,a.flash||0),0,.3))*12),0,3);}
 else if(['windup','attack','charge','strike','recover','slash','melee'].includes(phase)||a.attack>0){
  action='attack';
  if(Number.isFinite(a.animationProgress))frame=clamp(Math.floor(a.animationProgress*6),0,5);
  else if(phase==='windup')frame=clamp(Math.floor((a.stateAge||0)*8),0,1);
  else if(phase==='recover')frame=4+clamp(Math.floor((a.stateAge||0)*8),0,1);
  else frame=2+clamp(Math.floor((a.stateAge||0)*8),0,2);
 }else if(a.moving||phase==='walk'||phase==='run'){
  action='walk';frame=((Math.floor((Number.isFinite(a.step)?a.step*2:time*9))%6)+6)%6;
 }else frame=((Math.floor(time*3+(Number(a.id)||0)*.13)%4)+4)%4;
 return {action,frame,direction:drownedReefFacing(a),flash:a.flash>0};
}
const rect=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(round(x),round(y),round(w),round(h));};
function poly(c,p,color){
 // Scanline pixel raster: no subpixel antialiasing in small native shapes.
 p=p.map(([x,y])=>[round(x),round(y)]);const ys=p.map(v=>v[1]);c.fillStyle=color;
 for(let y=Math.min(...ys);y<=Math.max(...ys);y++){
  const xs=[];for(let i=0;i<p.length;i++){const [a,b]=[p[i],p[(i+1)%p.length]];if((a[1]<=y+.5&&b[1]>y+.5)||(b[1]<=y+.5&&a[1]>y+.5))xs.push(a[0]+(y+.5-a[1])*(b[0]-a[0])/(b[1]-a[1]));}
  xs.sort((a,b)=>a-b);for(let j=0;j+1<xs.length;j+=2){const l=Math.ceil(xs[j]-.5),r=Math.floor(xs[j+1]-.5);if(r>=l)c.fillRect(l,y,r-l+1,1);}
 }
}
function disk(c,x,y,rx,ry,color){
 x=round(x);y=round(y);rx=Math.max(1,round(rx));ry=Math.max(1,round(ry));c.fillStyle=color;
 for(let dy=-ry;dy<=ry;dy++){const span=Math.floor(rx*Math.sqrt(Math.max(0,1-dy*dy/(ry*ry))));c.fillRect(x-span,y+dy,span*2+1,1);}
}
function line(c,a,b,width,color){
 const dx=b.x-a.x,dy=b.y-a.y,n=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))));
 for(let i=0;i<=n;i++){const x=a.x+dx*i/n,y=a.y+dy*i/n;disk(c,x,y,width/2,width/2,color);}
}
const shape=(c,p,points,color)=>poly(c,points.map(([x,y])=>[p.x+x,p.y+y]),color);
const off=(p,x,y)=>({x:p.x+x,y:p.y+y});
function jointRig(pose){
 const d=pose.direction,angle=d*Math.PI/4,fx=Math.sin(angle),fy=Math.cos(angle),rx=fy,ry=-fx;
 const walk=pose.action==='walk'?pose.frame/6*TAU:0,idle=pose.action==='idle'?[0,.4,.7,.3][pose.frame]:0;
 const attack=pose.action==='attack'?[-.30,-.58,.35,1,.63,.18][pose.frame]:0,
  recoil=pose.action==='hit'?[1,.62,.25,0][pose.frame]:0,fall=pose.action==='death'?pose.frame/5:0;
 const bodyLift=pose.action==='walk'?Math.abs(Math.sin(walk))*1.0:idle;
 // Local lateral/forward/height projection; collapse falls backward without
 // reversing the ground contact anchor or teleporting the creature.
 const proj=(l,f,z)=>{
  let h=z+bodyLift*(z>4?1:0);
  if(fall){f-=h*fall*.72;l+=h*fall*.13;h=Math.max(.7,h*(1-fall*.88));}
  return {x:l*rx+f*fx,y:(l*ry+f*fy)*.56-h,depth:l*ry+f*fy,z:h};
 };
 const p={proj,fx,fy,rx,ry,fall,attack,recoil,d};
 const bend=attack*3.4-recoil*2.1;
 p.pelvis=proj(0,-1,6);p.chest=proj(0,2+bend,12-recoil);
 p.head=proj(.45,6+bend,20-recoil*2);p.snout=proj(0,11+bend,16-recoil*1.6);
 p.tail=[proj(0,-3,5),proj(-1,-10,3.8),proj(-3,-15,2.5)];
 p.sides=[];
 for(const s of [-1,1]){
  const stride=pose.action==='walk'?Math.sin(walk+(s>0?Math.PI:0)):0;
  const fore=pose.action==='walk'?Math.sin(walk+(s<0?Math.PI:0)):0;
  const lunge=s===1?attack*12:attack*4;
  const raise=s===1?Math.max(0,-attack)*17+Math.max(0,attack)*4:Math.max(0,-attack)*7;
  p.sides.push({s,depth:s*ry,hip:proj(s*4.6,-1,6),knee:proj(s*6.2,stride*2.8-1,3.2),
   foot:proj(s*7.4,stride*5.0+1,Math.max(0,stride)*2),
   shoulder:proj(s*7,2+bend,12-recoil),elbow:proj(s*(9+Math.max(0,attack)*.5),3-bend*.3+fore*2+lunge*.36,7+raise*.55),
   hand:proj(s*(11+Math.max(0,attack)*.9),5+fore*4+lunge,5+raise+Math.max(0,attack)*4),
   gills:proj(s*9.8,4+bend,19-recoil*1.5)});
 }
 return p;
}
function limb(c,a,b,w,pal){line(c,a,b,w+2,pal.ink);line(c,a,b,w,pal.skinShade);line(c,off(a,-1,-1),off(b,-1,-1),Math.max(1,w-1),pal.skin);}
function feet(c,p,side,pal,fx,fy){
 const {hip,knee,foot}=side;limb(c,hip,knee,3,pal);limb(c,knee,foot,3,pal);
 disk(c,foot.x,foot.y,5,2,pal.ink);
 const toe=off(foot,fx*2,fy*1.0);disk(c,toe.x,toe.y,4,1,pal.skinShade);
 for(const split of [-1,0,1]){const x=toe.x+split*2*fy,y=toe.y-split*fx;rect(c,x,y-1,1,1,pal.skinLit);}
}
function hand(c,p,side,pal){
 limb(c,side.shoulder,side.elbow,4,pal);limb(c,side.elbow,side.hand,3,pal);
 disk(c,side.elbow.x,side.elbow.y,2,2,pal.skinShade);rect(c,side.elbow.x-1,side.elbow.y-1,2,1,pal.skinLit);
 const h=side.hand,forward={x:p.fx,y:p.fy*.5};disk(c,h.x,h.y,3,2,pal.ink);disk(c,h.x,h.y-1,2,1,pal.skin);
 for(let i=-1;i<=1;i++){
  const tip=off(h,forward.x*(3+Math.abs(i))+i*p.rx*2,forward.y*3+i*p.ry*.9);
  line(c,h,tip,1,pal.skinShade);rect(c,tip.x,tip.y,1,1,pal.boneShade);
 }
 // A barnacle cuff and kelp knot give the creature a beach-specific silhouette.
 if(side.s===-1){disk(c,side.shoulder.x,side.shoulder.y-1,3,3,pal.deep);disk(c,side.shoulder.x,side.shoulder.y-2,2,2,pal.boneShade);rect(c,side.shoulder.x,side.shoulder.y-3,1,1,pal.bone);}
 else{rect(c,side.elbow.x-2,side.elbow.y,3,1,pal.kelp);rect(c,side.elbow.x-2,side.elbow.y-1,2,1,pal.kelpLit);}
}
function tail(c,p,pal){const [a,b,t]=p.tail;line(c,a,b,5,pal.ink);line(c,a,b,3,pal.skinShade);line(c,b,t,3,pal.ink);line(c,b,t,1,pal.skin);const fin=[p.proj(-3,-13,2),p.proj(-4,-17,3),p.proj(-1,-15,7),p.proj(-.5,-12,4)];poly(c,fin.map(v=>[v.x,v.y]),pal.finDark);rect(c,t.x,t.y-1,2,1,pal.fin);}
function torso(c,p,pal){
 const q=p.chest,k=p.pelvis,front=p.fy>=.15,back=p.fy<-.45,wide=Math.abs(p.fy)>.6?8:7;
 if(p.fall>.4){line(c,k,q,wide+5,pal.ink);line(c,k,q,wide+2,pal.skinShade);line(c,off(k,-1,-1),off(q,-1,-1),wide,pal.skin);}
 else{
  shape(c,q,[[-wide,-5],[-wide+2,-8],[wide-2,-8],[wide,-4],[wide,4],[4,9],[-4,9],[-wide,5]],pal.ink);
  shape(c,q,[[-wide+1,-4],[-wide+3,-7],[wide-3,-7],[wide-1,-3],[wide-1,4],[3,8],[-3,8],[-wide+1,4]],pal.skinShade);
  shape(c,q,[[-wide+2,-4],[-3,-7],[4,-6],[wide-2,-3],[3,4],[-3,6],[-wide+2,3]],pal.skin);
  rect(c,q.x-3,q.y-6,5,1,pal.skinLit);rect(c,q.x-wide+2,q.y-3,2,2,pal.skinLit);
 }
 if(front){
  // Torn pale abdominal plates, not graphic wounds. Distinct from a human zombie.
  shape(c,q,[[-3,-3],[2,-4],[4,-1],[3,5],[-2,7],[-4,3]],pal.bruise);
  for(let i=0;i<3;i++){rect(c,q.x-2,q.y-2+i*2,4-i%2,1,pal.boneShade);rect(c,q.x-2,q.y-3+i*2,2,1,pal.bone);}
 }else if(back){
  for(let i=0;i<3;i++){const b=off(q,-p.fx*i*.8,-5+i*4);disk(c,b.x,b.y,3,2,pal.deep);rect(c,b.x-2,b.y-1,3,1,pal.skinLit);}
 }
 // Torn kelp loincloth/rope binding following pelvis; warm sand accent ties
 // this creature to the witch doctor's reef without copying its mask.
 shape(c,k,[[-5,-2],[5,-2],[4,3],[1,5],[-1,3],[-4,5],[-5,2]],pal.ink);
 shape(c,k,[[-4,-1],[4,-1],[3,3],[1,4],[-1,2],[-3,4],[-4,1]],pal.kelp);
 rect(c,k.x-4,k.y-2,8,1,pal.boneShade);rect(c,k.x-2,k.y-2,3,1,pal.bone);
 rect(c,k.x-3,k.y+1,1,3,pal.kelpLit);rect(c,k.x+2,k.y,1,2,pal.kelpLit);
}
function gill(c,p,side,pal){
 const g=side.gills,sgn=Math.sign(side.s*p.rx)||side.s;
 // Three uneven coral frills. One is chipped on the left.
 const points=[[-1*sgn,2],[-1*sgn,-3],[4*sgn,-7],[3*sgn,-2],[7*sgn,-3],[5*sgn,0],[6*sgn,3],[2*sgn,4]];
 shape(c,g,points,pal.ink);
 shape(c,g,[[0,1],[0,-2],[3*sgn,-5],[3*sgn,-1],[6*sgn,-2],[4*sgn,0],[4*sgn,2],[1*sgn,3]],pal.fin);
 rect(c,g.x+sgn,g.y-1,1,2,pal.finLight);rect(c,g.x,g.y+1,1,1,pal.finDark);
}
function head(c,p,pal){
 const q=p.head,front=p.fy>=.32,back=p.fy<=-.48,side=!front&&!back,w=Math.abs(p.fy)>.7?10:8;
 for(const g of p.sides.filter(g=>g.depth<=0))gill(c,p,g,pal);
 // An angular flat crown and asymmetrical dorsal crest. Side view has
 // extended amphibian jaw; rear view has plate seams and no forward eyes.
 const lean=p.fx*3.2;
 shape(c,q,[[-w,-4],[-w+2,-7],[-3,-9],[3,-9],[w-2,-6],[w,-2],[w,3],[4+lean*.45,6],[-4+lean*.45,6],[-w,3]],pal.ink);
 shape(c,q,[[-w+1,-4],[-w+3,-6],[-3,-8],[2,-8],[w-3,-5],[w-1,-2],[w-1,3],[3+lean*.35,5],[-3+lean*.35,5],[-w+1,2]],pal.skinShade);
 shape(c,q,[[-w+2,-5],[-3,-7],[2,-7],[w-3,-4],[w-2,-1],[2,1],[-4,0],[-w+2,-1]],pal.skin);
 rect(c,q.x-3,q.y-7,4,1,pal.skinLit);rect(c,q.x-5,q.y-5,2,1,pal.skinLit);
 const crest=[p.proj(0,1,25),p.proj(-1,-2,30),p.proj(1,-5,27),p.proj(2,-5,22)];
 poly(c,crest.map(v=>[v.x,v.y]),pal.finDark);
 const cr=crest[1];line(c,crest[0],cr,2,pal.finDark);rect(c,cr.x,cr.y+1,1,1,pal.finLight);
 if(front||side){
  const sn=p.snout,sm=front?off(q,lean*.7,3):off(q,Math.sign(p.fx)*6,3);
  shape(c,sm,[[-6,-2],[-4,-4],[4,-4],[6,-1],[5,3],[-4,3]],pal.ink);
  shape(c,sm,[[-5,-2],[-3,-3],[3,-3],[5,-1],[4,1],[-4,1]],pal.skinLit);
  rect(c,sm.x-4,sm.y+1,9,1,pal.mouth);rect(c,sm.x-1,sm.y+1,1,1,pal.bone);rect(c,sm.x+2,sm.y+1,1,1,pal.boneShade);
  if(front){for(const s of [-1,1]){
   const e=off(q,s*5.5+p.fx*1.5,-1+s*p.fx*.55);disk(c,e.x,e.y,2,2,pal.ink);
   rect(c,e.x-1,e.y-1,3,2,s<0?pal.eye:pal.eyeDark);rect(c,e.x+(s<0?0:1),e.y,1,1,s<0?pal.eyeDark:pal.eye);
  }}else{
   const s=Math.sign(p.fx)||1,e=off(q,s*2.7,-1);disk(c,e.x,e.y,3,2,pal.ink);rect(c,e.x-1,e.y-1,3,2,pal.eye);rect(c,e.x+s,e.y,1,1,pal.eyeDark);
  }
  rect(c,sm.x+Math.sign(p.fx),sm.y-3,1,1,pal.deep);
 }else{
  for(let i=0;i<3;i++)rect(c,q.x-2+i,q.y-4+i*2,3,1,pal.deep);
  rect(c,q.x-4,q.y-4,2,1,pal.skinLit);rect(c,q.x+3,q.y,1,2,pal.bruise);
 }
 for(const g of p.sides.filter(g=>g.depth>0))gill(c,p,g,pal);
}
function paint(c,pose){
 const p=jointRig(pose),pals=pose.flash&&pose.action==='hit'?{...PALETTE,skin:'#95b5a8',skinLit:'#c5d8bb'}:PALETTE;
 const ordered=[...p.sides].sort((a,b)=>a.depth-b.depth),near=ordered[1],far=ordered[0];
 if(p.fy>=0)tail(c,p,pals);
 feet(c,p,far,pals,p.fx,p.fy);feet(c,p,near,pals,p.fx,p.fy);hand(c,p,far,pals);
 torso(c,p,pals);if(p.fy<0)tail(c,p,pals);hand(c,p,near,pals);head(c,p,pals);
}
function makeRaster(pose){
 const key=[pose.direction,pose.action,pose.frame,+pose.flash].join(':');let cv=cache.get(key);
 if(cv){cache.delete(key);cache.set(key,cv);return cv;}
 if(typeof OffscreenCanvas==='function')cv=new OffscreenCanvas(64,64);else if(globalThis.document?.createElement){cv=document.createElement('canvas');cv.width=cv.height=64;}
 if(!cv)return null;const pen=cv.getContext('2d');if(!pen)return null;
 pen.imageSmoothingEnabled=false;pen.translate(32,45);paint(pen,pose);
 if(cache.size>=DROWNED_REEF_ART.cacheLimit)cache.delete(cache.keys().next().value);cache.set(key,cv);return cv;
}
export const drownedReefRasterCount=()=>cache.size;
export function drawDrownedReef(c,actor,time=0,size=47){
 if(!c||!actor||!Number.isFinite(actor.x+actor.y)||!Number.isFinite(size)||size<=0)return false;
 const pose=drownedReefPose(actor,time),raster=makeRaster(pose),scale=size/47,
  // The shared Animator has already applied jump/groundHeight to actor.y.
  x=round(actor.x),y=round(actor.y);
 c.save();c.imageSmoothingEnabled=false;
 if(raster)c.drawImage(raster,round(x-32*scale),round(y-45*scale),64*scale,64*scale);
 else{c.translate(x,y);c.scale(scale,scale);paint(c,pose);}
 c.restore();return true;
}
