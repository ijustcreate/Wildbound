// Boss-only procedural extensions over the existing native spider rig.
import {poseAt} from './player-motion.mjs';
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>{x=clamp(x);return x*x*(3-2*x);};
import {forestBossProfile} from './forest-boss-profile.mjs';
export {FOREST_BOSS_PROFILES,forestBossProfile} from './forest-boss-profile.mjs';
export function forestBossPose(model,a,action,frame){
 const p=forestBossProfile(a);if(!p)return null;
 const clip=model.clips[action]||model.clips.idle,n=clamp(frame/Math.max(1,clip.length-1));
 if(!['windup','attack','jump','land','recover'].includes(action))return null;
 const hairy=a.forestBossSkin==='ancient-tarantula';
 const base=poseAt(model,'idle',0),t=action==='windup'?ease(n):action==='attack'?ease(n/.3)*(1-ease((n-.78)/.22)):action==='recover'?1-ease(n):0;
 const flight=action==='jump'?Math.sin(Math.PI*n):0,land=action==='land'?Math.sin(Math.PI*n):0;
 const coil=action==='windup'?t:action==='attack'?1-ease(n/.28):action==='jump'&&!(a.jumpHeight>0)?1-ease(n/.20):0,strike=action==='attack'?t:0;
 for(const [key,v] of Object.entries(base)){
  // Collision and ground contact remain simulation-owned. The rig's leap
  // bends the articulated legs and raises the whole pose above its origin.
  if(!(a.jumpHeight>0))v[2]+=flight*(hairy?13:16);
  if(/^(pelvis|chest|head|jaw)/.test(key)){v[2]-=coil*2.3+land*3.5;v[1]+=strike*(hairy?6:7);v[2]+=strike*1.5;}
  if(key==='pelvis'){v[1]-=coil*1.3;v[2]+=strike*(hairy?.5:2);}
  if(/^jaw/.test(key)){const s=key.endsWith('L')?-1:1;v[0]+=s*(coil*2.3+strike*.8);v[1]+=strike*3;}
  if(/^(leg|knee|foot)/.test(key)){
   const side=key.endsWith('L')?-1:1,index=Number(key.match(/\d/)[0]);
   if(key.startsWith('knee')){v[2]+=flight*3+coil*1.5-land*1.5;v[0]-=side*flight*1.8;}
   if(key.startsWith('foot')){v[0]-=side*flight*4;v[1]+=flight*(index<2?3:-2);v[2]+=flight*5;}
   if(index===0){v[1]+=strike*(key.startsWith('foot')?9:key.startsWith('knee')?5:2);v[2]+=coil*(key.startsWith('foot')?4:2)+strike*(key.startsWith('foot')?2:1);}
   if(index===1&&key.startsWith('foot'))v[1]+=strike*3;
  }
 }
 return base;
}
