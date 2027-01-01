// Original, deliberately authored full-body indexed combat sprite keyframes.
// Runtime canvas cache is bounded by the exact finite character/frame/flash set.
import {DUEL_LOCOMOTION_FRAMES,DUEL_LOCOMOTION_PALETTES,DUEL_LOCOMOTION_META} from './felix-arcade-wilds-duel-locomotion-data.mjs';
import {DUEL_MOVES} from './felix-arcade-wilds-duel-combat.mjs';
import {COMPETITIVE_FRAMES,COMPETITIVE_PALETTES,COMPETITIVE_MOTION} from './felix-arcade-wilds-duel-competitive-data.mjs';
const caches=new Map(),packedPalettes=new Map(),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const littleEndian=new Uint8Array(new Uint32Array([1]).buffer)[0]===1;
function pixelPalette(key,flash,locomotion=false){const id=(locomotion?'L:':'A:')+key+':'+(+flash);if(packedPalettes.has(id))return packedPalettes.get(id);const source=(locomotion?DUEL_LOCOMOTION_PALETTES:COMPETITIVE_PALETTES)[key],out=new Uint32Array(source.length/4);for(let i=1;i<out.length;i++){const j=i*4,r=flash?244:source[j],g=flash?224:source[j+1],b=flash?188:source[j+2];out[i]=(0xff000000|(b<<16)|(g<<8)|r)>>>0;}packedPalettes.set(id,out);return out;}

