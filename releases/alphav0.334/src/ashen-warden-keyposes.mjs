// Original, hand-authored pose landmarks in the Warden's local coordinate
// system: +X weapon side, +Y facing direction, +Z height. All key positions
// are actual weighted silhouettes, not screen-space rotations of one pose.
const clamp=t=>Math.max(0,Math.min(1,t)),mix=(a,b,t)=>a+(b-a)*t;
const V=(x,y,z)=>[x,y,z],arm=(ex,ey,ez,hx,hy,hz)=>[ex,ey,ez,hx,hy,hz];
const BASE={
 hip:V(0,-1,25),chest:V(0,1,43),head:V(0,2,58),yaw:.05,roll:0,headRoll:-.03,
 lf:V(-10,8,0),rf:V(11,-7,0),lk:V(-9,8,13),rk:V(10,-2,14),
 left:arm(-17,3,-7,-12,10,-15),right:arm(18,-1,-8,19,8,-16),
 blade:V(.66,.30,-.72),cape:V(0,-16,7),flare:0,spell:0
};
const pose=p=>({...BASE,...p});
const LUNGE_A=pose({hip:V(4,-8,20),chest:V(3,-12,35),head:V(1,-7,49),yaw:-.33,roll:-.12,headRoll:-.15,
 lf:V(-11,13,0),rf:V(9,-15,0),lk:V(-10,15,10),rk:V(7,-9,10),
 left:arm(-16,9,-1,-9,17,-6),right:arm(19,-12,3,12,-19,5),blade:V(.05,.95,.19),cape:V(4,-19,7),flare:3});
const LUNGE_H=pose({hip:V(-4,10,20),chest:V(-1,18,33),head:V(-2,26,45),yaw:.24,roll:.14,headRoll:.04,
 lf:V(-12,25,0),rf:V(9,-23,1),lk:V(-12,23,13),rk:V(8,-11,7),
 left:arm(-21,-12,-4,-25,-17,-11),right:arm(14,16,-2,12,29,-2),blade:V(.01,1,-.04),cape:V(5,-31,12),flare:11});
const LUNGE_F=pose({hip:V(-3,8,19),chest:V(-2,15,34),head:V(-1,17,47),yaw:.26,roll:.10,
 lf:V(-12,19,0),rf:V(10,-17,0),lk:V(-11,17,12),rk:V(8,-7,9),
 left:arm(-19,-4,-7,-19,-11,-15),right:arm(19,9,-8,17,18,-15),blade:V(.25,.96,-.28),cape:V(3,-24,9),flare:7});
const COMBO_A=pose({hip:V(3,-4,23),chest:V(3,-3,41),head:V(0,1,56),yaw:-.61,roll:-.10,
 lf:V(-14,10,0),rf:V(12,-11,0),lk:V(-12,8,12),rk:V(10,-4,11),
 left:arm(-17,6,-3,-8,17,-4),right:arm(21,-8,1,26,-14,3),blade:V(.58,-.76,.26),cape:V(7,-20,7),flare:7});
const COMBO_H=pose({hip:V(-4,7,23),chest:V(-6,9,39),head:V(-3,15,54),yaw:.52,roll:.12,
 lf:V(-15,15,0),rf:V(12,-10,1),lk:V(-12,13,13),rk:V(9,-2,10),
 left:arm(-20,-7,-5,-26,-9,-9),right:arm(9,17,-2,-12,24,-3),blade:V(-.84,.55,.05),cape:V(-12,-20,9),flare:9});
const COMBO_F=pose({hip:V(-5,5,22),chest:V(-7,9,37),head:V(-5,12,51),yaw:.78,roll:.18,
 lf:V(-15,12,0),rf:V(12,-10,0),lk:V(-13,11,11),rk:V(8,-2,10),
 left:arm(-20,-6,-8,-20,-13,-14),right:arm(4,14,-8,-13,16,-14),blade:V(-.92,.27,-.30),cape:V(-14,-14,8),flare:8});
