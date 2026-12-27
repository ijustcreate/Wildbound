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
// Closed confectionery box; its lid stays on throughout the claw sequence.
function chocolateBoxFace(){
 const c=layer(24),p=c.getContext('2d');const rect=(x,y,w,h,color)=>{p.fillStyle=color;p.fillRect(x,y,w,h)};
 // Five-sided paperboard package: squared pixel stair edges rather than a round exposed frog.
 const rows=[[10,4],[8,8],[6,12],[4,16],[3,18],[2,20],[2,20],[3,18],[3,18],[4,16],[4,16],[5,14],[5,14],[6,12],[6,12],[7,10],[7,10]];
 rows.forEach(([x,w],i)=>rect(x,i+3,w,1,'#39283e'));
 rows.forEach(([x,w],i)=>{if(i>1&&i<15)rect(x+1,i+3,w-2,1,'#bb9454');if(i>2&&i<14&&w>5)rect(x+2,i+3,w-4,1,'#644078')});
 rect(7,10,10,6,'#4a305c');rect(8,9,8,1,'#e2c286');rect(8,16,8,1,'#e2c286');rect(9,11,6,3,'#d9b578');
 rect(10,10,1,2,'#d9b578');rect(13,10,1,2,'#d9b578');rect(8,13,2,2,'#d9b578');rect(14,13,2,2,'#d9b578');
 rect(9,17,6,1,'#c2a068');rect(11,5,2,1,'#edcd92');return c;
}
function solidPrize(prize,size){
 if(typeof document==='undefined')return null;
 const spec=clawPrizeArtSpec(prize),key=[prize.type,outlineWidth(),size,spec.tilt,spec.flatten,spec.depth].join(':');
 if(cache.has(key))return cache.get(key);
 const margin=12,span=size+margin,face=layer(span),pen=face.getContext('2d');
 pen.imageSmoothingEnabled=false;pen.translate(span/2,span/2-spec.depth/2);pen.scale(1,spec.flatten);pen.rotate(spec.tilt);
 pen.drawImage(prize.type==='chocolate_frog'?chocolateBoxFace():detailedItemCanvas(prize.type),-size/2,-size/2,size,size);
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

