import {nightMotions,nightAction,nightFrame} from './night-rigs.mjs';
import {facingIndex,poseAt,projectPoint,ellipse} from './player-motion.mjs';
import {pixelLine} from './pixel-shapes.mjs';

// Project each joint onto the floor along the light ray. Composite the
// silhouette once so overlapping limbs never darken the ground twice.
let mask;
export function drawElephantGround(ctx,actor,time,size,contact,azimuth=215,shadows=true){
 if(actor.swimming||actor.underBridge||actor.carriedBy||actor.hp<=0)return;
 const model=actor.rigOverride?.clips?actor.rigOverride:nightMotions.elephant;
 const action=nightAction('elephant',actor,model),clip=model.clips[action];
 const raw=nightFrame('elephant',actor,time,model);
 const frame=actor.state==='stampede'&&!actor.aggro?Math.floor(raw*2)/2:raw;
 const pose=poseAt(model,action,frame),d=facingIndex(actor.faceX,actor.faceY);
 const scale=size/48,lift=(contact.separation||0)/scale;
 const angle=azimuth*Math.PI/180,dx=-Math.cos(angle)*.78,dy=-Math.sin(angle)*.83;
 ctx.save();
 ctx.translate(Math.round(contact.x),Math.round(contact.y)-1);
 ctx.scale(scale,scale);
 ctx.imageSmoothingEnabled=false;
 if(shadows){
  if(!mask){mask=document.createElement('canvas');mask.width=mask.height=192;}
  const pen=mask.getContext('2d'),color='#182433';
  pen.clearRect(0,0,192,192);
  const points={};
  for(const [name,v] of Object.entries(pose)){
   const q=projectPoint(v,d),height=Math.max(0,v[2]-2)+lift;
   points[name]={x:96+q.x+dx*height,y:96+q.depth*.5+dy*height};
  }
  const chain=(names,widths)=>{
   for(let i=1;i<names.length;i++)pixelLine(pen,points[names[i-1]],points[names[i]],color,widths[i-1]);
  };
  chain(['pelvis','chest','head','trunkBase','trunkMid','trunkTip'],[16,14,8,6,4]);
  chain(['pelvis','tailBase','tailMid','tailTip'],[3,2,2]);
  for(const name of ['pelvis','chest','head']){
   const q=points[name];ellipse(pen,q.x,q.y,name==='head'?9:12,9,color);
  }
  for(const s of ['L','R']){
   chain(['head','ear'+s],[11]);
   chain(['jaw','tusk'+s],[3]);
   for(const limb of [['hip','knee','rearPaw'],['shoulder','elbow','frontPaw']]){
    chain(limb.map(n=>n+s),[9,7]);
    const foot=points[limb[2]+s];ellipse(pen,foot.x,foot.y,5,3,color);
   }
  }
  ctx.save();ctx.globalAlpha*=contact.alpha??.38;
  ctx.drawImage(mask,-96,-96);ctx.restore();
 }
 // Stock run and charge keys lift each hind foot half a cycle after
 // landing. Trail a few grains from that toe-off, independent of frame rate.
 if(!lift&&clip.stride&&['charge','run'].includes(action)){
  const phase=((frame/clip.length)%1+1)%1;
  for(const [foot,off] of [['rearPawL',.5],['rearPawR',0]]){
   const age=(phase-off+1)%1;
   if(age>=.32)continue;
   const u=age/.32;
   const origin=poseAt(model,action,off*clip.length)[foot];
   const q=projectPoint([origin[0],origin[1]-clip.stride*age-5,0],d);
   ctx.save();ctx.globalAlpha*=.72*(1-u);
   for(let n=0;n<5;n++){
    const x=q.x+Math.sin(4*n)*(2+u*6),y=q.y-u*(5+n*1.6)+n%2;
    const w=n<2?3:2;
    ctx.fillStyle=['#d4b083','#e1c599','#bc946b'][n%3];
    ctx.fillRect(Math.round(x)-1,Math.round(y),w,w-1);
   }
   ctx.restore();
  }
 }
 ctx.restore();
}