// Alternating cross-body backhand retains the same sword hand and changes
// torso twist rather than mirroring the entire character/handedness.
const BACK_A=pose({hip:V(-4,-3,22),chest:V(-7,1,40),head:V(-3,5,55),yaw:.57,roll:.10,
 lf:V(-13,10,0),rf:V(13,-10,0),lk:V(-12,10,12),rk:V(11,-1,11),
 left:arm(-19,-7,-4,-25,-6,-9),right:arm(5,16,2,-14,18,3),blade:V(-.92,.3,.24),cape:V(-11,-17,8),flare:6});
const BACK_H=pose({hip:V(6,5,23),chest:V(9,8,39),head:V(5,14,53),yaw:-.6,roll:-.13,
 lf:V(-13,13,1),rf:V(14,-7,0),lk:V(-9,10,10),rk:V(13,0,13),
 left:arm(-19,8,-5,-8,18,-5),right:arm(20,12,-1,32,13,-2),blade:V(.94,.33,-.02),cape:V(13,-19,8),flare:9});
const BACK_F=pose({hip:V(4,4,22),chest:V(8,8,38),head:V(4,12,52),yaw:-.72,roll:-.13,
 lf:V(-13,12,0),rf:V(14,-7,0),lk:V(-10,9,11),rk:V(12,1,12),
 left:arm(-17,5,-7,-6,14,-10),right:arm(22,5,-6,29,8,-13),blade:V(.88,.14,-.42),cape:V(12,-17,8),flare:7});
const SLAM_A=pose({hip:V(-3,-6,18),chest:V(-4,-7,32),head:V(-2,-2,46),yaw:-.10,roll:-.04,headRoll:-.2,
 lf:V(-15,8,0),rf:V(13,-12,0),lk:V(-13,16,10),rk:V(11,-4,9),
 left:arm(-16,0,12,-2,-4,25),right:arm(17,-4,13,1,-5,28),blade:V(.02,-.30,.95),cape:V(0,-20,8),flare:4});
const SLAM_AIR=pose({hip:V(0,0,24),chest:V(-1,1,42),head:V(-1,5,57),yaw:.08,roll:.02,
 lf:V(-13,14,9),rf:V(12,-8,7),lk:V(-12,14,20),rk:V(11,-4,18),
 left:arm(-15,0,12,-2,1,26),right:arm(15,0,13,1,1,29),blade:V(.05,-.21,.98),cape:V(0,-22,15),flare:9});
const SLAM_H=pose({hip:V(-3,6,13),chest:V(-3,16,25),head:V(-2,24,36),yaw:.14,roll:.10,headRoll:.19,
 lf:V(-17,17,0),rf:V(15,-10,0),lk:V(-14,19,9),rk:V(12,-1,8),
 left:arm(-10,11,-5,-1,22,-10),right:arm(12,11,-4,1,24,-11),blade:V(.02,.31,-.95),cape:V(0,-22,10),flare:8});
const SLAM_F=pose({hip:V(-3,4,15),chest:V(-2,11,29),head:V(-2,16,43),yaw:.06,roll:.06,
 lf:V(-15,15,0),rf:V(14,-9,0),lk:V(-12,17,10),rk:V(11,0,9),
 left:arm(-10,9,-7,-1,16,-13),right:arm(12,8,-5,1,18,-12),blade:V(.05,.34,-.94),cape:V(0,-17,6),flare:4});
const SMOKE_A=pose({hip:V(-5,-2,19),chest:V(-8,3,35),head:V(-7,11,49),yaw:.28,roll:.14,headRoll:.15,
 lf:V(-17,13,0),rf:V(10,-10,0),lk:V(-15,15,9),rk:V(7,-3,10),
 left:arm(-16,10,-5,-20,18,-12),right:arm(17,-10,-6,17,-15,-13),blade:V(.43,-.79,-.44),cape:V(2,-19,8),flare:4,spell:1});
const SMOKE_H=pose({hip:V(-7,8,16),chest:V(-10,17,29),head:V(-9,24,42),yaw:.25,roll:.22,headRoll:.24,
 lf:V(-19,19,0),rf:V(10,-10,0),lk:V(-17,18,9),rk:V(6,-1,9),
 left:arm(-12,13,-4,-21,29,-13),right:arm(18,-10,-4,18,-17,-9),blade:V(.49,-.81,-.27),cape:V(3,-23,9),flare:7,spell:1.6});
