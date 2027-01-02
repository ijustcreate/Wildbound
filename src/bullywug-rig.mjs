// Native shore-goblin skeleton and donor motion remain exact; frog skin is original.
import {defaultShoreGoblinMotion,validateShoreGoblinMotion,drawShoreGoblin} from './shore-goblin-motion.mjs';
import {bullywugVariantIndex} from './shore-goblin-scale.mjs';
export const BULLYWUG_PALETTE=Object.freeze({body:'#698b48',shade:'#405839',light:'#9fba64',outline:'#303e32',fin:'#9aab61',finLight:'#c4cc7c',eye:'#efd476',cream:'#d8d4a0',mouth:'#454a37',wood:'#70543e',leaf:'#788b45',bone:'#e5d9b1'});
// Only the three green skin ramp colors vary. Preserve eye, belly,
 // outline, webbing, clothing, weapon and all authored joint/pose geometry.
export const BULLYWUG_GREEN_VARIANTS=Object.freeze([
 Object.freeze({body:'#698b48',shade:'#405839',light:'#9fba64'}), // original
 Object.freeze({body:'#5e8e53',shade:'#3c5b3c',light:'#94bf72'}), // leaf green
 Object.freeze({body:'#758843',shade:'#495735',light:'#acb85f'}), // olive
 Object.freeze({body:'#607d44',shade:'#3b5134',light:'#92aa5c'}), // moss
 Object.freeze({body:'#759b4b',shade:'#455f3b',light:'#aec56d'}), // spring
]);
export function bullywugPalette(actor,palette){
 const i=bullywugVariantIndex(actor);
 // A user-authored skin ramp, elite or workshop preview stays exact.
 if(i<0||i===0||['body','shade','light'].some(key=>palette[key]!==BULLYWUG_PALETTE[key]))return palette;
 return {...palette,...BULLYWUG_GREEN_VARIANTS[i]};
}
export function defaultBullywugMotion(){const m=defaultShoreGoblinMotion();m.name='Bullywug / frogfolk shore rig';m.frogBody=true;m.palette={...m.palette,...BULLYWUG_PALETTE};return m;}
export const bullywugMotion=defaultBullywugMotion();
export function replaceBullywugMotion(m){if(!validateShoreGoblinMotion(m))throw Error('Invalid bullywug rig');const copy=structuredClone(m);copy.frogBody=true;for(const k of Object.keys(bullywugMotion))delete bullywugMotion[k];Object.assign(bullywugMotion,copy);}
// Actual jump physics owns the world height and landing. Sample existing native
// pose clips only; no change to anatomy, palette or hostile AI.
export function bullywugControlledPose(a){
 if(!a.controlledBy&&!a.allyOwner||a.controlledAttack||a.hp<=0||a.flash>0||a.frozen>0)return a;
 if(a.jumpHeight>0){
  const v=a.jumpVelocity||0,peak=Math.max(1,a.jumpPeakHeight||a.jumpHeight),h=Math.max(0,Math.min(1,a.jumpHeight/peak));
  const progress=v>0?Math.min(.5,(a.jumpAge||0)/.5):.5+(1-h)*.49;
  return {...a,animationAction:'jump',poseTime:progress,playerFrame:undefined};
 }
 if(a.landTime>0)return {...a,animationAction:'jump_land',poseTime:Math.max(0,Math.min(1,1-a.landTime/.22)),playerFrame:undefined};
 return a;
}
export function drawBullywug(c,a,t,m=bullywugMotion,suppliedPose=null){
 a=bullywugControlledPose(a);
 const palette=bullywugPalette(a,m.palette);
 return drawShoreGoblin(c,a,t,palette===m.palette?m:{...m,palette},suppliedPose);
}
