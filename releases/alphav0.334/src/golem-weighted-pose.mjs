// Native pixel golems share ground-travel driven heavy foot contacts. This
// edits only the disposable render joint map, never collider/attack timings.
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),V=(x,y,z)=>[x,y,z];
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,n)=>a.map(v=>v*n),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),len=a=>Math.hypot(...a),unit=a=>mul(a,1/(len(a)||1)),smooth=t=>t*t*(3-2*t);
const frac=u=>((u%1)+1)%1;
const tune={crystal:{stride:31,lift:5.9,bob:1.9,seat:1.8},stone:{stride:37,lift:7.2,bob:2.5,seat:2.8},wood:{stride:39,lift:9.0,bob:3.3,seat:2.2},mud:{stride:39,lift:8.5,bob:2.7,seat:2.4}};
function gait(actor,model,time,stride,kind){
 if(Number.isFinite(actor.golemGaitDistance))return frac(actor.golemGaitDistance/stride);
 if(Number.isFinite(actor.step))return frac(actor.step/(.13*stride));
 const action=actor.animationAction==='run'?'run':'walk',clip=model.clips[action]||model.clips.idle;
 if(Number.isFinite(actor.playerFrame??actor.poseFrame))return frac((actor.playerFrame??actor.poseFrame)/clip.length);
 if(Number.isFinite(actor.poseTime))return frac(actor.poseTime);
 return frac(time*(kind==='wood'?.95:1.1));
}
function bendLeg(root,target,L1,L2){
 const delta=sub(target,root),max=L1+L2-.01,horizontal=Math.hypot(delta[0],delta[1]),allowed=Math.sqrt(Math.max(.0001,max*max-delta[2]*delta[2]));
 // Stance foot remains on the contact plane even when the requested forward
 // reach exceeds the chain: shorten the horizontal reach, never raise it.
 if(horizontal>allowed){delta[0]*=allowed/horizontal;delta[1]*=allowed/horizontal;}
 const D=clamp(len(delta),Math.abs(L1-L2)+.01,max),n=unit(delta),foot=add(root,mul(n,D)),a=(L1*L1-L2*L2+D*D)/(2*D),h=Math.sqrt(Math.max(0,L1*L1-a*a)),forward=[0,1,.06],bend=unit(sub(forward,mul(n,dot(forward,n))));return {knee:add(add(root,mul(n,a)),mul(bend,h)),foot};}
export function weightedGolemPose(p,model,actor,time,kind){
 const t=tune[kind];if(!t||actor.hp<=0||actor.rigOverride)return p;
 const action=actor.animationAction,phase=actor.constructAI?.phase;
 const walking=['walk','run'].includes(action)||actor.moving&&!actor.attack&&!['windup','specialWindup','recover','dive'].includes(phase)&&!['attack','rocklift','throw','grab'].includes(actor.state);
 const air=actor.jumpHeight>0,landing=actor.landTime>0&&!air;
 if(!walking&&!air&&!landing){if(kind==='stone')for(const side of ['L','R']){const hip=p['hip'+side],knee=p['knee'+side],foot=p['foot'+side],target=V(foot[0],foot[1]-2.7,foot[2]),j=bendLeg(hip,target,len(sub(hip,knee)),len(sub(knee,foot)));p['knee'+side]=j.knee;p['foot'+side]=j.foot;}if(kind==='wood'&&(!action||action==='idle'))for(const s of ['L','R']){p['elbow'+s][2]-=1.5;p['hand'+s][1]+=3.3;}return p;}
 const cycle=gait(actor,model,time,t.stride,kind),stance=.64;
 const step=off=>{const x=frac(cycle+off),u=clamp((x-stance)/(1-stance)),extent=t.stride*stance*.5;
  // Slow lift, forceful last fifth descent, then planted weight transfer.
  return {y:x<stance?extent*(1-2*x/stance):mix(-extent,extent,smooth(u)),z:x<stance?0:t.lift*Math.pow(Math.sin(Math.PI*u),.72)*(1-.22*Math.pow(u,4))};};
 const mix=(a,b,t)=>a+(b-a)*t;
 const l=step(0),r=step(.5),impact=Math.pow(Math.abs(Math.cos(cycle*Math.PI*2)),9),body=walking?t.bob*(.35-impact):0;
 const settle=landing?Math.min(1,(actor.landTime||0)/.18)*2.6:0;
 const tuck=air?clamp((actor.jumpAge||0)/.13)*clamp((actor.jumpHeight||0)/7):0;
 const lengths={};
 for(const side of ['L','R'])lengths[side]=[len(sub(p['knee'+side],p['hip'+side])),len(sub(p['foot'+side],p['knee'+side]))];
 const hipDelta=V(0,-t.seat,body-t.seat-settle),upperDelta=V(0,kind==='wood'?1.5:2.5,body-settle);
 if(air){hipDelta[1]-=tuck*1.8;hipDelta[2]+=tuck*.8;upperDelta[1]+=tuck*2.6;}
 p.pelvis=add(p.pelvis,hipDelta);p.chest=add(p.chest,upperDelta);p.head=add(p.head,upperDelta);
 for(const [s,stepPose] of [['L',l],['R',r]]){
  const hip=p['hip'+s]=add(p['hip'+s],hipDelta),foot=p['foot'+s],restF=(model.joints['foot'+s]?.position?.[2]??0),ground=Math.max(0,restF);
  const y=(walking?stepPose.y:foot[1])-(kind==='stone'?2.7:0);
  // Airborne world altitude is renderer-owned. Tuck locally only, so
  // landing reestablishes exact foot plane rather than adding extra lift.
  const target=V(foot[0],y+(air?tuck*3.4:0),air?ground+tuck*(kind==='wood'?8:5.6):ground+(walking&&!landing?stepPose.z:0));
  const [A,B]=lengths[s],k=bendLeg(hip,target,A,B);
  p['knee'+s]=k.knee;p['foot'+s]=k.foot;
  for(const n of ['shoulder','elbow','hand'])p[n+s]=add(p[n+s],upperDelta);
  const armSwing=walking?Math.sin((cycle+(s==='L'?.5:0))*Math.PI*2)*2.8:0;
  p['elbow'+s][1]+=kind==='wood'?-1.2+armSwing*.3:armSwing*.25;
  p['elbow'+s][2]-=kind==='wood'?2.0:.5;
  p['hand'+s][1]+=kind==='wood'?5.2+armSwing:armSwing*.75;
  p['hand'+s][2]+=air?tuck*2.8:0;
 }
 return p;
}