const SMOKE_F=pose({...SMOKE_H,hip:V(-5,4,18),chest:V(-6,8,34),head:V(-5,13,48),left:arm(-15,11,-7,-19,20,-15),spell:.1,flare:4});
const RAIN_A=pose({hip:V(0,-3,25),chest:V(3,-5,44),head:V(2,-7,60),yaw:-.3,roll:-.13,headRoll:-.19,
 lf:V(-15,8,0),rf:V(13,-11,0),lk:V(-13,10,13),rk:V(10,-4,13),
 left:arm(-22,4,7,-29,7,18),right:arm(15,-3,9,12,-3,23),blade:V(.17,-.06,.98),cape:V(2,-21,7),flare:5,spell:1});
const RAIN_H=pose({hip:V(1,0,26),chest:V(4,-4,46),head:V(3,-7,63),yaw:-.18,roll:-.15,headRoll:-.24,
 lf:V(-17,11,0),rf:V(15,-9,0),lk:V(-13,9,14),rk:V(12,-4,14),
 left:arm(-22,1,8,-30,-1,26),right:arm(18,-3,10,14,-4,28),blade:V(.08,0,1),cape:V(3,-25,10),flare:9,spell:1.7});
const RAIN_F=pose({...RAIN_H,hip:V(1,0,24),chest:V(2,0,42),head:V(1,2,57),left:arm(-22,3,1,-24,8,9),right:arm(18,0,4,18,4,15),blade:V(.2,.15,.96),headRoll:-.05,spell:.3,flare:5});
const RETREAT_A=pose({hip:V(3,6,20),chest:V(2,8,37),head:V(0,13,51),yaw:.26,roll:.08,
 lf:V(-13,14,0),rf:V(10,-12,0),lk:V(-11,16,10),rk:V(8,-1,10),
 left:arm(-14,9,-3,-8,19,-4),right:arm(12,8,1,2,17,1),blade:V(-.75,.54,.38),cape:V(2,-18,6),flare:3});
const RETREAT_H=pose({hip:V(4,-12,21),chest:V(4,-17,38),head:V(1,-12,52),yaw:.34,roll:-.13,
 lf:V(-12,19,2),rf:V(11,-27,0),lk:V(-10,13,11),rk:V(10,-15,11),
 left:arm(-14,8,-3,-8,20,-6),right:arm(11,11,2,0,19,1),blade:V(-.89,.34,.25),cape:V(-2,6,14),flare:9});
const RETREAT_F=pose({...RETREAT_H,hip:V(2,-5,23),chest:V(1,-7,40),head:V(0,-2,55),lf:V(-11,9,0),rf:V(11,-15,0),lk:V(-10,10,13),rk:V(9,-8,12),cape:V(0,-11,8),flare:3});
const SWEEP_A=pose({hip:V(5,-4,21),chest:V(7,-6,38),head:V(1,-1,52),yaw:-.72,roll:-.16,
 lf:V(-19,7,0),rf:V(17,-10,0),lk:V(-15,7,10),rk:V(13,-5,11),
 left:arm(-20,3,0,-24,12,1),right:arm(23,-9,-2,31,-15,-1),blade:V(.92,-.35,.03),cape:V(13,-17,7),flare:9});
const SWEEP_H=pose({hip:V(-5,3,22),chest:V(-8,8,38),head:V(-2,10,52),yaw:.86,roll:.16,
 lf:V(-19,15,0),rf:V(17,-8,1),lk:V(-15,12,11),rk:V(14,-2,11),
 left:arm(-22,-8,0,-30,-12,1),right:arm(10,17,-2,-20,24,-3),blade:V(-.99,.04,0),cape:V(-18,-14,10),flare:14});
