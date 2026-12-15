import {facingIndex} from './actor-projection.mjs';
import {pixelPolygon} from './pixel-shapes.mjs';

const violet={edge:'#342b45',shade:'#5c425e',body:'#986a84',light:'#c391a0',shine:'#daa7a9',eye:'#e9ca9b'};
const coral={...violet,shade:'#684156',body:'#a36374',light:'#c4868e',shine:'#e5a7a0'};
const mantle=[[-28,-23],[-31,-36],[-27,-52],[-18,-67],[-7,-75],[8,-82],[23,-93],[27,-91],[25,-82],[34,-75],
 [38,-62],[36,-49],[30,-39],[25,-28],[16,-20],[4,-17],[-11,-18],[-21,-20]];
const upper=[[-26,-37],[-23,-51],[-15,-63],[-6,-71],[8,-77],[23,-88],[21,-79],[30,-72],[33,-61],[29,-51],
 [22,-43],[9,-37],[-6,-35],[-16,-37]];
const fill=[[-24,-32],[-25,-43],[-17,-55],[-9,-63],[9,-70],[20,-81],[20,-72],[29,-66],[31,-56],[25,-44],
 [20,-34],[12,-24],[-6,-22],[-18,-24]];
const highlight=[[-23,-43],[-17,-60],[-9,-68],[9,-76],[19,-83],[13,-74],[3,-69],[-6,-61],[-11,-53],[-13,-46]];
const mantleFin=[[-22,-60],[-30,-52],[-39,-46],[-45,-37],[-41,-32],[-33,-34],[-23,-41],[-21,-48]];
const arms=[
 [-17,-23,-59,17,4.9],[-12,-22,-46,29,5.4],[-6,-20,-23,36,5.9],[-2,-19,-7,42,6.4],
 [5,-19,14,42,6.0],[10,-21,33,36,5.6],[15,-22,54,26,5.0],[20,-25,65,14,4.8],
 [-10,-24,-83,15,4.6],[15,-24,87,18,4.6],
];
const poly=(c,points,color)=>pixelPolygon(c,points.map(([x,y])=>({x,y})),color);
const rect=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
const mix=(a,b,t)=>a+(b-a)*t;

export function northernSquidPose(actor,time,target){
 const fx=actor.facingX??actor.faceX??0,fy=actor.facingY??actor.faceY??1;
 const view=facingIndex(fx,fy),sides=[0,-.55,-1,-.66,0,.66,1,.55];
 const turn=sides[view],front=[1,.82,.46,.1,0,.1,.46,.82][view];
 const phase=actor.phase??time,mode=actor.mode??(actor.anger?'windup':'patrol');
 const pace=Number(actor.swimPace)||0,breath=Math.sin(phase*2.5),flute=Math.sin(phase*3.1),bell=1+flute*.034;
 const lift=Math.round(breath*2),brake=mode==='recover'?1:0,travel=mode==='approach'||mode==='windup'?1:0;
 const aim=actor.lift?.id!=null||actor.victim!=null||mode==='assist'||mode==='squeeze';
 const targetX=actor.lift?target?.x:actor.reachX??target?.x,targetY=actor.lift?target?.y:actor.reachY??target?.y;
 const reach=Number.isFinite(targetX)&&Number.isFinite(targetY)?Math.max(0,Math.min(1,actor.reach??(aim?1:0))):0;
 const localTarget=reach?{x:targetX-actor.x,y:targetY-actor.y-17}:null;
 const project=(x,y)=>[x*(.94-Math.abs(turn)*.1)+turn*(-y*.26)+2.5,y*bell+lift];
 const poseArms=arms.map(([sx,sy,ex,ey,width],i)=>{
  const long=i>=8,side=Math.sign(ex),phaseOffset=phase*2.35+i*.92;
  const root=project(sx,sy),current=turn*(15+pace*.2);
  const free=[ex+Math.sin(phaseOffset)*10-current,ey+Math.cos(phaseOffset)*9+(brake?9:0)-travel*8];
  const use=long&&localTarget?reach*.97:0;
  const endpoint=[mix(free[0],(localTarget?.x??0)+side*7,use),mix(free[1],(localTarget?.y??0)+2,use)];
  const length=Math.hypot(endpoint[0]-root[0],endpoint[1]-root[1]),maxLength=long?154:102;
  if(length>maxLength){
   endpoint[0]=root[0]+(endpoint[0]-root[0])*maxLength/length;
   endpoint[1]=root[1]+(endpoint[1]-root[1])*maxLength/length;
  }
  const near=i===2||i===3||i===4||i===5||(turn<-.4?i===1:turn>.4?i===6:false);
  const points=Array.from({length:17},(_,n)=>{
   const t=n/16,arch=Math.sin(t*Math.PI);
   const wave=Math.sin(phaseOffset-t*5)*t*(1-t)*22*(1-use*.56);
   return [mix(root[0],endpoint[0],t)+arch*(side*(long?21:10)+wave)-use*side*arch*8,
    mix(root[1],endpoint[1],t)+arch*(4+wave)+use*arch*(long?9:-4)];
  });
  return {points,width,near,grip:long&&aim&&use>.38,marked:(near||long)&&front>.31};
 });
 return {x:actor.x,y:actor.y,project,turn,front,lift,arms:poseArms,palette:actor.anger?coral:violet};
}

