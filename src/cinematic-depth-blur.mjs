// Strong optional scene-depth optics. World-only, no coordinate warp.
// A single small reusable optical buffer and bounded native light apertures.
import {reduceEffects} from './simulation-cadence.mjs';
import {cameraZoomMultiplier} from './graphics-camera-zoom.mjs';
import {diagnosticLightingViewEnabled} from './ao-lighting-view.mjs';
import {daylight,lightSources} from './night-cycle.mjs';
import {pointLightVisibility} from './realtime-shadows.mjs';
export const CINEMATIC_DEPTH_KEY='wildbound-cinematic-depth-blur';
let enabled=false;
try{enabled=globalThis.localStorage?.getItem(CINEMATIC_DEPTH_KEY)==='on';}catch{}
let cache=new WeakMap(),budgets=new WeakMap();
export const cinematicDepthBlurEnabled=()=>enabled;
export function setCinematicDepthBlur(value){
 enabled=!!value;
 try{globalThis.localStorage?.setItem(CINEMATIC_DEPTH_KEY,enabled?'on':'off');}catch{}
 if(!enabled){cache=new WeakMap();budgets=new WeakMap();}
 return enabled;
}
export function bindCinematicDepthBlur(control){
 if(!control)return;control.checked=cinematicDepthBlurEnabled();
 control.addEventListener('change',()=>setCinematicDepthBlur(control.checked));
 globalThis.addEventListener?.('storage',e=>{
  if(e.key===CINEMATIC_DEPTH_KEY||e.key===null){try{enabled=globalThis.localStorage?.getItem(CINEMATIC_DEPTH_KEY)==='on';}catch{enabled=false;}if(!enabled){cache=new WeakMap();budgets=new WeakMap();}control.checked=enabled;}
 });
}
const clamp=n=>Math.max(0,Math.min(1,n)),smooth=n=>{n=clamp(n);return n*n*(3-2*n);};
// Zoom preference is an explicit optical intent. Room/rail camera fitting
// doesn't unexpectedly intensify the effect. Default retains the reference;
// wide/panorama progressively tighten defocus only outside the sharp core.
export function cinematicZoomLens(multiplier=1){
 const z=Number.isFinite(multiplier)?multiplier:1;
 return z>=1?1-.18*smooth((z-1)/.38):1+1.22*smooth((1-z)/.74);
}
const opticalScale=(tap,lens)=>1+(tap-1)*lens;

