import {drawPlayer,playerMotion,defaultNativePlayerMotion,validateMotion} from './player-motion.mjs';
import {defaultOathlessCaptainMotion} from './oathless-captain-motion.mjs';
import {ALAN_EQUIPMENT} from './items.mjs';
import {ALAN_APPEARANCE,alanNativeVisualActor} from './modern-npc-looks.mjs';
export function defaultAlanMotion(){
 const m=defaultNativePlayerMotion();m.type='alan';m.name='Alan / current native human wilderness rig';m.modernAlanRevision=1;m.shape={...m.shape,bodyWidth:1};
 Object.assign(m.palette,{head:ALAN_APPEARANCE.skin,body:ALAN_APPEARANCE.shirt,arms:ALAN_APPEARANCE.skin,legs:ALAN_APPEARANCE.pants});return m;
}
export const alanMotion=defaultAlanMotion();
export const validateAlanMotion=m=>m?.type==='alan'&&validateMotion(m,m.modernAlanRevision?defaultAlanMotion():defaultOathlessCaptainMotion());
export function replaceAlanMotion(m){if(!validateAlanMotion(m))throw Error('Invalid Alan rig');const copy=m.modernAlanRevision?structuredClone(m):defaultAlanMotion();for(const k of Object.keys(alanMotion))delete alanMotion[k];Object.assign(alanMotion,copy);}
export function drawAlan(c,a,time,m=alanMotion,pose=null){
 const visual=alanNativeVisualActor(a,playerMotion.clips,ALAN_EQUIPMENT);
 return pose?drawPlayer(c,visual,time,m,pose):drawPlayer(c,visual,time,playerMotion);
}