function armEdges(points,width,shrink=1){
 const upper=[],lower=[];
 for(let i=0;i<points.length;i++){
  const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)],[x,y]=points[i];
  const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy)||1;
  const taper=Math.max(.6,width*(1-i/(points.length+.8))**.7)*shrink;
  const nx=-dy/length*taper,ny=dx/length*taper;
  upper.push([x+nx,y+ny]);lower.push([x-nx,y-ny]);
 }
 return {upper,lower};
}

function drawArm(c,{points,width,marked,near},pal,part='all'){
 const paint=part==='tip'?points.slice(8):part==='base'?points.slice(0,10):points;
 const size=part==='tip'?width*.7:width;
 const {upper,lower}=armEdges(paint,size);
 const inner=armEdges(paint,size,.73);
 poly(c,[...upper,...lower.slice().reverse()],near?pal.edge:pal.shade);
 poly(c,[...inner.upper,...inner.lower.slice().reverse()],near?pal.body:pal.shade);
 if(near||marked){
  const light=armEdges(paint,size,.38);
  poly(c,[...light.upper,...paint.slice().reverse()],pal.light);
 }
 if(marked)for(let i=3;i<paint.length-1;i+=3){
  const [x,y]=paint[i],h=i<9&&part!=='tip'?3:2;
  rect(c,x-1,y+1,h,2,pal.shade);rect(c,x-1,y+1,h-1,1,pal.eye);
 }
}

function drawMantle(c,pose){
 const {project:p,turn,front,palette:pal}=pose;
 const shape=(points,color)=>poly(c,points.map(([x,y])=>p(x,y)),color);
 const wing=(side,color)=>shape(mantleFin.map(([x,y])=>[x*side-(side===1?5:0),y-(side===-1?6:0)]),color);
 wing(turn>0?-1:1,pal.edge);wing(turn>0?1:-1,pal.shade);
 shape(mantle,pal.edge);shape(fill,pal.shade);shape(upper,pal.body);shape(highlight,pal.light);
 shape([[-13,-21],[-17,-26],[-13,-31],[-6,-33],[8,-33],[17,-31],[21,-27],[15,-21],[5,-17],[-5,-17]],pal.shade);
 shape([[-10,-24],[-7,-29],[9,-29],[15,-26],[10,-21],[-4,-21]],pal.body);
 if(front<.2)return;
 const eyes=Math.abs(turn)>.8?[{x:turn<0?-15:14,y:-36,f:1}]:[{x:-15,y:-36,f:turn>.2?.67:1},{x:14,y:-36,f:turn<-.2?.67:1}];
 for(const {x,y,f} of eyes){
  shape([[-7,-1],[-5,-6],[1,-8],[6,-5],[8,-1],[4,5],[-2,6],[-6,3]].map(([a,b])=>[x+a*f,y+b*f]),pal.edge);
  shape([[-4,-2],[-2,-5],[2,-5],[5,-2],[5,1],[1,4],[-3,2]].map(([a,b])=>[x+a*f,y+b*f]),pal.eye);
  const [px,py]=p(x+1+2*turn,y-3);
  rect(c,px,py,2,5,pal.edge);rect(c,px-2,py,2,1,pal.shine);
 }
}

export function drawNorthernSquid(c,pose,pass='body'){
 c.save();c.translate(Math.round(pose.x),Math.round(pose.y));
 const {arms,palette}=pose;
 if(pass==='grip'){
  for(const arm of arms)if(arm.grip)drawArm(c,{...arm,near:true},palette,'tip');
 }else{
  for(const arm of arms)if(!arm.near)drawArm(c,arm,palette,arm.grip?'base':'all');
  drawMantle(c,pose);
  for(const arm of arms)if(arm.near)drawArm(c,arm,palette,arm.grip?'base':'all');
 }
 c.restore();
}
