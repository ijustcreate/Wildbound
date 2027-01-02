import {poseAt,projectPoint,facingIndex,validateMotion} from './player-motion.mjs';
import {paintWhaleDirection} from './whale-direction-art.mjs';
export function defaultWhaleMotion(){
 const clip=(lift,length=16)=>({length,fps:8,loop:true,keys:Array.from({length},(_,frame)=>({frame,joints:{body:[Math.sin(frame/length*Math.PI*2)*.7,0,Math.sin(frame/length*Math.PI*2)*lift]}}))});
 return {version:1,type:'ocean_whale',name:'Ocean whale / eight-view root motion',joints:{body:{parent:'',position:[0,0,0]}},
  clips:{idle:clip(.5),swim:clip(1.8),breach:clip(2.5)},palette:{body:'#49677c',shade:'#20384a',light:'#9daeb4',outline:'#172a38'},shape:{scale:1},visibility:{body:Array(8).fill(true)}};
}
export const whaleMotion=defaultWhaleMotion();
export function replaceWhaleMotion(m){if(m?.type!=='ocean_whale'||!validateMotion(m,defaultWhaleMotion()))throw Error('Invalid whale root motion');Object.assign(whaleMotion,structuredClone(m));}
export function drawWhaleRig(c,a,time=0,model=whaleMotion,supplied=null){
 const d=facingIndex(a.faceX,a.faceY),action=model.clips[a.animationAction]?a.animationAction:a.moving?'swim':'idle';
 const pose=supplied||poseAt(model,action,a.playerFrame??time*model.clips[action].fps),point=projectPoint(pose.body,d);
 c.save();c.translate(point.x,point.y);c.scale(model.shape.scale,model.shape.scale);
 if(model.visibility.body?.[d]!==false)paintWhaleDirection(c,d,{submerged:!!a.submerged,reveal:a.reveal||0,time,speed:a.speed??49});c.restore();return {body:point};
}
