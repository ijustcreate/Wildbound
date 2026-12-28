export const DROP_TIME=1.8;
export const DROP_TRAVEL=1.55;
export const CLIMB_TIME=2.5,LAND_TIME=.68;
const PULL=72, WALL_PITCH=Math.atan(2), WALL_SCALE=Math.sqrt(1.25)*156/48;
const CYCLE=68,RETREAT_CYCLE=108,STANCE=.55;
// The 156-unit queen is drawn on a 48-unit rig.
const sweep=retreat=>(retreat?RETREAT_CYCLE:CYCLE)*STANCE/(156/48);
const clamp=t=>Math.max(0,Math.min(1,t));
const ease=t=>clamp(t)**2*(3-2*clamp(t));
export const biteTime=q=>.68-q.wave*.08;

// Turn along the short arc. Keep movement in world space, then measure
// actual displacement so a blocked queen cannot run in place.
export function steerQueen(q,target,dt,speed,move,retreat=false){
 const dx=target.x-q.x,dy=target.y-q.y,d=Math.hypot(dx,dy);
 const from=Math.atan2(q.faceY,q.faceX),delta=d?Math.atan2(dy,dx)-from:0;
 const turn=Math.atan2(Math.sin(delta),Math.cos(delta));
 const limit=dt*(retreat?10:7);
 const angle=from+Math.max(-limit,Math.min(limit,turn));
 q.faceX=Math.cos(angle);q.faceY=Math.sin(angle);
 const oldX=q.x,oldY=q.y;
 const goal=speed*Math.max(0,Math.cos(turn));
 const velocity=q.queenSpeed||0;
 q.queenSpeed=velocity+Math.sign(goal-velocity)*Math.min(Math.abs(goal-velocity),dt*(retreat?1600:640));
 const stride=Math.min(d,q.queenSpeed*dt);
 if(stride&&d)move(q,dx/d*stride,dy/d*stride);
 const travel=Math.hypot(q.x-oldX,q.y-oldY);
 q.moving=travel>.01;
 // The world projects depth at half scale. Account for that in foot travel.
 const distance=Math.hypot(q.x-oldX,2*(q.y-oldY));
 const pivot=Math.abs(angle-from);
 q.gait=((q.gait||0)+distance/(retreat?RETREAT_CYCLE:CYCLE)+pivot*.45)%1;
 const weight=clamp((travel+18*pivot)/(dt*70||1));
 q.drive=(q.drive||0)+(weight-(q.drive||0))*clamp(dt*14);
}

// Each pair of pulls gains one full stride. Both the body and gripping
// feet use the same travel curve so the claws hold their spots on the wall.
function wallTravel(t){
 const steps=10*clamp((t-.1)/.9);
 return PULL*.5*(steps-.085*Math.sin(steps*2*Math.PI));
}
export function queenLift(phase,time){
 if(phase==='climb')return wallTravel(time/CLIMB_TIME);
 if(phase==='drop'){
  if(time>=DROP_TIME)return 0;
  const u=clamp(1-(DROP_TIME-time)/DROP_TRAVEL);
  // Pay out silk, brake just above the target, then release into a slam.
  if(u<.54)return 152+608*(1-u/.54)**3;
  if(u<.78)return 152-28*ease((u-.54)/.24);
  return 124*(1-((u-.78)/.22)**2);
 }
 return 0;
}

// Render and cache exactly the same samples, including intermediate turns.
export function queenSample(q,time){
 const direction=(Math.round(Math.atan2(-q.faceX,2*q.faceY)*32/Math.PI)+64)%64/8;
 let mode='ground',t=(time%2)/2;
 if(q.air){mode=q.air;t=q.airTime;}
 else if(q.landing>0){mode='land';t=1-q.landing/LAND_TIME;}
 else if(q.windup>0){mode='coil';t=1-q.windup/biteTime(q);}
 else if(q.attack>0){mode='bite';t=1-q.attack/.32;}
 const drive=mode==='ground'||mode==='flee'||mode==='coil'||mode==='climb'?Math.round((q.drive||0)*8)/8:0;
 const phase=drive?Math.round((q.gait||0)*32)/32:0;
 return {direction,mode,t:mode==='climb'?clamp(t):mode==='flee'||drive===1&&mode==='ground'?0:Math.round(clamp(t)*64)/64,phase,drive};
}

