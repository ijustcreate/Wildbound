// World-space authoring only: visual ground and reactive meadow are independent
// of the existing 32-unit physical/material/collision editor.
export const SOFT_TILE=256;
export const SOFT_MATERIALS=['grass','earth','sand','stone','snow','original'];
const states=new WeakMap(),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const scene=g=>g?.trainTest?.design?.wildLands&&!g.trainTest.design.activeRoom?g.trainTest.design:null;
const get=(d,make=false)=>{let s=states.get(d);if(d&&make&&!s){s={next:0,blend:new Map(),foliage:new Map(),chunks:new Map(),tiles:new Map()};states.set(d,s)}return s};
export function validSoftStroke(v,kind){
 if(!v||typeof v!=='object'||!Array.isArray(v.points)||!v.points.length||v.points.length>256)return false;
 if(!v.points.every(p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Math.abs(p.x)<=50000&&Math.abs(p.y)<=50000))return false;
 return Number.isFinite(v.x)&&Number.isFinite(v.y)&&v.x===v.points[0].x&&v.y===v.points[0].y&&Number.isFinite(v.radius)&&v.radius>=8&&v.radius<=320&&Number.isFinite(v.softness)&&v.softness>=0&&v.softness<=1&&Number.isFinite(v.opacity)&&v.opacity>=0&&v.opacity<=1&&
  (kind==='blend'?SOFT_MATERIALS.includes(v.material):kind==='foliage'&&Number.isFinite(v.density)&&v.density>=0&&v.density<=1);
}
function keys(v){
 const keys=new Set(),r=v.radius;
 let a=v.points[0];
 for(const b of v.points){for(let y=Math.floor((Math.min(a.y,b.y)-r)/SOFT_TILE);y<=Math.floor((Math.max(a.y,b.y)+r)/SOFT_TILE);y++)for(let x=Math.floor((Math.min(a.x,b.x)-r)/SOFT_TILE);x<=Math.floor((Math.max(a.x,b.x)+r)/SOFT_TILE);x++){keys.add(x+','+y);if(keys.size>256)return null;}a=b;}
 return keys;
}
function apply(g,id,value,kind){
 const d=scene(g);if(!d||typeof id!=='string'||!id)return false;
 const s=get(d,true),map=s[kind],old=map.get(id);let nextKeys=null;
 if(value!==null){if(!validSoftStroke(value,kind)||!(nextKeys=keys(value))||map.size>=1800&&!old)return false;}
 const all=new Set([...(old?.keys||[]),...(nextKeys||[])]);
 if(value===null)map.delete(id);else map.set(id,{value:structuredClone(value),keys:nextKeys,order:old?.order??++s.next});
 for(const k of all){const c=s.chunks.get(k)||{blend:new Set(),foliage:new Set(),revision:0};const set=c[kind];set.delete(id);if(nextKeys?.has(k))set.add(id);if(kind==='foliage')c.revision++;else s.tiles.delete(k);if(!c.blend.size&&!c.foliage.size)s.chunks.delete(k);else s.chunks.set(k,c);}
 return true;
}
export const applyBlendStroke=(g,id,v)=>apply(g,id,v,'blend');
export const applyFoliageStroke=(g,id,v)=>apply(g,id,v,'foliage');
const segDistance=(x,y,a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,den=dx*dx+dy*dy,t=den?clamp(((x-a.x)*dx+(y-a.y)*dy)/den,0,1):0;return Math.hypot(x-a.x-t*dx,y-a.y-t*dy)};
function falloff(d,v){if(d>=v.radius)return 0;const inner=v.radius*(1-v.softness);if(d<=inner||v.softness===0)return 1;const t=(v.radius-d)/(v.radius-inner);return t*t*(3-2*t);}
function weight(x,y,v){let best=Infinity,a=v.points[0];for(const b of v.points){best=Math.min(best,segDistance(x,y,a,b));a=b;}return falloff(best,v);}
const chunkKey=(x,y)=>Math.floor(x/SOFT_TILE)+','+Math.floor(y/SOFT_TILE);
function chunkRows(s,c,kind){return c?.[kind]?.size?[...c[kind]].map(id=>s[kind].get(id)).filter(Boolean).sort((a,b)=>a.order-b.order).map(e=>e.value):[];}
export function foliageChunk(g,x,y){const s=get(scene(g)),c=s?.chunks.get(chunkKey(x,y));if(!c?.revision)return null;const rows=chunkRows(s,c,'foliage');return {revision:c.revision,rows};}
export function foliageDensity(rows,x,y){let density=.5;for(const v of rows){const a=weight(x,y,v)*v.opacity;density+=(v.density-density)*a;}return density;}
const canv=()=>{const c=document.createElement('canvas');c.width=c.height=SOFT_TILE;return c;};
// Max-union of capsule segments gives uniform opacity even when pointer
// samples overlap. Render the actual existing ground painter into the mask.
function strokeMask(v,x,y){
 const data=new Uint8ClampedArray(SOFT_TILE*SOFT_TILE*4),r=v.radius;let a=v.points[0];
 for(const b of v.points){const l=Math.max(0,Math.floor(Math.min(a.x,b.x)-r-x)),t=Math.max(0,Math.floor(Math.min(a.y,b.y)-r-y)),rr=Math.min(SOFT_TILE,Math.ceil(Math.max(a.x,b.x)+r-x)),bb=Math.min(SOFT_TILE,Math.ceil(Math.max(a.y,b.y)+r-y));for(let py=t;py<bb;py++)for(let px=l;px<rr;px++){const index=(py*SOFT_TILE+px)*4+3,w=Math.round(255*falloff(segDistance(x+px+.5,y+py+.5,a,b),v));if(w>data[index])data[index]=w;}a=b;}
 return data;
}
export function drawSoftTerrain(ctx,g,bounds,paint){
 const d=scene(g),s=get(d);if(!s?.blend.size)return;
 const l=Math.floor(bounds.left/SOFT_TILE),r=Math.floor(bounds.right/SOFT_TILE),t=Math.floor(bounds.top/SOFT_TILE),b=Math.floor(bounds.bottom/SOFT_TILE);
 for(let cy=t;cy<=b;cy++)for(let cx=l;cx<=r;cx++){
  const k=cx+','+cy,c=s.chunks.get(k);if(!c?.blend.size)continue;
  let tile=s.tiles.get(k);
  const x=cx*SOFT_TILE,y=cy*SOFT_TILE;
  if(!tile){tile=canv();const out=tile.getContext('2d'),tmp=canv(),pen=tmp.getContext('2d'),mask=canv(),m=mask.getContext('2d');
   for(const v of chunkRows(s,c,'blend')){
    m.putImageData(new ImageData(strokeMask(v,x,y),SOFT_TILE,SOFT_TILE),0,0);
    out.globalAlpha=v.opacity;
    if(v.material==='original'){out.globalCompositeOperation='destination-out';out.drawImage(mask,0,0);continue;}
    pen.clearRect(0,0,SOFT_TILE,SOFT_TILE);pen.globalCompositeOperation='source-over';pen.save();pen.translate(-x,-y);paint(pen,x,y,v.material,d);pen.restore();
    pen.globalCompositeOperation='destination-in';pen.drawImage(mask,0,0);
    out.globalCompositeOperation='source-over';out.drawImage(tmp,0,0);
   }
   out.globalAlpha=1;out.globalCompositeOperation='source-over';s.tiles.set(k,tile);
   while(s.tiles.size>64)s.tiles.delete(s.tiles.keys().next().value);
  }
  ctx.drawImage(tile,x,y);
 }
}