const SWEEP_F=pose({...SWEEP_H,hip:V(-5,1,22),chest:V(-6,5,39),head:V(-2,8,54),yaw:1.08,right:arm(6,15,-8,-15,15,-11),blade:V(-.78,-.3,-.26),flare:8});
const RING_A=pose({hip:V(0,-3,16),chest:V(0,-4,30),head:V(0,1,44),yaw:.12,roll:0,headRoll:.14,
 lf:V(-17,10,0),rf:V(15,-10,0),lk:V(-14,15,10),rk:V(12,-2,9),
 left:arm(-18,5,-5,-15,15,-9),right:arm(13,8,-7,5,17,-12),blade:V(.02,.12,-.98),cape:V(0,-16,7),flare:4,spell:1});
const RING_H=pose({hip:V(0,0,28),chest:V(0,-1,46),head:V(0,0,62),yaw:0,roll:0,
 lf:V(-19,10,0),rf:V(18,-10,0),lk:V(-16,10,15),rk:V(15,-3,15),
 left:arm(-24,3,3,-32,9,8),right:arm(24,3,2,32,9,7),blade:V(.86,.20,.46),cape:V(0,-25,11),flare:14,spell:1.6});
const RING_F=pose({...RING_H,hip:V(0,0,24),chest:V(0,0,41),head:V(0,2,57),left:arm(-21,2,-7,-23,8,-7),right:arm(20,2,-5,23,8,-12),blade:V(.68,.30,-.65),flare:6,spell:.1});
const CROSS_A=pose({hip:V(1,-4,22),chest:V(3,-7,39),head:V(2,-1,54),yaw:-.4,roll:-.1,
 lf:V(-14,10,0),rf:V(14,-12,0),lk:V(-12,11,12),rk:V(11,-4,11),
 left:arm(-16,10,0,-6,15,10),right:arm(16,9,3,-5,15,12),blade:V(-.58,.06,.82),cape:V(2,-19,7),flare:7,spell:1});
const CROSS_H=pose({hip:V(1,0,25),chest:V(2,2,42),head:V(0,6,57),yaw:.1,roll:-.06,
 lf:V(-18,11,0),rf:V(16,-12,0),lk:V(-15,12,14),rk:V(12,-4,13),
 left:arm(-21,1,-8,-33,7,-12),right:arm(21,6,7,32,12,15),blade:V(.85,.16,.5),cape:V(0,-27,11),flare:15,spell:1.7});
