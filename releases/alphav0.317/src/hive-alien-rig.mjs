/* Wildbound-native original hive alien rig. Coordinates: x across, y forward,
 * z above ground. Two-link limbs have fixed bone lengths. All eight view
 * projections use these same joints, not rotated finished sprites. */
const TAU=2*Math.PI,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),v=(x,y,z)=>[x,y,z],add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,k)=>a.map(x=>x*k),dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),len=a=>Math.hypot(...a),unit=a=>mul(a,1/(len(a)||1)),mix=(a,b,t)=>a+(b-a)*t;
export const HIVE_ALIEN_KINDS=Object.freeze(['xeno_stalker','xeno_queen']);
export const HIVE_ALIEN_PHASES=Object.freeze(['idle','stalk','run','windup','claw','tail','recover','hit','death']);
export const isHiveAlienKind=k=>HIVE_ALIEN_KINDS.includes(k);
export const hiveAlienRenderScale=k=>k==='xeno_queen'?1.4:1;
export const HIVE_ALIEN_JOINTS=Object.freeze({pelvis:null,chest:'pelvis',neck:'chest',skull:'neck',domeRear:'skull',jaw:'skull',snout:'skull',crest:'skull',spineL:'chest',spineR:'chest',hipL:'pelvis',kneeL:'hipL',hockL:'kneeL',footL:'hockL',hipR:'pelvis',kneeR:'hipR',hockR:'kneeR',footR:'hockR',shoulderL:'chest',elbowL:'shoulderL',handL:'elbowL',shoulderR:'chest',elbowR:'shoulderR',handR:'elbowR',tail0:'pelvis',tail1:'tail0',tail2:'tail1',tail3:'tail2',tail4:'tail3',tail5:'tail4',tail6:'tail5'});
export function hiveAlienFallVector(q,fall){const a=fall*Math.PI*.49,c=Math.cos(a),s=Math.sin(a),axis=[-.48,.87726848798,0],cross=[axis[1]*q[2],-axis[0]*q[2],axis[0]*q[1]-axis[1]*q[0]],proj=dot(axis,q);return q.map((n,i)=>n*c+cross[i]*s+axis[i]*proj*(1-c));}
export const HIVE_ALIEN_LENGTHS=Object.freeze({upperLeg:7.8,lowerLeg:7.2,upperArm:8.5,lowerArm:8.8,tail:Object.freeze([5.5,5.3,5,4.7,4.3,3.7])});
function hinge(start,target,l1,l2,bend){
 const delta=sub(target,start),dist=clamp(len(delta),Math.abs(l1-l2)+.05,l1+l2-.025),axis=unit(delta),end=add(start,mul(axis,dist));
 const proj=(l1*l1-l2*l2+dist*dist)/(2*dist),perp=unit(sub(bend,mul(axis,dot(bend,axis)))),h=Math.sqrt(Math.max(0,l1*l1-proj*proj));
 return [add(add(start,mul(axis,proj)),mul(perp,h)),end];
}
export function hiveAlienVisualPhase(actor={}){
 const phase=actor.xenoPhase||actor.animationAction||actor.state;
 if(actor.hp<=0||['death','dead','die'].includes(phase))return 'death';
 if(actor.flash>0||actor.hitFlash>0||phase==='hit')return 'hit';
 if(HIVE_ALIEN_PHASES.includes(phase))return phase;
 return ['walk','hunt','moving'].includes(phase)||actor.moving?'stalk':'idle';
}
export function hiveAlienProgress(actor={},phase=hiveAlienVisualPhase(actor)){
 if(phase==='death')return clamp((actor.deathTimer||actor.xenoPhaseTime||0)/Math.max(.2,actor.xenoPhaseDuration||.65));
 if(phase==='hit')return clamp(1-(actor.flash||actor.hitFlash||0)/.19);
 return clamp((actor.xenoPhaseTime||0)/Math.max(.001,actor.xenoPhaseDuration||1));
}
const frac=x=>((x%1)+1)%1;
export function hiveAlienCycle(actor={},time=0,phase=hiveAlienVisualPhase(actor)){
 const queen=actor.kind==='xeno_queen',freq=phase==='run'?(queen?1.6:2.5):phase==='stalk'?(queen?.86:1.48):.56;
 // Local simulation time is deterministic and preserves shared frame reuse;
 // seeded offsets prevent five enemies marching identically.
 const id=typeof actor.id==='number'?actor.id:0;return frac((Number.isFinite(time)?time:0)*freq+frac(id*.173));
}
export function hiveAlienPose(actor={},time=0,opts={}){
 const queen=actor.kind==='xeno_queen',phase=opts.phase||hiveAlienVisualPhase(actor),u=clamp(opts.progress??hiveAlienProgress(actor,phase)),cycle=frac(opts.cycle??hiveAlienCycle(actor,time,phase));
 const motion=TAU*cycle,running=phase==='run',walking=phase==='stalk'||running,moving=walking?1:0,attack=actor.xenoAttack==='tail'?'tail':'claw';
 let wind=0,strike=0,tailSweep=0,lean=1.0,reach=0,raise=0,flinch=0,fall=0,mouth=.12,bob=Math.sin(motion)*.35;
 if(walking){bob=Math.abs(Math.sin(motion))*(running?1.25:.59)-.3;lean=running?5.6:2.0;mouth=running?.22:.09;}
 if(phase==='windup'){wind=u*u*(3-2*u);raise=wind;lean=1-3.5*wind;mouth=.2+.48*wind;if(attack==='tail')tailSweep=-.65*wind;}
 if(phase==='claw'){strike=Math.sin(Math.PI*clamp(u*.88+.16));raise=.5*strike;lean=4.1*strike;reach=1.0*strike;mouth=.35+.63*strike;}
 if(phase==='tail'){strike=Math.sin(Math.PI*clamp(u*.93+.08));tailSweep=3.55*strike;lean=1.8*strike;mouth=.25+.48*strike;}
 if(phase==='recover'){const f=(1-u)**2;lean=2.2*f;reach=.28*f;tailSweep=attack==='tail'?1.25*f:0;mouth=.12+.37*f;}
 if(phase==='hit'){flinch=Math.sin(Math.PI*u);lean=-2.8*flinch;bob=-1.4*flinch;mouth=.4*flinch+.12;}
 if(phase==='death'){fall=u*u*(3-2*u);bob=-1.1*fall;lean=1.5*fall;mouth=.35+fall*.25;}
 const spread=queen?1.12:1,hipZ=14+bob+(queen?.9:0),chestZ=22+bob+(queen?1.2:0)-wind*.9-(running?1.45:0);
 const p={pelvis:v(0,-1.4,hipZ),chest:v(0,1.5+lean,chestZ),neck:v(0,3.1+lean,chestZ+3.8),skull:v(0,5.8+lean,chestZ+6.6),domeRear:v(0,-3.9+lean,chestZ+7.1),snout:v(0,11+lean,chestZ+5.5),jaw:v(0,10.2+lean,chestZ+2.5-mouth*1.9),crest:v(0,-3+lean,chestZ+11.1),spineL:v(-3.6*spread,-3.5+lean,chestZ+3.5),spineR:v(3.6*spread,-3.5+lean,chestZ+3.5)};
 for(const [side,s] of [['L',-1],['R',1]]){
  const wave=Math.sin(motion+(s===1?Math.PI:0)),swing=Math.max(0,wave)*moving,step=wave*moving*(running?6.8:4.15),footZ=swing*(running?3.6:2.1),foot=v(s*(4.5*spread+wind*.7),2+step-(phase==='windup'?s*1.3*wind:0),footZ);
  p['hip'+side]=v(s*3.8*spread,-1.4,hipZ-.3);
  const hockTarget=add(foot,v(0,-2.8,3.2));
  [p['knee'+side],p['hock'+side]]=hinge(p['hip'+side],hockTarget,HIVE_ALIEN_LENGTHS.upperLeg,HIVE_ALIEN_LENGTHS.lowerLeg,v(0,1,.2));
  // Preserve ground-contact target; hock never floats with the pelvis bob.
  p['foot'+side]=foot;
  p['shoulder'+side]=v(s*5.6*spread,1.4+lean,chestZ-.25);
  const lead=s===-1?1:.66,swingArm=-wave*moving*(running?5.4:3.1);
  const y=4.9+lean+swingArm-raise*7.4*lead+reach*12.2*lead+(phase==='tail'?s*strike*3:0);
  const handTarget=v(s*(6.5*spread+wind*1.8+strike*2.5),y,9.2+bob+raise*8.1*lead+reach*4.1*lead+flinch);
  [p['elbow'+side],p['hand'+side]]=hinge(p['shoulder'+side],handTarget,HIVE_ALIEN_LENGTHS.upperArm,HIVE_ALIEN_LENGTHS.lowerArm,v(s*.43,-.82,-.1));
 }
 p.tail0=v(0,-4.2,hipZ-.35);
 for(let i=0;i<HIVE_ALIEN_LENGTHS.tail.length;i++){
  const f=(i+1)/HIVE_ALIEN_LENGTHS.tail.length,L=HIVE_ALIEN_LENGTHS.tail[i],yaw=(.19+.19*f)*Math.sin(motion*.85+i*.56)+tailSweep*(.32+.76*f)+wind*(attack==='tail'?.24:0)*f,el=(i<2?-.14:i===2?.08:.25)+.2*Math.sin(motion+i*.45)*f+(phase==='tail'?.13*strike:0);
  p['tail'+(i+1)]=add(p['tail'+i],v(Math.sin(yaw)*Math.cos(el)*L,-Math.cos(yaw)*Math.cos(el)*L,Math.sin(el)*L));
 }
 if(fall){
  for(const k of Object.keys(p))p[k]=hiveAlienFallVector(p[k],fall);
  const tailDirections=HIVE_ALIEN_LENGTHS.tail.map((L,i)=>sub(p['tail'+(i+1)],p['tail'+i]));
  for(let i=0;i<tailDirections.length;i++){const t=tailDirections[i];t[2]*=1-.78*fall;p['tail'+(i+1)]=add(p['tail'+i],mul(unit(t),HIVE_ALIEN_LENGTHS.tail[i]));}
  const floor=Math.min(...Object.values(p).map(n=>n[2]));for(const k of Object.keys(p))p[k][2]-=floor;
 }
 return Object.freeze({kind:queen?'xeno_queen':'xeno_stalker',queen,phase,u,cycle,mouth,wind,strike,fall,joints:p});
}
