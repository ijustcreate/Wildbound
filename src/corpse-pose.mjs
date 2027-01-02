import {articulated,deathPose} from './humanoid-death.mjs';
import {defaultSkeletonMotion} from './skeleton-motion.mjs';
const CLEANUP_START = .75;
const CLEANUP_DURATION = .55;

export function corpseCleanupProgress(actor) {
  if (!actor.corpseCleanup || actor.hp > 0) return null;
  return Math.max(0, ((actor.deathTimer || 0) - CLEANUP_START) / CLEANUP_DURATION);
}

export function corpseOpacity(progress) {
  return Math.max(0, 1 - (progress ?? 0) / .65);
}

// Draw the brief release at the body’s contact point, on the same depth layer.
export function drawCorpseCleanup(ctx, actor, contact, size, drawBody) {
  const progress = corpseCleanupProgress(actor);
  if (!(progress > 0)) {
    drawBody();
    return;
  }
  if (progress >= 1) return;

  const opacity = corpseOpacity(progress);
  const alpha = ctx.globalAlpha;
  ctx.save();
  if (opacity > 0) {
    ctx.globalAlpha = alpha * opacity;
    drawBody();
  }

  const spread = Math.min(23, Math.max(9, size * .3));
  const expansion = 1 - (1 - progress) ** 2;
  const seed = (Number(actor.id) || 0) * .73;
  const colors = ['#fcf5dc', '#dfe6c9', '#a4b6a9'];
  for (let i = 0; i < 14; i++) {
    const angle = seed + i * 2.39996;
    const distance = spread * (.32 + (i % 5) * .12 + expansion * .88);
    const x = Math.round(contact.x + Math.cos(angle) * distance);
    const y = Math.round(contact.y + Math.sin(angle) * distance * .36 - expansion * (4 + i % 6 * 2));
    const pixel = i % 4 === 0 ? 3 : 2;
    ctx.globalAlpha = alpha * Math.min(1, progress * 15) * (1 - progress) ** (1 + (i % 3) * .35);
    ctx.fillStyle = colors[i % colors.length];
    ctx.fillRect(x, y, pixel, pixel);
  }
  ctx.restore();
}

