// A bounded Canvas2D directional alpha kernel, not a post-process glow.
// At native raster resolution S(x,y)=alpha, P(x,y)=1-prod_{j<=y}(1-S(x,j)).
// The upward outward rim is S(x,y+r)*(1-P(x,y)), isolating only the
// sky-exposed silhouette; vertical prefix occlusion excludes internal holes.
// Doubling shifts build the prefix in O(log H) native compositor operations.
import {weatherShelters,contains} from './weather-shelter.mjs';
import {rainActive,weatherIntensity} from './wet-weather.mjs';
import {wildWeatherAt,wildRainIntensity} from './wild-weather.mjs';
import {daylight} from './night-cycle.mjs';
const clamp=x=>Math.max(0,Math.min(1,x));
const MAX_RASTER=768,MIN_RAIN=.015;
// Reuse locally sampled procedural poses at 12Hz, matching the existing crowd pose cache.
const poseToken=(f,a)=>a.id==null?null:[a.id,a.kind,a.faceX,a.faceY,a.state,a.animationAction].join(':');
const priority=(f,a)=>f.game.players?.some(p=>p.id===a.id);
const withinBudget=(f,a)=>f.rimBudget<f.rimLimit||priority(f,a);
const canBuild=(f,a)=>{if(!withinBudget(f,a))return false;f.rimBudget++;return true;};
export function rainActorFrame(game,bounds,viewRain){
 if(game.phase!=='play'||game.openingBoard||game.liveEditView?.weather===false)return null;
 const t=game.trainTest,d=t?.design;
 if(d&&(d.activeRoom||!d.wildLands||t.wildLandsOverview))return null;
 const wild=!!d,ordinary=wild?0:rainActive(game)?weatherIntensity(game):0;
 const local=wild&&t.homesteadBoard?.quests?.some(q=>!q.done&&q.card?.weather&&q.card.weather!=='snow');
 // A completely clear frame does not even enumerate roof geometry.
 if(wild?Math.max(viewRain||0,wildRainIntensity(game,'forest'),wildRainIntensity(game,'swamp'))<MIN_RAIN&&!local:ordinary<MIN_RAIN)return null;
 return {game,bounds,shelters:weatherShelters(game,bounds),wild,ordinary,viewRain:clamp(viewRain??(wild?1:ordinary)),day:clamp(daylight(game)),cache:new Map(),rimBudget:0,rimLimit:globalThis.wildboundHandheld?.enabled?2:4};
}
export function actorRainIntensity(frame,a){
 if(!frame||!a||!Number.isFinite(a.x+a.y)||a.hp<=0||a.room||a.houseInterior||a.trainRide||a.rvCabin||a.underBridge||a.underWildIce||a.pirateRide?.level==='hold'||a.spiritGhost||a.fate==='ghost'||a.patronus||a.carriedBy||a.hidden)return 0;
 const x=a.x,y=a.y+(a.characterSurfaceLift||0),b=frame.bounds;
 if(x<b.left-250||x>b.right+250||y<b.top-250||y>b.bottom+250)return 0;
 for(const {floor} of frame.shelters)if(contains(floor,x,y))return 0;
 if(!frame.wild)return frame.ordinary;
 // Actors can be in a different biome from the camera owner. Cache only
 // the actual native position within this frame, never across travel or rain.
 const key=x+':'+y;let rain=frame.cache.get(key);
 if(rain==null){rain=wildWeatherAt(frame.game,{...a,x,y}).rain;frame.cache.set(key,rain);}
 // Follow the existing visible rain easing on a wet camera, while preserving
 // independent local rain where adjacent players/actors cross the storm edge.
 return clamp(rain)*(frame.viewRain>MIN_RAIN?Math.min(1,frame.viewRain/Math.max(.12,rain)):0);
}
function reset(c,w,h){
 c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.filter='none';c.imageSmoothingEnabled=false;c.clearRect(0,0,w,h);
}
function acquire(existing,w,h){
 if(w>MAX_RASTER||h>MAX_RASTER)return null;
 if(!existing){const canvas=document.createElement('canvas');canvas.width=canvas.height=1;const c=canvas.getContext('2d');if(!c)return null;existing={canvas,c};}
 const {canvas}=existing;
 // Grow by a small power-of-two bucket; never shrink per differently sized
 // unit and never allocate a new image per frame. Clear only the touched ROI.
 const bucket=v=>Math.min(MAX_RASTER,Math.max(32,2**Math.ceil(Math.log2(v))));
 if(canvas.width<w)canvas.width=bucket(w);
 if(canvas.height<h)canvas.height=bucket(h);
 return existing;
}
function maskDraw(c,canvas,w,h,dx,dy,alpha=1){
 const sx=Math.max(0,-dx),sy=Math.max(0,-dy),tx=Math.max(0,dx),ty=Math.max(0,dy),W=w-Math.abs(dx),H=h-Math.abs(dy);
 if(W<=0||H<=0)return;c.globalAlpha=alpha;c.drawImage(canvas,sx,sy,W,H,tx,ty,W,H);
}
export class RainActorRim {
 constructor(){this.source=null;this.prefix=null;this.rim=null;this.count=0;this.pixels=0;this.maskHits=0;this.imageMasks=new Map();this.maskIds=new WeakMap();this.nextMaskId=0;this.maskBytes=0;}
 sync(frame){
  if(!frame||this.lastFrame===frame)return;
  const time=frame.game.time||0;
  if(this.lastGame!==frame.game||time<(this.lastTime??time)){this.imageMasks.clear();this.maskBytes=0;}
  this.lastFrame=frame;this.lastGame=frame.game;this.lastTime=time;
 }
 buildMask(image,x,y,w,h,mw,mh,pad,frame,seedKey){
  const p=this.prefix.c,q=this.rim.c,W=mw-pad*2,H=mh-pad*2;
  reset(p,mw,mh);p.drawImage(image,x,y,w,h,pad,pad,W,H);
  // Prefix opacity doubles its sky-occluding range with each native shift.
  for(let step=1;step<mh;step*=2)maskDraw(p,this.prefix.canvas,mw,mh,0,step);
  reset(q,mw,mh);
  // The candidate is only the actual shifted source, not the prefix.
  q.globalAlpha=.19;q.drawImage(image,x,y,w,h,pad,pad-2,W,H);
  q.globalAlpha=1;q.drawImage(image,x,y,w,h,pad,pad-1,W,H);
  q.globalCompositeOperation='destination-out';maskDraw(q,this.prefix.canvas,mw,mh,0,0);
  q.globalCompositeOperation='source-in';q.fillStyle=frame.day>.45?'#c1dbe2':'#98b8d1';q.fillRect(0,0,mw,mh);
  q.globalCompositeOperation='source-atop';q.globalAlpha=.22;q.fillStyle='#e1f0f1';const seed=seedKey.split('').reduce((n,ch)=>((n*31+ch.charCodeAt(0))>>>0),0);
  for(let x=(seed%17)+5;x<mw;x+=19+(seed%5))q.fillRect(x,0,1,mh);
 }
 image(ctx,frame,a,size,image,args,mask=image,token=null){
  const rain=actorRainIntensity(frame,a),raw=()=>ctx.drawImage(image,...args);
  if(rain<MIN_RAIN||ctx.__rainHaloExcluded||ctx.__rainHaloCapture||ctx.__shadowSilhouette||ctx.globalAlpha<.4||ctx.globalCompositeOperation!=='source-over'||!ctx.getTransform||typeof document==='undefined')return raw();
  this.sync(frame);const tr=ctx.getTransform(),zoom=Math.min(tr.a,tr.d);
  if(zoom<.32||Math.abs(tr.b)+Math.abs(tr.c)>.001||Math.abs(tr.a-tr.d)>.05*Math.max(tr.a,tr.d))return raw();
  const [sx,sy,sw,sh,dx,dy,dw,dh]=args.length===8?args:args.length===4?[0,0,image.width,image.height,...args]:[0,0,image.width,image.height,...args,image.width,image.height];
  if(![sx,sy,sw,sh,dx,dy,dw,dh].every(Number.isFinite)||dw<=0||dh<=0||sw<=0||sh<=0)return raw();
  // Actual sprite textures often reserve a very large transparent canvas.
  // Only the native actor neighborhood is needed for the mist; the base
  // sprite is submitted in its exact original drawImage call, uncropped.
  const active=a.attack>0||a.state==='windup'||a.state==='charge'||a.state==='attack';
  const ext=Math.max(24,size*(active?1.35:.85)),top=Math.max(28,size*(active?1.7:1.15)),bottom=Math.max(14,size*.45);
  const ox=args.length===8?0:Math.max(0,Math.floor(dw/2-ext)),oy=args.length===8?0:Math.max(0,Math.floor(dh/2-top));
  const cw=Math.min(dw-ox,args.length===8?dw:Math.ceil(dw/2+ext)-ox),ch=Math.min(dh-oy,args.length===8?dh:Math.ceil(dh/2+bottom)-oy);
  const pad=2,mw=Math.ceil(cw)+pad*2,mh=Math.ceil(ch)+pad*2;
  if(mw<=4||mh<=4||mw>MAX_RASTER||mh>MAX_RASTER)return raw();
  let key=null,entry=null;
  const sampled=token==null;token??=poseToken(frame,a);
  if(token!=null&&mask&&typeof mask==='object'){
   let id=this.maskIds.get(mask);if(id==null){id=++this.nextMaskId;this.maskIds.set(mask,id);}
   key=[id,token,sx,sy,sw,sh,dw,dh,ox,oy,cw,ch,frame.day>.45?1:0].join('|');
   entry=this.imageMasks.get(key);
   if(entry){this.imageMasks.delete(key);this.imageMasks.set(key,entry);this.maskHits++;
    if(sampled&&(frame.game.time||0)-entry.time>=1/12&&withinBudget(frame,a)){this.maskBytes-=entry.bytes;this.imageMasks.delete(key);entry=null;}}
  }
  if(!entry){
   if(!canBuild(frame,a))return raw();
   try{this.prefix=acquire(this.prefix,mw,mh);this.rim=acquire(this.rim,mw,mh);}catch{return raw();}
   if(!this.prefix||!this.rim)return raw();
   const cropX=sx+ox*sw/dw,cropY=sy+oy*sh/dh,cropW=cw*sw/dw,cropH=ch*sh/dh;
   this.buildMask(mask,cropX,cropY,cropW,cropH,mw,mh,pad,frame,String(a.kind??'actor'));
   const bytes=mw*mh*4;
   if(key&&bytes<=2*1024*1024){
    // Small bounded LRU of exact retained raster poses. Recycled actor
    // surfaces also carry their exact production pose key, so no stale rim.
    while(this.imageMasks.size>=128||this.maskBytes+bytes>2*1024*1024){const oldest=this.imageMasks.keys().next().value;if(oldest==null)break;this.maskBytes-=this.imageMasks.get(oldest).bytes;this.imageMasks.delete(oldest);}
    const canvas=document.createElement('canvas');canvas.width=mw;canvas.height=mh;const c=canvas.getContext('2d');c.drawImage(this.rim.canvas,0,0,mw,mh,0,0,mw,mh);entry={canvas,bytes,time:frame.game.time||0};this.imageMasks.set(key,entry);this.maskBytes+=bytes;
   }
  }
  ctx.save();ctx.imageSmoothingEnabled=false;ctx.globalAlpha*=rain*(.28+.08*frame.day)*Math.min(1,zoom);
  ctx.drawImage(entry?.canvas||this.rim.canvas,0,0,mw,mh,dx+ox-pad,dy+oy-pad,cw+pad*2,ch+pad*2);ctx.restore();
  const result=raw();this.count++;this.pixels+=mw*mh;return result;
 }
 draw(ctx,frame,a,size,paint,pose=a){
  const rain=actorRainIntensity(frame,a);
  if(rain<MIN_RAIN||ctx.__rainHaloExcluded||ctx.__rainHaloCapture||ctx.__shadowSilhouette||ctx.globalAlpha<.4||ctx.globalCompositeOperation!=='source-over'||!ctx.getTransform||!Number.isFinite(size)||size<=0)return paint(ctx);
  this.sync(frame);const tr=ctx.getTransform(),sx=tr.a,sy=tr.d;
  // Reflected/inverted, locally rotated and thumbnail poses are not live
  // world silhouettes. Leave their original painter and raster intact.
  if(sx<=0||sy<=0||Math.abs(tr.b)+Math.abs(tr.c)>.001||sx<.32||sy<.32||Math.abs(sx-sy)>.05*Math.max(sx,sy))return paint(ctx);
  const cx=pose.x,cy=pose.y;if(!Number.isFinite(cx+cy))return paint(ctx);
  const ext=Math.max(18,size*1.8),top=Math.max(22,size*2.25)+(pose===a?Math.max(0,a.owlHeight||0,a.roostHeight||0,a.jumpHeight||0,a.groundHeight||0):0),bottom=Math.max(12,size*.85);
  const left=Math.floor((cx-ext)*sx+tr.e)-3,right=Math.ceil((cx+ext)*sx+tr.e)+3,Y=Math.floor((cy-top)*sy+tr.f)-3,B=Math.ceil((cy+bottom)*sy+tr.f)+3;
  const w=right-left,h=B-Y;
  if(w<=0||h<=0||w>MAX_RASTER||h>MAX_RASTER)return paint(ctx);
  // Native pixel mask, not screen-resolution full character albedo. At
  // sub-native zoom its single-pixel alpha attenuates instead of blooming.
  const unit=Math.max(1,Math.min(sx,sy)),mw=Math.ceil(w/unit),mh=Math.ceil(h/unit);
  if(typeof document==='undefined')return paint(ctx);
  const token=poseToken(frame,a),key=token==null?null:['direct',token,w,h,mw,mh,frame.day>.45?1:0].join('|');
  let entry=key&&this.imageMasks.get(key);
  if(entry){this.imageMasks.delete(key);this.imageMasks.set(key,entry);
   if((frame.game.time||0)-entry.time>=1/12&&withinBudget(frame,a)){this.maskBytes-=entry.bytes;this.imageMasks.delete(key);entry=null;}
  }
  if(entry){
   ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.imageSmoothingEnabled=false;ctx.globalAlpha*=rain*(.28+.08*frame.day)*Math.min(1,sy);
   ctx.drawImage(entry.canvas,0,0,mw,mh,left,Y,w,h);ctx.restore();this.maskHits++;this.count++;this.pixels+=mw*mh;return paint(ctx);
  }
  if(!canBuild(frame,a))return paint(ctx);
  try{this.source=acquire(this.source,w,h);this.prefix=acquire(this.prefix,mw,mh);this.rim=acquire(this.rim,mw,mh);}catch{return paint(ctx);}
  if(!this.source||!this.prefix||!this.rim)return paint(ctx);
  const source=this.source,prefix=this.prefix,rim=this.rim,pen=source.c;
  reset(pen,w,h);pen.imageSmoothingEnabled=ctx.imageSmoothingEnabled;pen.__rainHaloCapture=true;
  pen.save();pen.setTransform(sx,0,0,sy,tr.e-left,tr.f-Y);
  let result;
  try{result=paint(pen);}finally{pen.restore();pen.__rainHaloCapture=false;}
  this.buildMask(source.canvas,0,0,w,h,mw,mh,0,frame,String(a.id??a.kind??'actor'));
  const bytes=mw*mh*4;
  if(key&&bytes<=2*1024*1024){
   while(this.imageMasks.size>=128||this.maskBytes+bytes>2*1024*1024){const oldest=this.imageMasks.keys().next().value;if(oldest==null)break;this.maskBytes-=this.imageMasks.get(oldest).bytes;this.imageMasks.delete(oldest);}
   const canvas=document.createElement('canvas');canvas.width=mw;canvas.height=mh;canvas.getContext('2d').drawImage(rim.canvas,0,0,mw,mh,0,0,mw,mh);this.imageMasks.set(key,{canvas,bytes,time:frame.game.time||0});this.maskBytes+=bytes;
  }
  ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.imageSmoothingEnabled=false;
  const inherited=ctx.globalAlpha,opacity=rain*(.28+.08*frame.day)*Math.min(1,sy);
  ctx.globalAlpha=inherited*opacity;ctx.drawImage(rim.canvas,0,0,mw,mh,left,Y,w,h);
  ctx.globalAlpha=inherited;ctx.drawImage(source.canvas,0,0,w,h,left,Y,w,h);ctx.restore();
  this.count++;this.pixels+=mw*mh;return result;
 }
}
