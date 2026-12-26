import {defaultWizardMouseMotion,drawWizardMouse} from './wizard-mouse-motion.mjs';
import {squirrelClimbAngle} from './squirrel-canopy.mjs';

const tailBones=['tailBase','tailA','tailMid','tailB','tailTip'];
// The original five donor hinges remain. Their posed displacement is bent
// upright into a squirrel plume and compressed in length; all non-tail,
// non-muzzle tracks retain the exact source mouse positions and timings.
const curl=[[0,0,0],[0,-3.6,3.0],[0,-6.5,8.7],[0,-5.0,15.6],[0,0.4,16.6]];
const snoutFactor={muzzle:.59,nose:.53,jaw:.62};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const add=(a,b)=>a.map((v,i)=>v+b[i]);
export const SQUIRREL_MOUSE_REVISION=1;
export const SQUIRREL_MOUSE_ALIASES=Object.freeze({freeze:'idle',scamper:'scurry',leap:'scurry'});

function remodel(points,rest){
 const updated={...points},root=points.tailBase;
 const now=sub(points.tailA,root),neutral=sub(rest.tailA,rest.tailBase);
 const pitch=clamp((Math.atan2(now[2],-now[1])-Math.atan2(neutral[2],-neutral[1]))*.44,-.38,.38);
 const co=Math.cos(pitch),si=Math.sin(pitch);
 for(let i=1;i<tailBones.length;i++){
  const name=tailBones[i],old=sub(points[name],root),baseline=sub(rest[name],rest.tailBase),delta=sub(old,baseline);
  const [x,y,z]=curl[i];
  updated[name]=add(root,[x+clamp(delta[0]*.31,-4,4),y*co+z*si+clamp(delta[1]*.18,-2,2),-y*si+z*co+clamp(delta[2]*.21,-2.6,2.6)]);
 }
 for(const [name,factor] of Object.entries(snoutFactor))updated[name]=points.head.map((v,i)=>v+(points[name][i]-v)*factor);
 return updated;
}
export function defaultSquirrelMouseMotion(){
 const model=defaultWizardMouseMotion(),rest=Object.fromEntries(Object.entries(model.joints).map(([name,v])=>[name,v.position]));
 const redesigned=remodel(rest,rest);
 for(const [name,v] of Object.entries(model.joints))v.position=redesigned[name];
 for(const clip of Object.values(model.clips)){
  for(const key of clip.keys){
   // The donor stores absolute-coordinate deltas. Rebase changed joints on
   // the custom squirrel rest positions, not on the former rat rest pose.
   const points=Object.fromEntries(Object.keys(rest).map(name=>[name,add(rest[name],key.joints[name]??[0,0,0])]));
   const fit=remodel(points,rest);
   for(const name of [...tailBones.slice(1),...Object.keys(snoutFactor)])key.joints[name]=sub(fit[name],redesigned[name]);
  }
 }
 for(const [alias,source] of Object.entries(SQUIRREL_MOUSE_ALIASES)){
  model.clips[alias]=structuredClone(model.clips[source]);
  // Existing Wildbound leap is a one-shot world jump. The mouse has no jump
  // clip; retain its genuine scurry pose samples while gameplay owns height.
  if(alias==='leap')model.clips[alias].loop=false;
 }
 model.type='squirrel';model.name='Squirrel';model.artGeneration=1;model.squirrelMouseRevision=SQUIRREL_MOUSE_REVISION;
 model.palette={...model.palette,outline:'#4b2e23',shade:'#81472c',body:'#b36a36',light:'#d99650',belly:'#e9ceb0',bellyShade:'#b99276',ear:'#b87851',skin:'#925231',skinLight:'#cf9a62',eye:'#241d19',tailShade:'#733e2c',tail:'#aa6032',tailLight:'#d18c49',tailHoney:'#e6ac69'};
 model.shape={...model.shape,bodyWidth:4.8,headWidth:3.8,earWidth:1.65,tailWidth:10.2};
 model.provenance={...model.provenance,derivedSquirrel:true,aliases:{...SQUIRREL_MOUSE_ALIASES},leapNotes:'Exact mouse scurry frame sequence, once; gameplay jumpHeight owns vertical movement.',modifiedTracks:['tailA','tailMid','tailB','tailTip','muzzle','nose','jaw']};
 return model;
}

export function drawSquirrelMouse(c,actor,time,model,supplied=null){
 // Keep all existing creature-pack actor states and alias names. Do not
 // reclassify the squirrel or let a copied mouse's cosmetic hat follow it.
 const explicit=actor.animationAction||actor.state;
 const action=actor.hp<=0||actor.dead?'death':actor.hit>0||actor.flash>0?'hurt':model.clips[explicit]?explicit:actor.jumpHeight>0?'leap':actor.moving?(actor.walking?'walk':'scamper'):'idle';
 const climb=squirrelClimbAngle(actor),visual={...actor,animationAction:action,wizardMouseHat:false,equipment:undefined};
 if(!climb||supplied||!c.rotate)return drawWizardMouse(c,visual,time,model,supplied);
 c.save();c.rotate(climb);
 try{return drawWizardMouse(c,{...visual,faceY:0},time,model,supplied);}
 finally{c.restore();}
}
