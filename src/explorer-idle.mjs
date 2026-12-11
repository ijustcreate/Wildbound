import {solveTwoBone} from './ik.mjs';

// Seconds on the render clock. The three breaths form a ten-second phrase.
// Every gesture starts and ends at the resting pose between breaths.
export function explorerIdleBeat(seconds){
 const tick=Math.max(0,Math.floor(seconds*15)),t=tick/15;
 const cycle=t%10;
 const breath=cycle<3.2?0:cycle<7.2?1:2;
 const phase=(cycle-[0,3.2,7.2][breath])/[3.2,4,2.8][breath];
 const age=(t-30)%20;
 const gesture=t>=30&&age<3.2?['look','scuff','stretch'][Math.floor((t-30)/20)%3]:null;
 const u=gesture?age/3.2:0;
 const turn=gesture==='look'?pulse(u,.02,.22,.36,.51)-pulse(u,.51,.67,.82,1):0;
 return {tick:tick%900,breath,phase,gesture,u,turn};
}
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
function pulse(t,start,up,hold,end){
 return smooth((t-start)/(up-start))*(1-smooth((t-hold)/(end-hold)));
}
const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
function move(point,x,y,z){
 if(point){point[0]+=x;point[1]+=y;point[2]+=z;}
}

export function poseExplorerIdle(p,beat){
 const {breath,phase,gesture,u,turn}=beat;
 const scuff=gesture==='scuff'?pulse(u,.04,.24,.72,.96):0;
 const stretch=gesture==='stretch'?pulse(u,.03,.35,.63,.96):0;
 const inhale=pulse(phase,0,.41,.47,1)*(gesture ? .35 : 1);
 // Chest expansion, a deep weight shift, then a shorter forward bob.
 const rise=[1.65,2.05,1.25][breath]*inhale;
 const shift=[.18,1.6,-1.15][breath]*inhale-2.15*scuff+turn*1.1;
 const lean=[-.4,-.8,1.15][breath]*inhale+scuff*1.6-stretch*2.2;
 const bob=inhale*[.32,-.45,-.95][breath]-.75*scuff+.45*stretch;
 const lift=rise+bob+stretch*1.6;
 const headX=shift+turn*.85;
 for(const id of ['head','headFront','headUp','eyeL','eyeR','earL','earR','nose','mouth','hair','neck']){
  move(p[id],headX,lean,lift);
 }
 move(p.chest,shift,lean,lift);
 move(p.spine,shift*.8,lean*.5,(lift+bob)*.5);
 move(p.pelvis,shift*.65,0,bob);
 for(const side of ['L','R']){
  const sign=side==='L'?-1:1;
  const hip=p['hip'+side],knee=p['knee'+side],foot=p['foot'+side];
  const lengths=[distance(hip,knee),distance(knee,foot)];
  move(hip,shift*.65,0,bob);
  if(side==='R'&&scuff){
   const draw=pulse(u,.08,.23,.27,.43);
   const kick=pulse(u,.28,.45,.51,.84);
   const height=2.6*draw+4.4*kick+1.4*pulse(u,.54,.67,.7,.86);
   for(const id of ['footR','toeR'])move(p[id],scuff,9*kick-3*draw,height);
  }
  const pole=[hip[0]+sign*.15,hip[1]+1,hip[2]];
  const bend=solveTwoBone(hip,pole,foot,foot,lengths).mid;
  const weight=Math.max(scuff,stretch,inhale,Math.abs(turn));
  p['knee'+side]=knee.map((v,i)=>v+(bend[i]-v)*weight);
  const open=inhale*.65+stretch*2.1;
  const twist=turn*sign*2.1;
  const shrug=stretch*1.25+sign*shift*.22;
  move(p['shoulder'+side],shift+sign*open,lean+twist,lift+shrug);
  move(p['elbow'+side],shift+sign*(open+stretch*4+scuff*1.6),lean+twist-stretch*4,lift*.75+shrug+stretch*4);
  move(p['hand'+side],shift+sign*(open+stretch*8+scuff*2.5),twist-stretch*6-scuff*sign*3,lift*.35+shrug+stretch*8);
 }
}
