// Original native pixel-art insectoids. No extracted mesh, texture or frame.
// A shared projected joint hierarchy makes every pose genuinely eight-facing.
import {OLTHOI_FIELDS} from './olthoi-island-layout.mjs';
const PAL={
 olthoi_worker:['#202e29','#405244','#617651','#8a9e65','#bbc688','#d7d6a0','#b4dba2'],
 olthoi_soldier:['#291e20','#573d35','#976240','#bb8950','#e5bc76','#f8df98','#ffd888'],
 olthoi_acid:['#1c302a','#365648','#5d8658','#81ad58','#b3ca6c','#def2a1','#d4ff59'],
 olthoi_queen:['#2e2636','#54405a','#816374','#b48a80','#e0af89','#ffe1ac','#eac3a7'],
};
const CX=36,CY=58,W=72,H=72,cache=new Map();
const round=Math.round,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function paintPoly(c,pts,fill,edge){c.beginPath();for(let i=0;i<pts.length;i++){const [x,y]=pts[i];if(i)c.lineTo(round(x),round(y));else c.moveTo(round(x),round(y));}c.closePath();if(edge){c.strokeStyle=edge;c.lineWidth=1.5;c.lineJoin='round';c.stroke();}c.fillStyle=fill;c.fill();}
function stone(c,x,y,rx,ry,colors,flip=1){const [edge,dark,base,light,high]=colors;
 paintPoly(c,[[x-rx,y-ry*.35],[x-rx*.7,y-ry*.8],[x,y-ry],[x+rx*.64,y-ry*.77],[x+rx,y-ry*.22],[x+rx*.84,y+ry*.56],[x+rx*.24,y+ry],[x-rx*.55,y+ry*.83],[x-rx,y+ry*.22]],dark,edge);
 paintPoly(c,[[x-rx*.77,y-ry*.35],[x-rx*.48,y-ry*.75],[x+rx*.4,y-ry*.7],[x+rx*.64,y-ry*.15],[x+rx*.38,y+ry*.43],[x-rx*.42,y+ry*.51],[x-rx*.76,y+ry*.1]],base);
 paintPoly(c,[[x-rx*.72,y-ry*.34],[x-rx*.42,y-ry*.72],[x+rx*.23,y-ry*.74],[x+rx*.06,y-ry*.35],[x-rx*.32,y-ry*.12]],light);
 paintPoly(c,[[x-rx*.52,y-ry*.49],[x-rx*.27,y-ry*.72],[x+rx*.06,y-ry*.65],[x-rx*.15,y-ry*.42]],high);
}
function limb(c,a,b,w,col){const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)||1,nx=-dy/d,ny=dx/d;
 paintPoly(c,[[a[0]+nx*w,a[1]+ny*w],[b[0]+nx*w*.55,b[1]+ny*w*.55],[b[0]-nx*w*.55,b[1]-ny*w*.55],[a[0]-nx*w,a[1]-ny*w]],col[2],col[0]);
 paintPoly(c,[[a[0]+nx*w*.72,a[1]+ny*w*.72],[b[0]+nx*w*.35,b[1]+ny*w*.35],[b[0],b[1]],[a[0],a[1]]],col[3]);}
function action(a,t){if(a.hp<=0||a.dead)return ['death',Math.min(5,Math.floor((a.deathTimer||0)*6))];if(a.flash>0)return ['hit',Math.min(2,Math.floor(a.flash*12))];const s=a.speciesCombat;
 if(a.spitTime>0)return ['cast',clamp(Math.floor((.6-a.spitTime)*8),0,4)];
 if(s&&['windup','active','recover'].includes(s.phase))return [s.phase,clamp(Math.floor((1-s.remaining/Math.max(.01,s.duration))*5),0,4)];
 if(a.moving||a.state==='charge'||a.state==='walk')return ['walk',Math.floor(t*11+(a.id||0)*.37)%8];return ['idle',Math.floor(t*3)%4];}
