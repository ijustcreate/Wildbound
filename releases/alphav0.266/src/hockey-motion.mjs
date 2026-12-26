import {applyIK} from './ik.mjs';
export const HOCKEY_ATTACK_CLIPS=['hockey_sweep','hockey_return'];
export const HOCKEY_CLIPS=[...HOCKEY_ATTACK_CLIPS,'hockey_windup'];
// A low two-handed wrist shot: the shaft rolls across the body, from
// a short backswing into an emphatic forward sweep and raised follow-through.
// Both grips stay on one line, solving the real arm joints at each pose.
const clamp=v=>Math.min(1,Math.max(0,v));
const smooth=v=>{v=clamp(v);return v*v*(3-2*v);};
export function poseHockeyStick(p,model,action,t=0){
 const [x,y,z]=p.chest,wind=action==='hockey_windup',swing=HOCKEY_ATTACK_CLIPS.includes(action),sign=action==='hockey_return'?-1:1;
 let phase=0,raise=0,dip=0;
 if(wind){phase=-.88*smooth(t);dip=1.7*smooth(t);}
 if(swing){
  // The hit resolves at release. Start at the blade contact, accelerate
  // immediately through the swing instead of delaying the shot with a jab.
  phase=(t<.38?-.28+1.6*smooth(t/.38):1.32*(1-smooth((t-.38)/.62)))*sign;
  dip=Math.sin(Math.PI*t)*1.1;
  raise=(t<.38?Math.sin(Math.PI*t/.76):Math.max(0,1-smooth((t-.38)/.62)))*2.8;
 }
 const h=[x+3.5+Math.sin(phase)*8.8,y+6+Math.sin(Math.abs(phase))*2.8,z-10-dip+raise];
 // Rotate the grip axis as the player sweeps and rolls the blade. Keep the
 // upper hand genuinely attached above the lower hand throughout.
 const axisX=-3.4-Math.sin(phase)*4.8, axisY=-3-Math.sin(phase)*2.1;
 p.handR=h;p.handL=[h[0]+axisX,h[1]+axisY,h[2]+6.6];
 p.elbowR=[p.shoulderR[0]+2+Math.sin(phase)*2,p.shoulderR[1]+2,p.shoulderR[2]-6-dip*.5];
 p.elbowL=[p.shoulderL[0]-2+Math.sin(phase)*2,p.shoulderL[1]+2,p.shoulderL[2]-5];
 applyIK(model,p);return p;
}
// Adapt the scythe's rotational stance into a lower two-handed sports grip.
// Each editable frame uses the same native joint IDs and constrained arm lengths.
export function addHockeyClips(model){
 const rest=Object.fromEntries(Object.entries(model.joints).map(([id,j])=>[id,j.position]));
 if(!rest.handL||!rest.handR||!rest.chest)return model;
 for(const [i,name] of HOCKEY_CLIPS.entries()){
  if(model.clips[name])continue;
  const length=name==='hockey_windup'?12:18;
  const keys=Array.from({length},(_,frame)=>{
   const t=frame/(length-1),p=structuredClone(rest);
   if(name!=='hockey_windup'){
    const turn=Math.sin(t*Math.PI)*(name==='hockey_return'?-1:1)*.26,dip=Math.sin(t*Math.PI)*1.3;
    for(const [id,v] of Object.entries(p)){if(/^(foot|knee)/.test(id))continue;
     const x=v[0]-rest.pelvis[0],y=v[1]-rest.pelvis[1];v[0]=rest.pelvis[0]+x*Math.cos(turn)-y*Math.sin(turn);
     v[1]=rest.pelvis[1]+x*Math.sin(turn)+y*Math.cos(turn)+dip;v[2]-=dip;
    }
    p.footL[1]+=1.3*Math.sin(t*Math.PI);p.footR[1]-=1.3*Math.sin(t*Math.PI);
   }
   poseHockeyStick(p,model,name,t);
   return {frame,joints:Object.fromEntries(Object.entries(p).map(([id,v])=>[id,v.map((n,k)=>n-rest[id][k])]))};
  });
  model.clips[name]={length,fps:30,loop:false,keys};
 }
 return model;
}
