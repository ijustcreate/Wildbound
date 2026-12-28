/** A separate native showroom bake. The existing low-cost 32-heading
 * gameplay sheet and its 13-car roster remain unchanged. The 64 physical
 * headings per vehicle use the same 0.4 world units/pixel conversion, with
 * fixed chassis centers and transparent padding, not size-normalized art.
 * One sheet is loaded per selected model; a two-entry ready cache bounds
 * decoded mobile memory rather than allocating the full 832-pose atlas.
 */
import {RALLY_CARS,drawRallyCar,rallyVehicleScale} from './felix-arcade-rally-car-art.mjs';
import {carForeshortening} from './car-projection.mjs';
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
 touch(id,e);scale*=rallyVehicleScale(id);const {headings,cell,cols,anchor}=RALLY_PREVIEW;
 const f=((Math.round(heading/(Math.PI*2)*headings)%headings)+headings)%headings,s=Math.max(1,Math.round(cell*scale));
 ctx.save();ctx.imageSmoothingEnabled=false;try{ctx.drawImage(e.image,(f%cols)*cell,Math.floor(f/cols)*cell,cell,cell,Math.round(x-anchor[0]*scale),Math.round(y-anchor[1]*scale),s,s);}finally{ctx.restore();}
 return true;
}
/** Display-only compromise between equal physical scale and legibility.
 * Stable per model (never per heading), preserving footprint ordering and
 * keeping the coach taller/larger than sedans; no physics/chassis changes. */
export function rallyShowroomScale(id){
 const car=RALLY_CARS.find(c=>c.id===id);if(!car)return 0;
 if(id==='rv')return .80;
 if(id==='maple-sundae')return .84;
 return Math.min(1.25,Math.max(.96,1.07*Math.pow(144/(car.native.h*car.visualScale),.48)));
}
export function rallyShowroomPlane(id,heading){
 const car=RALLY_CARS.find(c=>c.id===id);if(!car||!Number.isFinite(heading))return null;
 // The turntable itself stays on the world ground plane. The Time
 // Machine's intentional body-only profile stylization must not wobble
 // the stationary platform as the car turns.
 const ratio=carForeshortening({kind:'car'},Math.sin(heading));
 return {rx:55,ry:Math.round(55*ratio),ratio};
}
function disk(ctx,x,y,rx,ry,color){
 ctx.fillStyle=color;
 for(let dy=-ry;dy<=ry;dy++){const u=Math.round(rx*Math.sqrt(Math.max(0,1-(dy/ry)**2)));ctx.fillRect(Math.round(x)-u,Math.round(y)+dy,2*u+1,1);}
}
/** Actual ground projection: circular platform appears 0.72 high for the
 * car camera; the coupe's stylized body profile does not warp the platform. */
export function drawRallyShowroom(ctx,atlas,{id,x=87,y=92,heading=0}={}){
 if(!ctx||![x,y,heading].every(Number.isFinite))return false;
 const scale=rallyShowroomScale(id),p=rallyShowroomPlane(id,heading);
 if(!p||!scale)return false;
 disk(ctx,x,y+4,p.rx+1,p.ry,'#203432');
 disk(ctx,x,y+2,p.rx,p.ry,'#213c37');
 disk(ctx,x,y,p.rx,p.ry,'#88a18b');
 disk(ctx,x,y,p.rx-2,Math.max(1,p.ry-2),'#3c5c4e');
 disk(ctx,x,y,p.rx-5,Math.max(1,p.ry-4),'#426557');
 // Fine recessed guide ring, grounding remains identical across vehicles.
 disk(ctx,x,y,p.rx-11,Math.max(1,p.ry-8),'#38594b');
 disk(ctx,x,y,p.rx-12,Math.max(1,p.ry-9),'#426557');
 return drawRallyPreview(ctx,{id,x,y,heading,scale})||drawRallyCar(ctx,atlas,{id,x,y,heading,scale:scale*1.6});
}
