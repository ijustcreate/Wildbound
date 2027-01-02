// Ashwick's speech close-up uses the same articulated wizard-mouse rig and
// palette as his lobby actor. Render a few native-pixel images once per line;
// animate only while that line is being delivered, then stop at closed mouth.
import {drawWizardMouse,wizardMouseMotion} from './wizard-mouse-motion.mjs';
const portraitSize=Object.freeze({width:18,height:23});
const states=new WeakMap();
const cadence=[1,0,2,0,1,0,0,2,0,1,2,0];
export const ashwickSpeechDuration=text=>Math.max(1.5,Math.min(6,String(text||'').trim().split(/\s+/).length*.19));
export function ashwickPortraitPose(age,duration){
 return age<0||age>=duration?0:cadence[Math.floor(age*7)%cadence.length];
}
function frameImage(pose){
 const canvas=document.createElement('canvas'),{width,height}=portraitSize;
 Object.assign(canvas,{width,height});
 const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;
 c.translate(9,30);
 // Hold the upright talk clip even after speaking, but select its own
 // closed-jaw paint branch; no idle quadruped pose or artificial face art.
 const actor={faceX:1,faceY:1,animationAction:'talk',playerFrame:pose===2?7:5,hp:1,equipment:{head:'witch_hat_slate'}};
 // Portrait-only visibility: cropped bust keeps the actual torso, head,
 // ears and hat, while the detached tail and lower limbs stay out of frame.
 const hide=['tailBase','tailA','tailMid','tailB','tailTip','pelvis','frontPawL','frontPawR','rearPawL','rearPawR'];
 const model={...wizardMouseMotion,visibility:{...wizardMouseMotion.visibility,...Object.fromEntries(hide.map(b=>[b,Array(8).fill(false)]))}};
 drawWizardMouse(c,actor,pose===0?.21:.02,model);
 return canvas.toDataURL('image/png');
}
export function createAshwickPortrait(text,now=performance.now()){
 const image=document.createElement('img');
 image.className='ashwick-portrait-image';image.alt='Professor Ashwick, the little Hearth Mouse in a pointed wizard hat';
 image.width=portraitSize.width;image.height=portraitSize.height;
 states.set(image,{images:[0,1,2].map(frameImage),start:now,duration:ashwickSpeechDuration(text),pose:-1,active:null});
 tickAshwickPortrait(image,now);
 return image;
}
export function tickAshwickPortrait(image,now=performance.now()){
 const state=states.get(image);if(!state)return;
 const age=(now-state.start)/1000,active=age>=0&&age<state.duration,pose=ashwickPortraitPose(age,state.duration);
 if(active!==state.active){state.active=active;image.dataset.speaking=String(active);}
 if(pose===state.pose)return;state.pose=pose;image.src=state.images[pose];image.dataset.mouth=pose===0?'closed':'open';
}