const CROSS_F=pose({...CROSS_H,chest:V(1,2,40),head:V(0,6,54),left:arm(-22,4,-8,-27,7,-15),right:arm(21,4,-3,28,9,2),blade:V(.93,.30,.13),cape:V(0,-18,8),flare:7,spell:.15});
const READY=[
 pose({hip:V(0,-1,25),chest:V(0,0,44),head:V(0,2,60),left:arm(-16,6,-2,-2,12,9),right:arm(15,6,-1,1,12,12),blade:V(0,0,1),cape:V(0,-17,7),flare:3}),
 pose({hip:V(-3,1,24),chest:V(-3,-2,43),head:V(-1,1,59),yaw:.2,lf:V(-14,12,0),rf:V(12,-11,0),left:arm(-21,7,1,-25,16,8),right:arm(18,1,5,18,6,18),blade:V(.12,.1,.98),cape:V(-4,-23,8),flare:7,spell:1}),
 pose({hip:V(4,-5,20),chest:V(7,-7,35),head:V(3,-2,50),yaw:-.45,roll:-.14,lf:V(-16,8,0),rf:V(14,-12,0),lk:V(-11,8,11),rk:V(12,-6,10),left:arm(-12,8,10,8,-5,20),right:arm(19,-5,11,10,-5,23),blade:V(.31,-.32,.9),cape:V(10,-24,10),flare:10}),
 pose({hip:V(-3,2,19),chest:V(-4,8,35),head:V(-2,13,49),yaw:.2,roll:.13,lf:V(-16,16,0),rf:V(14,-14,0),lk:V(-13,16,11),rk:V(11,-4,10),left:arm(-22,0,3,-30,6,8),right:arm(17,12,0,18,23,1),blade:V(.12,.99,.05),cape:V(-3,-26,11),flare:13,spell:1.2})
];
const PERFORMANCE={
 salute:pose({hip:V(0,1,25),chest:V(0,0,43),head:V(0,5,56),headRoll:.23,left:arm(-16,5,-2,-4,12,4),right:arm(13,6,0,2,12,7),blade:V(.02,.08,.99),cape:V(0,-18,8),flare:3}),
 plant:pose({hip:V(0,1,22),chest:V(-2,6,38),head:V(-1,11,51),lf:V(-15,11,0),rf:V(13,-10,0),lk:V(-12,11,12),rk:V(11,0,11),left:arm(-12,9,-3,-2,14,-5),right:arm(12,8,-2,1,16,-3),blade:V(.01,.1,-.99),cape:V(0,-19,7),flare:4}),
 oath:pose({hip:V(1,-3,26),chest:V(1,-4,45),head:V(0,-4,62),headRoll:-.18,left:arm(-19,6,5,-24,11,19),right:arm(14,3,0,9,7,7),blade:V(.05,.08,.99),cape:V(0,-23,8),flare:8,spell:.8}),
 bladeDraw:pose({hip:V(4,-3,22),chest:V(6,-2,39),head:V(2,3,53),yaw:-.55,roll:-.11,lf:V(-15,11,0),rf:V(13,-12,0),lk:V(-12,11,11),rk:V(10,-3,11),left:arm(-14,6,-1,-8,15,-3),right:arm(19,-8,2,23,-13,4),blade:V(.86,-.28,.35),cape:V(7,-20,8),flare:7}),
 flourish:pose({hip:V(-3,2,23),chest:V(-4,3,42),head:V(-1,7,58),yaw:.45,roll:.08,lf:V(-15,13,0),rf:V(13,-8,0),lk:V(-12,11,12),rk:V(10,0,12),left:arm(-20,-5,-2,-26,-4,4),right:arm(20,3,9,24,7,23),blade:V(.5,.12,.86),cape:V(-8,-23,9),flare:12}),
 guard:pose({hip:V(2,-4,20),chest:V(3,-3,35),head:V(1,4,49),yaw:-.25,lf:V(-14,14,0),rf:V(11,-12,0),lk:V(-12,16,10),rk:V(9,-3,10),left:arm(-14,8,1,-6,18,0),right:arm(15,8,2,5,17,1),blade:V(-.76,.42,.5),cape:V(1,-18,7),flare:4}),
 kneel:pose({hip:V(-4,3,11),chest:V(-5,10,26),head:V(-4,18,38),headRoll:.25,lf:V(-12,18,0),rf:V(11,-13,0),lk:V(-11,19,10),rk:V(10,-6,3),left:arm(-15,6,-7,-11,14,-14),right:arm(12,6,-5,2,17,-9),blade:V(.03,.28,-.96),cape:V(0,-18,4),flare:2})
};
const moves={
 lunge:[LUNGE_A,LUNGE_H,LUNGE_F,.06/.52],
 combo:[COMBO_A,COMBO_H,COMBO_F,.18/.40],backhand:[BACK_A,BACK_H,BACK_F,.18/.40],
 slam:[SLAM_A,SLAM_H,SLAM_F,.645/.68],smoke:[SMOKE_A,SMOKE_H,SMOKE_F,.20/.38],
 rain:[RAIN_A,RAIN_H,RAIN_F,.08],retreat:[RETREAT_A,RETREAT_H,RETREAT_F,.4],
 sweep:[SWEEP_A,SWEEP_H,SWEEP_F,.24/.48],ring:[RING_A,RING_H,RING_F,.26/.52],cross:[CROSS_A,CROSS_H,CROSS_F,.27/.52]
};
function blend(a,b,t){t=clamp(t);const p={};for(const k of Object.keys(BASE)){const A=a[k],B=b[k];p[k]=Array.isArray(A)?A.map((v,i)=>mix(v,B[i],t)):mix(A,B,t);}return p;}
const smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
export function ashenWardenKeyPose(s,time=0){
 const mode=s.mode,b=s.boss,n=s.move?.name||s.lastMove||'idle',q=clamp(1-(s.timer||0)/Math.max(.001,s.phaseDuration||1)),swing=s.move?.swing??s.lastSwing??0;
 const move=moves[n==='combo'&&swing%2?'backhand':n]||moves.combo,idx=(s.phase-1)%4;
 const beat=s.performance,emote=PERFORMANCE[beat?.pose];
 if(emote&&['ready','transition','recovery','salute'].includes(mode)){
  const t=clamp(beat.beatProgress??beat.progress??.5);
  // Entry and exit ease; hold a clear artist-authored silhouette through
  // the majority of the beat, not a tiny limb wobble.
  const hold=t<.24?smooth(t/.24):t>.86?1-smooth((t-.86)/.14):1;
  return blend(BASE,emote,hold);
 }

 if(mode==='ready'||mode==='transition')return blend(BASE,READY[idx],smooth(Math.sin(Math.PI*Math.min(.86,q)/1.7)));
 if(mode==='windup')return blend(BASE,move[0],smooth(Math.min(1,q*1.75)));
 if(mode==='strike'){
  const [A,H,F,hit]=move;
  if(n==='slam'&&q<.75)return q<.30?blend(A,SLAM_AIR,smooth(q/.30)):blend(SLAM_AIR,H,smooth((q-.30)/.645));
  if(n==='slam')return q<hit?blend(SLAM_AIR,H,smooth((q-.30)/(hit-.30))):blend(H,F,smooth((q-hit)/Math.max(.001,1-hit)));
  return q<=hit?blend(A,H,smooth(q/Math.max(.001,hit))):blend(H,F,smooth((q-hit)/Math.max(.001,1-hit)));
 }
 if(mode==='recovery')return blend(move[2],BASE,smooth(q));
 if(mode==='salute'&&!b.moving)return blend(BASE,READY[0],.65);
 if(b.moving&&['approach','return','salute'].includes(mode)){
  // Ground-travel locked stance: foot retreats exactly as the boss root
  // moves forward; only the lifted foot recovers. Keep both knee chains
  // length-constrained for every compass direction.
  const scale=(s.config.size||105)/85,stride=62,cycle=((b.step||0)/(.13*stride)%1+1)%1;
  const gait=off=>{const t=(cycle+off)%1,stance=.62,u=clamp((t-stance)/(1-stance)),extent=stride/scale*stance*.5;
   return [t<stance?extent*(1-2*t/stance):-extent+2*extent*smooth(u),t<stance?0:Math.sin(Math.PI*u)*5.3];};
  const l=gait(0),r=gait(.5),a=cycle*Math.PI*2,bob=(1-Math.cos(a*2))*.42,hip=V(Math.sin(a)*.7,0,24.1+bob);
  const hinge=(root,foot)=>{const d=foot.map((v,i)=>v-root[i]),D=Math.hypot(...d)||.001,n=d.map(v=>v/D),L=Math.min(29.49,D),p=(14*14-15.5*15.5+L*L)/(2*L),h=Math.sqrt(Math.max(0,14*14-p*p)),bend=[-n[1]*n[0],1-n[1]*n[1],-n[1]*n[2]],len=Math.hypot(...bend)||1;
   return root.map((v,i)=>v+n[i]*p+bend[i]/len*h);};
  const lf=V(-10,l[0],l[1]),rf=V(10,r[0],r[1]),k=Math.sin(a);
  return pose({hip,chest:V(hip[0]*.8,3,41+bob),head:V(hip[0]*.4,6,56+bob),
   lf,rf,lk:hinge(V(hip[0]-6,hip[1],hip[2]-1),lf),rk:hinge(V(hip[0]+6,hip[1],hip[2]-1),rf),
   left:arm(-17,-k*4,-7,-12,-k*6+6,-15),right:arm(18,k*3,-8,19,k*4+5,-16),cape:V(Math.sin(a)*1.1,-17,7),flare:2});
 }
 return pose({cape:V(Math.sin(time*2)*.8,-16,7)});
}
export const ASHEN_WARDEN_ATTACK_POSES=Object.freeze(Object.keys(moves));
