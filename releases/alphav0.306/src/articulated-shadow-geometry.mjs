import {poseAt,projectPoint,facingIndex} from './player-motion.mjs';
import {creatureMotions,creatureAction,creatureFrame} from './creature-motion.mjs';
import {nightMotions,nightAction,nightFrame} from './night-rigs.mjs';
import {scorpionArtPose} from './scorpion-pose.mjs';
import {anacondaVisualPose} from './anaconda-art.mjs';
import {ANACONDA_SEGMENTS} from './anaconda-body.mjs';
import {expeditionCreatureRenderSize} from './expedition-render-size.mjs';
import {addPixelShadowPolygon} from './pixel-shadow.mjs';

export const articulatedShadowActor=a=>['snake','scorpion','scorpion_boss','anaconda'].includes(a?.kind);
const cache=new WeakMap();
export function articulatedShadowPoseKey(a,time){
 if(!articulatedShadowActor(a))return '';
 return [a.kind,a.faceX,a.faceY,a.step,a.state,a.timer,a.attack,a.animationAction,a.playerFrame,a.poseTime,a.moving,a.frozen,a.hit,a.flash,Math.floor(time*20),a.groundHeight,a.jumpHeight].join('/');
}
// Project native 3-D bone coordinates onto the exact camera ground plane used
// by the visible artwork. Never squash a pre-rendered sprite or rotate an oval.
export function articulatedShadowGeometry(a,time,size=expeditionCreatureRenderSize(a)){
 if(!articulatedShadowActor(a))return null;
 const key=[articulatedShadowPoseKey(a,time),time,a.x,a.y,size].join('|'),prior=cache.get(a);
 if(prior?.key===key)return prior.parts;
 const parts=[],dir=facingIndex(a.faceX,a.faceY),scale=a.kind==='scorpion'?size/47*.82:size/48;
 const lift=Math.max(0,(a.jumpHeight||0)+(a.groundHeight||0));
 const point=p=>{const q=projectPoint([p[0],p[1],0],dir);return [a.x+q.x*scale,a.y+q.y*scale,lift+p[2]*scale];};
 const line=(u,v,w)=>{if(u&&v)parts.push({a:point(u),b:point(v),r:w*scale*.5});};
 const volume=(p,rx,ry,rz)=>{const along=ry>rx,short=Math.min(rx,ry),span=Math.max(0,Math.max(rx,ry)-short),lo=[...p],hi=[...p];lo[along?1:0]-=span;hi[along?1:0]+=span;line(lo,hi,short*2);parts.at(-1).h=rz*scale;};
 if(a.kind==='snake'){
  const model=creatureMotions.snake,actor={...a,motionDuration:a.motionDuration||(a.state==='windup'?.85:.65)};
  const pose=poseAt(model,creatureAction('snake',actor),creatureFrame('snake',actor,time,model));
  const chain=['head','neck','pelvis',...Array.from({length:8},(_,i)=>'segment'+i),'tailTip'];
  for(let i=1;i<chain.length;i++){const w=Math.max(1,model.shape.bodyWidth*(a.snakeVariant==='rattlesnake'?1.16:a.snakeVariant==='kingsnake'?.94:1)*(1-i/(chain.length+1)));line(pose[chain[i-1]],pose[chain[i]],w+1);}
  volume(pose.head,model.shape.headRadius,model.shape.headRadius,model.shape.headRadius);line(pose.head,pose.jaw,3);
 }else if(a.kind==='scorpion'){
  const pose=scorpionArtPose(a,time);
  for(const leg of pose.legs){line(leg[0],leg[1],2);line(leg[1],leg[2],1);}
  volume([0,-3,4],6,12,4);
  for(const side of [-1,1]){line([side*4,8,4],[side*11,15,5],3);volume([side*13,20,5],5,6,3);line([side*11,23,5],[side*11,29,5],2);}
  for(let i=1;i<pose.tail.length;i++)line(pose.tail[i-1],pose.tail[i],6-i);
  volume([0,2,pose.height],3,4,3);
 }else if(a.kind==='scorpion_boss'){
  const model=nightMotions.scorpion_boss,pose=poseAt(model,nightAction('scorpion_boss',a,model),nightFrame('scorpion_boss',a,time,model));
  for(const side of ['L','R'])for(let i=0;i<4;i++){line(pose['leg'+i+side],pose['knee'+i+side],4);line(pose['knee'+i+side],pose['foot'+i+side],4);}
  const chain=['pelvis','tailBase','tailMid','tailBend','tailCurve','tailTip'];for(let i=1;i<chain.length;i++)line(pose[chain[i-1]],pose[chain[i]],11-i);
  const bar=pose.tailTip;line(bar,[bar[0],bar[1]+6,bar[2]-5],4);
  volume(pose.pelvis.map((v,i)=>(v+pose.chest[i])/2),10,17,7);volume(pose.head,6,6,4);
  for(const side of ['L','R']){line(pose['clawRoot'+side],pose['clawElbow'+side],7);line(pose['clawElbow'+side],pose['claw'+side],10);volume(pose['claw'+side],5,7,4);for(const end of ['clawTip','clawFixed'])line(pose['claw'+side],pose[end+side],4);}
 }else{
  const poses=Array.from({length:ANACONDA_SEGMENTS},(_,i)=>anacondaVisualPose(a,i));
  for(let i=1;i<poses.length;i++){const u=poses[i-1],v=poses[i];if(!u||!v)continue;const z=(p,j)=>(p.lift||0)+(j<4?(a.state==='windup'?9:a.state==='bite'?5:2)*(1-j/4):0);parts.push({a:[u.x,u.y,z(u,i-1)],b:[v.x,v.y,z(v,i)],r:Math.max(1,(u.radius+v.radius)*.5),h:Math.max(1,(u.radius+v.radius)*.25)});}
 }
 cache.set(a,{key,parts});return parts;
}
const circle=Array.from({length:8},(_,i)=>[Math.cos(i*Math.PI/4),Math.sin(i*Math.PI/4)]);
export function castArticulatedShadow(raster,a,time,dx,dy,step,bounds){
 const parts=articulatedShadowGeometry(a,time);if(!parts)return false;
 for(const p of parts){
  const h=p.h??p.r*.7,r=Math.max(.8,p.r),project=q=>[q[0]+Math.max(0,q[2]+h)*dx,q[1]+Math.max(0,q[2]+h)*dy];
  const u=project(p.a),v=project(p.b),vx=v[0]-u[0],vy=v[1]-u[1];
  // One ten-vertex elliptical capsule replaces three polygon scans per
  // limb. The shared mask unions adjacent capsules without dark overlaps.
  if(Math.abs(vx)+Math.abs(vy)<.01){addPixelShadowPolygon(raster,circle.map(([x,y])=>[u[0]+x*r,u[1]+y*r*.63]),step,bounds);continue;}
  const back=Math.atan2(vy/.63,vx)+Math.PI/2,points=[];
  for(let cap=0;cap<2;cap++)for(let i=0;i<5;i++){const q=cap?v:u,angle=back+Math.PI*cap+i*Math.PI/4;points.push([q[0]+Math.cos(angle)*r,q[1]+Math.sin(angle)*r*.63]);}
  addPixelShadowPolygon(raster,points,step,bounds);
 }
 return true;
}
// Small bounded local-light blockers from the same poses. Thin feet are
// deliberately omitted from the expensive point-light volume pass.
export function articulatedLightVolumes(a,time){
 const parts=articulatedShadowGeometry(a,time);if(!parts)return null;
 return parts.filter(p=>p.r>=1.4).map(p=>{const h=p.h??p.r*.7;return {owner:'actor:'+a.id,x:(p.a[0]+p.b[0])*.5,y:(p.a[1]+p.b[1])*.5,rx:Math.max(1,Math.abs(p.a[0]-p.b[0])*.5+p.r),ry:Math.max(.8,Math.abs(p.a[1]-p.b[1])*.5+p.r*.55),minZ:Math.max(0,Math.min(p.a[2],p.b[2])-h),maxZ:Math.max(p.a[2],p.b[2])+h,shape:'ellipsoid',opacity:.9};});
}