function renderPose(c,kind,dir,phase,frame){
 const col=PAL[kind],ang=dir*Math.PI/4,fx=Math.cos(ang),fy=Math.sin(ang),rx=-fy,ry=fx;
 const grub=kind==='olthoi_acid',queen=kind==='olthoi_queen',soldier=kind==='olthoi_soldier';
 const stride=phase==='walk'?Math.sin(frame*Math.PI/4):0,raise=phase==='windup'?(frame+1)/5:phase==='cast'?Math.sin((frame+1)*Math.PI/6):0;
 const strike=phase==='active'?Math.sin((frame+1)*Math.PI/6):phase==='recover'?.35*(1-frame/4):0,fall=phase==='death'?Math.min(1,(frame+1)/5):0,hit=phase==='hit'?.9:0;
 const lean=strike*5-raise*2-hit*3,collapse=(1-fall*.76),bob=phase==='walk'?Math.abs(stride)*1.6:phase==='idle'?Math.sin(frame*Math.PI/2)*.55:0;
 const project=(l,f,z)=>[CX+l*rx+f*fx,CY+(l*ry+f*fy)*.61-z*collapse-bob];
 const depth=(l,f)=>l*ry+f*fy;
 const parts=[];
 const body=(l,f,z,w,h,fn)=>parts.push({d:depth(l,f),draw:()=>{const p=project(l,f,z);fn?fn(p):stone(c,p[0],p[1],w,h,col);}});
 // Four walking legs are individually jointed and alternate phase. Their
 // distal feet remain on the ground; only swing feet rise 1-3 pixels.
 for(const side of [-1,1])for(const row of [-1,1]){
  const cycle=stride*side*row,hip=[side*(grub?6:5),row*7,grub?10:15],knee=[side*(queen?18:15),row*9+cycle*3,grub?7:11],foot=[side*(queen?(row>0?24:19):(row>0?21:16)),row*15+cycle*5,Math.max(0,cycle)*2.4];
  const h=project(...hip),k=project(...knee),f=project(...foot);
  const draw=()=>{limb(c,h,k,2.7,col);stone(c,k[0],k[1],2.8,2.4,col);limb(c,k,f,2.2,col);limb(c,f,project(foot[0]+side*2,foot[1]+2,0),1.3,col);};
  parts.push({d:depth(...foot)+.5,draw});
 }
 // Abdomen is a low rear shell; torso rises separately and has a broad
 // anterior collar. Queens have a massive layered egg-bearing abdomen.
 if(grub){
  for(let n=0;n<4;n++){const f=-13+n*5;body(0,f,10+n*.25,11-(n===0?3:0),7);}
  body(0,8+lean,14,9,8);body(0,14+lean,15+raise*3,7,6,p=>{stone(c,...p,7,6,col);const side=fy<-.35?-1:1;c.fillStyle=col[6];c.fillRect(round(p[0]+fx*4),round(p[1]+side),3,2);});
  const p=project(0,17+lean,12+raise*3);if(phase==='windup'||phase==='cast'){c.fillStyle=col[6];c.fillRect(round(p[0])-2,round(p[1])-2,4,3);}
 }else{
  body(0,-10,queen?13:13,queen?17:soldier?12:10,queen?13:9,p=>{stone(c,...p,queen?17:soldier?12:10,queen?13:9,col);for(let i=-1;i<=1;i++){const q=project(i*3,-14,17);c.fillStyle=col[1];c.fillRect(round(q[0]),round(q[1]),2,2);}});
  if(queen){body(0,-3,18,13,10);
   for(const side of [-1,1]){const a=project(side*10,-11,16),b=project(side*19,-17,24),tip=project(side*20,-23,27);parts.push({d:depth(side*10,-11),draw:()=>{limb(c,a,b,3,col);limb(c,b,tip,1.5,col);}});}
  }
  body(0,2+lean*.5,24,queen?12:soldier?11:10,12,p=>{stone(c,...p,queen?12:soldier?11:10,12,col);c.fillStyle=col[1];c.fillRect(round(p[0]-1),round(p[1]+3),2,4);});
  body(0,10+lean,32+raise*2,queen?10:8,8,p=>{stone(c,...p,queen?10:8,8,col);const left=project(-4,12+lean,34+raise*2),right=project(4,12+lean,34+raise*2);
   if(fy>=-.45){for(const q of [left,right]){c.fillStyle=col[0];c.fillRect(round(q[0])-1,round(q[1]),3,2);c.fillStyle=col[6];c.fillRect(round(q[0]),round(q[1]),2,1);}}
   for(const side of [-1,1]){const a=project(side*4,12+lean,29),b=project(side*(raise>0?7:5),17+lean,27-strike*2);limb(c,a,b,2.2,col);limb(c,b,project(side*3,20+lean,28),1.3,col);}
  });
  // Mantle spikes and antennae rise from real collar/head joints.
  for(const side of [-1,1]){
   const a=project(side*5,9+lean,33),b=project(side*9,10+lean,42+raise*2),tip=project(side*10,15+lean,43+raise*2);
   parts.push({d:depth(side*5,9+lean)-.3,draw:()=>{limb(c,a,b,soldier||queen?2.1:1.2,col);limb(c,b,tip,.9,col);}});
   const shoulder=[side*7,5+lean,27],elbow=[side*(queen?17:15),9+raise*2,22+raise*12],claw=[side*(queen?15:12)-side*strike*3,17+lean+strike*9,15+raise*14-strike*2];
   const sh=project(...shoulder),el=project(...elbow),cl=project(...claw);
   parts.push({d:depth(claw[0],claw[1])+.8,draw:()=>{limb(c,sh,el,3.4,col);stone(c,...el,4.1,4.7,col);limb(c,el,cl,3.1,col);stone(c,...cl,4.6,4.5,col);
     const jawA=project(claw[0]+side*(raise>0?5:3),claw[1]+5,claw[2]+1),jawB=project(claw[0]-side*(raise>0?4:2),claw[1]+6,claw[2]-2);
     limb(c,cl,jawA,2.3,col);limb(c,cl,jawB,2.1,col);
   }});
  }
 }
 parts.sort((a,b)=>a.d-b.d);for(const part of parts)part.draw();
 if(fall>.25){const p=project(0,-2,8);c.fillStyle=col[1];c.fillRect(round(p[0])-3,round(p[1])+3,6,2);}
}
function poseImage(kind,dir,phase,frame){const key=[kind,dir,phase,frame].join(':');if(cache.has(key))return cache.get(key);const image=document.createElement('canvas');image.width=W;image.height=H;const c=image.getContext('2d');c.imageSmoothingEnabled=false;renderPose(c,kind,dir,phase,frame);if(cache.size>=192)cache.delete(cache.keys().next().value);cache.set(key,image);return image;}
export function drawOlthoi(c,a,time,size=48){const kind=a.kind,meta=OLTHOI_FIELDS[kind];if(!meta)return false;const dir=(Math.round(Math.atan2(a.faceY??1,a.faceX??0)*4/Math.PI)+8)%8,[phase,frame]=action(a,time),im=poseImage(kind,dir,phase,frame),scale=Math.max(.4,size/48)*meta.scale;
 const x=round(a.x-CX*scale),y=round(a.y-CY*scale);c.save();c.imageSmoothingEnabled=false;if(a.hp<=0&&a.deathTimer>1.7)c.globalAlpha*=Math.max(0,1-(a.deathTimer-1.7)/1.8);c.drawImage(im,x,y,round(W*scale),round(H*scale));c.restore();return true;}
