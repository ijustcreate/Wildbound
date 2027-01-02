import {defaultNativePlayerMotion,drawPlayer,validatePlayerMotion,playerPose,poseAt} from './player-motion.mjs';
import {solveTwoBone} from './ik.mjs';
import {RAINWRIGHT_EQUIPMENT} from './items.mjs';

// Retain the stock humanoid skeleton, facial handles, IK and locomotion.
// Costume parts use the ordinary wearable and held-item layers.
export function defaultRainwrightMotion(){
 const model=defaultNativePlayerMotion();
 model.name='The Rainwright / equipped humanoid';model.rainwright=true;
 const planted=poseAt(model,'idle',0);
 const key=(frame,raise=0,lean=0)=>{
  const pose=structuredClone(planted);
  for(const id of ['chest','head','neck','eyeL','eyeR','earL','earR','nose','mouth'])if(pose[id])pose[id][1]+=lean;
  for(const [side,target]of [['R',[10,3,24+raise*2]],['L',[-10,4+raise*3,18+raise*12]]]){
   const shoulder='shoulder'+side,elbow='elbow'+side,hand='hand'+side;
   const length=(a,b)=>Math.hypot(...model.joints[a].position.map((v,i)=>v-model.joints[b].position[i]));
   const pole=[pose[shoulder][0]+(side==='R'?4:-4),pose[shoulder][1]+2,pose[shoulder][2]-5];
   const fitted=solveTwoBone(pose[shoulder],pole,pose[hand],target,[length(shoulder,elbow),length(elbow,hand)]);
   pose[elbow]=fitted.mid;pose[hand]=fitted.end;
  }
  return {frame,joints:Object.fromEntries(Object.entries(pose).map(([id,v])=>[id,v.map((n,i)=>n-model.joints[id].position[i])]))};
 };
 model.clips.rain_idle={length:32,fps:12,loop:true,keys:[key(0),key(16,.035),key(31)]};
 model.clips.rain_channel={length:24,fps:24,loop:false,keys:[key(0),key(8,.55,-.5),key(23,1,-1)]};
 model.clips.rain_release={length:12,fps:30,loop:false,keys:[key(0,1,-1),key(4,.25,1),key(11)]};
 return model;
}
export const rainwrightMotion=defaultRainwrightMotion();
export function replaceRainwrightMotion(model){
 if(!validatePlayerMotion(model))throw Error('Invalid Rainwright humanoid rig');
 Object.assign(rainwrightMotion,structuredClone(model));
}
export function rainwrightVisualActor(actor,model=rainwrightMotion){
 const visual={...actor,rigOverride:true,rainwrightDirectionalOrder:true,equipment:{...RAINWRIGHT_EQUIPMENT,...actor.equipment},appearance:{skin:'#977154',shirt:'#30646a',pants:'#263c49',shoes:'#7c6045',hair:'none',hairColor:'#253136',...actor.appearance}};
 if(!actor.animationAction){
  if(actor.hp<=0)visual.animationAction='death';
  else if(actor.rainwrightStagger>0){visual.animationAction='hurt';visual.playerFrame=(1-actor.rainwrightStagger/.4)*(model.clips.hurt.length-1);}
  else if(actor.windup>0){visual.animationAction='rain_channel';visual.playerFrame=(actor.clamped?1:1-Math.min(1,actor.windup))*(model.clips.rain_channel.length-1);}
  else if(actor.rainwrightRelease>0){visual.animationAction='rain_release';visual.playerFrame=(1-actor.rainwrightRelease/.4)*(model.clips.rain_release.length-1);}
  else visual.animationAction=actor.moving?'walk':'rain_idle';
 }
 return visual;
}
export function rainwrightPose(actor,time,model=rainwrightMotion){return playerPose(rainwrightVisualActor(actor,model),time,model);}
export function drawRainwrightRig(c,actor,time=0,model=rainwrightMotion,pose=null){
 const visual=rainwrightVisualActor(actor,model);
 const frame=visual.playerFrame??time*(model.clips[visual.animationAction]?.fps||12);
 return drawPlayer(c,visual,time,model,pose||(visual.animationAction.startsWith('rain_')?poseAt(model,visual.animationAction,frame):null));
}
