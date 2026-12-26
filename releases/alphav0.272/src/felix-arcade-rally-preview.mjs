/** A separate native showroom bake. The existing low-cost 32-heading
 * gameplay sheet and its 13-car roster remain unchanged. The 64 physical
 * headings per vehicle use the same 0.4 world units/pixel conversion, with
 * fixed chassis centers and transparent padding, not size-normalized art.
 * One sheet is loaded per selected model; a two-entry ready cache bounds
 * decoded mobile memory rather than allocating the full 832-pose atlas.
 */
import {RALLY_CARS} from './felix-arcade-rally-car-art.mjs';
export const RALLY_PREVIEW=Object.freeze({headings:64,cell:160,cols:8,width:1280,height:1280,anchor:Object.freeze([80,112]),worldScale:0.4});
const valid=new Set(RALLY_CARS.map(c=>c.id)),cache=new Map(),MAX_READY=2;
function touch(id,entry){cache.delete(id);cache.set(id,entry);}
function trim(){for(const [id,e] of cache){if([...cache.values()].filter(v=>v.image).length<=MAX_READY)break;if(e.image)cache.delete(id);}}
export function loadRallyPreview(id){
 if(!valid.has(id)||typeof Image==='undefined')return Promise.resolve(null);
 let e=cache.get(id);if(e){touch(id,e);return e.promise;}
 e={image:null,promise:null};cache.set(id,e);
 e.promise=new Promise(resolve=>{const img=new Image();img.onload=()=>{if(img.naturalWidth===RALLY_PREVIEW.width&&img.naturalHeight===RALLY_PREVIEW.height){e.image=img;touch(id,e);trim();resolve(img);}else resolve(null);};img.onerror=()=>resolve(null);img.src=new URL(`../assets/felix-arcade/rally-preview/${id}.png`,import.meta.url).href;});
 return e.promise;
}
export function drawRallyPreview(ctx,{id,x,y,heading=0,scale=1}={}){
 if(!ctx||!valid.has(id)||![x,y,heading,scale].every(Number.isFinite)||scale<=0)return false;
 const e=cache.get(id);if(!e?.image){if(!e)void loadRallyPreview(id);return false;}
 touch(id,e);const {headings,cell,cols,anchor}=RALLY_PREVIEW;
 const f=((Math.round(heading/(Math.PI*2)*headings)%headings)+headings)%headings,s=Math.max(1,Math.round(cell*scale));
 ctx.save();ctx.imageSmoothingEnabled=false;try{ctx.drawImage(e.image,(f%cols)*cell,Math.floor(f/cols)*cell,cell,cell,Math.round(x-anchor[0]*scale),Math.round(y-anchor[1]*scale),s,s);}finally{ctx.restore();}
 return true;
}