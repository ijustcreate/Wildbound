import {MYSTERY_DOG_RIG,sampleMysteryDogPose} from './mystery-dog-motion.mjs';
import {facingIndex,projectPoint} from './player-motion.mjs';

const ink='#281e25',saddle='#60382d',fur='#ac613b',rim='#dc9053',cream='#ffebb8';
export function pipAction(dog,time){
 if(dog.home)return 'curl';
 if(dog.wag>time)return 'wag';
 if(dog.gesture)return dog.gesture;
 if(dog.moving&&dog.speed>42)return 'run';
 if(dog.moving)return dog.speed>26?'trot':'walk';
 return dog.idle>1.1?'sit':'idle';
}
export function pipPose(dog,time){
 const action=pipAction(dog,time);
 const stride=action==='walk'?11:action==='trot'?14:action==='run'?26:0;
 const sniff=action==='sniff',alert=action==='alert';
 const actor={animationAction:action==='curl'?'sit':sniff?'idle':alert?'wag':action};
 if(stride&&Number.isFinite(dog.distance)){
  const clip=MYSTERY_DOG_RIG.clips[action];
  actor.playerFrame=(dog.distance%stride)/stride*clip.length;
 }
 const pose=sampleMysteryDogPose(actor,time);
 const direction=facingIndex(dog.faceX??dog.face??1,dog.faceY??0);
 const points={};
 for(const [key,joint] of Object.entries(pose)){
  // Shorten the neck for Pip and retain the rig's pitch, paw contacts and gait.
  let [x,y,z]=joint;
  if(sniff||alert){
   const phase=dog.gestureTime||0;
   const blend=Math.min(1,phase*6,Math.max(0,(dog.remaining??1)*6));
   const head=['head','nose','muzzle','jaw','eyeL','eyeR','earL','earR','earTipL','earTipR'].includes(key);
   const weight=head?1:key==='neck'?.48:key==='chest'?.16:0;
   if(sniff){
    z+=weight*blend*(-26+1.5*Math.cos(phase*18));
    y+=weight*blend*6;
    x+=weight*blend*3*Math.sin(phase*7);
   }else{
    z+=weight*blend*(4+Math.sin(phase*9));
    if(key.startsWith('ear'))z+=blend*5;
    if(key==='frontPawL'||key==='elbowL')z+=blend*5;
   }
  }
  const lift=z>20?(z-20)*.63+20:z;
  points[key]=projectPoint([x,y,lift],direction);
 }
 return {action,direction,points};
}
export function drawPip(c,dog,t){
 const {direction,points:p,action}=pipPose(dog,t);
 const view=Math.min(direction,8-direction),side=direction>0&&direction<4?-1:1;
 const forward=view===0||view===4?0:side;
 const r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
 const line=(a,b,w,color)=>{
  const count=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)));
  for(let i=0;i<=count;i++)r(a.x+(b.x-a.x)*i/count-w/2,a.y+(b.y-a.y)*i/count-w/2,w,w,color);
 };
 const oval=(q,rx,ry,color)=>{
  for(let j=-ry;j<ry;j++){
   const half=Math.round(rx*Math.sqrt(1-((j+.5)/ry)**2));
   r(q.x-half,q.y+j,2*half,1,color);
  }
 };
 if(action==='curl'){
  // The hound tucks his muzzle into his flank on the basket cushion.
  const rise=Math.round(Math.sin(t*2.1)*.7);
  oval({x:0,y:-6+rise},15,9,ink);oval({x:0,y:-6+rise},14,8,fur);
  oval({x:-4,y:-8+rise},8,5,saddle);
  r(2,-11,10,9,'#b67346');r(4,-6,8,4,cream);r(4,-6,3,2,ink);
  r(7,-8,3,1,ink);r(10,-11,4,7,saddle);r(2,-11,3,6,saddle);
  r(-11,-4,6,4,rim);r(-8,-2,12,3,rim);r(2,-3,4,3,cream);
  if(dog.wag>t){r(8,-9,1,2,ink);r(4,-5+Math.sin(t*9),3,1,'#ef8181');}
  return;
 }
 c.save();c.scale(.63,.63);c.translate(0,-2);
 const tail=()=>{
  for(const [width,color] of [[5,ink],[3,fur]]){
   line(p.tailBase,p.tailMid,width,color);line(p.tailMid,p.tailTip,width,color);
  }
  const tip=p.tailTip;
  line(tip,{x:tip.x*.55+p.tailMid.x*.45,y:tip.y*.55+p.tailMid.y*.45},3,cream);
 };
 const legs=[];
 for(const s of ['L','R']){
  legs.push([p['shoulder'+s],p['elbow'+s],p['frontPaw'+s]]);
  legs.push([p['hip'+s],p['knee'+s],p['hock'+s],p['rearPaw'+s]]);
 }
 function leg(parts,near){
  const foot=parts.at(-1);
  for(const w of [6,4]){
   for(let j=1;j<parts.length;j++)line(parts[j-1],parts[j],w,w===6?ink:near?fur:saddle);
  }
  r(foot.x-4+forward,foot.y-2,8,5,ink);
  r(foot.x-3+forward,foot.y-2,6,3,near?cream:'#be966c');
 }
 legs.sort((a,b)=>a[0].depth-b[0].depth);
 if(view<3)tail();
 legs.slice(0,2).forEach(l=>leg(l,false));
 function body(){
  line(p.pelvis,p.chest,14,ink);
  for(const joint of [p.pelvis,p.chest])oval(joint,10,10,ink);
  line(p.pelvis,p.chest,12,fur);
  for(const joint of [p.pelvis,p.chest])oval(joint,8,8,fur);
  const back={x:(p.pelvis.x+p.chest.x)*.5,y:(p.pelvis.y+p.chest.y)*.5-4};
  oval(back,8,5,saddle);r(back.x-4,back.y-5,7,1,rim);
 }
 if(view<3)body();
 legs.slice(2).forEach(l=>leg(l,true));
 line(p.chest,p.neck,13,ink);line(p.chest,p.head,10,fur);
 if(view<=2)oval({...p.chest,x:p.chest.x+forward*4},5,7,cream);
 const n=p.neck;
 r(n.x-8,n.y-1,16,6,ink);r(n.x-7,n.y,14,4,'#bd3d33');r(n.x-6,n.y,11,1,'#ff8152');
 if(view<3)r(n.x+forward*4-2,n.y+3,4,4,'#eeb74d');
 const h=p.head;
 oval(h,10,10,ink);oval(h,8,8,fur);
 if(view<=2){
  r(h.x+forward*2-2,h.y-7,4,10,cream);
  const snout={x:h.x+forward*(view===2?9:5),y:h.y+4};
  oval(snout,8,5,ink);oval(snout,6,4,cream);
  r(snout.x+forward*4-2,snout.y-3,5,4,ink);
  if(view!==0)for(const eye of [p.eyeL,p.eyeR]){
   if(view===2&&eye.depth<h.depth)continue;
   r(eye.x+forward-1,h.y-4,3,Math.sin(2*t)>.995?1:4,ink);
   r(eye.x+forward-1,h.y-6,3,1,rim);
  }
  if(action==='wag'||action==='alert')r(snout.x-2,snout.y+3,4,4+Math.round(Math.sin(t*10)),'#ff888a');
 }
 for(const s of ['L','R']){
  const ear=p['ear'+s],tip=p['earTip'+s];
  if((view===1||view===2)&&ear.depth<h.depth-1)continue;
  const x=h.x+(s==='L'?-1:1)*Math.cos(direction*Math.PI/4)*(view===0?10:8)-forward*4;
  const flap={x:x+Math.sin(t*(dog.moving?12:3))*(dog.moving?2:1),y:h.y+3+Math.abs(ear.y-tip.y)*.6};
  line({x,y:h.y-5},flap,8,ink);line({x,y:h.y-5},flap,6,saddle);
  r(x-2,h.y-7,4,2,'#87503a');
 }
 if(view===0){
  // Keep both eyes readable between the hanging ears at game scale.
  for(const dx of [-5,3]){
   r(h.x+dx,h.y-6,3,1,rim);
   r(h.x+dx,h.y-4,3,Math.sin(2*t)>.995?1:4,ink);
  }
 }
 if(view>=3){body();tail();}
 c.restore();
}
