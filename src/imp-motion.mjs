import {paintImp} from './ember-imp-art.mjs';
import {defaultSuccubusMotion} from './succubus-motion.mjs';
import {drawPlayer,validateMotion,upgradePlayerMotion,playerPose,projectPoint,facingIndex} from './player-motion.mjs';
import {actorRenderSize} from './render-settings.mjs';
import {drawImpWindupEmber} from './imp-fire-art.mjs';
export function defaultImpMotion(){
 const m=defaultSuccubusMotion();m.type='imp';m.name='Ember imp / small winged demon';
 Object.assign(m.palette,{head:'#ed865b',headShade:'#a3423b',body:'#ce543c',bodyShade:'#782738',arms:'#ed865b',armShade:'#a3423b',legs:'#a43736',legShade:'#63263a'});
 m.clips.lob=structuredClone(m.clips.cast);m.appendagePalette={ink:'#401c29',base:'#b63d38',dark:'#702939',light:'#ef8251',bone:'#dba475'};return m;
}
export const impMotion=defaultImpMotion();
export const validateImpMotion=m=>m?.type==='imp'&&m.humanoidTail===true&&!m.skeleton&&!m.robot&&validateMotion(m,defaultImpMotion());
export function replaceImpMotion(m){if(!validateImpMotion(m))throw Error('Invalid imp humanoid rig');Object.assign(impMotion,upgradePlayerMotion(m));}
export function impVisualActor(actor){
 if(actor.castleGargoyle){
  const a={...actor};
  if(actor.hp<=0)a.animationAction='death';
  else if(actor.gargoylePhase==='perched'){a.animationAction='idle';a.playerFrame=0;}
  else if(actor.gargoylePhase==='windup'){a.animationAction='punch';a.poseTime=.25+.35*(1-(actor.gargoyleTimer||0)/.65);}
  else if(actor.gargoylePhase==='strike'){a.animationAction='punch';a.poseTime=.6+.4*(1-(actor.gargoyleTimer||0)/.3);}
  else a.animationAction='fly';
  return a;
 }
 const a={...actor,equipment:{head:'imp_horns',shoulders:'imp_wings',...actor.equipment},appearance:{skin:'#ed865b',shirt:'#ce543c',pants:'#a43736',shoes:'#502633',hair:'none',face:'elf',build:'slim',eyeColor:'#88e3c9',...actor.appearance}};
 if(!actor.animationAction){
  if(actor.hp<=0)a.animationAction='death';
  else if(actor.frozen>0||actor.state==='snared'){a.animationAction='fly';a.playerFrame=0;}
  else if(actor.flash>0){a.animationAction='hurt';a.playerFrame=Math.max(0,1-actor.flash/.2)*(impMotion.clips.hurt.length-1);}
  else if(actor.impWindup>0){a.animationAction='lob';a.poseTime=.1+.45*(1-actor.impWindup/(actor.impWindupDuration||.9));}
  else if(actor.attack>0){a.animationAction='lob';a.poseTime=.55+.45*(1-actor.attack/.4);}
  else a.animationAction='fly';
 }
 // Airborne movement never requests a grounded walk/run cycle.
 if(a.hp>0&&['walk','run','idle','sprint','strafe_left','strafe_right','walk_backwards'].includes(a.animationAction)) {a.animationAction='fly';a.playerFrame=undefined;a.poseTime=undefined;}
 return a;
}
// Same native hand projection as paintImp; presentation-only offset retains
// ground-space projectile path, collision and all authored damage timing.
export function impLobOrigin(actor,time=0){
 const a=impVisualActor({...actor,animationAction:'lob',poseTime:.55}),raw=playerPose(a,time,impMotion).handR,beat=Math.sin((a.attachmentTime??time)*10),p=projectPoint([raw[0]*.92,raw[1]*.95,4+raw[2]*.8+beat*.75],facingIndex(a.faceX,a.faceY));
 const scale=actorRenderSize(actor)*.7/48;
 return {visualOriginX:p.x*scale,visualOriginY:p.y*scale-(actor.impFlightHeight??20)+32-2*scale};
}
export function drawImp(c,actor,time,model=impMotion,pose=null){
 if(actor.castleGargoyle)return paintImp(c,impVisualActor(actor),time,model,pose);
 const a=impVisualActor(actor),p=actor.rigOverride||Object.keys(model.boneSprites||{}).length?drawPlayer(c,a,time,model,pose):paintImp(c,a,time,model,pose);
 if(actor.impWindup>0&&actor.hp>0&&!(actor.frozen>0))drawImpWindupEmber(c,p.handR.x,p.handR.y-2,1-actor.impWindup/(actor.impWindupDuration||.9),actor.id||0);
 return p;
}
