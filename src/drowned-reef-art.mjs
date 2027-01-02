// The Drowned Reefspawn shares the actual native Murloc skeleton, directional
// projection and donor clips. The corpse palette/kelp/barnacles remain Reefspawn.
import {shoreGoblinMotion,drawShoreGoblin} from './shore-goblin-motion.mjs';
import {facingIndex} from './player-motion.mjs';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const DROWNED_REEF_ART=Object.freeze({kind:'drowned_reef',name:'Drowned Reefspawn',width:96,height:96,anchor:[48,66],size:47,cacheLimit:48});
const DROWNED_PALETTE=Object.freeze({body:'#648e83',shade:'#3d615c',light:'#a2b4a1',outline:'#29343c',fin:'#897077',finLight:'#b58d84',eye:'#e9e6ba',cream:'#ded3a7',mouth:'#303746',wood:'#66584c',leaf:'#4c665b',bone:'#ded3a7'});
const cache=new Map();
let base=null,model=null;
function drownedModel(){
 // Studio changes replace this mutable native model's members; refresh only
 // on actual rig version/object change, never every sprite.
 if(base!==shoreGoblinMotion.clips){base=shoreGoblinMotion.clips;model={...shoreGoblinMotion,bodyKind:'drowned_reef',palette:{...shoreGoblinMotion.palette,...DROWNED_PALETTE},frogBody:false};cache.clear();}
 return model;
}
export const drownedReefFacing=a=>facingIndex(a?.faceX??0,a?.faceY??1);
export function drownedReefPose(a={},time=0){
 const m=drownedModel(),phase=a.animationAction||a.drownedReefPhase||a.state||'',frames=m.clips;
 let action='idle',progress=null,frame=0;
 if(a.dead||a.hp<=0||phase==='death'){action='death';frame=clamp((a.deathTimer||0)*frames.death.fps,0,frames.death.length-1);}
 else if(a.hit>.025||a.flash>.025||phase==='hit'||phase==='hurt'){action='hurt';progress=clamp(1-Math.max(a.hit||0,a.flash||0)/.3,0,1);}
 else if(a.controlledAttack?.nativeUnit==='drowned_reef'){action='unarmed';progress=a.poseTime||0;}
 else if(a.reefWindup>0){action='unarmed';progress=clamp(1-a.reefWindup/.48,0,1)*.6;}
 else if(a.attack>0||phase==='attack'&&a.state==='attack'){action='unarmed';progress=.6+.4*clamp(1-(a.attack||0)/.28,0,1);}
 else if(a.swimming){action=a.moving?'swim':'swim_idle';}
 else if(a.jumpHeight>0){action='jump';progress=clamp((a.jumpAge||0)/.8,0,1);}
 else if(a.landTime>0){action='jump_land';progress=clamp(1-a.landTime/.22,0,1);}
 else if(frames[phase]&&!['idle','walk','run'].includes(phase)){action=phase;progress=Number.isFinite(a.poseTime)?a.poseTime:null;}
 else if(a.moving||phase==='walk'||phase==='run'){action='run';frame=Number.isFinite(a.step)?a.step*frames.run.length/3.6:time*frames.run.fps;}
 const clip=frames[action]||frames.idle;
 if(Number.isFinite(a.playerFrame))frame=a.playerFrame;
 else if(progress!==null)frame=progress*(clip.length-1);
 else if(action==='idle'||action==='swim_idle'||action==='swim')frame=time*clip.fps;
 frame=Math.floor(clip.loop?((frame%clip.length+clip.length)%clip.length):clamp(frame,0,clip.length-1));
 return {action,frame,direction:drownedReefFacing(a),flash:a.flash>0};
}
function paint(c,p){
 const angle=p.direction*Math.PI/4;
 drawShoreGoblin(c,{kind:'drowned_reef',hp:p.action==='death'?0:1,faceX:-Math.sin(angle),faceY:Math.cos(angle),playerFrame:p.frame,animationAction:p.action,shoreRole:'unarmed',drownedReef:true},0,drownedModel());
}
function makeRaster(p){
 const key=[p.direction,p.action,p.frame,+p.flash].join(':');let cv=cache.get(key);
 if(cv){cache.delete(key);cache.set(key,cv);return cv;}
 const w=DROWNED_REEF_ART.width,h=DROWNED_REEF_ART.height;
 if(typeof OffscreenCanvas==='function')cv=new OffscreenCanvas(w,h);else if(globalThis.document?.createElement){cv=document.createElement('canvas');cv.width=w;cv.height=h;}
 if(!cv)return null;const c=cv.getContext('2d');if(!c)return null;c.imageSmoothingEnabled=false;c.translate(...DROWNED_REEF_ART.anchor);paint(c,p);
 if(cache.size>=DROWNED_REEF_ART.cacheLimit)cache.delete(cache.keys().next().value);cache.set(key,cv);return cv;
}
export const drownedReefRasterCount=()=>cache.size;
export function drawDrownedReef(c,actor,time=0,size=47){
 if(!c||!actor||!Number.isFinite(actor.x+actor.y)||!(size>0))return false;
 const p=drownedReefPose(actor,time),raster=makeRaster(p),{anchor,width,height}=DROWNED_REEF_ART,scale=size/47*.72;
 c.save();c.imageSmoothingEnabled=false;
 if(raster)c.drawImage(raster,Math.round(actor.x-anchor[0]*scale),Math.round(actor.y-anchor[1]*scale),width*scale,height*scale);
 else{c.translate(actor.x,actor.y);c.scale(scale,scale);paint(c,p);}
 c.restore();return true;
}
