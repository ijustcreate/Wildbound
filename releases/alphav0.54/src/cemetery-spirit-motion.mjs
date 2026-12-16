import {DEFAULT_APPEARANCE} from './appearance.mjs';
import {playerMotion,playerPose,facingIndex,playerProjector,screenDelta} from './player-motion.mjs';

export const spirits=[
 {name:'Nell',outfit:'Moonlace',hair:'topknot',colors:['#37426c','#86bdec','#dbf8ff'],period:3.8},
 {name:'Iris',outfit:'Briar apron',hair:'curls',colors:['#702f5f','#f197bf','#fff1e1'],period:4.65},
 {name:'Bram',outfit:'Vesper tails',hair:'crop',colors:['#613956','#e5ac60','#fff5bc'],period:2.4},
 {name:'Maris',outfit:'Saltwind blues',hair:'ponytail',colors:['#204859','#68d6b7','#d8fff7'],period:5.3},
 {name:'Kit',outfit:'Nightjar motley',hair:'locs',colors:['#453470','#b99cf9','#fae8ff'],period:2.75}
];

// Sampling the same orbit at earlier times keeps the trail attached even
// when a camera returns to a haunt or two players view it simultaneously.
export function spiritOffset(id,t,duet){
 const side=duet?(id===0?-1:1):[1,-1,-1,1,-1][id];
 const phase=t*.72+id*2;
 return {
  x:side*(duet?17+5*Math.cos(t*1.6):61+8*Math.sin(phase)),
  y:duet?70+side*9*Math.sin(t*1.6):25+Math.sin(phase*2)*6,
  lift:6+2.4*Math.sin(t*1.83+id*3),
  face:-side
 };
}

export function spiritPose(a,t){
 const spec=spirits[a.id], [shade,mid,light]=spec.colors;
 const phase=t*Math.PI*2/spec.period,wave=Math.sin(phase),beat=Math.cos(phase);
 const actor={id:9100+a.id,kind:'player',sprite:'player',hp:1,maxHp:1,
  faceX:a.face,faceY:a.duet?0:1,animationAction:'idle',
  appearance:{...DEFAULT_APPEARANCE,skin:light,hair:spec.hair,hairColor:mid,
   shirt:mid,pants:shade,shoes:shade,facialHair:a.id===2?'fullbeard':'none',facialHairColor:light,
   build:a.id===2?'broad':a.id===0?'slim':'standard'}};
 const d=facingIndex(actor.faceX,actor.faceY),project=playerProjector(playerMotion);
 const pose={...playerPose(actor,t,playerMotion)};
 function shift(key,x,y){
  if(!pose[key])return;
  const delta=screenDelta(x*a.face,y,d);
  pose[key]=pose[key].map((v,i)=>v+delta[i]);
 }
 function reach(side,x,y){
  const key='hand'+side,h=project(pose[key],d);
  const dx=x-h.x*a.face,dy=y-h.y;
  shift(key,dx,dy);shift('elbow'+side,dx*.55,dy*.48);
 }
 let tilt=0,nod=0;
 switch(a.id){
  case 0: // Fan a cheek, then curtsy.
   nod=3*Math.max(0,-wave)**2;tilt=1.5*beat;
   reach('R',9+beat*2,-22-wave*4);reach('L',-8,-13+nod);break;
  case 1: { // Raise the rose to her nose with both hands.
   const lift=(1-beat)*.5;
   reach('R',10-5*lift,-14-9*lift);reach('L',3,-15-5*lift);
   tilt=2*lift;nod=1.5*lift;break;
  }
  case 2: // A heavy handbell swings in an arc.
   reach('R',9+4*beat,-20-6*wave);reach('L',-5,-20+wave);
   tilt=-2*beat;nod=1-wave;break;
  case 3: { // Scan the horizon through a folding brass glass.
   const raise=Math.min(1,1.55*(1-beat));
   const sweep=1.4*wave*raise;
   reach('R',8+sweep,-15-14*raise);reach('L',raise*11-1+sweep,-14-12*raise);
   tilt=1.4*wave;nod=1-raise;break;
  }
  case 4: // Fret the neck and strum in triplets.
   reach('R',10+wave,-22-wave);reach('L',-2+Math.sin(phase*3)*2,-16+3*Math.cos(phase*3));
   tilt=wave;nod=Math.sin(phase*3);break;
 }
 if(a.duet){
  const turn=Math.sin(t*1.6);
  reach('R',11+turn*2,-20+Math.cos(t*1.6)*3);
  reach('L',-9,-18+turn*5);tilt=turn*2;
 }
 for(const key of Object.keys(pose))if(/^(head|ear|eye|nose|mouth|neck|chest|shoulder)/.test(key))shift(key,tilt,nod);
 for(const side of ['R','L']){
  const sway=Math.sin(phase+(side==='L'?Math.PI:0));
  shift('foot'+side,sway*3,2+Math.abs(sway));shift('knee'+side,sway,1);
 }
 return {actor,pose,wave,beat};
}
