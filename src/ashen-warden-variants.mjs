// Each form uses the same Ashen encounter and materials. Alternative forms
// read actual existing native skeletons and clips, then fit armor to those
// joints. No duplicated animation tables, gameplay actors or donor mesh.
import {ashenWardenKeyPose} from './ashen-warden-keyposes.mjs';
import {playerMotion,defaultNativePlayerMotion,playerModelFor,playerPose,poseAt} from './player-motion.mjs';
import {oathlessCaptainMotion} from './oathless-captain-motion.mjs';
import {combatWeaponVector,SWING_ACTIONS} from './combat-animation.mjs';
import {swordBladeTime} from './sword-feel.mjs';
export const ASHEN_FORMS=Object.freeze(['original','human','captain']);
export const ASHEN_FORM_LABELS=Object.freeze({original:'Original Warden',human:'Human-rig Warden',captain:'Captain-rig Warden'});
export const ashenForm=a=>ASHEN_FORMS.includes(a?.ashenForm)?a.ashenForm:'original';
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n)),mix=(a,b,t)=>a+(b-a)*t;
const sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,n)=>a.map(v=>v*n),unit=a=>mul(a,1/(Math.hypot(...a)||1));
const humanLook=Object.freeze({heightLevel:'3',build:'broad',skin:'#302c36',hair:'crop'});
let fallbackHuman;const measures=new WeakMap();
const actorFor=b=>({...b,hp:Math.max(1,b.hp),kind:'player',stockExplorerPreview:true,nativeSkeletalHead:true,appearance:humanLook,equipment:{hand1:'moon_blade'},flash:0,attack:0,hit:0,walking:b.moving,field:{cosmetics:{dye:'#51445d'}}});
function humanModel(a){return playerMotion.nativeHumanoidRevision===1?playerModelFor(a,playerMotion):(fallbackHuman??=defaultNativePlayerMotion());}
const progress=s=>clamp(1-(s.timer||0)/Math.max(.001,s.phaseDuration||1));
function actionFor(s,form){
 const n=s.move?.name||s.lastMove||'',mode=s.mode,captain=form==='captain',q=progress(s),swing=s.move?.swing??s.lastSwing??0;
 const attack=n==='combo'?(captain?(swing%2?'heavy_slash':'slash'):(swing%2?'swipe_two':'swipe_one')):n==='lunge'?(captain?'thrust':'slash'):n==='sweep'?(captain?'heavy_slash':'swipe_big'):n==='retreat'?(captain?'dodge':'dash'):captain?'battle_cry':'cast';
 if(mode==='windup'||mode==='strike'||mode==='recovery'){
  if(n==='slam'){
   if(mode==='windup')return {action:captain?'jump_start':'jump_takeoff',u:q};
   if(mode==='strike')return {action:captain?'jump':q<.5?'jump_air':'jump_fall',u:captain?q:q<.5?q*2:(q-.5)*2};
   return {action:'land',u:q};
  }
  // Map the actual encounter's committed hit moment to the native clip's
  // attack apex, rather than let the animation contact drift from damage.
  if(mode==='windup')return {action:attack,u:q*.35};
  if(mode==='recovery')return {action:attack,u:.85+q*.15};
  const hit=clamp((s.move?.hitAt??.18)/Math.max(.001,s.phaseDuration||1),.03,.98);
  return {action:attack,u:q<=hit?mix(.35,.52,q/hit):mix(.52,.85,(q-hit)/(1-hit))};
 }
 if(s.performance?.pose&&['ready','transition','salute'].includes(mode)){
  const pose=s.performance.pose,u=clamp(s.performance.beatProgress??s.performance.progress??q);
  return {action:captain?pose==='kneel'?'kneel_down':pose==='guard'?'guard':pose==='flourish'?'heavy_slash':'salute':pose==='kneel'?'interact':pose==='guard'?'block':pose==='flourish'?'swipe_big':'found_unique',u};
 }
 if(mode==='salute'&&!s.boss.moving)return {action:captain?'salute':'interact',u:q};
 if(s.boss.moving)return {action:s.boss.animationAction==='run'?'run':'walk',walk:true};
 return {action:'idle',loop:true};
}
function measure(model,action){
 let table=measures.get(model);if(!table){const rest=poseAt(model,'idle',0),floor=Math.min((rest.toeL||rest.footL)[2],(rest.toeR||rest.footR)[2]),scale=58/Math.max(1,rest.head[2]-floor);table={floor,scale,strides:new Map()};measures.set(model,table);}
 if(['walk','run'].includes(action)&&!table.strides.has(action)){
  const clip=model.clips[action]||model.clips.idle,N=20,samples=Array.from({length:N},(_,i)=>poseAt(model,action,i*clip.length/N));
  const speeds=[];for(let i=0;i<N;i++)for(const side of ['L','R']){const a=samples[i]['toe'+side]||samples[i]['foot'+side],b=samples[(i+1)%N]['toe'+side]||samples[(i+1)%N]['foot'+side];const dy=a[1]-b[1];
   if(a[2]<table.floor+2&&b[2]<table.floor+2&&dy>.08)speeds.push(dy*N);}
  speeds.sort((a,b)=>a-b);
  table.strides.set(action,clamp(speeds.length?speeds[Math.floor(speeds.length/2)]:action==='run'?33:24,12,60));
 }
 return table;
}
export function ashenRigSample(s,time=0){
 const form=ashenForm(s.boss);if(form==='original')return {form,key:'original'};
 const a=actorFor(s.boss),model=form==='captain'?oathlessCaptainMotion:humanModel(a),pick=actionFor(s,form),action=model.clips[pick.action]?pick.action:'idle',clip=model.clips[action]||model.clips.idle,m=measure(model,action),scale=m.scale*(s.config.size||105)/85;
 let phase=pick.walk?(s.boss.step||0)/(.13*m.strides.get(action)*scale):pick.loop?time*clip.fps/clip.length:pick.u??0;
 phase=pick.walk||pick.loop?((phase%1)+1)%1:clamp(phase);
 const bins=pick.walk?24:pick.loop?12:24,index=pick.walk||pick.loop?Math.floor(phase*bins):Math.round(phase*(bins-1));
 const u=pick.walk||pick.loop?index/bins:index/(bins-1),frame=u*(clip.length-(clip.loop?0:1));
 return {form,key:[form,action,index].join('/'),model,a,action,frame,u,m};
}
export function ashenVariantKeyPose(s,time=0,sample=ashenRigSample(s,time)){
 if(sample.form==='original')return ashenWardenKeyPose(s,time);
 const {form,model,a,action,frame,u,m}=sample;
 let donor=form==='captain'?poseAt(model,action,frame):playerPose({...a,animationAction:action,playerFrame:frame},time,model);
 const jumping=['jump','jump_start','jump_takeoff','jump_air','jump_fall','land'].includes(action);
 // The real encounter owns vertical world displacement. Remove only the
 // donor's global jump offset to avoid doubling the airborne root.
 const footMin=Math.min((donor.toeL||donor.footL)[2],(donor.toeR||donor.footR)[2]),floor=jumping?footMin:m.floor;
 const q=Object.fromEntries(Object.entries(donor).map(([k,v])=>[k,[v[0]*m.scale,v[1]*m.scale,(v[2]-floor)*m.scale]]));
 for(const side of ['L','R'])if(!q['toe'+side])q['toe'+side]=[q['foot'+side][0],q['foot'+side][1]+4.5,q['foot'+side][2]-1.5];
 // Human Warden only: fit a heavy armored frame to the same live native
 // skeleton. Widen along its instantaneous shoulder axis, not screen x;
 // preserve all clip phases, z/contact anchors and forward stride.
 if(form==='human'){
  const v=sub(q.shoulderR,q.shoulderL),n=Math.hypot(v[0],v[1])||1,axis=[v[0]/n,v[1]/n];
  for(const [side,sign] of [['L',-1],['R',1]]){
   for(const [joint,amount] of [['shoulder',4.5],['elbow',3.1],['hand',1.8],['hip',1.7],['knee',2.0],['foot',2.1],['toe',2.1]]){
    const a=q[joint+side];if(a){a[0]+=axis[0]*sign*amount;a[1]+=axis[1]*sign*amount;}
   }
  }
 }

 const shoulder=sub(q.shoulderR,q.shoulderL),yaw=Math.atan2(shoulder[1],shoulder[0]),roll=Math.atan2(shoulder[2],Math.hypot(shoulder[0],shoulder[1])),arms=side=>[...sub(q['elbow'+side],q.chest),...sub(q['hand'+side],q.chest)];
 const blade=form==='captain'&&q.swordTip&&q.swordGrip?unit(sub(q.swordTip,q.swordGrip)):SWING_ACTIONS.includes(action)?unit(combatWeaponVector(action,swordBladeTime(u,action),'sword','R')):[.28,.42,-.86];
 const wide=form==='human'?clamp(Math.hypot(...shoulder)/20,1.15,1.43):clamp(Math.hypot(...shoulder)/20,.61,.87),cape=[q.pelvis[0],q.pelvis[1]-17,7];
 return {hip:q.pelvis,chest:q.chest,head:q.head,yaw,roll,headRoll:0,lf:q.footL,rf:q.footR,lk:q.kneeL,rk:q.kneeR,left:arms('L'),right:arms('R'),blade,cape,flare:s.boss.moving?3:0,spell:['cast','battle_cry'].includes(action)?Math.sin(Math.PI*u):0,absolute:q,armor:{width:wide,pauldron:form==='human'?10.6:form==='captain'?5.5:6.3,form}};
}
