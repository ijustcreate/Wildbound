// Shared skating physics and transient floor marks, neither persisted nor global-world scanned.
import {isHockeySkates} from './hockey-items.mjs';
import {facingIndex,projectPoint} from './actor-projection.mjs';
import {PLAYER_RENDER_SIZE} from './render-settings.mjs';
export const FIGURE_SKATES='white_figure_skates';
export const isIceSkates=id=>id===FIGURE_SKATES||isHockeySkates(id);
const MAX_TRACKS=120,TRACK_LIFE=6,TRACK_SPACING=7;
const trails=new WeakMap();
export function resetIceStride(p){p.iceGlide=false;p.iceSkating=false;p.iceSurface=false;p.slideX=p.slideY=0;p.iceDashPose=false;p.iceDashHoldTime=0;p.iceDashBlend=0;}
const baseFoot=p=>!p.trainRide&&!p.pirateRide&&!p.vehicleId&&!p.broomMount&&!p.wingHover&&!p.swimming&&!p.controlledFollowerId&&!(p.jumpHeight>0)&&!(p.groundHeight>0);
const iceFoot=p=>baseFoot(p)&&!p.underWildIce&&!p.stableHorseId&&!p.mapleHorseId&&!p.mapleWagonId&&!(p.trainGround>0)&&!p.room;
const onFoot=p=>baseFoot(p)&&!p.dashTime;
const grounded=p=>!p.room&&onFoot(p);
const poseEligible=p=>p.hp>0&&iceFoot(p)&&!p.ui&&!p.attack&&!p.charge&&!p.blocking&&!p.bowAiming&&!p.holdingPosition&&!p.stun&&!p.frozen&&!p.sleeping&&!p.hit&&!p.animationAction&&!p.swordDash;
export const holdingIceDashPose=p=>!!p.iceDashPose&&!!p.dashHeld&&poseEligible(p);
// Right blade supports the held extension; shared world-space anchor and
// projection keep its trace aligned with the rig in all eight directions.
export const ICE_DASH_SUPPORT=Object.freeze({x:3.0,y:1.8});
export function iceDashSupportLocal(model){const scale=(model.gameplayScale||1)*PLAYER_RENDER_SIZE/48;return [ICE_DASH_SUPPORT.x/scale,ICE_DASH_SUPPORT.y/scale,model.joints.footR?.position?.[2]||1];}
export function iceDashBladeOffset(p){const d=Number.isFinite(p.locomotionVisualDirection)?p.locomotionVisualDirection:facingIndex(p.faceX,p.faceY);const q=projectPoint([ICE_DASH_SUPPORT.x,ICE_DASH_SUPPORT.y,0],d);return {x:q.x,y:q.y+(isHockeySkates(p.equipment?.feet)?2.1:1.7)};}
export const ICE_SPIN_HOLD_SECONDS=2;
export const iceSpinReady=p=>holdingIceDashPose(p)&&isIceSkates(p.equipment?.feet)&&(p.iceDashHoldTime||0)>ICE_SPIN_HOLD_SECONDS;
// Same support point used by the held pose and its single blade trail. No
// extra charge state is saved, and cancellation is immediate.
export function iceSpinReadyCue(p){if(!p.iceSurface||!iceSpinReady(p))return null;const blade=iceDashBladeOffset(p),cycle=((p.iceDashHoldTime-ICE_SPIN_HOLD_SECONDS)%1.05);return cycle<.56?{x:blade.x,y:blade.y,age:cycle,fade:Math.min(1,(.56-cycle)/.18)}:null;}
export function beginIceSpinJump(p){if(iceSpinReady(p)){p.iceSpinJump=true;p.iceDashPose=false;p.iceDashHoldTime=0;p.iceDashBlend=0;return true;}p.iceSpinJump=false;return false;}
export function finishIceSpinJump(p,onIce){if(p.iceSpinJump&&onIce&&p.hp>0&&isIceSkates(p.equipment?.feet))p.iceSpinSparkle=2;p.iceSpinJump=false;}
export function iceSpinProgress(p){if(!p.iceSpinJump||!(p.jumpHeight>0))return 0;return p.jumpVelocity>0?.5*(1-Math.min(1,p.jumpVelocity/Math.max(1,p.jumpLaunchVelocity||1))):.5+.5*(1-Math.min(1,p.jumpHeight/Math.max(1,p.jumpPeakHeight||1)));}
export function iceSurfaceMotion(p,onIce,snow,mx,my,speed,dt){
 if(!onIce&&p.iceSpinSparkle===2)p.iceSpinSparkle=0;
 const hold=!!onIce&&poseEligible(p)&&!!p.dashHeld&&(p.dashTime>0||p.iceDashPose);
 const movingHold=hold&&(p.dashTime>0||Math.hypot(mx,my)*speed>2||Math.hypot(p.slideX||0,p.slideY||0)>2);
 const holdTime=movingHold?(p.iceDashHoldTime||0)+dt:0;
 const blend=hold?1:onIce&&poseEligible(p)?Math.max(0,(p.iceDashBlend||0)-dt/.12):0;
 if(!onIce||!grounded(p)){resetIceStride(p);const scale=!onIce&&onFoot(p)&&isIceSkates(p.equipment?.feet) ? .6 : 1;
  // Active dodge stays on its existing movement path. Surface flag is
  // needed for blade marks only; no extra dash impulse is introduced.
  if(hold){p.iceDashPose=true;p.iceDashHoldTime=holdTime;p.iceDashBlend=1;p.iceSurface=true;}
  return {dx:mx*speed*dt*scale,dy:my*speed*dt*scale};}
 p.iceDashPose=hold;p.iceDashHoldTime=holdTime;p.iceDashBlend=blend;
 const moving=Math.hypot(mx,my)>.05&&speed>0,skates=isIceSkates(p.equipment?.feet);
 // Faster blade strokes, smoother velocity steering, and long coasting.
 // Normal boots retain the established icy friction.
 const targetSpeed=skates?speed*1.50:speed;
 const grip=1-Math.exp(-dt*(skates?(moving?4.7+snow*5:.75+snow*8):(moving?3.8+snow*9:1.7+snow*10)));
 p.slideX=(p.slideX||0)+((moving?mx*targetSpeed:0)-(p.slideX||0))*grip;
 p.slideY=(p.slideY||0)+((moving?my*targetSpeed:0)-(p.slideY||0))*grip;
 if(Math.hypot(p.slideX,p.slideY)<1)p.slideX=p.slideY=0;
 p.iceSurface=true;p.iceGlide=!moving&&!!(p.slideX||p.slideY);p.iceSkating=skates&&moving;
 // Keep facing oriented to the input, not oscillating with residual drift.
 return {dx:p.slideX*dt,dy:p.slideY*dt};
}
function field(g,create=false){
 const owner=g.trainTest?.design||g.terrain;
 let f=trails.get(g);
 if(f&&f.owner!==owner){trails.delete(g);f=null;}
 if(!f&&create){f={owner,players:new Map(),segments:[],head:0,lastTime:-Infinity};trails.set(g,f);}
 return f;
}
export function trackIceStride(g,p,x,y,endingOnIce){
 const single=holdingIceDashPose(p)&&isIceSkates(p.equipment?.feet);
 if(!p.iceSurface||!isIceSkates(p.equipment?.feet)||!(single?iceFoot(p):grounded(p))||!endingOnIce){
  const f=trails.get(g);f?.players.delete(p.id);
  if(!endingOnIce)resetIceStride(p);
  return;
 }
 const dx=p.x-x,dy=p.y-y,len=Math.hypot(dx,dy);
 if(len<.01||len>45)return;
 const f=field(g,true),now=g.trainTest?.time??g.time;
 let a=f.players.get(p.id);
 const offset=single?iceDashBladeOffset(p):null,nx=offset?offset.x:-dy/len*2.8,ny=offset?offset.y:dx/len*2.8;
 if(!a||a.single!==single||Math.hypot(a.lastX-x,a.lastY-y)>1||now-a.time>.25){
  a={x,y,nx,ny,single,lastX:x,lastY:y,time:now};
  f.players.set(p.id,a);
 }
 a.lastX=p.x;a.lastY=p.y;a.time=now;
 if(Math.hypot(p.x-a.x,p.y-a.y)<TRACK_SPACING)return;
 const mark={x:a.x,y:a.y,nx:a.nx,ny:a.ny,x2:p.x,y2:p.y,nx2:nx,ny2:ny,single,time:now};
 if(f.segments.length<MAX_TRACKS)f.segments.push(mark);
 else {f.segments[f.head]=mark;f.head=(f.head+1)%MAX_TRACKS;}
 a.x=p.x;a.y=p.y;a.nx=nx;a.ny=ny;f.lastTime=now;
}
export function hasIceSkateTracks(g){const f=field(g);if(!f?.segments.length)return false;const now=g.trainTest?.time??g.time;if(now-f.lastTime>=TRACK_LIFE||now<f.lastTime){trails.delete(g);return false;}return true;}
export function iceTrackCount(g){const f=field(g);const now=g.trainTest?.time??g.time;return f?.segments.filter(a=>now-a.time<TRACK_LIFE&&now>=a.time).length||0;}
export function drawIceSkateTracks(c,g,visible,iceAt){
 const f=field(g);if(!f?.segments.length)return;
 const clock=g.trainTest?.time??g.time;if(clock-f.lastTime>=TRACK_LIFE||clock<f.lastTime){trails.delete(g);return;}
 if(g.trainTest?.design.activeRoom||g.trainTest?.activeTwilightReality)return;
 const now=g.trainTest?.time??g.time;
 c.save();const alpha=c.globalAlpha;c.lineWidth=1.05;c.strokeStyle='#f4fdff';c.lineCap='round';
 for(const a of f.segments){
  const age=now-a.time;if(age<0||age>=TRACK_LIFE||!visible(a,18))continue;
  if(iceAt&&(!iceAt(a.x,a.y)||!iceAt(a.x2,a.y2)))continue;
  c.globalAlpha=alpha*.78*(1-age/TRACK_LIFE);
  c.beginPath();
  c.moveTo(a.x+a.nx,a.y+a.ny);c.lineTo(a.x2+a.nx2,a.y2+a.ny2);
  if(!a.single){c.moveTo(a.x-a.nx,a.y-a.ny);c.lineTo(a.x2-a.nx2,a.y2-a.ny2);}
  c.stroke();
 }
 // A short unsampled tail reaches the supporting runner in the current
 // frame. It is never persisted or connected when switching back to two.
 for(const p of g.players||[]){const a=f.players.get(p.id);if(!a?.single||!holdingIceDashPose(p)||!isIceSkates(p.equipment?.feet)||!p.iceSurface||!visible(a,18)||now-a.time>.25)continue;
  if(Math.hypot(a.x-p.x,a.y-p.y)<.05||Math.hypot(a.x-p.x,a.y-p.y)>TRACK_SPACING+1)continue;
  if(iceAt&&(!iceAt(a.x,a.y)||!iceAt(p.x,p.y)))continue;const next=iceDashBladeOffset(p);
  c.globalAlpha=alpha*.78;c.beginPath();c.moveTo(a.x+a.nx,a.y+a.ny);c.lineTo(p.x+next.x,p.y+next.y);c.stroke();
 }
 c.restore();
}
