import {pixelVolume,pixelLine,pixelPolygon} from './pixel-shapes.mjs';
import {projectPoint} from './player-motion.mjs';
import {paintLayers} from './render-order.mjs';
const tau=Math.PI*2;
// The whole bird shares a single gentle, alternating weight transfer; the
// native independent feet retain their clip's existing ground contacts.
export function penguinArtPose(raw,frame,clip,action){
 const pose={...raw},moving=['walk','run','waddle'].includes(action);
 const length=Math.max(1,clip?.length||8),cycle=((frame%length)+length)%length/length;
 const u=cycle*tau,lean=moving?Math.sin(u)*1.2:0,bob=moving?Math.abs(Math.sin(u))*.55:0;
 for(const [name,amount] of [['pelvis',.4],['chest',.7],['neck',.9],['head',1],['beak',1],['wingL',.65],['wingR',.65]]){
  const j=raw[name];if(j)pose[name]=[j[0]+lean*amount,j[1],j[2]+bob];
 }
 if(moving)for(const [side,sgn] of [['L',-1],['R',1]]){
  const phase=(cycle+(side==='L'?0:.5))%1,stance=.62,stride=14*stance,u=phase<stance?0:(phase-stance)/(1-stance);
  const y=phase<stance?stride*(.5-phase/stance):stride*(-.5+u*u*(3-2*u));
  pose['foot'+side]=[sgn*3.3,y,phase<stance?1:1+Math.sin(u*Math.PI)*2.2];
 }
 if(action==='slide'||action==='dive'){
  const k=action==='slide'?.58:.74;
  for(const name of ['pelvis','chest','neck','head','beak','wingL','wingR'])if(pose[name])pose[name]=[pose[name][0],pose[name][1]+Math.max(0,pose[name][2]-8)*.39,pose[name][2]*k];
 }
 return pose;
}
export function drawNativePenguin(c,m,raw,d,frame,clip,action){
 const pose=penguinArtPose(raw,frame,clip,action),p=Object.fromEntries(Object.entries(pose).map(([k,v])=>[k,projectPoint(v,d)])),q=[];
 const pal={...m.palette,body:'#35454f',shade:'#1f303b',light:'#60727a',outline:'#19252d',belly:'#f0ead6',feet:'#c08b4e',beak:'#d9ad68'};
 const V=(id,bone,centre,rx,ry,rz,colors=pal,depth=projectPoint(centre,d).depth)=>q.push({id,bone,bones:[bone],depth,fn:()=>pixelVolume(c,centre,rx,ry,rz,d,colors)});
 const shift=(v,x,y,z)=>[v[0]+x,v[1]+y,v[2]+z];
 const head=shift(pose.head,0,.15,1.9),body=shift(pose.pelvis,0,-.8,4.1),neck=shift(pose.neck,0,0,.3),torsoDepth=projectPoint(body,d).depth;
 const bib={...pal,body:pal.belly,shade:'#b6bfb3',light:'#fff8e8',outline:'#a2afa8'};
 // Feet underneath, broad low paddle with narrow pale toes.
 for(const [side,sign] of [['L',-1],['R',1]]){
  const f=pose['foot'+side];if(!f)continue;
  const foot=shift(f,sign*.6,1.1,.2),coat={...pal,body:pal.feet,shade:'#91623a',light:'#e5c186'};
  V('Webbed foot '+side,'foot'+side,foot,2.75,3.3,1.05,coat,projectPoint(foot,d).depth-12);
 }
 V('Rounded torso','pelvis',body,7.9,6.4,10.3,pal,torsoDepth);
 V('Neck','neck',neck,4.7,4.5,5.1,pal,torsoDepth+.02);
 V('Crown','head',head,5,4.9,5.2,pal,torsoDepth+.03);
 // Cream breast is physically on the forward outer curve. Never paint it
 // over the back; side views show a thin forward edge rather than a mask.
 if(d===0||d===1||d===7){
  V('Ivory breast','chest',shift(body,0,3.1,-.8),5.95,3.2,8.5,bib,torsoDepth+.06);
  V('Chin','head',shift(head,0,2.5,-2.25),3.1,2.3,2.2,bib,torsoDepth+.08);
 }else if(d===2||d===6){
  V('Side breast','chest',shift(body,0,4.0,-.9),3.1,2.2,8.2,bib,torsoDepth+.055);
  V('Chin edge','head',shift(head,0,2.95,-1.7),2.2,1.7,1.9,bib,torsoDepth+.075);
 }
 for(const [side,sign] of [['L',-1],['R',1]]){
  const w=pose['wing'+side];if(!w)continue;
  const shoulder=shift(pose.chest,sign*6.1,-.6,1.5),tip=shift(shoulder,sign*1.9,-1.25,-8.9);
  const near=projectPoint(shoulder,d).depth>=torsoDepth,depth=torsoDepth+(near?.12:-.13);
  q.push({id:'Flipper '+side,bone:'wing'+side,bones:['wing'+side],depth,fn:()=>{
   const a=projectPoint(shoulder,d),b=projectPoint(tip,d),dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len;
   const f=(t,w)=>({x:a.x+dx*t+nx*w,y:a.y+dy*t+ny*w});
   pixelPolygon(c,[f(0,-1.5),f(.28,-2.9),f(.75,-2.1),f(1,0),f(.72,2.1),f(.2,2.4),f(0,1.5)],pal.outline);
   pixelPolygon(c,[f(.08,-.8),f(.35,-1.8),f(.79,-.8),f(.94,0),f(.6,1.2),f(.2,1.2)],pal.shade);
   pixelLine(c,f(.12,-.8),f(.6,-1.15),pal.light,1);
  }});
 }
 if(![3,4,5].includes(d)){
  const beak=shift(head,0,4.8,-1.35),b=projectPoint(beak,d),tip=projectPoint(shift(beak,0,2.7,-.45),d);
  q.push({id:'Beak','bone':'beak',depth:torsoDepth+.2,fn:()=>{
   pixelLine(c,b,tip,pal.outline,3.8);pixelLine(c,b,tip,pal.beak,2.2);
   pixelLine(c,{x:b.x,y:b.y-1},{x:tip.x,y:tip.y-1},'#f1d18d',1);
  }});
 }
 for(const sign of [-1,1]){
  if([3,4,5].includes(d)||d===2&&sign>0||d===6&&sign<0||d===1&&sign>0||d===7&&sign<0)continue;
  const eye=projectPoint(shift(head,sign*3.3,3.1,.35),d);
  q.push({id:'Eye '+sign,bone:'head',depth:torsoDepth+.22,fn:()=>{
   c.fillStyle=pal.outline;c.fillRect(Math.round(eye.x)-1,Math.round(eye.y)-1,3,3);
   c.fillStyle='#d4b26d';c.fillRect(Math.round(eye.x),Math.round(eye.y),1,1);
   c.fillStyle='#fff8e5';c.fillRect(Math.round(eye.x)-1,Math.round(eye.y)-1,1,1);
  }});
 }
 paintLayers(q,m,d,c,p,true);return p;
}