function cached(ctx,id,key,flash){
 const loc=DUEL_LOCOMOTION_FRAMES[id]?.[key],record=loc||COMPETITIVE_FRAMES[id]?.[key];if(!record)return null;
 const k=id+':'+key+':'+(+flash);if(caches.has(k)){const value=caches.get(k);caches.delete(k);caches.set(k,value);return value;}
 let cv;try{if(typeof OffscreenCanvas==='function')cv=new OffscreenCanvas(record.w,record.h);else if(typeof document!=='undefined'){cv=document.createElement('canvas');cv.width=record.w;cv.height=record.h;}else cv=new ctx.canvas.constructor(record.w,record.h);}catch{return null}
 const c=cv.getContext('2d'),pixels=c.createImageData(record.w,record.h),raw=atob(record.indices),pal=(loc?DUEL_LOCOMOTION_PALETTES:COMPETITIVE_PALETTES)[record.palette];
 // RLE decodes directly into packed RGBA words on little-endian devices.
 // No temporary full-size indexed raster and no four byte assignments per
 // pixel. Original palette alpha/color and flash values are pixel exact.
 if(littleEndian){const out=new Uint32Array(pixels.data.buffer,pixels.data.byteOffset,pixels.data.byteLength/4),packed=pixelPalette(record.palette,flash,!!loc);if(record.rle){let pos=0;for(let i=0;i<raw.length;i+=2){const n=raw.charCodeAt(i),v=packed[raw.charCodeAt(i+1)]||0;if(v)out.fill(v,pos,pos+n);pos+=n;}}else for(let i=0;i<out.length;i++)out[i]=packed[raw.charCodeAt(i)]||0;}
 else {const unpacked=record.rle?new Uint8Array(record.w*record.h):null;if(unpacked){let pos=0;for(let i=0;i<raw.length;i+=2){const n=raw.charCodeAt(i);unpacked.fill(raw.charCodeAt(i+1),pos,pos+n);pos+=n;}}for(let i=0;i<record.w*record.h;i++){const val=unpacked?unpacked[i]:raw.charCodeAt(i),s=val*4,j=i*4;if(!val)continue;pixels.data[j]=flash?244:pal[s];pixels.data[j+1]=flash?224:pal[s+1];pixels.data[j+2]=flash?188:pal[s+2];pixels.data[j+3]=255;}}
 c.putImageData(pixels,0,0);const frame={...record,cv};if(caches.size>=120)caches.delete(caches.keys().next().value);caches.set(k,frame);return frame;
}
// Real source-frame selection retimed around the authoritative active window.
// First simulation frame has a visible anticipation pose, source peak is 
// exactly aligned with engine contact, and recovery samples real follow-through.
function sample(clip,phase,u){
 const meta=COMPETITIVE_MOTION[clip],frames=meta?.frames;if(!frames)return null;
 const peak=meta.peak,pi=peak==null?0:frames.indexOf(peak);
 let i;if(peak==null)i=Math.round(clamp(u,0,1)*(frames.length-1));
 else if(phase==='startup')i=Math.max(1,Math.min(pi-1,Math.ceil(clamp(u,0,1)*(pi-1))));
 else if(phase==='active')i=pi;
 else i=Math.min(frames.length-1,pi+1+Math.floor(clamp(u,0,1)*(frames.length-pi-2)));
 return clip+i;
}
export function duelCompetitiveFrameKey(f,id,time){
 const a=f.attack,k=a?.kind||'',down=f.hp===0||Number(f.knockdown)>0||Number(f.down)>0||f.state==='knockdown';
 if(down)return {key:'hurt',down:true};
 if(f.stun>0&&!f.guard&&!a)return {key:sample('hurt','loop',clamp(1-f.stun/.45,0,1))};
 const low=f.crouch||/^(low|sweep|crouch)/i.test(k),air=f.grounded===false;
 const gait=(Number(f.stepPhase??f.anim?.frame_index??0)/(2*Math.PI)%1+1)%1,clock=((Number(f.anim?.frame_index??0)+Number(f.animClock||0))%4)/4;
 if(a){
  const start=a.def?.start??.14,active=a.def?.active??.1,total=a.def?.total??.45,t=a.t??a.elapsed??0;
  const isKick=/kick|sweep|roundhouse|^low$/i.test(k)||id==='skeleton'&&k==='special';
  const clip=/rising|uppercut/i.test(k)?'rise':/^(low|sweep)$/i.test(k)?'low':isKick?'kick':/heavy|throw/i.test(k)?'hook':/medium|cross/i.test(k)?'cross':'jab';
  const phase=t<start?'startup':t<start+active?'active':'recover',u=phase==='startup'?t/Math.max(.016,start):phase==='recover'?(t-start-active)/Math.max(.016,total-start-active):0;
  // Original special identity is preserved in the distinct authored contact
  // sprite; licensed humanoid clips drive its preparation/recovery.
  let key=sample(clip,phase,u);
  if(k==='special'&&phase==='active')key='special';
  if(low&&/^crouch/i.test(k)&&phase==='startup'&&u<.35)key='crouch';
  if(air&&phase==='startup'&&u<.18)key='jump';
  return {key,attack:phase==='active',air,kind:k};
 }
 if(low)return {key:sample('guard','loop',clock*.6)};
 if(air)return {key:sample('jump','loop',clamp(.5+(f.vy||0)/600,0,1)),air};
 const locomotion=DUEL_LOCOMOTION_META[id],vx=Number(f.vx)||0,forward=vx*(f.face||1)>=0;
 // Dash/trail retains its old quick-stride pose; real walk and backward
 // guarded footwork are distinct, only when actually moving.
 if(f.dash>0)return {key:sample('step','loop',forward?gait:1-gait),walk:true};
 if(locomotion&&Math.abs(vx)>3){const key=(forward?'walkF':'walkB')+Math.min(locomotion.samples-1,Math.floor(gait*locomotion.samples));return {key,gait,walk:true,forward};}
 if(f.guard)return {key:sample('guard','loop',clock*.6)};
 // A true calm idle loop, based on simulation time rather than draw rate.
 // Portraits/static previews retain their existing exact art.
 if(locomotion&&Number.isFinite(time)){const phase=((time/locomotion.idlePeriod)%1+1)%1;return {key:'rest'+Math.min(locomotion.samples-1,Math.floor(phase*locomotion.samples))};}
 return {key:sample('idle','loop',clock)};
}
export function drawCompetitiveDuelFighter(ctx,f,options={}){
 const cfg=f?.cfg||f,id=cfg?.id||f?.fighterId,frames=COMPETITIVE_FRAMES[id];if(!frames)return false;
 let x=options.x??f.x,y=options.y??f.y,face=options.face??f.face??1;
 if(!Number.isFinite(x)||!Number.isFinite(y))return false;
 const select=duelCompetitiveFrameKey(f,id,options.time),frame=cached(ctx,id,(frames[select.key]||DUEL_LOCOMOTION_FRAMES[id]?.[select.key])?select.key:'idle',!!options.flash);if(!frame)return false;
 const scale=(options.scale??cfg.scale??4)/(id==='golem'?4.5:4);
 let dw=frame.w*scale,dh=frame.h*scale,anchor=frame.anchor*scale;
 if(select.walk&&Number.isFinite(frame.sole)&&Number.isFinite(select.gait)){
  // Continuous support-foot target within a rig-derived contact interval.
  // The actor's actual travel cancels this inverse distance offset. Sample
  // changes do not move a planted sole; mirror applies only at final draw.
  const stride=DUEL_LOCOMOTION_META[id].stride,sign=select.forward?1:-1;
  const rel=frame.contactRel-sign*stride*(select.gait-frame.contactStart);
  anchor=frame.sole*scale-rel;
 }
 if(select.attack){
  const def=f.attack?.def||DUEL_MOVES[select.kind],right=def?.box?.[1];
  if(Number.isFinite(right)){
   const kick=/kick|sweep|roundhouse|^low$/i.test(select.kind)||id==='skeleton'&&select.kind==='special';
   const reach=right+(Number(cfg.reach||33)-33)*.45+(kick&&cfg.tag==='KICKS'?3:0);
   // Align leading contact art to real hit range; preserve rear/body scale,
   // while bounding the horizontal adjustment to retain body anatomy.
   const r=dw-anchor,ratio=clamp(reach/Math.max(1,r),.72,1.25);dw*=ratio;anchor*=ratio;
  }
 }
 x=Math.round(x);y=Math.round(y);
 ctx.save();ctx.imageSmoothingEnabled=false;ctx.translate(x,y);ctx.scale(face<0?-1:1,1);
 if(select.down){ctx.translate(0,-4*scale);ctx.rotate(-Math.PI/2);ctx.drawImage(frame.cv,Math.round(-anchor),Math.round(-dh/2),Math.round(dw),Math.round(dh));}
 else ctx.drawImage(frame.cv,Math.round(-anchor),-Math.round(dh),Math.round(dw),Math.round(dh));
 ctx.restore();return true;
}
