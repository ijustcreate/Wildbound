import {drawPlayer,playerMotion,playerModelFor,poseAt,facingIndex} from './player-motion.mjs';
import {nightMotions} from './night-rigs.mjs';
import {drawWerewolfPixels} from './werewolf-pixels.mjs';
import {werewolfRenderPose,werewolfTransformPose} from './werewolf-motion-refine.mjs';
const clamp=v=>Math.max(0,Math.min(1,v));
export function lupinHumanTransformPose(model,u){
 const rest=poseAt(model,'idle',0),t=clamp(u),bend=Math.sin(t*Math.PI*.73);
 const p=Object.fromEntries(Object.entries(rest).map(([k,v])=>[k,v.slice()]));
 for(const [k,v] of Object.entries(p)){
  if(/foot/.test(k))continue;
  const upper=/head|neck|eye|ear|jaw|chest|shoulder|elbow|hand/.test(k),lower=upper?8:4;
  v[2]-=bend*lower;
  if(upper)v[1]+=bend*3;
  if(/^hand|^elbow/.test(k)){v[0]+=(k.endsWith('R')?1:-1)*bend*3;v[2]+=bend*3;}
 }
 return p;
}
const mask=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
let humanRaster,wolfRaster,mixedRaster;
function buffer(){const c=document.createElement('canvas');c.width=c.height=128;return c;}
export function drawLupinTransformation(c,actor,time,size=48){
 const t=clamp(actor.lupinTransformProgress??0),human=actor.lupinHuman||actor,d=facingIndex(actor.faceX,actor.faceY),model=playerModelFor(human,playerMotion),wolf=nightMotions.werewolf;
 const humanPose=lupinHumanTransformPose(model,clamp(t/.53)),wp=werewolfRenderPose(wolf,werewolfTransformPose(wolf,clamp((t-.37)/.63)),{hp:125,lupinWolfMorph:clamp((t-.37)/.63)},'idle',0);
 if(!humanRaster) {humanRaster=buffer();wolfRaster=buffer();mixedRaster=buffer();}
 const hp=humanRaster.getContext('2d'),ww=wolfRaster.getContext('2d'),out=mixedRaster.getContext('2d');
 for(const ctx of [hp,ww,out]){ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,128,128);ctx.imageSmoothingEnabled=false;}
 const f=clamp((t-.36)/.25);
 if(f<1){hp.save();hp.translate(64,90);drawPlayer(hp,{...human,animationAction:'idle'},time,model,humanPose);hp.restore();}
 if(f>0){ww.save();ww.translate(64,90);drawWerewolfPixels(ww,wolf,wp,d);ww.restore();}
 // Deterministic ordered pixel dissolve only during the short actual
 // changeover. Each silhouette is drawn from its real articulated model.
 if(f<=0)out.drawImage(humanRaster,0,0);
 else if(f>=1)out.drawImage(wolfRaster,0,0);
 else{
  const a=hp.getImageData(0,0,128,128),b=ww.getImageData(0,0,128,128);
  for(let y=0;y<128;y++)for(let x=0;x<128;x++){
   if(mask[(y&3)*4+(x&3)]>=f*16)continue;
   const i=(y*128+x)*4;for(let j=0;j<4;j++)a.data[i+j]=b.data[i+j];
  }out.putImageData(a,0,0);
 }
 const scale=size/48;c.save();c.imageSmoothingEnabled=false;c.drawImage(mixedRaster,Math.round(actor.x-64*scale),Math.round(actor.y-90*scale),128*scale,128*scale);c.restore();
}
