// Render-only heavy attack on the actual native construct windup/damage clock.
import {poseAt} from './player-motion.mjs';
import {solveTwoBone} from './ik.mjs';
const clamp=t=>Math.max(0,Math.min(1,t)),smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
export function heavyGolemStrikePose(model,pose,actor,stats){
 const ai=actor.constructAI;if(actor.hp<=0||actor.jumpHeight>0||!ai?.aim||ai.aim.duration>stats.windup*1.1||!['windup','recover'].includes(ai.phase))return pose;
 const recover=ai.phase==='recover',t=recover?clamp((stats.recovery-ai.timer)/.52):clamp(1-ai.timer/Math.max(.01,ai.aim.duration||stats.windup));
 if(recover&&t>=1)return pose;
 const raise=recover?0:t<.40?smooth(t/.40):t<.72?1:1-smooth((t-.72)/.28),impact=recover?1-smooth(t):smooth((t-.72)/.28);
 const rest=poseAt(model,'idle',0),result=Object.fromEntries(Object.entries(pose).map(([n,v])=>[n,v.slice()]));
 // A short weighted chest/hip drop accompanies the downward strike. The
 // feet retain their actual contact plane. No attack or timing mutates here.
 for(const n of ['head','chest','pelvis','hipL','hipR','shoulderL','shoulderR'])if(result[n]){result[n]=[rest[n][0],rest[n][1]+impact*1.7,rest[n][2]-impact*2.7+raise*.7];}
 for(const side of ['L','R']){
  const sign=side==='L'?-1:1,sh=result['shoulder'+side],e0=rest['elbow'+side],h0=rest['hand'+side],s0=rest['shoulder'+side];if(!sh||!e0||!h0||!s0)continue;
  const L=[dist(s0,e0),dist(e0,h0)],above=[sh[0]+sign*(model.type==='forest_golem'?6:3),sh[1]+(model.type==='forest_golem'?8:2),sh[2]+L[0]+L[1]-1.5],down=[sh[0]+sign*4,sh[1]+16,sh[2]-13];
  let target=lerp(h0,above,raise);target=lerp(target,down,impact);
  const pole=[sh[0]+sign*7,sh[1]+4+impact*5,sh[2]+raise*7-impact*4],sol=solveTwoBone(sh,pole,h0,target,L);
  result['elbow'+side]=sol.mid;result['hand'+side]=sol.end;
  const hip=result['hip'+side],knee=rest['knee'+side],foot=rest['foot'+side];if(hip&&knee&&foot){const l=[dist(rest['hip'+side],knee),dist(knee,foot)],leg=solveTwoBone(hip,[hip[0],hip[1]+6,hip[2]-6],foot,foot,l);result['knee'+side]=leg.mid;result['foot'+side]=leg.end;}
 }
 return result;
}
