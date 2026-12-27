// Native shore-goblin skeleton and donor motion remain exact; frog skin is original.
import {defaultShoreGoblinMotion,validateShoreGoblinMotion,drawShoreGoblin} from './shore-goblin-motion.mjs';
export const BULLYWUG_PALETTE=Object.freeze({body:'#698b48',shade:'#405839',light:'#9fba64',outline:'#303e32',fin:'#9aab61',finLight:'#c4cc7c',eye:'#efd476',cream:'#d8d4a0',mouth:'#454a37',wood:'#70543e',leaf:'#788b45',bone:'#e5d9b1'});
export function defaultBullywugMotion(){const m=defaultShoreGoblinMotion();m.name='Bullywug / frogfolk shore rig';m.frogBody=true;m.palette={...m.palette,...BULLYWUG_PALETTE};return m;}
export const bullywugMotion=defaultBullywugMotion();
export function replaceBullywugMotion(m){if(!validateShoreGoblinMotion(m))throw Error('Invalid bullywug rig');const copy=structuredClone(m);copy.frogBody=true;for(const k of Object.keys(bullywugMotion))delete bullywugMotion[k];Object.assign(bullywugMotion,copy);}
export function drawBullywug(c,a,t,m=bullywugMotion,suppliedPose=null){return drawShoreGoblin(c,a,t,m,suppliedPose);}