// A corpse is projected onto the floor, never rotated in screen space.
// Side-on animals and the settled front-view humanoid pose have horizontal silhouettes.
export function corpsePose(actor,model){
 const humanoid=!!(model?.joints?.handL&&model?.joints?.footL);
 const clip=model?.clips?.death||model?.clips?.wilt;
 return {...actor,x:0,y:0,faceX:humanoid?0:actor.faceX<0?-1:1,faceY:humanoid?1:0,
  animationAction:clip?(model.clips.death?'death':'wilt'):'idle',playerFrame:clip?clip.length-1:0,
  poseTime:1,deathTime:1,animationProgress:1,moving:false,step:0,
  jumpHeight:0,groundHeight:0,jumpVelocity:0,landTime:0,attack:0,charge:0,hit:0,flash:0,dashTime:0};
}
const looseBones=['skeleton','skeleton_unarmed'];
let fallbackSkeletonDeathModel;
// Reuse the existing articulated death solver for motion. Paint each bone as
// a solid disconnected sprite instead of stretching the skin between joints.
export function drawSkeletonBoneRagdoll(ctx,actor,model,contact,size){
 if(!looseBones.includes(actor.kind))return false;
 if(!articulated(model))model=fallbackSkeletonDeathModel??=defaultSkeletonMotion('skeleton');
 if(!articulated(model))return false;
 const t=Math.max(0,actor.deathTimer||0),joints=deathPose(actor,model),px=Math.max(1,size/58),unit=size/(Math.max(1,model.joints.head.position[2])*1.36);
 const fade=Math.max(0,Math.min(1,(3.45-t)/1.2)),spread=1-Math.exp(-t*4.5),angle=Math.atan2(actor.faceX||0,actor.faceY??1),cs=Math.cos(angle),sn=Math.sin(angle);
 const position=(j)=>{const p=joints[j];if(!p)return null;return {x:(p[0]*cs-p[1]*sn)*unit,y:(p[0]*sn+p[1]*cs)*unit*.55-p[2]*unit};};
 const seed=(Number(actor.id)||0)*.77,parts=[];
 const part=(a,b,n)=>{const pa=position(a),pb=position(b);if(!pa||!pb)return;const x=(pa.x+pb.x)/2+Math.cos(seed+n*2.4)*spread*size*.12,y=(pa.y+pb.y)/2+Math.sin(seed+n*2.4)*spread*size*.075;const len=Math.hypot(pb.x-pa.x,pb.y-pa.y),theta=Math.atan2(pb.y-pa.y,pb.x-pa.x)+Math.sin(seed+n)*spread*.7;parts.push({x,y,len,theta,n});};
 for(const [i,[a,b]] of [['chest','pelvis'],['shoulderL','elbowL'],['elbowL','handL'],['shoulderR','elbowR'],['elbowR','handR'],['hipL','kneeL'],['kneeL','footL'],['hipR','kneeR'],['kneeR','footR'],['hipL','hipR']].entries())part(a,b,i);
 let head=position('head');if(!head)return false;
 head={x:head.x+Math.sin(seed)*spread*size*.15,y:head.y+spread*size*.04};parts.push({...head,head:true,n:11});
 const dot=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(Math.round(x/px)*px,Math.round(y/px)*px,w*px,h*px);};
 ctx.save();ctx.translate(contact.x,contact.y);ctx.globalAlpha*=fade;
 for(const q of parts.sort((a,b)=>a.y-b.y)){
  if(q.head){dot(q.x-4*px,q.y-4*px,8,7,'#586153');dot(q.x-3*px,q.y-5*px,6,8,'#d7d0af');dot(q.x-4*px,q.y-3*px,8,5,'#ded9b9');dot(q.x-3*px,q.y-4*px,5,2,'#f0e7c5');dot(q.x-3*px,q.y-1*px,2,2,'#343b3a');dot(q.x+px,q.y-1*px,2,2,'#343b3a');dot(q.x-px,q.y+px,2,1,'#454c45');dot(q.x-2*px,q.y+3*px,4,1,'#c8bc98');continue;}
  const len=Math.max(3*px,Math.min(size*.27,q.len)),steps=Math.max(2,Math.round(len/px)),dx=Math.cos(q.theta),dy=Math.sin(q.theta);
  for(let i=0;i<=steps;i++){const r=(i/steps-.5)*len,x=q.x+r*dx,y=q.y+r*dy,end=i===0||i===steps;dot(x-px,y, end?3:2,end?3:2,'#697160');dot(x-px,y-px,end?3:2,end?2:1,'#d9d1b0');if(end)dot(x,y-px,1,1,'#f0e7c5');}
  if(q.n===0)for(const side of [-1,1])for(let k=0;k<3;k++){const r=(k-1)*2*px;dot(q.x+r*dx+side*dy*3*px,q.y+r*dy-side*dx*3*px,2,2,'#c6c2a0');}
 }
 ctx.restore();return true;
}
export function drawCorpse(ctx,actor,model,contact,size,draw){
 if(drawSkeletonBoneRagdoll(ctx,actor,model,contact,size))return;
 const fade=actor.corpseCleanup?0:Math.max(0,Math.min(1,((actor.deathTimer||0)-1.15)/2.1));
 ctx.save();ctx.globalAlpha*=1-fade;
 ctx.translate(contact.x,contact.y);
 const pose=corpsePose(actor,model);
 if(articulated(model)){
  pose.faceX=actor.faceX||0;pose.faceY=actor.faceY??1;
  pose.ragdollPose=deathPose(actor,model);
 }else if(model?.type==='boar')Object.assign(pose,{faceX:actor.faceX,faceY:actor.faceY,playerFrame:undefined,poseTime:undefined});
 else ctx.scale(1.08,.38);
 draw(pose,0,size);ctx.restore();
}