export function cinematicFocalPlane(focus,w,h){
 if(!focus?.length||!(w>0&&h>0))return .5;
 let sum=0,n=0;for(const p of focus)if(Number.isFinite(p.y)){sum+=p.y/h;n++}
 // Quantized focus band tracks the actual actor depth without mask shimmer.
 // Leave enough foreground/background on both sides of the focus plane.
 return Math.round(Math.max(.31,Math.min(.69,n?sum/n:.5))*32)/32;
}
export function cinematicDistanceAlpha(x,y,plane=.5,lens=1){
 // Elliptical lens plane: all four outer edges soften progressively,
 // while the broad central field and the actual explorer remain pixel-sharp.
 const X=Math.abs(x-.5)*2,Y=Math.abs(y-plane)/Math.max(.31,y<plane?plane:1-plane);
 const r=Math.hypot(X*.98,Y*.86);
 return Math.min(.985,smooth((r-.47)*Math.sqrt(lens)/.56)*.985);
}
function newSurface(source){
 // All optical reconstruction happens on a bounded, reusable miniature
 // image. Capture the full source once; all subsequent taps sample it.
 const scale=Math.min(1/6.6,224/source.width,144/source.height);
 const width=Math.max(1,Math.round(source.width*scale)),height=Math.max(1,Math.round(source.height*scale));
 const make=()=>{const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;return canvas;};
 const sample=make(),blur=make(),mask=make(),channel=make(),spectrum=make();
 return {sample,blur,mask,channel,spectrum,s:sample.getContext('2d'),b:blur.getContext('2d'),m:mask.getContext('2d'),c:channel.getContext('2d'),rgb:spectrum.getContext('2d'),width,height,sourceW:source.width,sourceH:source.height,apertures:new Map(),plane:null};
}
const lensTaps=[1,1.028,1.060,1.10],lensColors=[['#ff0000',1.002],['#00ff00',1.014],['#0000ff',1.028]];
function lensTap(ctx,sample,w,h,scale,plane){
 // Scale around the same optical focus in screen space; the enlarged
 // samples smear only already defocused outskirts, never warp gameplay.
 const x=(1-scale)*w*.5,y=(1-scale)*h*plane;
 ctx.drawImage(sample,x,y,w*scale,h*scale);
}
function reconstructLens(r,source,plane,lens){
 const {s,b,c,rgb,sample,channel,spectrum,width:w,height:h}=r;
 s.save();s.setTransform(1,0,0,1,0,0);s.globalAlpha=1;s.globalCompositeOperation='copy';
 s.imageSmoothingEnabled=true;s.imageSmoothingQuality='medium';s.drawImage(source,0,0,w,h);s.restore();
 // Equal-weight zoom taps create a genuine radial point spread rather
 // than one uniformly downsampled strip. Recursing source-over with
 // 1/(tap number) gives an equal average of all tap images.
 b.globalCompositeOperation='copy';b.globalAlpha=1;lensTap(b,sample,w,h,opticalScale(lensTaps[0],lens),plane);
 b.globalCompositeOperation='source-over';
 for(let i=1;i<lensTaps.length;i++){b.globalAlpha=1/(i+1);lensTap(b,sample,w,h,opticalScale(lensTaps[i],lens),plane);}
 // Split the reduced image into three additive spectral channels. A very
 // small difference of radial sampling amounts gives restrained lateral
 // chromatic aberration on high-contrast scene edges, not tinted shadows.
 c.save();rgb.save();
 for(const p of [c,rgb]){p.setTransform(1,0,0,1,0,0);p.globalAlpha=1;p.imageSmoothingEnabled=true;p.imageSmoothingQuality='medium';}
 rgb.globalCompositeOperation='copy';rgb.fillStyle='#000';rgb.fillRect(0,0,w,h);
 rgb.globalCompositeOperation='lighter';
 for(const [color,scale] of lensColors){
  c.globalCompositeOperation='copy';lensTap(c,sample,w,h,opticalScale(scale,lens),plane);
  c.globalCompositeOperation='multiply';c.fillStyle=color;c.fillRect(0,0,w,h);
  rgb.drawImage(channel,0,0);
 }
 c.restore();rgb.restore();
 b.globalAlpha=Math.max(.30,Math.min(.52,.38+.10*(lens-1)));b.globalCompositeOperation='source-over';b.drawImage(spectrum,0,0);b.globalAlpha=1;
}
function updateFocusMask(r,plane,lens){
 const maskLens=Math.round(lens*16)/16;
 if(r.plane===plane&&r.maskLens===maskLens)return;
 const {m,width,height}=r,image=r.maskPixels??=m.createImageData(width,height),d=image.data;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const i=(y*width+x)*4;d[i]=d[i+1]=d[i+2]=255;d[i+3]=Math.round(cinematicDistanceAlpha((x+.5)/width,(y+.5)/height,plane,maskLens)*255);
 }
 m.putImageData(image,0,0);r.plane=plane;r.maskLens=maskLens;
}
function aperture(r,color){
 let sprite=r.apertures.get(color);if(sprite)return sprite;
 // A softly feathered nine-blade aperture with bright rim and warm centre;
 // rendered once per actual source colour, not a prepainted screen overlay.
 sprite=document.createElement('canvas');sprite.width=sprite.height=32;const p=sprite.getContext('2d');
 const grad=p.createRadialGradient(16,16,1,16,16,15);
 grad.addColorStop(0,color);grad.addColorStop(.58,color);grad.addColorStop(.78,color);grad.addColorStop(1,'transparent');
 p.fillStyle=grad;p.beginPath();
 for(let i=0;i<9;i++){const a=-Math.PI/2+i*Math.PI*2/9,x=16+15*Math.cos(a),y=16+15*Math.sin(a);i?p.lineTo(x,y):p.moveTo(x,y);}
 p.closePath();p.fill();
 // Gentle rim has no hard rings or stray stars.
 p.globalAlpha=.22;p.strokeStyle=color;p.lineWidth=1.4;p.beginPath();p.arc(16,16,11.5,0,Math.PI*2);p.stroke();
 if(r.apertures.size>=16)r.apertures.delete(r.apertures.keys().next().value);
 r.apertures.set(color,sprite);return sprite;
}
export function cinematicBokehSources(sources,camera,w,h,day=0,focus=[],field=null,lens=1){
 const plane=cinematicFocalPlane(focus,w,h);
 if(!camera||!Number.isFinite(camera.x+camera.y+camera.zoom))return [];
 const out=[];
 for(const s of sources||[]){
  if(!s||!Number.isFinite(s.x+s.y)||s.sourceActive===false)continue;
  const intensity=clamp((s.intensity??.65)*(s.flicker??1));if(intensity<.24)continue;
  const x=w/2+(s.x-camera.x)*camera.zoom,y=h/2+(s.y-camera.y-(s.groundLift||0)-(s.bokehLift||0))*camera.zoom;
  if(x< -30||x>w+30||y< -30||y>h+30)continue;
  const depth=cinematicDistanceAlpha(x/w,y/h,plane,lens);
  if(depth<.18||focus.some(p=>Math.hypot(x-p.x,y-p.y)<(p.radius||36)*1.32))continue;
  const radius=(12+Math.min(24,(s.radius||90)*.11*camera.zoom))*depth*Math.sqrt(lens);
  // Daytime fixtures can still be bright; dim visible bloom with daylight.
  const alpha=depth*intensity*(.73-.40*clamp(day));
  if(alpha<.06)continue;
  const color=typeof s.color==='string'&&/^#[0-9a-f]{6}$/i.test(s.color)?s.color:'#ffd9a2';
  out.push({x,y,radius,alpha,color,score:alpha*radius,source:s});
 }
 out.sort((a,b)=>b.score-a.score);
 const chosen=[];for(const candidate of out.slice(0,12)){
  const {source:s,...light}=candidate;
  // A projected camera ray travels toward foreground +Y and up in height,
  // preserving the same sprite-screen ordinate. Reuse actual finite caster
  // volumes already built for light/shadows; no whole-world query/readback.
  const z=s.height??30,visibility=field?pointLightVisibility(field,s,{x:s.x,y:s.y+140,z:z+140}):1;
  light.alpha*=visibility;if(light.alpha<.06)continue;
  chosen.push(light);if(chosen.length>=8)break;
 }
 return chosen;
}
export function applyCinematicDepthBlur(ctx,{w,h,focus=[],lights=[],strength=1,snapshotKey=null,lens=1}={}){
 if(!enabled||strength<=0||!ctx?.canvas?.width||!ctx.canvas.height||typeof document==='undefined')return false;
 const source=ctx.canvas;if(source.width<96||source.height<80)return false;
 w=Number(w)||source.width;h=Number(h)||source.height;lens=Math.max(.82,Math.min(2.22,Number(lens)||1));
 // This public compositor expects a full isolated canvas, no world-space
 // transform or direct split clip. World caller below bypasses shared panes.
 let r=cache.get(source);
 if(!r||r.sourceW!==source.width||r.sourceH!==source.height){r=newSurface(source);cache.set(source,r);}
 const {blur,mask,b,width,height}=r,sx=width/w,sy=height/h;
 const plane=cinematicFocalPlane(focus,w,h);
 updateFocusMask(r,plane,lens);
 const reuse=snapshotKey!==null&&r.snapshotKey===snapshotKey&&r.snapshotPlane===plane&&r.snapshotLens===lens;
 if(!reuse){
 b.save();b.setTransform(1,0,0,1,0,0);b.globalAlpha=1;b.globalCompositeOperation='copy';
 b.filter='none';b.imageSmoothingEnabled=true;b.imageSmoothingQuality='medium';reconstructLens(r,source,plane,lens);
 b.globalCompositeOperation='screen';
 for(const light of lights){
  const rx=Math.max(1.2,light.radius*sx),ry=Math.max(1.2,light.radius*sy);
  b.globalAlpha=Math.min(.70,light.alpha);// Subtle cat-eye compression towards the frame edge; an actual
  // aperture, not a flat arbitrary colored round sticker.
  const off=Math.min(1,Math.abs(light.x/w-.5)*2),aspect=1-.24*off;
  b.drawImage(aperture(r,light.color),light.x*sx-rx*aspect,light.y*sy-ry,rx*2*aspect,ry*2);
 }
 b.globalAlpha=1;b.globalCompositeOperation='destination-in';b.imageSmoothingEnabled=false;b.drawImage(mask,0,0);
 b.globalCompositeOperation='destination-out';
 for(const point of focus){
  if(!Number.isFinite(point.x+point.y)||point.x< -80||point.y< -80||point.x>w+80||point.y>h+80)continue;
  const x=point.x*sx,y=point.y*sy,radius=Math.max(5,(point.radius||36)*Math.min(sx,sy));
  const gradient=b.createRadialGradient(x,y,radius*.78,x,y,radius*1.40);
  gradient.addColorStop(0,'#ffffffff');gradient.addColorStop(1,'#ffffff00');
  b.fillStyle=gradient;b.fillRect(x-radius*1.42,y-radius*1.42,radius*2.84,radius*2.84);
 }
 b.restore();r.snapshotKey=snapshotKey;r.snapshotPlane=plane;r.snapshotLens=lens;
 }
 ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=clamp(strength);ctx.globalCompositeOperation='source-over';ctx.filter='none';ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='medium';ctx.drawImage(blur,0,0,source.width,source.height);ctx.restore();return true;
}
export function cinematicFocusPoints(camera,w,h,party,ownerIds){
 if(!camera||!Number.isFinite(camera.x+camera.y+camera.zoom))return [];
 return (party||[]).filter(p=>p&&p.hp>0&&!p.room&&(!ownerIds?.length||ownerIds.includes(p.id)))
 .map(p=>({x:w/2+(p.x-camera.x)*camera.zoom,y:h/2+(p.y-camera.y-(p.jumpHeight||0)-(p.groundHeight||0)-24)*camera.zoom,radius:Math.max(40,66*camera.zoom)}));
}
export function cinematicBlurAllowed(renderer,g,party=g.players){
 return enabled&&!renderer.splitChild&&g.phase==='play'&&!g.openingBoard&&!g.worldTravel&&!g.portalTransition&&!g.liveEditView&&!g.trainTest?.preparing&&!g.trainTest?.wildLandsOverview&&!diagnosticLightingViewEnabled()&&
  !party?.some(p=>p.ui&&(!renderer.cameraOwnerIds?.length||renderer.cameraOwnerIds.includes(p.id)));
}
// Slow-world protection: sustained missed 30-fps frames ease the optional
// optical composite out; recovery needs two seconds of actual headroom.
// Hysteresis and alpha easing prevent per-frame on/off flicker.
export function advanceCinematicBudget(state,now,forcePause=false){
 if(!state)return {last:now,debt:0,paused:forcePause,alpha:forcePause?0:1,headroom:0};
 const dt=Math.min(50,Math.max(0,now-state.last));state.last=now;
 if(dt>34.5)state.debt=Math.min(40,state.debt+2);
 else if(dt<30)state.debt=Math.max(0,state.debt-1);
 if(!state.paused&&(state.debt>=24||forcePause)){state.paused=true;state.headroom=0;}
 if(state.paused){
  state.headroom=!forcePause&&dt<28?state.headroom+dt:0;
  if(state.headroom>=2000){state.paused=false;state.debt=0;}
 }
 const goal=state.paused?0:1;state.alpha+=(goal-state.alpha)*(1-Math.exp(-dt/150));
 if(Math.abs(goal-state.alpha)<.012)state.alpha=goal;
 return state;
}
export function applyCinematicWorldBlur(renderer,g,w,h,party=g.players,camera=renderer.camera,extra=[]){
 // Direct split canvases share a root and nonrectangular clipped cells; no
 // neighboring view is sampled. Keep split play sharp and cheap by design.
 if(!cinematicBlurAllowed(renderer,g,party))return false;
 // Only a live browser has meaningful presentation frame intervals;
 // headless native renderer tests intentionally render at their own cadence.
 let strength=1,lens=cinematicZoomLens(cameraZoomMultiplier());
 if(typeof globalThis.requestAnimationFrame==='function'&&globalThis.document?.visibilityState==='visible'){
  const prior=budgets.get(renderer),now=performance.now(),dt=prior?Math.max(0,Math.min(50,now-prior.last)):0;
  const state=advanceCinematicBudget(prior,now,reduceEffects(g));budgets.set(renderer,state);strength=state.alpha;
  state.lens=Number.isFinite(state.lens)?lens+(state.lens-lens)*Math.exp(-dt/160):lens;
  if(Math.abs(state.lens-lens)<.01)state.lens=lens;lens=state.lens;
  if(strength===0)return false;
 }else if(reduceEffects(g))return false;
 const focus=cinematicFocusPoints(camera,w,h,party,renderer.cameraOwnerIds);
 const additional=typeof extra==='function'?extra():extra;
 const primary=Array.isArray(additional)?renderer.animator?.lighting?.sources??lightSources(g):additional.primary??lightSources(g),extras=additional.extra??additional;
 const sources=extras.length?[...primary,...extras]:primary,lights=cinematicBokehSources(sources,camera,w,h,g.trainTest?.design?.activeRoom?0:daylight(g),focus,additional.field??renderer.animator?.lighting?.field,lens);
 // An identical stable world tick may render twice on a high-refresh display.
 // Cache only the exact same camera/scene/light signature, never reproject
 // a moving scene or copy a neighboring view. No stale moving actors.
 const stable=(!g.weather||g.weather.type==='clear')&&!g.effects?.length&&!g.spells?.length&&!g.fireballs?.length&&!party.some(p=>p.moving||p.attack||p.jumpHeight||p.trainRide||p.vehicleId)&&
  !g.enemies?.some(e=>e.hp>0&&(e.moving||e.attack)&&Math.abs(e.x-camera.x)<w/camera.zoom&&Math.abs(e.y-camera.y)<h/camera.zoom);
 const snapshotKey=stable?JSON.stringify([g.time,g.trainTest?.time,g.sky?.elapsed,g.seed,g.generatedEnvironment,g.uiRevision,g.house?.destructionRevision,g.trainTest?.design?.activeRoom,camera.x,camera.y,camera.zoom,w,h,focus,lights]):null;
 return applyCinematicDepthBlur(renderer.ctx,{w,h,focus,lights,strength,snapshotKey,lens});
}
