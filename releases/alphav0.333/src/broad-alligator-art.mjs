import {alligatorMotion,defaultAlligatorMotion,validateAlligatorMotion} from './alligator-motion.mjs';
import {facingIndex,projectPoint,poseAt} from './player-motion.mjs';
import {lionAction,lionFrame} from './lion-motion.mjs';
import {pixelLine,pixelPolygon,pixelVolume} from './pixel-shapes.mjs';
import {paintLayers} from './render-order.mjs';
// Original native variant, designed from a generated broad-snouted,
// charcoal-olive alligator study. No imported image pixels at runtime.
export function defaultBroadAlligatorMotion(){
 const model=defaultAlligatorMotion();model.name='Broadback Alligator / low armored river hunter';
 model.palette={body:'#474c37',shade:'#292f2b',light:'#77785a',mouth:'#c5b47d',eyes:'#d9ab54',outline:'#1e2927',belly:'#9b9260',flank:'#5b5e3e'};
 model.shape={...model.shape,bodyWidth:16,headWidth:8.5,legWidth:4.8,tailWidth:12};
 return model;
}
export const broadAlligatorMotion=defaultBroadAlligatorMotion();
export function replaceBroadAlligatorMotion(model){
 // The source uses the same established native skeleton and clips; keep an
 // editable model while guarding the variant's existing type and joint set.
 if(!validateAlligatorMotion(model))throw Error('Invalid broadback rig');
 Object.assign(broadAlligatorMotion,structuredClone(model));
}
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),shift=(a,x,y,z)=>[a[0]+x,a[1]+y,a[2]+z];
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
export function broadAlligatorPose(model,a,time,supplied){
 const action=a.animationAction||(a.hp<=0?'death':a.state==='charge'?'lunge':lionAction(a)),clip=model.clips[action]||model.clips.idle;
 const frame=Number.isFinite(a.playerFrame)?a.playerFrame:action==='death'?clamp((a.deathTimer||0)/.72,0,1)*(clip.length-1):action==='lunge'?clamp(1-(a.timer||0)/(a.motionDuration||.48),0,1)*(clip.length-1):lionFrame({...a,animationAction:action},time,model);
 const raw=supplied||poseAt(model,action,frame),pose=Object.fromEntries(Object.entries(raw).map(([n,v])=>[n,[...v]])),walk=['walk','run'].includes(action);
 const phase=frame*Math.PI*2/Math.max(1,clip.length),wave=walk?Math.sin(phase):0;
 for(const [n,amp,lag] of [['pelvis',.8,0],['chest',.9,Math.PI],['tailBase',1.1,.52],['tailMid',3.2,1.05],['tailTip',5.1,1.6]])if(walk)pose[n][0]+=Math.sin(phase-lag)*amp;
 // Full broad U snout, low heavy body and grounded splayed limbs. The
 // inherited contact poses remain intact; only the outer art is tailored.
 for(const n of ['head','face','muzzle','nose']){pose[n][2]=Math.max(2,pose[n][2]-.7);}
 for(const n of ['tailBase','tailMid','tailTip'])pose[n][2]=Math.max(.6,pose[n][2]*.75);
 return {pose,action,frame,wave};
}
export function drawBroadAlligator(c,a,time,m=broadAlligatorMotion,supplied){
 const {pose,action,frame}=broadAlligatorPose(m,a,time,supplied),d=facingIndex(a.faceX,a.faceY),p=Object.fromEntries(Object.entries(pose).map(([n,v])=>[n,projectPoint(v,d)])),pal=m.palette,q=[];
 const polygon=(pts,col)=>pixelPolygon(c,pts.map(v=>projectPoint(v,d)),col),line=(u,v,col,w)=>pixelLine(c,projectPoint(u,d),projectPoint(v,d),col,w);
 const add=(id,bone,depth,fn,bones=[bone])=>q.push({id,bone,bones,depth,fn});
 const bodyDepth=(p.pelvis.depth+p.chest.depth)/2;
 // Cross-section ribbon with four true facets. Each ring follows the living
 // centreline, so plates and belly bend with the tail instead of floating.
 const shell=(ribs,colors=pal)=>{
  const ring=(r,s,h)=>shift(r.v,s*r.w,0,r.z*h);
  for(let i=0;i<ribs.length-1;i++){
   const x=ribs[i],y=ribs[i+1],near=d>=1&&d<=3?1:-1,far=-near;
   const poly=(s,t,h1,h2,col)=>polygon([ring(x,s,h1),ring(y,s,h1),ring(y,t,h2),ring(x,t,h2)],col);
   poly(far,near,0,0,colors.outline);
   poly(far,far*.48,0,1,colors.body);poly(far*.48,near*.48,1,1,colors.light);poly(near*.48,near,1,0,colors.shade);
   // Lower flank is ochre band with irregular square scute corners.
   polygon([ring(x,near,0),ring(y,near,0),shift(ring(y,near,0),0,0,-1.6),shift(ring(x,near,0),0,0,-1.6)],colors.belly||pal.belly);
   line(ring(x,near,0),ring(y,near,0),colors.outline,1);
  }
 };
 const scutes=(ribs,rows=3)=>{
  for(let i=1;i<ribs.length-1;i++){
   const r=ribs[i],length=Math.hypot(ribs[i+1].v[0]-r.v[0],ribs[i+1].v[1]-r.v[1]),l=Math.min(2.5,length*.45);
   for(let k=0;k<rows;k++){
    const u=rows===1?0:(k/(rows-1)-.5)*.95,w=Math.min(2.6,r.w/(rows+.6)),x=r.v[0]+u*r.w,y=r.v[1]+(k%2)*.45,z=r.v[2]+r.z*(1-Math.abs(u)*.62);
    polygon([[x-w,y-l,z],[x+w,y-l,z],[x+w*.82,y+l,z-.35],[x-w*.86,y+l,z-.35]],pal.shade);
    polygon([[x-w*.76,y-l*.73,z+.35],[x+w*.76,y-l*.7,z+.35],[x+w*.55,y+l*.38,z+.65],[x-w*.58,y+l*.48,z+.65]],pal.body);
    line([x-w*.72,y-l*.65,z+.8],[x+w*.55,y-l*.61,z+.8],pal.light,1);
   }
  }
 };
 for(const [s,sgn]of[['L',-1],['R',1]])for(const names of [['shoulder','elbow','frontPaw'],['hip','knee','rearPaw']]){
  const [r,k,f]=names.map(n=>pose[n+s]),far=projectPoint(r,d).depth<bodyDepth;
  add(names[0]+' '+s,names[0]+s,far?bodyDepth-3:bodyDepth+.3,()=>{
   const paw=shift(f,sgn*.8,0,0),joint=shift(k,sgn*.5,.1,.25);
   pixelVolume(c,r,4.9,4.4,3.8,d,pal);
   line(r,joint,pal.outline,8);line(r,joint,pal.body,6);
   pixelVolume(c,joint,4.1,3.6,2.4,d,pal);line(joint,paw,pal.outline,6);line(joint,paw,pal.shade,4.6);
   pixelVolume(c,paw,3.5,3.3,1.6,d,pal);
   for(let n=-1;n<=1;n++)line(shift(paw,sgn*n*1.6,1.4,0),shift(paw,sgn*n*1.65,3.1,-.1),pal.belly,1);
  },names.map(n=>n+s));
 }
 const tr=[];
 for(let i=0;i<13;i++){
  const t=i/12,first=t<=.48,v=first?mix(pose.tailBase,pose.tailMid,t/.48):mix(pose.tailMid,pose.tailTip,(t-.48)/.52);
  tr.push({v,w:.55+8.5*(1-t)**1.15,z:.5+3.9*(1-t)**.85});
 }
 add('Continuous plated tail','tailBase',(p.tailBase.depth+p.tailTip.depth)/2,()=>{shell(tr);scutes(tr,2);},['tailBase','tailMid','tailTip']);
 const rump=mix(pose.tailBase,pose.pelvis,.15),neck=mix(pose.chest,pose.head,.63),ribs=[];
 for(let i=0;i<10;i++){
  const t=i/9,v=t<.5?mix(rump,pose.pelvis,t*2):mix(pose.pelvis,neck,(t-.5)*2),shape=Math.sin(Math.PI*t);
  ribs.push({v,w:6.3+5.3*shape,z:2.1+3.8*shape});
 }
 add('Armored broad trunk','chest',bodyDepth,()=>{
  pixelVolume(c,mix(pose.pelvis,pose.chest,.38),11.5,14.8,4.8,d,{...pal,body:pal.belly,shade:'#716749',light:'#b8ab78'});
  pixelVolume(c,mix(pose.chest,pose.head,.59),7.3,9.0,3.8,d,pal);
  shell(ribs);scutes(ribs,4);
  // Irregular quiet flank scale plates, not noisy evenly spaced outlines.
  for(let i=1;i<8;i++)for(const sign of [-1,1]){const r=ribs[i],v=shift(r.v,sign*r.w*.93,0,.55);const s=projectPoint(v,d);c.fillStyle=pal.flank;c.fillRect(Math.round(s.x),Math.round(s.y),2+(i%3===0?1:0),1);}
 },['pelvis','chest']);
 add('Broad U-shaped articulated jaw','head',p.head.depth,()=>{
  const h=pose.head,f=pose.face,n=pose.nose,mz=pose.muzzle,tip=shift(n,0,1.5,-.1);
  // Wide overlapping nape and jaw, rather than detached head/neck.
  pixelVolume(c,mix(pose.chest,h,.74),7.3,7.3,3.7,d,pal);
  pixelVolume(c,h,7.6,6.4,3.65,d,pal);
  const upper=[{v:h,w:7.5,z:3.7},{v:f,w:7.0,z:2.7},{v:mz,w:6.65,z:1.9},{v:n,w:6.35,z:1.55},{v:tip,w:4.9,z:1.05}];
  const open=['attack','bite','lunge','windup'].includes(action)?action==='windup'?1.7:3.3+Math.sin(clamp(frame/7,0,1)*Math.PI)*3:0;
  const lower=upper.map((r,i)=>({v:shift(r.v,0,0,-1.8-open*i/(upper.length-1)),w:r.w*.95,z:.95}));
  shell(lower,{...pal,body:pal.belly,light:'#c6bb89',shade:'#82764e'});shell(upper);
  for(const s of [-1,1]){
   for(let i=0;i<upper.length-1;i++)line(shift(upper[i].v,s*upper[i].w*.94,0,-.38),shift(upper[i+1].v,s*upper[i+1].w*.94,0,-.38),pal.outline,1);
   if(![3,4,5].includes(d)&&(d===0||d===2&&s<0||d===6&&s>0||d===1&&s<0||d===7&&s>0)){
    for(let i=1;i<4;i++){const v=shift(upper[i].v,s*upper[i].w*.91,0,-.72);line(v,shift(v,0,0,-(open>1?1.6:.55)),pal.mouth,1);}
    const eye=shift(h,s*4.5,1.65,3.6);
    pixelVolume(c,eye,2.8,3.1,1.75,d,pal);
    const e=projectPoint(shift(eye,s*.45,.8,.8),d);c.fillStyle=pal.outline;c.fillRect(Math.round(e.x)-1,Math.round(e.y)-1,3,3);c.fillStyle=pal.eyes;c.fillRect(Math.round(e.x),Math.round(e.y),2,1);c.fillStyle='#fff1aa';c.fillRect(Math.round(e.x),Math.round(e.y)-1,1,1);
   }
   const nostril=projectPoint(shift(n,s*2.5,.4,1.8),d);c.fillStyle=pal.outline;c.fillRect(Math.round(nostril.x),Math.round(nostril.y),2,1);
  }
 },['head','face','muzzle','nose']);
 paintLayers(q,m,d,c,p,true);return p;
}
