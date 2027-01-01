// Authored non-damaging stage direction. Timings are in simulation seconds;
// no input lock, cutscene clock, hidden collision, or conditional damage.
const beat=(pose,duration,line='',cue='')=>Object.freeze({pose,duration,line,cue});
export const ASHEN_PERFORMANCES=Object.freeze({
 entrance:[beat('salute',.45,'The challenger approaches.','bossPhase'),beat('bladeDraw',.56,'Draw your blade.','energyBladeIgnite'),beat('guard',.34,'Let us begin.')],
 phase2:[beat('kneel',.30),beat('bladeDraw',.61,'Steel yields to spirit.','energyBladeIgnite'),beat('oath',.54,'Spectral Edge','bossPhase')],
 phase3:[beat('plant',.36,'The ring remembers.'),beat('oath',.60,'Awaken, embers!','magic'),beat('guard',.49,'Cinder Tempest','bossPhase')],
 phase4:[beat('kneel',.34),beat('flourish',.62,'One last oath.','energyBladeSwing'),beat('guard',.49,'Last Oath','bossPhase')],
 mid1:[beat('flourish',.36,'Your guard is sound.'),beat('guard',.34,'Again!','bladeContact')],
 mid2:[beat('bladeDraw',.37,'Watch the edge.'),beat('guard',.33)],
 mid3:[beat('plant',.33,'Hold your footing.'),beat('oath',.37,'Read the ring.')],
 mid4:[beat('salute',.34,'Well fought.'),beat('guard',.36,'Stand with me.')],
 victory:[beat('kneel',.35),beat('salute',.50,'Your courage has earned this ring.','win')],
 defeat:[beat('plant',.35),beat('salute',.50,'Rise, challenger.','heal')]
});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function startAshenPerformance(s,id,duration,emit=()=>{}){
 const beats=ASHEN_PERFORMANCES[id];if(!beats)return null;
 const length=beats.reduce((t,b)=>t+b.duration,0),total=Math.max(.1,duration??length);
 s.performance={id,kind:id.startsWith('mid')?'interlude':id.startsWith('phase')?'phase':id,label:beats[0].line||'',line:beats[0].line,pose:beats[0].pose,progress:0,beatIndex:0,beatProgress:0,elapsed:0,duration:total};
 emit(beats[0]);return s.performance;
}
export function tickAshenPerformance(s,dt,emit=()=>{}){
 const p=s.performance;if(!p)return true;const beats=ASHEN_PERFORMANCES[p.id];if(!beats){s.performance=null;return true;}
 p.elapsed=clamp(p.elapsed+Math.max(0,dt),0,p.duration);p.progress=p.elapsed/p.duration;
 const total=beats.reduce((t,b)=>t+b.duration,0),local=p.progress*total;let index=0,start=0;
 while(index<beats.length-1&&local>=start+beats[index].duration){start+=beats[index].duration;index++;}
 if(index!==p.beatIndex){for(let i=p.beatIndex+1;i<=index;i++)emit(beats[i]);p.beatIndex=index;}
 const b=beats[index];Object.assign(p,{pose:b.pose,label:b.line||'',line:b.line,beatProgress:clamp((local-start)/b.duration,0,1)});
 return p.progress>=1;
}
