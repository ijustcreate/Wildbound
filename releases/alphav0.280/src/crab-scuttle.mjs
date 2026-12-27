import {actorRenderSize} from './render-settings.mjs';
// Native crab has six articulated legs. Two staggered tripods alternate
// planted stance and lifted lateral recovery; the shell/claw rig is untouched.
const GAITS=['scuttle','walk','run'];
export const CRAB_SCUTTLE_STRIDE=16;
const mod=(v,n)=>((v%n)+n)%n;
function legDeltas(phase){
 const out={};for(const [side,s] of [['L',-1],['R',1]])for(let i=0;i<3;i++){
  const q=mod(phase+(i+(s>0?1:0))*.5,1),stance=q<.58,t=stance?q/.58:(q-.58)/.42;
  const x=stance?4-8*t:-4+8*t,lift=stance?0:Math.sin(t*Math.PI)*3.4;
  const splay=stance?0:Math.sin(t*Math.PI)*(.55+(i%2)*.25)*(i===0?1:i===2?-1:0);
  out['leg'+i+side]=[0,0,0];out['knee'+i+side]=[x*.55,splay*.45,lift*.44];out['foot'+i+side]=[x,splay,lift];
 }return out;
}
export function crabScuttleClip(){const length=13;return {fps:18,length,loop:true,stride:CRAB_SCUTTLE_STRIDE,keys:Array.from({length},(_,frame)=>({frame,joints:legDeltas(frame/(length-1))}))};}
// Legacy native/default clips and otherwise edited models with still legs
// receive only numbered leg tracks. Existing authored moving-leg clips,
// other joint tracks, poses, palettes and pincer attack clips are not replaced.
export function upgradeCrabGait(model){if(model?.type!=='crab'||!model.clips)return model;
 for(const a of GAITS){const clip=model.clips[a];if(!clip){model.clips[a]=crabScuttleClip();continue;}
  if(clip.keys?.some(k=>Object.entries(k.joints||{}).some(([n,v])=>/^(?:leg|knee|foot)\d[LR]$/.test(n)&&v.some(x=>Math.abs(x)>.01))))continue;
  const len=Math.max(2,Math.floor(clip.length||13)),keys=new Map((clip.keys||[]).map(k=>[k.frame,k]));
  for(let f=0;f<len;f++){const k=keys.get(f)||{frame:f,joints:{}};k.joints={...k.joints,...legDeltas(f/(len-1))};keys.set(f,k);}
  clip.keys=[...keys.values()].sort((l,r)=>l.frame-r.frame);clip.stride??=CRAB_SCUTTLE_STRIDE;
 }return model;
}
/** Choose the nearer perpendicular body axis. Reversal then skitters to the
 * other side without snapping the creature 180 degrees. AI aim remains intact. */
export function crabBodyFacing(actor,dx=actor.faceX??0,dy=actor.faceY??1){const n=Math.hypot(dx,dy)||1;dx/=n;dy/=n;let faceX=-dy,faceY=dx;
 const ox=Number.isFinite(actor.crabBodyFaceX)?actor.crabBodyFaceX:0,oy=Number.isFinite(actor.crabBodyFaceY)?actor.crabBodyFaceY:1;
 if(faceX*ox+faceY*oy<-.001){faceX=-faceX;faceY=-faceY;}
 const side=dx*faceY-dy*faceX>=0?1:-1;
 return {faceX,faceY,side};
}
export function crabMotionVisual(actor){const f=crabBodyFacing(actor),stride=CRAB_SCUTTLE_STRIDE*actorRenderSize(actor)/48,travel=(actor.step||0)/.13;
 return {...actor,faceX:f.faceX,faceY:f.faceY,animationAction:'scuttle',poseTime:mod(travel/stride*f.side,1)};
}