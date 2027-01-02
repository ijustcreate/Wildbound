import {poseAt} from './player-motion.mjs';
import {defaultOathlessCaptainMotion} from './oathless-captain-motion.mjs';

const plus=(a,b)=>a.map((v,i)=>v+b[i]);
const minus=(a,b)=>a.map((v,i)=>v-b[i]);

export function legacySafariHunterMotion(){
 const m=defaultOathlessCaptainMotion(),rest=Object.fromEntries(Object.entries(m.joints).map(([name,joint])=>[name,joint.position]));
 m.type='safari_hunter';m.name='Safari Hunter / Oathless Captain humanoid rig';m.artGeneration=3;
 Object.assign(m.palette,{head:'#d99560',headShade:'#a86e48',body:'#b56b30',bodyShade:'#714320',arms:'#b56b30',armShade:'#714320',legs:'#945b2d',legShade:'#503720',outline:'#302b2b'});
 const clip=(name,donor,length,fps,loop,sculpt)=>{
  const source=m.clips[donor],keys=Array.from({length},(_,frame)=>{
   const progress=frame/(length-1),sample=poseAt(m,donor,progress*(source.length-1));
   sculpt(sample,progress);
   return {frame,joints:Object.fromEntries(Object.keys(rest).map(joint=>[joint,minus(sample[joint],rest[joint])]))};
  });
  m.clips[name]={length,fps,loop,keys};
 };
 const ready=p=>{
  const chest=p.chest;
  p.handR=plus(chest,[5,6,-2]);p.handL=plus(chest,[-5,6,-2]);
  p.elbowR=plus(chest,[7,2,-3]);p.elbowL=plus(chest,[-7,2,-3]);
 };
 const aim=p=>{
  const chest=p.chest;
  p.handR=plus(chest,[6,4,-2]);p.handL=plus(chest,[-6,9,-2]);
  p.elbowR=plus(chest,[7,1,-3]);p.elbowL=plus(chest,[-7,5,-3]);
 };
 clip('hunter_rifle_idle','idle',16,12,true,ready);
 clip('hunter_rifle_walk','walk',16,16,true,ready);
 clip('hunter_kneel_aim','kneel',18,12,true,aim);
 clip('hunter_shoot','kneel',10,24,false,(p,t)=>{aim(p);const recoil=Math.max(0,1-Math.abs(t-.32)/.26);p.handR=plus(p.handR,[0,-recoil*2,recoil]);p.handL=plus(p.handL,[0,-recoil*2,recoil]);});
 clip('hunter_reload','guard',12,12,false,(p,t)=>{ready(p);const load=Math.sin(Math.PI*t);p.handL=plus(p.handL,[4*load,-2*load,-5*load]);});
 clip('hunter_retreat','dodge',12,24,false,ready);
 return m;
}
