// Original side-view performance keys for Wilds Duel. Each row describes
// weight transfer, not copied move choreography. All timing uses the actual
// simulation move data; the attacking endpoint remains on the real hit box.
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const ease=t=>{t=clamp(t);return t*t*(3-2*t)};
const mix=(a,b,t)=>a+(b-a)*t;
const styles=Object.freeze({
 hero:{stance:[-1,2,1],guard:[12,-38,2,-40],stride:8,stepLift:5,coil:3,drive:4,drop:2,step:2,flare:2,settle:3},
 skeleton:{stance:[-3,1,0],guard:[9,-35,-1,-41],stride:9,stepLift:7,coil:2,drive:2,drop:1,step:1,flare:4,settle:2},
 werewolf:{stance:[5,5,5],guard:[15,-28,0,-30],stride:9,stepLift:5,coil:5,drive:7,drop:4,step:3,flare:4,settle:4},
 skeleton_wizard:{stance:[-4,2,0],guard:[14,-28,-7,-37],stride:6,stepLift:3,coil:4,drive:2,drop:1,step:1,flare:3,settle:3},
 imp:{stance:[4,2,2],guard:[13,-38,4,-32],stride:10,stepLift:8,coil:2,drive:5,drop:3,step:3,flare:3,settle:2},
 golem:{stance:[0,5,3],guard:[15,-28,-8,-29],stride:6,stepLift:3,coil:6,drive:6,drop:5,step:2,flare:5,settle:5}
});
export const duelPerformanceStyle=id=>styles[id]||styles.hero;
export function duelAttackPerformance(a,id,kind){
 const s=duelPerformanceStyle(id),start=a.def?.start??.14,active=a.def?.active??.1,total=a.def?.total??.45,t=a.t??a.elapsed??0;
 const u=clamp(t/Math.max(.016,start)),v=clamp((t-start-active)/Math.max(.016,total-start-active));
 const heavy=/heavy|roundhouse|special|throw|rising|uppercut/i.test(kind),kick=/kick|sweep|roundhouse|^low$/i.test(kind)||kind==='special'&&id==='skeleton';
 const fast=/^(light|crouchJab|low|air)$/.test(kind);
 // Very short moves show the intent on their first simulated frame.
 // Long moves peak in a legible coiled silhouette before the snap.
 const apex=fast?.36:heavy?.56:.47;
 const wind=t<start?(u<apex?ease(u/apex):1-ease((u-apex)/(1-apex))):0;
 const ext=t<start?ease((u-apex)/(1-apex)):t<start+active?1:1-ease(v/(heavy?.66:.53));
 const pull=t>=start+active?Math.sin(Math.PI*clamp(v))* .22:0;
 const weight=heavy?1:fast?.42:.72;
 return {wind,ext,pull,recovery:v,hit:t>=start&&t<start+active,step:ext*s.step*weight,
  // Kicks counterbalance backwards; heavy grappler/stone punches carry hips
  // forward. Contact hand/toe is solved later from the real collision box.
  hipX:weight*(-wind*s.coil*.62+ext*(kick?-s.drive*.35:s.drive*.40)),
  chestX:weight*(-wind*s.coil+ext*(kick?-s.drive*.70:s.drive)),
  headX:weight*(-wind*s.coil*1.08+ext*(kick?-s.drive*.50:s.drive*.65)),
  drop:weight*(wind*s.drop+pull*s.settle),flare:s.flare*weight,heavy,kick
 };
}
