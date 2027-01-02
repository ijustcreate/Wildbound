// Original camelid anatomy, designed from the supplied cream fleece and
// long-neck llama references. Eight real projections on the native rig.
import {projectPoint,facingIndex} from './actor-projection.mjs';
import {pixelLine,pixelPolygon,pixelVolume} from './pixel-shapes.mjs';
import {paintLayers} from './render-order.mjs';
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t),add=(a,b)=>a.map((x,i)=>x+b[i]),cl=(v,a,b)=>Math.max(a,Math.min(b,v));
const wool={body:'#d0b58c',shade:'#a08a6c',light:'#ead9bb',outline:'#806b56'},cream={body:'#e4d4b8',shade:'#b4a088',light:'#f7ead0',outline:'#a89176'},face={body:'#9b775a',shade:'#6f5144',light:'#c9aa87',outline:'#634b3e'},hoof={body:'#6c6056',shade:'#483d39',light:'#9b8873',outline:'#4b4039'};
const fleck={key:'llama-fleece-v1',material(x,y,z){const v=Math.sin(x*97.3+y*71.9+z*37.8)*43758.5;return z>-.3&&v-Math.floor(v)>.82?{...wool,body:'#dbc4a0',light:'#f2dfc0'}:null;}};
export function llamaRestJoints(base){
 const j=structuredClone(base),set=(n,p)=>{if(j[n])j[n].position=p;};
 set('pelvis',[0,-7,17]);set('chest',[0,5,18]);set('neck',[0,8,29]);set('head',[0,11,38]);set('muzzle',[0,16,36.2]);set('tailBase',[0,-16,19]);set('tailMid',[0,-18,22]);set('tailTip',[0,-20,21.5]);
 for(const [side,sgn]of[['L',-1],['R',1]]){
  set('shoulder'+side,[sgn*4.9,7,15]);set('elbow'+side,[sgn*4.9,7.9,7.8]);set('frontPaw'+side,[sgn*4.9,7.2,1]);
  set('hip'+side,[sgn*5,-8,15]);set('knee'+side,[sgn*5,-5.4,8]);set('rearPaw'+side,[sgn*5,-9,1]);
  set('eye'+side,[sgn*3.45,12.5,39.2]);set('ear'+side,[sgn*2.2,9.7,42.5]);
 }
 return j;
}
// Real displacement clocks the planted part of each cycle. Hooves don't
// skate forward while the corresponding leg bears weight.
export function llamaPose(model,actor,sample,time,supplied=false){
 if(supplied)return sample;
 const rest=model.joints,q=Object.fromEntries(Object.entries(rest).map(([k,v])=>[k,v.position.slice()]));
 const moving=actor.hp>0&&actor.moving&&!actor.frozen,run=moving&&(actor.state==='flee'||actor.movementGait==='run'||actor.animationAction==='run'||actor.animationAction==='trot'),stride=run?28:22,stance=run?.57:.73,travel=(actor.step||0)/.13,renderScale=47/48,angle=facingIndex(actor.faceX,actor.faceY)*Math.PI/4,ca=Math.cos(angle),sa=Math.sin(angle),longitudinal=1+ca*ca,lateral=sa*ca/longitudinal,cycle=travel*longitudinal/(stride*renderScale);
 const bob=moving?Math.abs(Math.sin(cycle*Math.PI*2))*(run?1:.35):Math.sin(time*1.6+(Number(actor.id)||0))*.22;
 const action=actor.animationAction||actor.state,headDelta=(k,i)=>cl((sample?.[k]?.[i]??rest[k].position[i])-rest[k].position[i],-2,2)*.5;
 const warn=action==='spit-warning'?Math.sin(Math.max(0,Math.min(1,actor.poseTime??.5))*Math.PI):0;
 for(const n of ['pelvis','chest','neck','head','muzzle','tailBase','tailMid','tailTip','eyeL','eyeR','earL','earR']){
  q[n][2]+=bob+(n==='head'||n==='neck'?headDelta(n,2):0);
  if(['neck','head','muzzle','eyeL','eyeR','earL','earR'].includes(n)){q[n][1]+=warn*1.2+Math.sin(time*1.7)*.18;q[n][2]-=warn*(n==='neck'?.7:1.1);}
 }
 for(const [side,sgn]of[['L',-1],['R',1]])for(const front of [true,false]){
  const root=(front?'shoulder':'hip')+side,knee=(front?'elbow':'knee')+side,paw=(front?'frontPaw':'rearPaw')+side;
  const off=run?(front===(sgn<0)?0:.5):(front?(sgn<0?0:.5):(sgn<0?.75:.25));
  const u=((cycle+off)%1+1)%1,sw=u<stance?0:(u-stance)/(1-stance),sweep=stride*stance;
  const dy=moving?(u<stance?sweep*(.5-u/stance):sweep*(-.5+sw*sw*(3-2*sw))):0,lift=moving&&u>=stance?Math.sin(sw*Math.PI)*(run?4.1:2.6):0;
  q[root][2]+=bob;q[paw][0]+=dy*lateral;q[paw][1]+=dy;q[paw][2]+=lift;
  const a=q[root],b=q[paw],y=b[1]-a[1],z=b[2]-a[2],len=Math.hypot(y,z)||1,ny=-z/len,nz=y/len;
  const bend=front?2.2:3.2;q[knee]=[a[0]+(b[0]-a[0])*.47,a[1]+y*.47+ny*bend,a[2]+z*.47+nz*bend];
  if(!front)q['hock'+side]=[a[0]+(b[0]-a[0])*.75,a[1]+y*.75-ny*2.2,a[2]+z*.75-nz*2.2];
 }
 if(actor.hp<=0){const t=cl((actor.deathTimer||0)/.55,0,1);for(const v of Object.values(q)){v[0]+=v[2]*t*.46;v[2]*=1-t*.90;}}
 return q;
}
export function drawNativeLlama(c,actor,time,model,sample,supplied=false){
 const pose=llamaPose(model,actor,sample,time,supplied),d=facingIndex(actor.faceX,actor.faceY),p=Object.fromEntries(Object.entries(pose).map(([n,v])=>[n,projectPoint(v,d)])),q=[];
 const part=(id,bone,fn,depth=p[bone].depth,bones=[bone])=>q.push({id,bone,bones,depth,fn});
 const line=(a,b,col,w)=>pixelLine(c,projectPoint(a,d),projectPoint(b,d),col,w);
 const poly=(points,col)=>pixelPolygon(c,points.map(v=>projectPoint(v,d)),col);
 const vol=(v,rx,ry,rz,pal,mark)=>pixelVolume(c,v,rx,ry,rz,d,pal,mark);
 const bodyDepth=(p.pelvis.depth+p.chest.depth)*.5;
 for(const [side,sign]of[['L',-1],['R',1]])for(const front of [true,false]){
  const root=(front?'shoulder':'hip')+side,knee=(front?'elbow':'knee')+side,paw=(front?'frontPaw':'rearPaw')+side,hock=!front?pose['hock'+side]||mix(pose[knee],pose[paw],.5):null;
  const far=sign*Math.sin(d*Math.PI/4)<-.1;
  part((front?'Fore':'Hind')+' limb '+side,root,()=>{const a=pose[root],b=pose[knee],f=pose[paw];line(a,b,wool.outline,4);line(a,b,wool.body,3);vol(b,1.8,2.0,2.0,wool);
   line(b,hock||f,cream.shade,2.55);line(b,hock||f,cream.body,1.5);if(hock){line(hock,f,cream.shade,2.2);line(hock,f,cream.body,1);}
   vol(add(f,[0,.2,.15]),1.65,2.05,1.15,hoof);const v=projectPoint(add(f,[0,1,.5]),d);c.fillStyle=hoof.shade;c.fillRect(Math.round(v.x),Math.round(v.y),1,1);
  },far?Math.min((p[root].depth+p[paw].depth)/2,bodyDepth-.5):(p[root].depth+p[paw].depth)/2,[root,knee,paw]);
  if(far)q.at(-1).finalOccluders=['Llama fleece'];
 }
 part('Llama fleece','pelvis',()=>{const center=mix(pose.pelvis,pose.chest,.44);vol(center,7.1,13.6,7.2,wool,fleck);
  // Layered wool fringe is rooted along the lower barrel, not floating circles.
  const near=Math.sin(d*Math.PI/4)>=0?1:-1;
  for(const [y,z,r]of [[-9,-2,2.9],[-5,-3,3],[-1,-3,2.9],[3,-2.5,2.5]]){const v=add(center,[near*4.8,y,z]);vol(v,2.3,r,2.9,{...wool,outline:wool.body});}
 },bodyDepth,['pelvis','chest']);
 part('Llama short tail','tailBase',()=>{line(pose.tailBase,pose.tailMid,wool.shade,3);vol(pose.tailMid,2.8,3,2.15,wool);vol(pose.tailTip,2.25,2,1.8,{...wool,outline:wool.body});},p.tailBase.depth,['tailBase','tailMid','tailTip']);
 part('Llama tall neck','neck',()=>{
  // Continuous projected organic ribbon from shoulder into the neck/head,
  // unified base tone, with stepped fleece folds on the camera-facing side.
  const a=pose.chest,b=pose.neck,z=pose.head;const aa=projectPoint(a,d),bb=projectPoint(b,d),zz=projectPoint(z,d),widths=[5.25,3.65,3.2],points=[aa,bb,zz];
  const sides=points.map((v,i)=>{const u=points[Math.max(0,i-1)],w=points[Math.min(2,i+1)],dx=w.x-u.x,dy=w.y-u.y,L=Math.hypot(dx,dy)||1;return {x:dy/L,y:-dx/L};});
  const ribbon=(inset,col,lo=-1,hi=1)=>{const v=points.map((p,i)=>({x:p.x+sides[i].x*(widths[i]-inset)*lo,y:p.y+sides[i].y*(widths[i]-inset)*lo})),w=points.map((p,i)=>({x:p.x+sides[i].x*(widths[i]-inset)*hi,y:p.y+sides[i].y*(widths[i]-inset)*hi}));pixelPolygon(c,[...v,...w.reverse()],col);};
  ribbon(0,cream.outline);ribbon(.75,cream.body);ribbon(.9,cream.light,-.85,-.22);ribbon(.9,cream.shade,.55,.86);
  vol(mix(a,b,.13),4.8,5.2,5.1,{...cream,outline:cream.body});
  for(let i=0;i<3;i++){const v=mix(b,a,(i+1)/4),side=Math.sin(d*Math.PI/4)>=0?1:-1;poly([add(v,[side*2.8,-.7,.8]),add(v,[side*3.1,1,-.6]),add(v,[side*2.8,-.1,-2])],i%2?cream.shade:cream.light);}
 },p.neck.depth,['chest','neck','head']);
 const nearEar=sign=>sign*Math.sin(d*Math.PI/4)>=0;
 for(const [side,sign]of[['L',-1],['R',1]]){const bone='ear'+side;
  part('Llama banana ear '+side,bone,()=>{const a=pose[bone],mid=add(a,[sign*.85,-.35,4.2]),tip=add(a,[sign*.25,-.45,8.8]);poly([add(a,[-.95,0,-.8]),add(mid,[-1.25,0,-.4]),tip,add(mid,[1.05,.3,.3]),add(a,[1.1,.4,-.3])],face.outline);poly([add(a,[-.62,.05,0]),add(mid,[-.64,.15,0]),add(tip,[0,.15,-1]),add(mid,[.65,.25,0]),add(a,[.68,.35,0])],cream.body);if(Math.cos(d*Math.PI/4)>-.1||nearEar(sign))line(add(a,[0,.5,.4]),add(mid,[0,.5,1]),face.body,1);},p.head.depth+(nearEar(sign)?.8:-.6));
 }
 part('Llama head','head',()=>{vol(pose.head,4.65,5.2,4.8,{...cream,outline:cream.outline});const tip=pose.muzzle;vol(tip,3.3,4.6,2.6,face);vol(add(tip,[0,2.5,.1]),2.5,2.1,1.6,{...face,body:'#a78a71'});const nose=projectPoint(add(tip,[0,3.5,.8]),d);if(d<3||d>5){c.fillStyle=face.shade;c.fillRect(Math.round(nose.x)-1,Math.round(nose.y)-1,3,1);c.fillStyle='#352b27';c.fillRect(Math.round(nose.x),Math.round(nose.y),1,1);}
  // A little fluffy brow preserves the reference's sweet, recognizable expression.
  for(const x of [-2,0,2])vol(add(pose.head,[x,1.3,3.25]),1.9,2.25,1.9,{...cream,outline:cream.body});
 },p.head.depth);
 for(const [side,sign]of[['L',-1],['R',1]]){
  if(sign*Math.sin(d*Math.PI/4)+Math.cos(d*Math.PI/4)*.42<.08)continue;
  const bone='eye'+side;part('Llama dark eye '+side,bone,()=>{const v=p[bone];c.fillStyle=face.outline;c.fillRect(Math.round(v.x)-2,Math.round(v.y)-1,4,3);c.fillStyle='#332924';c.fillRect(Math.round(v.x)-1,Math.round(v.y)-1,3,2);c.fillStyle='#fff0d4';c.fillRect(Math.round(v.x)-1,Math.round(v.y)-1,1,1);},p.head.depth+1);
 }
 paintLayers(q,model,d,c,p,true);return p;
}
