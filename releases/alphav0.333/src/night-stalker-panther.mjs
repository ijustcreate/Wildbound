import {defaultDreadmaneLionMotion,drawDreadmaneLion} from './dreadmane-lion-motion.mjs';
import {nightStalkerGaitChoice,nightStalkerGaitFrame} from './night-stalker-gait.mjs';
// Distinct sleek short-haired panther skin; use the refined articulated
// Dreadmane poses by value, never inherit mane/facial palette changes.
export const nightStalkerPantherMotion=defaultDreadmaneLionMotion();
nightStalkerPantherMotion.type='night_stalker';
nightStalkerPantherMotion.name='Night Stalker / panther';
Object.assign(nightStalkerPantherMotion.shape,{bodyWidth:9.6,headSize:8,legWidth:3.8,tailWidth:2.8,maneSize:0});
Object.assign(nightStalkerPantherMotion.palette,{body:'#333947',shade:'#1b202c',head:'#505868',legs:'#282e3b',tail:'#343c4b',cream:'#68727e',eyes:'#b8f3a4',outline:'#131821',mane:'#303744',maneLight:'#454e5d',maneShade:'#191e29',maneHighlight:'#586373'});
const clamp=t=>Math.max(0,Math.min(1,t));
const aliases={stalk:'walk',retreat:'run',crouch:'cower',attack:'claw_left',bite:'claw_left',grab:'claw_left',
 jump_takeoff:'jump',jump_air:'jump',jump_fall:'jump',leap:'jump',landing:'jump_land'};
const gait=(a,action)=>({...a,animationAction:action,playerFrame:nightStalkerGaitFrame(a,action,nightStalkerPantherMotion.clips[action].length),poseTime:undefined});
export function nightStalkerPantherActor(actor){
 // The retired panther's native energy/tree AI still owns every action and contact.
 const legacy=actor.kind==='panther'&&actor.sprite==='night_stalker';
 if(legacy&&actor.hp>0&&actor.animationAction){const action={swipe_left:'claw_left',swipe_right:'claw_right',bite:'claw_left',swoop:'pounce',prowl:'walk',climb:'jump',branch_lie:'cower',sit:'cower',lie:'cower',recover:'cower',crouch:'cower'}[actor.animationAction];if(action)actor={...actor,animationAction:action};}
 const n=actor.night||{},phase=n.phase,explicit=aliases[actor.animationAction]||actor.animationAction;
 if(actor.hp<=0)return actor;
 if(actor.hit>0||actor.flash>0)return {...actor,animationAction:'hurt',playerFrame:undefined,poseTime:clamp(1-(actor.hit||actor.flash)/.25)};
 if(explicit==='pounce'){
  const q=actor.controlledAttack;
  return q?.phase==='pounce'?{...actor,playerFrame:undefined,poseTime:clamp(1-q.timer/(q.duration||.38))}:actor;
 }
 const strike=actor.controlledAttack;
 if(strike&&['attack','claw_left','claw_right','claw','rip'].includes(strike.nativeAction)){
  const action=aliases[strike.nativeAction]||strike.nativeAction;
  const progress=strike.phase==='windup'?.43*clamp(1-strike.timer/Math.max(.001,strike.windup)):
   strike.phase==='recover'?.43+.57*clamp(1-strike.timer/(strike.recovery||.24)):.43;
  return {...actor,animationAction:action,playerFrame:undefined,poseTime:progress};
 }
 if(actor.jumpHeight>0)return {...actor,animationAction:'jump',playerFrame:undefined,poseTime:undefined};
 if(phase==='windup'&&actor.controlledBy==null)return {...actor,animationAction:'cower',playerFrame:undefined,poseTime:clamp(1-(n.timer??.7)/.7)*.18};
 if(phase==='pounce'&&actor.controlledBy==null)return {...actor,animationAction:'pounce',playerFrame:undefined,poseTime:clamp(1-(n.timer??.38)/.38)};
 if(actor.attack>0&&!['pounce','claw_left','claw_right','rip','claw'].includes(explicit))return {...actor,animationAction:'claw_left',playerFrame:undefined,poseTime:clamp(1-actor.attack/(actor.attackDuration||.34))};
 if(actor.landTime>0&&!actor.attack&&(!explicit||['walk','run','idle'].includes(explicit)))return {...actor,animationAction:null,playerFrame:undefined,poseTime:undefined};
 if(explicit==='walk'||explicit==='run')return gait(actor,explicit);
 if(explicit&&nightStalkerPantherMotion.clips[explicit])return explicit===actor.animationAction?actor:{...actor,animationAction:explicit};
 return actor.moving?gait(actor,nightStalkerGaitChoice(actor)):{...actor,animationAction:'idle',playerFrame:undefined,poseTime:undefined};
}
// At .8 scale independently drawing the small joint rectangles produced
// semitransparent internal seams. Composite one opaque, native pixel raster
// at nearest-neighbor scale, then apply any intentional stealth/scene alpha
// once to the complete animal. One reusable small surface; no readback.
let sprite;
function surface(){
 if(sprite)return sprite;
 const canvas=typeof OffscreenCanvas==='function'?new OffscreenCanvas(192,192):typeof document!=='undefined'?document.createElement('canvas'):null;
 if(!canvas)return null;canvas.width=canvas.height=192;return sprite=canvas;
}
export function drawNightStalkerPanther(c,actor,time){
 const visual=nightStalkerPantherActor(actor),rust=surface();
 if(!rust){c.save();c.scale(.8,.8);const p=drawDreadmaneLion(c,visual,time,nightStalkerPantherMotion);c.restore();return p;}
 const pen=rust.getContext('2d');pen.setTransform(1,0,0,1,0,0);pen.globalAlpha=1;pen.globalCompositeOperation='source-over';pen.imageSmoothingEnabled=false;pen.clearRect(0,0,192,192);
 pen.translate(96,120);const result=drawDreadmaneLion(pen,visual,time,nightStalkerPantherMotion);
 c.save();c.imageSmoothingEnabled=false;
 c.drawImage(rust,-77,-96,154,154);c.restore();return result;
}
