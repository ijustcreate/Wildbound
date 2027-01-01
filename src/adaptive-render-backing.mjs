import {graphicsCameraZoomMode} from './graphics-camera-zoom.mjs';
// Experimental, device-local opt-in. Native logical viewport, input and HUD
// never change. Only the solo outdoor WORLD layer may use one integer sample
// per logical pixel; it is copied nearest-neighbor to the full-size display.
export const ADAPTIVE_BACKING_KEY='wildbound-adaptive-world-backing';
let enabled=false;
try{enabled=globalThis.localStorage?.getItem(ADAPTIVE_BACKING_KEY)==='on';}catch{}
export const adaptiveBackingEnabled=()=>enabled;
export function setAdaptiveBacking(value){enabled=!!value;try{globalThis.localStorage?.setItem(ADAPTIVE_BACKING_KEY,enabled?'on':'off');}catch{}return enabled;}
export function bindAdaptiveBacking(control){
 if(!control)return;
 control.checked=enabled;
 control.addEventListener('change',()=>setAdaptiveBacking(control.checked));
 globalThis.addEventListener?.('storage',e=>{if(e.key===ADAPTIVE_BACKING_KEY||e.key===null){try{enabled=globalThis.localStorage?.getItem(ADAPTIVE_BACKING_KEY)==='on';}catch{enabled=false;}control.checked=enabled;}});
}
const SLOW_MS=22.5,FAST_MS=18.7,SLOW_EVIDENCE=1400,FAST_EVIDENCE=6000,MIN_NATIVE_DWELL=2000,MIN_LOW_DWELL=8000;
export class AdaptiveBackingPolicy{
 constructor(){this.reset();}
 reset(){this.scale=2;this.eligible=false;this.slow=0;this.fast=0;this.switchedAt=-Infinity;this.lastPromotion=-Infinity;this.retryDelay=MIN_LOW_DWELL;this.recoverAt=0;}
 observe(seconds,now,eligible){
  if(!eligible){if(this.eligible||this.scale!==2)this.reset();return this.scale;}
  if(!this.eligible){this.eligible=true;this.switchedAt=now;}
  if(!Number.isFinite(seconds)||!Number.isFinite(now)||seconds<=0||seconds>.2){
   // Suspend/isolated long stalls are not evidence of persistent render load.
   this.slow=this.fast=0;return this.scale;
  }
  const interval=seconds*1000,weight=Math.min(interval,50);
  if(this.scale===2){
   this.slow=interval>SLOW_MS?Math.min(SLOW_EVIDENCE,this.slow+weight):Math.max(0,this.slow-weight*1.5);
   if(now-this.lastPromotion>30000)this.retryDelay=MIN_LOW_DWELL;
   if(this.slow>=SLOW_EVIDENCE&&now-this.switchedAt>=MIN_NATIVE_DWELL){
    if(now-this.lastPromotion<5000)this.retryDelay=Math.min(60000,Math.max(20000,this.retryDelay*2));
    this.scale=1;this.switchedAt=now;this.recoverAt=now+this.retryDelay;this.fast=this.slow=0;
   }
  }else{
   this.fast=interval<FAST_MS?Math.min(FAST_EVIDENCE,this.fast+weight):Math.max(0,this.fast-weight*2);
   if(this.fast>=FAST_EVIDENCE&&now>=this.recoverAt&&now-this.switchedAt>=MIN_LOW_DWELL){
    this.scale=2;this.switchedAt=this.lastPromotion=now;this.fast=this.slow=0;
   }
  }
  return this.scale;
 }
}
// Explicitly keep lower-power native handheld layouts, small/touch portrait,
// split and special scene compositors at their authored backing.
export function adaptiveBackingEligible(renderer,game,{now=performance.now(),coarse=!!globalThis.matchMedia?.('(pointer: coarse)').matches,handheld=!!globalThis.wildboundHandheld?.enabled}={}){
 const t=game?.trainTest,d=t?.design,players=game?.players,p=players?.[0],canvas=renderer?.canvas;
 if(graphicsCameraZoomMode()==='first_person')return false;
 if(handheld||coarse||!canvas||renderer.splitChild||renderer.splitViews?.length||renderer.pixelScale!==2||
  canvas.clientWidth<1000||canvas.clientHeight<600||canvas.clientWidth<canvas.clientHeight)return false;
 if(game.phase!=='play'||game.openingBoard||game.worldTravel||game.realm||game.liveEditView||!d?.wildLands||d.activeRoom||
  t.preparing||t.streamDisabled||t.wildLandsOverview||t.activeTwilightReality||t.finalGame?.neighborhood&&!t.finalGame.opened||players?.length!==1)return false;
 if(!p||!(p.hp>0)||p.room||p.wildLandsRoom||p.ui||p.trainRide||p.trainDeck||p.pirateRide||p.vehicleId||p.rvCabin||p.northernAquarium||p.northernTunnel||p.whaleCabin||p.nothingDesktop||p.twilightReality)return false;
 if(game.portalTransition&&now-game.portalTransition.at<750)return false;
 return true;
}
function discardSurface(renderer){
 const surface=renderer?._adaptiveWorldSurface;if(!surface||renderer._adaptiveWorldActive)return;
 surface.canvas.width=surface.canvas.height=1;renderer._adaptiveWorldSurface=null;
}
// App feeds actual presented-frame interval, not the clamped animation dt.
// Settings/rooms/suspension reset eligibility; never alter fixedClock debt.
export function observeAdaptiveBacking(renderer,game,seconds,now,{active=false,effectsCompatible=true}={}){
 if(!renderer)return 2;
 if(!enabled){renderer.adaptiveBackingPolicy?.reset();discardSurface(renderer);return 2;}
 const policy=renderer.adaptiveBackingPolicy??=new AdaptiveBackingPolicy();
 return policy.observe(seconds,now,active&&effectsCompatible&&adaptiveBackingEligible(renderer,game,{now}));
}
export function adaptiveBackingStatus(renderer){
 const policy=renderer?.adaptiveBackingPolicy;
 return {enabled,eligible:!!policy?.eligible,scale:policy?.scale||2,worldPixels:renderer?._adaptiveWorldSurface?.canvas.width*renderer?._adaptiveWorldSurface?.canvas.height||0,nativePixels:renderer?.canvas?.width*renderer?.canvas?.height||0};
}
// The world renderer owns the context for this synchronous pass. A detached
// canvas mirrors layout dimensions, not the display element itself. It is
// reused across pressure periods; resize only when the real viewport changes.
export function beginAdaptiveWorld(renderer,game,options={}){
 if(!enabled||renderer._adaptiveWorldActive||options.sealCapture||renderer.adaptiveBackingPolicy?.scale!==1||
  !renderer.adaptiveBackingPolicy?.eligible||!adaptiveBackingEligible(renderer,game))return false;
 const display=renderer.canvas;let surface=renderer._adaptiveWorldSurface;
 if(!surface||surface.display!==display){
  const canvas=document.createElement('canvas');
  Object.defineProperties(canvas,{clientWidth:{get:()=>display.clientWidth},clientHeight:{get:()=>display.clientHeight}});
  canvas.getBoundingClientRect=()=>display.getBoundingClientRect();
  const ctx=canvas.getContext('2d');if(!ctx)return false;
  surface={display,canvas,ctx};renderer._adaptiveWorldSurface=surface;
 }
 renderer._adaptiveWorldActive={display,ctx:renderer.ctx,scale:renderer.pixelScale,surface};
 renderer.canvas=surface.canvas;renderer.ctx=surface.ctx;renderer.pixelScale=1;
 return true;
}
// Called once at the real screen-space HUD boundary. A finally block also
// restores the original target if a special scene exits early or throws.
// The original display and its pointer/DOM identity are never replaced.
export function finishAdaptiveWorld(renderer){
 const state=renderer._adaptiveWorldActive;if(!state)return renderer.ctx;
 const {display,ctx,scale,surface}=state;
 renderer._adaptiveWorldActive=null;renderer.canvas=display;renderer.ctx=ctx;renderer.pixelScale=scale;
 ctx.reset?.();renderer.resize();
 ctx.save();try{
  ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='copy';ctx.imageSmoothingEnabled=false;
  ctx.drawImage(surface.canvas,0,0,surface.canvas.width,surface.canvas.height,0,0,display.width,display.height);
 }finally{ctx.restore();}
 return ctx;
}
