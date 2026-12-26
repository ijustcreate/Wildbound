/** Native Wildbound pickup silhouettes rendered as tiny solid prizes. The
 * extrusion is a real alpha-matched edge, not a halo or selection outline. */
import {detailedItemCanvas} from './item-art.mjs';
import {outlineWidth} from './item-outline.mjs';
import {clawPrizeDef} from './felix-arcade-claw-stock.mjs';
const cache=new Map(),MAX=96;
const hash=s=>{let n=0;for(const c of String(s))n=(Math.imul(n,31)+c.charCodeAt(0))|0;return n>>>0;};
export function clawPrizeArtSpec(prize,def=clawPrizeDef(prize.type)){
 const roll=hash(prize.id??prize.type)%9-4;
 const upright=def.kind==='jar'||['potion','stamina_potion','empty_jar'].includes(prize.type);
 return {tilt:upright?(roll<0?-1:1)*(.88+Math.abs(roll)*.095):roll*.095,flatten:upright?.64:def.kind==='weapon'?.58:.68,depth:upright?4:def.kind==='essence'?3:4,kind:def.kind};
}
function layer(size){const c=document.createElement('canvas');c.width=c.height=size;return c}
// Shade each material pixel, retaining actual face hues and transparent margins.
export function clawExtrusionPixel(r,g,b,shade){const v=Math.max(r,g,b);const lift=v<42?6:0;return [Math.round(r*shade+lift),Math.round(g*shade+lift),Math.round(b*shade+lift)];}
function edge(face,shade){
 const c=layer(face.width),p=c.getContext('2d');p.drawImage(face,0,0);const pixels=p.getImageData(0,0,c.width,c.height),data=pixels.data;
 for(let i=0;i<data.length;i+=4)if(data[i+3]){const q=clawExtrusionPixel(data[i],data[i+1],data[i+2],shade);data[i]=q[0];data[i+1]=q[1];data[i+2]=q[2];}
 p.putImageData(pixels,0,0);return c;
}
function solidPrize(prize,size){
 if(typeof document==='undefined')return null;
 const spec=clawPrizeArtSpec(prize),key=[prize.type,outlineWidth(),size,spec.tilt,spec.flatten,spec.depth].join(':');
 if(cache.has(key))return cache.get(key);
 const margin=12,span=size+margin,face=layer(span),pen=face.getContext('2d');
 pen.imageSmoothingEnabled=false;pen.translate(span/2,span/2-spec.depth/2);pen.scale(1,spec.flatten);pen.rotate(spec.tilt);
 pen.drawImage(detailedItemCanvas(prize.type),-size/2,-size/2,size,size);
 const dark=edge(face,.56);
 const mid=edge(face,.77);
 const c=layer(span),p=c.getContext('2d');p.imageSmoothingEnabled=false;
 for(let i=spec.depth;i>0;i--)p.drawImage(i===spec.depth?dark:mid,Math.round(i*.35),i);
 p.drawImage(face,0,0);
 if(cache.size>=MAX)cache.delete(cache.keys().next().value);
 cache.set(key,c);return c;
}
export function drawSolidClawPrize(ctx,prize,x,y,size){
 try{const c=solidPrize(prize,size);if(!c)return false;ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(c,Math.round(x-c.width/2),Math.round(y-c.height/2));ctx.restore();return true}
 catch{return false}
}