// Authored burrow silhouettes: wide rock/chitin lip, dark recess with layered
// floor, ochre resin ridges and eggs attached to the bank.
export function drawOlthoiIslandProp(c,p,time=0){if(!['olthoi_burrow','olthoi_egg_clutch','olthoi_shell_scatter'].includes(p.kind))return false;
 c.save();c.translate(round(p.x),round(p.rootY??p.y));const k=p.size/72;c.scale(k,k);
 const colors=['#292b28','#51483e','#746b50','#ac9663','#c7b381'];
 if(p.kind==='olthoi_shell_scatter'){
  const hues=['#5c6044','#8c8257','#b6a575','#d6c397'];
  for(const [x,y,w] of [[-24,0,9],[-9,-6,12],[5,1,7],[18,-8,10],[25,4,5],[-10,8,6]]){
   paintPoly(c,[[x-w*.5,y],[x-w*.4,y-w*.35],[x+w*.1,y-w*.6],[x+w*.5,y-w*.3],[x+w*.5,y+w*.25],[x,y+w*.35]],hues[1],hues[0]);
   c.fillStyle=hues[2];c.fillRect(x-w*.3,y-w*.3,w*.4,2);c.fillStyle=hues[3];c.fillRect(x,y-w*.3,2,1);
  }
 }else if(p.kind==='olthoi_burrow'){
  paintPoly(c,[[-37,0],[-36,-12],[-30,-24],[-21,-35],[-12,-37],[-3,-42],[10,-38],[25,-29],[33,-17],[37,0]],colors[1],colors[0]);
  paintPoly(c,[[-33,-12],[-22,-31],[-3,-38],[14,-33],[28,-20],[26,-10],[10,-12],[-9,-9]],colors[2]);
  paintPoly(c,[[-30,-8],[-19,-26],[-9,-24],[-6,-13],[-12,0],[-32,0]],colors[3],colors[0]);
  paintPoly(c,[[11,0],[7,-16],[17,-26],[28,-21],[33,-5],[36,0]],colors[2],colors[0]);
  paintPoly(c,[[-19,1],[-18,-10],[-12,-22],[-2,-27],[9,-22],[18,-10],[20,1]],'#171919','#3c342e');
  paintPoly(c,[[-17,1],[-15,-8],[-9,-16],[-2,-18],[8,-13],[14,1]],'#20251f');
  paintPoly(c,[[-23,0],[-16,-5],[8,-5],[20,0],[23,4],[-25,4]],'#6f6547');
  for(const [x,y,w,h] of [[-25,-20,6,3],[-18,-30,7,3],[-4,-34,8,3],[11,-28,6,3],[24,-15,5,3],[-25,-7,4,3]]){c.fillStyle=colors[4];c.fillRect(x,y,w,h);}
  for(const [x,y,w,h] of [[-30,-17,4,7],[-22,-25,3,4],[-12,-34,4,3],[4,-35,3,5],[16,-25,4,5],[21,-17,3,4],[28,-8,4,5]]){
   c.fillStyle='#514b38';c.fillRect(x,y,w,h);c.fillStyle='#9b895e';c.fillRect(x+1,y+1,Math.max(1,w-2),1);
  }
  for(const [x,y] of [[-34,2],[-28,5],[-30,-5],[30,2],[26,6]]){c.fillStyle='#53613c';c.fillRect(x,y-6,2,7);c.fillStyle='#819052';c.fillRect(x-2,y-5,2,3);c.fillRect(x+2,y-7,1,5);}
  for(const [x,y] of [[-32,-2],[-25,6],[27,5],[32,-4]]){c.fillStyle='#9a895a';c.fillRect(x,y,4,2);}
 }else{
  paintPoly(c,[[-32,1],[-18,-12],[1,-15],[23,-9],[31,2],[14,7],[-19,7]],'#665846','#38392d');
  const egg=['#4d5440','#879069','#b7c49a','#d8e1b0','#eff0cf'];
  for(const [x,y,r] of [[-19,-6,8],[-6,-12,10],[9,-8,10],[21,-3,7],[-6,1,7]])stone(c,x,y,r,r*1.04,egg);
  c.fillStyle='#a2b47c';c.fillRect(-11,-17,3,4);c.fillRect(11,-13,2,4);
 }
 c.restore();return true;
}
