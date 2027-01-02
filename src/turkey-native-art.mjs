import {pixelVolume,pixelPolygon,pixelLine} from './pixel-shapes.mjs';
import {projectPoint} from './player-motion.mjs';
import {paintLayers} from './render-order.mjs';
const clamp=(n,l,h)=>Math.min(h,Math.max(l,n)),shift=(p,x,y,z)=>[p[0]+x,p[1]+y,p[2]+z],mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),TAU=Math.PI*2;
// Actual clip contact phase drives a restrained, attached turkey body.
// Keep authored simulation and motion timelines; only fit the visible joints
// to a consistent anatomy, especially the transferred skull and toes.
export function turkeyArtPose(m,raw,frame,clip,action){
 const phase=((frame%(clip?.length||8))+(clip?.length||8))%(clip?.length||8)/(clip?.length||8),u=phase*TAU;
 const moving=['walk','run','strut','flap-run'].includes(action),flight=['flap-attack','flap-run','jump'].includes(action);
 const old=m.joints.pelvis.position,root=raw.pelvis,dead=action==='death';
 const bob=dead?0:moving?Math.abs(Math.sin(u))*1.25:clamp(root[2]-old[2],-1,1)*.45;
 const dz=dead?-5:flight?clamp(root[2]-old[2],-1.5,4):0;
 const pelvis=[root[0]*.22,root[1]*.22,11+bob+dz],chest=shift(pelvis,0,3,2);
 const peck=action==='peck'?Math.sin(phase*Math.PI):action==='flap-attack'?Math.sin(phase*Math.PI)*.68:0;
 const nod=moving?Math.sin(u)*1.15:clamp(raw.head[1]-m.joints.head.position[1],-2,2)*.5;
 const neck=shift(chest,0,4+nod*.45+peck*2.6,6+Math.cos(u)*.35-peck*2.8),head=shift(neck,0,1.7+nod*.45+peck*3.5,4+Math.sin(u)*.42-peck*5.2);
 const pose={...raw,pelvis,chest,neck,head,beak:shift(head,0,3.5,-.45),wattle:shift(head,.9,2.1,-3.4),tailFan:shift(pelvis,0,-7,2.8)};
 for(const [s,sgn] of [['L',-1],['R',1]]){
  const t=(phase+(s==='L'?0:.5))%1,duty=.62,stride=20*duty,sw=t<duty?0:(t-duty)/(1-duty);
  const y=moving?(t<duty?stride*(.5-t/duty):stride*(-.5+sw*sw*(3-2*sw))):0;
  const z=moving&&t>=duty?Math.sin(sw*Math.PI)*2.7:0;
  pose['hip'+s]=shift(pelvis,sgn*3.8,0,-3.5);pose['knee'+s]=shift(pelvis,sgn*3.6,2.3+y*.22,-5.9);
  pose['foot'+s]=[sgn*3.8,y+2,dead?2:1+z];
  pose['hock'+s]=[sgn*3.6,y*.58-2.1,3.8+z*.62];
  const wingRoot=shift(chest,sgn*5.5,-.5,1.6),wingBob=flight?clamp((raw['wingTip'+s]?.[2]??10)-m.joints['wingTip'+s].position[2],-4,8)*.6:Math.sin(u+sgn*.7)*.85;
  pose['wing'+s]=wingRoot;pose['wingTip'+s]=shift(wingRoot,sgn*(flight?10:2.8),flight?-3:-7,wingBob-2.3);
 }
 return pose;
}
export function drawNativeTurkey(c,m,raw,d,frame,clip,action){
 const pose=turkeyArtPose(m,raw,frame,clip,action),p=Object.fromEntries(Object.entries(pose).map(([k,v])=>[k,projectPoint(v,d)])),pal=m.palette,q=[],depth=p.pelvis.depth,front=d<3||d>5;
 const V=(id,bone,v,rx,ry,rz,colors=pal,z=projectPoint(v,d).depth)=>q.push({id,bone,bones:[bone],depth:z,fn:()=>pixelVolume(c,v,rx,ry,rz,d,colors)});
 const poly=(pts,col)=>pixelPolygon(c,pts.map(v=>projectPoint(v,d)),col),line=(a,b,col,w=1)=>pixelLine(c,projectPoint(a,d),projectPoint(b,d),col,w);
 for(const [s,sign] of [['L',-1],['R',1]]){
  const hip=pose['hip'+s],k=pose['knee'+s],h=pose['hock'+s],foot=pose['foot'+s],near=projectPoint(hip,d).depth>=depth;
  q.push({id:'Articulated turkey leg '+s,bone:'hip'+s,bones:['hip'+s,'knee'+s,'foot'+s],depth:depth+(near?-.06:-.5),fn:()=>{
   line(hip,k,pal.outline,4);line(k,h,pal.outline,3);line(h,foot,pal.outline,2.7);
   line(hip,k,pal.body,3);line(k,h,pal.leg,1.9);line(h,foot,pal.legLight,1.5);
   for(const t of [-1,0,1]){const toe=shift(foot,t*2.3,3.8-Math.abs(t)*.55,-.4);line(foot,toe,pal.outline,2);line(foot,toe,pal.legLight,1);}
   line(foot,shift(foot,0,-1.5,0),pal.leg,1);
  }});
 }
 V('Turkey rounded trunk','pelvis',pose.pelvis,8.8,10.7,8.2,pal,depth);
 V('Feathered breast','chest',shift(pose.chest,0,1,-.6),6.5,5.8,6.8,{...pal,body:pal.body,light:pal.light,shade:pal.shade},depth+.08);
 const rear=directionRear(d),rump=pose.tailFan,half=11.7; // actual fan plane is attached to rump
 q.push({id:'Attached turkey fan',bone:'tailFan',bones:['tailFan','pelvis'],depth:depth+(rear?.9:-.9),fn:()=>{
  const root=shift(rump,0,0,-.5),width=half;
  for(let i=-4;i<=4;i++){
   const a=i*Math.PI/12,x=Math.sin(a)*width,z=18*Math.cos(a),tip=shift(root,x,-4-Math.abs(i)*.28,z),w=2.25;
   const spread=shift(tip,Math.cos(a)*w,0,-Math.sin(a)*w),other=shift(tip,-Math.cos(a)*w,0,Math.sin(a)*w);
   poly([root,shift(spread,0,0,-2.5),spread,shift(tip,0,0,1),other,shift(other,0,0,-2.5)],pal.outline);
   poly([root,shift(spread,-.5,0,-1.8),shift(tip,0,0,.1),shift(other,.5,0,-1.5)],pal.wing);
   line(mix(root,tip,.72),mix(root,tip,.96),pal.tailLight,1.6);line(mix(root,tip,.2),mix(root,tip,.73),pal.light,1);
  }
  pixelVolume(c,root,5.5,3.2,3.3,d,pal);
 }});
 for(const s of ['L','R']){
  const r=pose['wing'+s],tip=pose['wingTip'+s],near=projectPoint(r,d).depth>depth;
  q.push({id:'Attached turkey wing '+s,bone:'wing'+s,bones:['wing'+s,'wingTip'+s],depth:depth+(near?.2:-.7),fn:()=>{
   const a=projectPoint(r,d),b=projectPoint(tip,d),dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len;
   const at=(t,w)=>({x:a.x+dx*t+nx*w,y:a.y+dy*t+ny*w});
   pixelPolygon(c,[at(0,-1.5),at(.26,-3.4),at(.6,-3.9),at(1,0),at(.75,3.2),at(.3,3.0),at(0,1.5)],pal.outline);
   pixelPolygon(c,[at(.05,-.8),at(.3,-2.5),at(.64,-2.7),at(.95,0),at(.71,2.3),at(.3,2)],pal.wing);
   for(const x of [.38,.56,.74])pixelLine(c,at(x,-1.2),at(Math.min(.96,x+.19),1.5),pal.tailLight,1);
  }});
 }
 const head=pose.head,neck=pose.neck;
 V('Connected bare neck','neck',mix(pose.chest,neck,.68),2.6,3.15,4.8,{...pal,body:pal.face,light:pal.faceLight,shade:pal.faceShade},depth+1.1);
 V('Turkey head','head',head,3.6,3.5,3.7,{...pal,body:pal.face,light:pal.faceLight,shade:pal.faceShade},depth+1.2);
 if(front){
  const b=pose.beak,t=shift(b,0,2.6,-.6);q.push({id:'Attached bill',bone:'beak',depth:depth+1.4,fn:()=>{
    poly([shift(b,-2,-1,1.1),shift(b,2,-1,1.1),t,shift(b,0,.2,-1.15)],pal.outline);
    poly([shift(b,-1.2,-.65,.6),shift(b,1.2,-.65,.6),shift(t,0,-.45,.15)],pal.beak);
   }});
  V('Wattle','wattle',pose.wattle,1.5,1.4,2.5,{...pal,body:pal.wattle,light:pal.wattle,shade:pal.faceShade},depth+1.32);
 }
 for(const s of [-1,1])if(front&&(d===0||d<=2&&s<0||d>=6&&s>0)){
  const eye=projectPoint(shift(head,s*2.3,2,.6),d);q.push({id:'Eye '+s,bone:'head',depth:depth+1.5,fn:()=>{c.fillStyle=pal.outline;c.fillRect(Math.round(eye.x)-1,Math.round(eye.y)-1,3,2);c.fillStyle=pal.tailLight;c.fillRect(Math.round(eye.x),Math.round(eye.y)-1,1,1);}});
 }
 paintLayers(q,m,d,c,p,true);return p;
}
const directionRear=d=>d>=3&&d<=5;