// Local offsets on the native joints. Four feet support the body while
// the opposite four swing. Front legs open before the fangs come down.
export function queenPose(model,{mode,t,phase,drive}){
 phase%=1;
 const pose=Object.fromEntries(Object.entries(model.joints).map(([id,j])=>[id,[...j.position]]));
 const shift=(id,x,y,z)=>{const p=pose[id];p[0]+=x;p[1]+=y;p[2]+=z;};
 const wind=mode==='coil'?ease(t/.74)*(1-ease((t-.8)/.2)):0;
 const thrust=mode==='coil'?ease((t-.8)/.2):mode==='bite'?1-ease(t):0;
 const impact=mode==='land'?5.1*ease(t/.105)*(1-ease((t-.26)/.42))
  -1.1*Math.sin(Math.PI*ease((t-.56)/.44)):0;
 const tuck=mode==='drop'?1-ease((t-.74)/.25):0;
 const spread=mode==='drop'?Math.sin(Math.PI*ease((t-.72)/.28)):0;
 const climb=mode==='climb'?ease(t/.1):0;
 const pull=mode==='climb'?wallTravel(t)/PULL:0;
 const breath=mode==='ground'?Math.sin(t*Math.PI*2)*.38*(1-drive):0;
 const gait=drive*(1-climb)*(mode==='coil'?1-ease(t*4):1);
 const retreat=mode==='flee'||mode==='climb';
 const sway=gait*(retreat?1.8:1)*Math.sin(phase*Math.PI*2)+climb*2.4*Math.sin(pull*Math.PI*2);
 const height=breath-impact+gait*(retreat?1:.48)*Math.sin(phase*Math.PI*4);
 shift('pelvis',sway*.7,-wind+thrust*2,height-wind*1.6+thrust);
 shift('chest',sway*.4,-2*wind+4*thrust,height+wind-thrust);
 shift('head',0,-2*wind+6*thrust,height+2*wind-1.5*thrust);
 for(const side of ['L','R']){
  const sign=side==='L'?-1:1;
  shift('jaw'+side,sign*(2*wind-thrust),-wind+6*thrust,height*.7+2*wind-1.6*thrust);
  for(let i=0;i<4;i++){
   const id=i+side,front=i===0?1:i===1?.36:0;
   const u=((phase>.5?phase-1:phase)*(1-climb)+pull+(i+(side==='L'?1:0))%2*.5+1)%1;
   const swing=clamp((u-STANCE)/(1-STANCE)),lift=Math.sin(Math.PI*swing);
   const stride=(gait*sweep(retreat)+climb*PULL*STANCE/WALL_SCALE)*(.5-(u<STANCE?u/STANCE:1-ease(swing)));
   const x=sign*(spread*4-6*tuck+impact*.9+front*2*wind-(climb*7+(retreat?gait*4:0))*lift);
   const y=stride+front*(4*thrust-2*wind)+(1.5-i)*(spread-3*tuck+impact*.38);
   const z=lift*(gait*(retreat?5:3)+climb*5)+front*wind*7+4*tuck;
   shift('leg'+id,sway*.45,thrust*2,height*.7);
   shift('knee'+id,x*.65+sign*climb*lift*8,y*(retreat?.83:.56),z*.58+height*.65+front*wind+climb*lift*3);
   shift('foot'+id,x,y,z);
  }
 }
 if(climb){
  const angle=climb*WALL_PITCH,c=Math.cos(angle),s=Math.sin(angle);
  for(const joint of Object.values(pose)){
   const [,y,z]=joint;
   joint[1]=c*y-s*z;
   joint[2]=s*y+c*z;
  }
 }
 return pose;
}
