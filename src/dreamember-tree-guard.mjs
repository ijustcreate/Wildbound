// Dreamember reveals terrain by its light footprint. A tall tree is different:
// its canopy belongs to the physical root below it, not every screen pixel
// that happens to overlap the light. Preserve its actual drawn alpha in
// depth order, so foreground sprites/objects still restore normally.
import {dreamRealmSources,heldDreamember} from './iri-dream.mjs';
import {expeditionReality} from './expedition-player-layers.mjs';

const clamp=v=>Math.max(0,Math.min(1,v));
const tallTree=p=>p&&!p.fallen&&!p.depleted&&!p.destroyed&&!p.falling&&/tree|palm|mangrove|cypress|redwood/.test(p.kind||'')&&Number.isFinite(p.x+p.y);
export const dreamTreeRoot=p=>({x:p.x,y:Number.isFinite(p.rootY)?p.rootY:p.y+(p.size||64)*(p.kind==='palm'?.19:.35)});
export function dreamRootLight(root,lights){
 let union=0;
 for(const s of lights){
  if(s.kind!=='lantern'||!(s.radius>0))continue;
  const u=Math.hypot(root.x-(s.groundX??s.x),root.y-(s.groundY??s.y))/s.radius;
  const alpha=u<=.78?1:u>=1?0:u<=.97?1-(u-.78)/.19*(1-40/255):(1-u)/.03*40/255;
  union=1-(1-union)*(1-clamp(alpha));
 }
 return union;
}
function projectedBox(ctx,x,y,w,h){
 const m=ctx.getTransform(),x0=x*m.a+y*m.c+m.e,y0=x*m.b+y*m.d+m.f,dx=w*m.a,dy=w*m.b,ex=h*m.c,ey=h*m.d;
 return {left:x0+Math.min(0,dx)+Math.min(0,ex),right:x0+Math.max(0,dx)+Math.max(0,ex),top:y0+Math.min(0,dy)+Math.min(0,ey),bottom:y0+Math.max(0,dy)+Math.max(0,ey)};
}
const hit=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
function imageBounds(args){
 if(args.length===9)return args.slice(5,9);
 if(args.length===5)return args.slice(1,5);
 if(args.length===3)return [args[1],args[2],args[0]?.width||0,args[0]?.height||0];
 return null;
}
const pathOps=['beginPath','closePath','moveTo','lineTo','rect','roundRect','arc','arcTo','ellipse','quadraticCurveTo','bezierCurveTo'];
const paintOps=['drawImage','fillRect','strokeRect','fill','stroke','fillText','strokeText'];
// Allocate/replay only when a potentially overlapping out-of-root tree exists.
// The replay is scoped to the actual depth pass; no pixel readback or art
// reconstruction. Cached native tree bitmaps and actor silhouettes are reused.
export function prepareDreamTreeGuard(renderer,g,objects){
 renderer.dreamTreeGuardMask=null;
 const viewers=(g.players||[]).filter(p=>!renderer.cameraOwnerIds?.length||renderer.cameraOwnerIds.includes(p.id));
 if(!viewers.some(p=>p.hp>0&&expeditionReality(g,p)&&heldDreamember(p)))return null;
 const lights=dreamRealmSources(g,viewers).filter(s=>s.kind==='lantern');
 if(!lights.length)return null;
 const ctx=renderer.ctx,regions=lights.map(s=>projectedBox(ctx,s.x-s.radius,s.y-s.radius,s.radius*2,s.radius*2));
 const candidates=new Map();
 for(const o of objects){
  const p=o?.tree;if(!tallTree(p))continue;
  const root=dreamTreeRoot(p),size=p.size||64,strength=1-dreamRootLight(root,lights);
  if(strength<=.001)continue;
  // Conservative extent only culls entirely unrelated trees; the mask itself
  // comes from the exact native paint, never from this box approximation.
  const box=projectedBox(ctx,root.x-size*2,root.y-Math.max(3.2*size,p.height||0),size*4,Math.max(3.2*size,p.height||0)+size);
  if(regions.some(r=>hit(r,box)))candidates.set(p,strength);
 }
 if(!candidates.size)return null;
 let mask=renderer.dreamTreeGuardRaster;
 if(!mask)mask=renderer.dreamTreeGuardRaster=document.createElement('canvas');
 if(mask.width!==ctx.canvas.width||mask.height!==ctx.canvas.height){mask.width=ctx.canvas.width;mask.height=ctx.canvas.height;}
 const m=mask.getContext('2d');m.setTransform(1,0,0,1,0,0);m.clearRect(0,0,mask.width,mask.height);
 // Clip the temporary guard to the lantern footprints; no work is needed
 // elsewhere. The final existing radial mask retains its own smooth feather.
 m.save();m.beginPath();for(const b of regions)m.rect(Math.floor(b.left),Math.floor(b.top),Math.ceil(b.right-b.left),Math.ceil(b.bottom-b.top));m.clip();
 let mode=null,painted=false,depth=0,active=false;
 const previous=new Map(),original=new Map();
 function install(name,fn){
  if(typeof ctx[name]!=='function')return;
  previous.set(name,Object.getOwnPropertyDescriptor(ctx,name));original.set(name,ctx[name]);
  ctx[name]=function(...args){return fn(original.get(name),args)};
 }
 const copyTransform=()=>{const t=ctx.getTransform();m.setTransform(t.a,t.b,t.c,t.d,t.e,t.f)};
 const sameStyle=name=>{
  copyTransform();m.globalAlpha=ctx.globalAlpha;m.imageSmoothingEnabled=ctx.imageSmoothingEnabled;
  if(name!=='drawImage'){m.fillStyle=ctx.fillStyle;m.strokeStyle=ctx.strokeStyle;m.lineWidth=ctx.lineWidth;m.lineCap=ctx.lineCap;m.lineJoin=ctx.lineJoin;m.miterLimit=ctx.miterLimit;}
  if(name==='fillText'||name==='strokeText'){m.font=ctx.font;m.textAlign=ctx.textAlign;m.textBaseline=ctx.textBaseline;}
 };
 function replay(name,args){
  if(mode===null||(!painted&&mode===0)||ctx.globalAlpha<=0||!['source-over','copy'].includes(ctx.globalCompositeOperation))return;
  const b=name==='drawImage'?imageBounds(args):name==='fillRect'||name==='strokeRect'?args:null;
  if(b&&!regions.some(r=>hit(r,projectedBox(ctx,...b))))return;
  sameStyle(name);const method=m[name];if(typeof method!=='function')return;
  // Transparent tree leaves preserve background color. Full blocking trees
  // can union directly; partial feathered trees first remove the background
  // ownership under the actual silhouette, then add their own root weight.
  if(mode<1&&painted){m.globalCompositeOperation='destination-out';method.apply(m,args);}
  if(mode>0){m.globalCompositeOperation='source-over';m.globalAlpha=ctx.globalAlpha*mode;method.apply(m,args);painted=true;}
 }
 return {
  activate(){
   if(active)return;active=true;
   // Save/restore and path/clip tracking preserve actual native occlusion.
   install('save',(fn,a)=>{const result=fn.apply(ctx,a);m.save();depth++;return result;});
   install('restore',(fn,a)=>{const result=fn.apply(ctx,a);if(depth>0){m.restore();depth--;}return result;});
   for(const name of pathOps)install(name,(fn,a)=>{const result=fn.apply(ctx,a);copyTransform();m[name](...a);return result;});
   install('clip',(fn,a)=>{const result=fn.apply(ctx,a);copyTransform();m.clip(...a);return result;});
   for(const name of paintOps)install(name,(fn,a)=>{const result=fn.apply(ctx,a);replay(name,a);return result;});
  },
  subject(o){mode=o?candidates.get(o.tree)??0:null},
  foreground(){mode=0},
  skip(){mode=null},
  finish(){
   if(active){for(const [name,desc] of previous){if(desc)Object.defineProperty(ctx,name,desc);else delete ctx[name];}}
   while(depth>0){m.restore();depth--;}m.restore();m.setTransform(1,0,0,1,0,0);m.globalAlpha=1;m.globalCompositeOperation='source-over';
   if(painted)renderer.dreamTreeGuardMask=mask;
  }
 };
}
