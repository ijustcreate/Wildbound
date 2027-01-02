import {defaultGhostMotion,ghostVisualActor,validateGhostMotion} from './ghost-motion.mjs';
import {facingIndex,playerAction,playerFrame,poseAt,upgradePlayerMotion} from './player-motion.mjs';
import {drawRestlessWraithNative} from './spectral-unit-art.mjs';

export const isRestlessGhostKind=kind=>kind==='ghost'||kind==='restless_wraith';
export function defaultRestlessWraithMotion(){
 const m=defaultGhostMotion();m.type='restless_wraith';m.name='Restless Wraith / clawed spectral humanoid';return m;
}
export const restlessWraithMotion=defaultRestlessWraithMotion();
export function replaceRestlessWraithMotion(m){if(m?.type!=='restless_wraith'||!validateGhostMotion({...m,type:'ghost'}))throw Error('Invalid restless wraith rig');Object.assign(restlessWraithMotion,upgradePlayerMotion(m));}
export function drawRestlessWraith(c,actor,time,model=restlessWraithMotion,provided=null){
 const a=ghostVisualActor(actor,model);if(['attack','punch','float'].includes(a.animationAction))a.animationAction=a.animationAction==='float'?'idle':'claw';
 const action=playerAction(a),frame=playerFrame(a,time,model,action);
 return drawRestlessWraithNative(c,a,time,provided||poseAt(model,action,frame),facingIndex(a.faceX,a.faceY));
}
