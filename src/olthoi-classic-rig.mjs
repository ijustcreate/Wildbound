// Artist-authored original native rig. Based on the two supplied reference
// images and public AC creature descriptions; no original DAT mesh/motion
// channels were recovered. All editable keys use Wildbound's native format.
import {poseAt,validateMotion} from './player-motion.mjs';
export const CLASSIC_OLTHOI_KINDS=['olthoi_classic_worker','olthoi_classic_soldier','olthoi_classic_guard','olthoi_classic_scout','olthoi_classic_queen'];
export const isClassicOlthoiKind=k=>CLASSIC_OLTHOI_KINDS.includes(k);
const COLORS={
 olthoi_classic_worker:{outline:'#1b252a',shade:'#29383e',body:'#43545b',light:'#667d7e',highlight:'#a0b0aa',joint:'#35434b',eye:'#e26857',belly:'#49504b',wing:'#a2c8bc'},
 olthoi_classic_soldier:{outline:'#1d1d35',shade:'#292848',body:'#41395c',light:'#665484',highlight:'#a49bc2',joint:'#37324e',eye:'#d87564',belly:'#324050',wing:'#b6bfdf'},
 olthoi_classic_guard:{outline:'#301b24',shade:'#592d38',body:'#84444c',light:'#a75f68',highlight:'#d5998b',joint:'#65333d',eye:'#ff985b',belly:'#563b39',wing:'#e5ada9'},
 olthoi_classic_queen:{outline:'#20142f',shade:'#3c2354',body:'#593978',light:'#835d9e',highlight:'#c9a7d9',joint:'#48335d',eye:'#f3a1de',belly:'#564062',wing:'#bc96d1'},
 olthoi_classic_scout:{outline:'#192d24',shade:'#2b4935',body:'#496b42',light:'#73915e',highlight:'#b0c78d',joint:'#526b49',eye:'#e78658',belly:'#84835c',wing:'#b5d9d5'},
};
const key=(m,frame,changes={})=>({frame,joints:Object.fromEntries(Object.keys(m.joints).map(n=>[n,changes[n]??[0,0,0]]))});
const clip=(m,fps,length,loop,poses)=>({fps,length,loop,keys:poses.map(([f,p])=>key(m,f,p))});
const tau=Math.PI*2;
const joint=(m,id,parent,pos)=>{m.joints[id]={parent,position:pos};m.visibility[id]=Array(8).fill(true);};
export function defaultClassicOlthoiMotion(kind){
 const scout=kind==='olthoi_classic_scout',guard=kind==='olthoi_classic_guard',soldier=kind==='olthoi_classic_soldier',queen=kind==='olthoi_classic_queen';
 const m={version:1,artGeneration:1,type:kind,name:queen?'Classic Olthoi / regal queen':scout?'Classic Olthoi / winged scout':guard?'Classic Olthoi / Eviscerator':soldier?'Classic Olthoi / soldier':'Classic Olthoi / worker',
  palette:{...COLORS[kind]},shape:{bodyWidth:queen?10:guard?9:scout?6:7.5,headWidth:queen?7:guard?6:scout?4.5:5,clawWidth:queen?4.4:guard?5:scout?1.6:3.7,thighWidth:queen?5.8:guard?5.5:scout?3:4.2,wingWidth:scout?8:1,abdomenWidth:queen?8:guard?7:scout?5.8:5},joints:{},visibility:{},clips:{}};
 joint(m,'pelvis','',scout?[0,-3,16]:[0,-4,20]);
 joint(m,'chest','pelvis',scout?[0,4,17]:[0,0,32]);
 joint(m,'neck','chest',scout?[0,11,17]:[0,9,34]);
 joint(m,'head','neck',scout?[0,17,15]:[0,17,32]);
 joint(m,'jaw','head',scout?[0,22,11]:[0,22,26]);
 joint(m,'crown','head',queen?[0,6,64]:[0,17,32]);if(!queen)m.visibility.crown=Array(8).fill(false);
 joint(m,'tailBase','pelvis',scout?[0,-9,15]:[0,-11,17]);
 joint(m,'tailMid','tailBase',scout?[0,-18,13]:[0,-19,16]);
 joint(m,'tailTip','tailMid',scout?[0,-30,8]:[0,-27,15]);
 for(const side of ['L','R']){
  const s=side==='L'?-1:1;
  joint(m,'hip'+side,'pelvis',scout?[s*4,-8,14]:[s*6,-3,20]);
  joint(m,'knee'+side,'hip'+side,scout?[s*10,-4,10]:[s*8,9,11]);
  joint(m,'hock'+side,'knee'+side,scout?[s*10,-15,8]:[s*8,-5,8]);
  joint(m,'foot'+side,'hock'+side,scout?[s*11,-12,5]:[s*8,2,0]);
  joint(m,'toe'+side,'foot'+side,scout?[s*11,-5,4]:[s*8,10,0]);
  joint(m,'shoulder'+side,'chest',scout?[s*5,6,16]:[s*(guard?9:7.5),-4,34]);
  joint(m,'elbow'+side,'shoulder'+side,scout?[s*11,8,11]:[s*(guard?13:9.5),-12,53]);
  joint(m,'wrist'+side,'elbow'+side,scout?[s*13,17,6]:[s*(guard?14:12),8,57]);
  joint(m,'clawTip'+side,'wrist'+side,scout?[s*9,24,4]:[s*(guard?7:4.5),28,42]);
  joint(m,'foreRoot'+side,'chest',scout?[s*4,9,13]:[s*6,8,25]);
  joint(m,'foreElbow'+side,'foreRoot'+side,scout?[s*8,15,8]:[s*10,14,20]);
  joint(m,'foreClaw'+side,'foreElbow'+side,scout?[s*6,22,3]:[s*7,22,14]);
  joint(m,'wingRoot'+side,'chest',scout?[s*5,0,19]:[s*5,-3,30]);
  joint(m,'wingWrist'+side,'wingRoot'+side,scout?[s*19,-9,23]:[s*5,-3,30]);
  joint(m,'wingTip'+side,'wingWrist'+side,scout?[s*34,-24,24]:[s*5,-3,30]);
  if(queen){
   for(const [n,offset]of Object.entries({hip:[s*2,0,5],knee:[s*3,-3,5],hock:[s*3,-1,2],foot:[s*3,0,0],toe:[s*3,0,0],shoulder:[s*5,0,7],elbow:[s*6,2,7],wrist:[s*6,3,6],clawTip:[s*8,3,0],foreRoot:[s*2,-1,4],foreElbow:[s*6,0,6],foreClaw:[s*6,-5,24]})){m.joints[n+side].position=m.joints[n+side].position.map((v,i)=>v+offset[i]);}
  }
  if(!scout)for(const n of ['wingRoot','wingWrist','wingTip'])m.visibility[n+side]=Array(8).fill(false);
 }
 if(queen){for(const [n,offset]of Object.entries({pelvis:[0,0,5],chest:[0,-2,7],neck:[0,-6,9],head:[0,-9,11],jaw:[0,-8,11],tailBase:[0,0,4],tailMid:[0,2,3],tailTip:[0,4,2]}))m.joints[n].position=m.joints[n].position.map((v,i)=>v+offset[i]);}
 // Staggered raised scythes are actual joint chains. Feet retain ground
 // contact throughout stance and lift on the returning stride.
 function gait(frame,speed=1){const t=frame/12,a=t*tau,bob=.65*Math.sin(a*2),p={};
  for(const n of ['pelvis','chest','neck','head','jaw','crown','tailBase','tailMid','tailTip'])p[n]=[Math.sin(a)*.35,0,bob+(scout?Math.sin(a)*1.2:0)];
  for(const side of ['L','R']){const s=side==='L'?-1:1,u=(t+(s===1?.5:0))%1,stance=u<.63,v=stance?0:(u-.63)/.37,st=stance?1-2*u/.63:-1+2*(v*v*(3-2*v)),lift=stance?0:Math.sin(v*Math.PI)*(scout?2:4.2);
   const stride=7*speed*st;
   p['hip'+side]=[0,0,bob];p['knee'+side]=[s*lift*.18,stride*.42,lift*.60+bob*.30];p['hock'+side]=[0,stride*.72,lift*.48];p['foot'+side]=[0,stride,lift];p['toe'+side]=[0,stride,lift];
   p['shoulder'+side]=[0,0,bob];p['elbow'+side]=[0,Math.sin(a+s*.9)*1.5,bob+Math.cos(a+s)*1.1];p['wrist'+side]=[s*.2,Math.sin(a+s*.6)*2,bob+Math.cos(a+s)*1.5];p['clawTip'+side]=[s*.35,Math.sin(a+s*.6)*2.5,bob+Math.cos(a+s)*1.4];
   p['foreRoot'+side]=[0,0,bob];p['foreElbow'+side]=[0,Math.sin(a+s)*2,bob];p['foreClaw'+side]=[0,Math.sin(a+s)*2,bob+Math.cos(a+s)*.5];
   if(scout){const u=Math.sin(a*3),v=Math.cos(a*3);p['wingRoot'+side]=[0,0,bob];p['wingWrist'+side]=[s*(v-1)*3,0,9*u];p['wingTip'+side]=[s*(v-1)*5,2*(1-v),15*u];}
  }return p;
 }
 function idle(frame){const a=frame/12*tau,bob=Math.sin(a)*.42,p={};for(const n of ['pelvis','chest','neck','head','jaw','crown','tailBase','tailMid','tailTip'])p[n]=[0,0,bob];
  for(const side of ['L','R']){const s=side==='L'?-1:1,q=a+s*.65;
   for(const n of ['shoulder','foreRoot'])p[n+side]=[0,0,bob];
   p['elbow'+side]=[0,Math.sin(q)*.8,bob];p['wrist'+side]=[s*Math.sin(q)*.55,Math.cos(q)*1.2,bob+Math.sin(q)*.75];p['clawTip'+side]=[s*Math.sin(q)*.7,Math.cos(q)*1.4,bob+Math.sin(q)*.75];p['foreElbow'+side]=[s*Math.sin(q)*.8,0,bob];p['foreClaw'+side]=[s*Math.sin(q)*1.0,Math.cos(q)*.7,bob];
   if(scout){const flap=Math.sin(a*4);p['wingRoot'+side]=[0,0,bob];p['wingWrist'+side]=[s*(Math.cos(a*4)-1)*2,0,8*flap];p['wingTip'+side]=[s*(Math.cos(a*4)-1)*5,0,14*flap];}
  }return p;
 }
 function strike(wind=0,power=0,cast=0,asym=0){
  const p={},lean=power*7-wind*3,low=-wind*2-power*1.3;
  for(const n of ['chest','neck','head','jaw','crown'])p[n]=[asym*power,lean,low+(cast?cast*4:0)];
  p.pelvis=[0,lean*.32,low*.3];p.tailBase=[0,-lean*.2,low*.25];p.tailMid=[0,-lean*.4,wind*2];p.tailTip=[0,-lean*.5,wind*2];
  for(const side of ['L','R']){const s=side==='L'?-1:1,f=1+(asym===s?.25:0),pwr=power*f;
   p['hip'+side]=[0,lean*.3,low*.3];p['knee'+side]=[s*wind*.5,lean*.5,low*.25];p['hock'+side]=[0,0,0];
   p['shoulder'+side]=[s*wind,lean,low];
   p['elbow'+side]=[s*wind*3,pwr*13-wind*4,-pwr*11+wind*3];
   p['wrist'+side]=[s*wind*3,pwr*15-wind*4,-pwr*21+wind*4];
   p['clawTip'+side]=[s*(wind*4-pwr*2),pwr*12-wind*5,-pwr*24+wind*4];
   p['foreRoot'+side]=[0,lean,low];p['foreElbow'+side]=[s*wind,lean+power*1.3,cast*3];
   p['foreClaw'+side]=[s*(wind*2-power*2),lean+power*4,cast*2];
   if(scout){p['wingRoot'+side]=[0,lean,low];p['wingWrist'+side]=[s*wind,0,5*wind];p['wingTip'+side]=[s*wind*2,0,12*wind];}
  }
  if(scout){
   // Winged hunter attacks forward rather than using the upright giant's
   // downward scythe animation (which drove its tips below the terrain).
   for(const side of ['L','R']){const sign=side==='L'?-1:1;p['elbow'+side]=[sign*wind*2,6*power-3*wind,2*wind+2*power];p['wrist'+side]=[sign*(wind*2-power*2),9*power-4*wind,3*wind+2*power];p['clawTip'+side]=[-sign*power*1.8,13*power-4*wind,Math.max(-2,-power*2)+wind*4];p['foreClaw'+side]=[-sign*power,7*power+lean*.4,wind*2];}
  }
  return p;
 }
 // Actual independent digging/grooming joint tracks, no body slide.
 function care(frame,dig){const a=frame/12*tau,reach=(1+Math.sin(a))*.5,p={};const down=dig?9:4;
  for(const n of ['chest','neck','head','jaw','crown'])p[n]=[0,reach*2,-down*(.65+reach*.35)];
  for(const side of ['L','R']){const sign=side==='L'?-1:1,u=(1+Math.sin(a+sign*Math.PI/2))*.5;
   p['foreRoot'+side]=[0,2,-down*.7];p['foreElbow'+side]=[sign*(1+u*2),3+u*5,-down-u*3];p['foreClaw'+side]=[-sign*2,3+u*7,-down-u*5];
   // The royal maintenance cycle deliberately unfolds the folded resting limbs.
   if(queen){p['foreElbow'+side][0]+=sign*9;p['foreClaw'+side][0]+=sign*18;p['foreClaw'+side][1]+=1;p['foreClaw'+side][2]-=22;}
   p['elbow'+side]=[sign*2,3+u*3,-down*(dig?1.7:.5)];p['wrist'+side]=[sign*2,5+u*6,-down*(dig?2.4:.7)];p['clawTip'+side]=[-sign*1,3+u*8,-down*(dig?3:.85)];
  }return p;}
 m.clips.hiveDig=clip(m,10,12,true,Array.from({length:12},(_,i)=>[i,care(i,true)]));
 m.clips.hiveTend=clip(m,10,12,true,Array.from({length:12},(_,i)=>[i,care(i,false)]));
 m.clips.idle=clip(m,10,12,true,Array.from({length:12},(_,i)=>[i,idle(i)]));
 for(const [action,speed,fps]of [['walk',1,15],['run',1.3,22.5],['charge',1.5,27.5],['fly',1,28.75]])m.clips[action]=clip(m,queen?15:fps,12,true,Array.from({length:12},(_,i)=>[i,gait(i,queen?1:speed)]));
 if(scout)m.clips.hover=clip(m,28.75,12,true,Array.from({length:12},(_,i)=>{const p=idle(i);for(const side of ['L','R']){const sign=side==='L'?-1:1;for(const n of ['knee','hock','foot','toe'])p[n+side]=[sign*-1.4,-1.7,3.6];}return [i,p];}));
 m.clips.windup=clip(m,15,10,false,[[0,{}],[3,strike(.45)],[9,strike(1)]]);
 m.clips.attack=clip(m,27.5,9,false,[[0,strike(1)],[2,strike(.25,.75,0,1)],[4,strike(0,1,0,1)],[6,strike(0,.7)],[8,strike(0,.25)]]);
 m.clips.recover=clip(m,15,10,false,[[0,strike(0,.55)],[4,strike(0,.2)],[9,{}]]);
 m.clips.cast=clip(m,15,10,false,[[0,{}],[4,strike(.5,0,.5)],[9,strike(.8,0,1)]]);
 m.clips.cast_release=clip(m,25,8,false,[[0,strike(.8,0,1)],[2,strike(.15,.55,1)],[4,strike(0,.35,.2)],[7,{}]]);
 m.clips.hurt=clip(m,18,7,false,[[0,{}],[2,strike(.2,0,0,-1)],[3,{head:[1,-3,-3],neck:[1,-2,-2],chest:[.6,-1,-1],clawTipL:[-2,-4,-3],clawTipR:[3,-4,-3]}],[6,{}]]);
 function death(t){const p={};for(const [n,j]of Object.entries(m.joints)){const [x,y,z]=j.position;const v=t*t*(3-2*t);p[n]=[v*(z*.27+Math.sign(x)*2),v*(y*.08-4),-v*z*.82];}return p;}
 m.clips.death=clip(m,14,15,false,[[0,{}],[4,death(.24)],[9,death(.85)],[14,death(1)]]);
 return m;
}
export const classicOlthoiMotions=Object.fromEntries(CLASSIC_OLTHOI_KINDS.map(k=>[k,defaultClassicOlthoiMotion(k)]));
const revisions=new Map();
export const classicOlthoiRevision=kind=>revisions.get(kind)||0;
export function replaceClassicOlthoiMotion(kind,m){if(!validateMotion(m,defaultClassicOlthoiMotion(kind)))throw Error('Invalid classic Olthoi motion');const current=classicOlthoiMotions[kind];for(const k of Object.keys(current))delete current[k];Object.assign(current,structuredClone(m));revisions.set(kind,(revisions.get(kind)||0)+1);}
export function classicOlthoiAction(a){
 if(Number.isFinite(a.playerFrame)&&a.animationAction&&classicOlthoiMotions[a.kind]?.clips[a.animationAction])return a.kind==='olthoi_classic_queen'&&['run','charge','fly'].includes(a.animationAction)?'walk':a.animationAction;
 if(a.hp<=0||a.dead)return 'death';
 if(a.flash>0)return 'hurt';
 const s=a.speciesCombat;
 if(s?.phase==='windup')return s.style==='ranged'?'cast':'windup';
 if(a.spitTime>0)return 'cast_release';
 if(s?.phase==='active')return 'attack';
 if(s?.phase==='recover')return 'recover';
 if(a.kind==='olthoi_classic_scout'&&a.jumpHeight>2)return a.moving?'fly':'hover';
 if(a.moving||a.state==='charge')return a.kind==='olthoi_classic_scout'?'fly':a.kind==='olthoi_classic_queen'?'walk':a.state==='charge'?'run':'walk';
 return 'idle';
}
export function classicOlthoiFrame(a,time,m=classicOlthoiMotions[a.kind],action=classicOlthoiAction(a)){const clip=m.clips[action]||m.clips.idle;if(Number.isFinite(a.playerFrame))return a.playerFrame;const s=a.speciesCombat;if(action==='death')return (a.deathTimer||0)*clip.fps;if(action==='hurt')return (1-Math.min(1,(a.flash||0)/.22))*(clip.length-1);if(action==='cast_release')return (1-Math.min(1,(a.spitTime||0)/.48))*(clip.length-1);if(['windup','cast','attack','recover'].includes(action)&&s)return (1-Math.max(0,s.remaining)/Math.max(.01,s.duration))*(clip.length-1);return time*clip.fps+(a.id||0)*.41;}
export function classicOlthoiPose(a,time,m=classicOlthoiMotions[a.kind]){const action=classicOlthoiAction(a);return poseAt(m,action,classicOlthoiFrame(a,time,m,action));}
