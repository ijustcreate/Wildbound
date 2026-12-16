import {solveTwoBone} from './ik.mjs';

// Seconds on the render clock. The three breaths form a ten-second phrase.
// Every gesture starts and ends at the resting pose between breaths.
export function explorerIdleBeat(seconds,gesture=null,elapsed=0){
 const tick=Math.max(0,Math.floor(seconds*15)),t=tick/15;
 const cycle=t%10;
 const breath=cycle<3.2?0:cycle<7.2?1:2;
 const phase=(cycle-[0,3.2,7.2][breath])/[3.2,4,2.8][breath];
 const age=Math.floor(elapsed*15+1e-7)/15;
 if(age>=3.2||age<0)gesture=null;
 const u=gesture?age/3.2:0;
 const turn=gesture==='look'?pulse(u,.02,.22,.36,.51)-pulse(u,.51,.67,.82,1):0;
 const scuff=gesture==='scuff'?scuffMotion(u):null;
 return {tick:tick%150,breath,phase,gesture,u,turn,scuff};
}
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
function pulse(t,start,up,hold,end){
 return smooth((t-start)/(up-start))*(1-smooth((t-hold)/(end-hold)));
}
const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
function move(point,x,y,z){
 if(point){point[0]+=x;point[1]+=y;point[2]+=z;}
}

// Look first, load the left leg, sweep the toe along the ground, then
// tuck the heel in and redistribute the weight before looking back up.
function scuffMotion(u){
 const gaze=pulse(u,.015,.21,.67,.94);
 const load=pulse(u,.1,.32,.63,.82);
 const back=pulse(u,.19,.34,.36,.45);
 const sweep=pulse(u,.39,.55,.58,.76);
 const reset=pulse(u,.7,.8,.81,.975);
 const height=1.7*pulse(u,.21,.32,.34,.407)+2.3*pulse(u,.49,.57,.6,.75);
 return {gaze,load,reset,height,forward:8*sweep-3*back,side:load+1.7*sweep,
  dust:(u-.4375)/.25};
}

export function drawScuffDust(c,scuff,foot,project,d){
 if(!scuff||scuff.dust<0||scuff.dust>=1)return;
 const {dust:t,side,forward}=scuff;
 // Emit at the contact patch, independent of the toe's follow-through.
 c.save();
 const opacity=c.globalAlpha;
 for(const [x,y,h,delay,size] of [[0,8,3,0,2.1],[4,7,4,.08,1.65],[-3,8,2,.16,1.5],[1,11,4,.24,1.25],[-1,6,6,.04,1.3]]){
  const age=(t-delay)/(1-delay);
  if(age<0)continue;
  const pt=project([foot[0]-side+2+x*age,foot[1]-forward+6+y*age*(2-age),1.5+h*age*(2-age)],d);
  c.globalAlpha=opacity*.85*(1-age*age);
  c.fillStyle=size>1.5?'#b78c63':'#e3c192';
  const width=size*(1.2-age*.55);
  c.fillRect(Math.round(pt.x),Math.round(pt.y),width,width);
 }
 c.restore();
}

// Sweep the right elbow forward before crossing the chest. The left hand
// follows the elbow and lets go first, with both limb lengths preserved.
function crossBody(p,u){
 const reach=pulse(u,.04,.34,.68,.93),pull=pulse(u,.24,.44,.63,.76);
 const support=pulse(u,.15,.38,.65,.85);
 if(!reach)return;
 const root=p.shoulderR;
 const upper=distance(root,p.elbowR),lower=distance(p.elbowR,p.handR);
 const aim=(from,to,amount,dir,length)=>{
  const v=dir.map((n,i)=>(to[i]-from[i])/length*(1-amount)+n*amount);
  const scale=length/Math.hypot(...v);
  return from.map((n,i)=>n+v[i]*scale);
 };
 const arc=Math.sin(Math.PI*reach);
 const elbow=aim(root,p.elbowR,reach,[-.57-.22*pull,.78+.7*arc,-.55+.12*pull],upper);
 const hand=aim(p.elbowR,p.handR,reach,[-1,-.12+.8*arc,.22],lower);
 p.handR=hand.map((n,i)=>n+elbow[i]-p.elbowR[i]);
 p.elbowR=elbow;
 if(!support)return;
 const target=p.handL.map((v,i)=>v+(elbow[i]+[-.3,1.8,-.25][i]-v)*support);
 const pole=p.elbowL.map((v,i)=>v+[-1,3,0][i]*support);
 const grip=solveTwoBone(p.shoulderL,pole,p.handL,target,
  [distance(p.shoulderL,p.elbowL),distance(p.elbowL,p.handL)]);
 p.elbowL=grip.mid;p.handL=grip.end;
}

export function poseExplorerIdle(p,beat){
 const {breath,phase,gesture,u,turn}=beat;
 const scuff=beat.scuff?.load||0,gaze=beat.scuff?.gaze||0,reset=beat.scuff?.reset||0;
 const stretch=gesture==='stretch'?pulse(u,.03,.35,.63,.96):0;
 const inhale=pulse(phase,0,.41,.47,1)*(gesture ? .35 : 1);
 // Chest expansion, a deep weight shift, then a shorter forward bob.
 const rise=[1.65,2.05,1.25][breath]*inhale;
 const shift=[.18,1.6,-1.15][breath]*inhale-2.35*scuff+.85*reset+turn*1.1-.9*stretch;
 const lean=[-.4,-.8,1.15][breath]*inhale+gaze*2.1-stretch*.8;
 const bob=inhale*[.32,-.45,-.95][breath]-1.25*scuff-.48*reset+.35*stretch;
 const lift=rise+bob+stretch*.45;
 const headX=shift+turn*.85;
 for(const id of ['head','headFront','headUp','eyeL','eyeR','earL','earR','nose','mouth','hair','neck']){
  move(p[id],headX+.8*gaze,lean+1.9*gaze,lift-1.25*gaze);
 }
 move(p.chest,shift,lean,lift);
 move(p.spine,shift*.8,lean*.5,(lift+bob)*.5);
 move(p.pelvis,shift*.65,0,bob);
 for(const side of ['L','R']){
  const sign=side==='L'?-1:1;
  const hip=p['hip'+side],knee=p['knee'+side],foot=p['foot'+side];
  const lengths=[distance(hip,knee),distance(knee,foot)];
  move(hip,shift*.65,0,bob);
  if(side==='R'&&beat.scuff){
   const {side:out,forward,height}=beat.scuff;
   for(const id of ['footR','toeR'])move(p[id],out,forward,height);
  }
  const pole=[hip[0]+sign*.15,hip[1]+1,hip[2]];
  const bend=solveTwoBone(hip,pole,foot,foot,lengths).mid;
  const weight=Math.max(scuff,stretch,inhale,Math.abs(turn));
  p['knee'+side]=knee.map((v,i)=>v+(bend[i]-v)*weight);
  const open=inhale*.65+scuff*.55;
  const twist=turn*sign*2.1+stretch*sign*1.65;
  const shrug=stretch*sign*.52+sign*shift*.22;
  move(p['shoulder'+side],shift+sign*open,lean+twist,lift+shrug);
  move(p['elbow'+side],shift+sign*(open+scuff),lean+twist,lift*.75+shrug);
  move(p['hand'+side],shift+sign*(open+scuff*1.4),twist-scuff*sign*2,lift*.35+shrug);
 }
 if(gesture==='stretch')crossBody(p,u);
}
