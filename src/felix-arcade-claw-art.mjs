/** Native Wildbound pickup silhouettes rendered as tiny solid prizes. The
 * extrusion is a real alpha-matched edge, not a halo or selection outline. */
import {detailedItemCanvas} from './item-art.mjs';
import {outlineWidth} from './item-outline.mjs';
import {clawPrizeDef} from './felix-arcade-claw-stock.mjs';
const cache=new Map(),MAX=96;
const hash=s=>{let n=0;for(const c of String(s))n=(Math.imul(n,31)+c.charCodeAt(0))|0;return n>>>0;};
export function clawPrizeArtSpec(prize,def=clawPrizeDef(prize.type)){
 const roll=hash(prize.id??prize.type)%9-4;
 const jar=def.kind==='jar'||prize.type==='empty_jar',upright=['potion','stamina_potion'].includes(prize.type);
 return {tilt:jar?(roll<0?-1:1)*(.62+Math.abs(roll)*.05):upright?(roll<0?-1:1)*(.88+Math.abs(roll)*.095):roll*.095,flatten:jar?.78:upright?.64:def.kind==='weapon'?.58:.68,depth:upright||jar?4:def.kind==='essence'?3:4,kind:def.kind};
}
function layer(size){const c=document.createElement('canvas');c.width=c.height=size;return c}
// Shade each material pixel, retaining actual face hues and transparent margins.
export function clawExtrusionPixel(r,g,b,shade){const v=Math.max(r,g,b);const lift=v<42?6:0;return [Math.round(r*shade+lift),Math.round(g*shade+lift),Math.round(b*shade+lift)];}
function edge(face,shade,type){
 const c=layer(face.width),p=c.getContext('2d');p.drawImage(face,0,0);const pixels=p.getImageData(0,0,c.width,c.height),data=pixels.data;
 for(let i=0;i<data.length;i+=4)if(data[i+3]){const q=type==='fruit'&&data[i]>data[i+1]&&data[i+1]>=data[i+2]?[Math.max(126,Math.round(data[i]*shade)),Math.max(53,Math.round(data[i+1]*shade)),Math.max(22,Math.round(data[i+2]*shade))]:clawExtrusionPixel(data[i],data[i+1],data[i+2],shade);data[i]=q[0];data[i+1]=q[1];data[i+2]=q[2];}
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
function iconFace(type,qty=1){
 const c=layer(24),p=c.getContext('2d'),r=(x,y,w,h,color)=>{p.fillStyle=color;p.fillRect(x,y,w,h)};
 if(type==='fruit'){
  // Rounded sweet orange fruit with warm side material, leaf and a broad
  // highlight plane. No black extrusion under the flesh.
  for(const [x,y,w,h] of [[9,5,7,2],[6,7,13,2],[4,9,17,9],[6,18,13,3],[9,21,7,1]])r(x,y,w,h,'#86441d');
  r(7,8,11,11,'#db8735');r(5,10,4,7,'#e59b46');r(10,6,6,4,'#e7a64b');r(16,10,4,8,'#ba6324');r(10,19,7,2,'#c76a28');
  r(8,9,6,3,'#ffd073');r(7,12,3,3,'#f7bb59');r(12,3,2,5,'#79513a');r(13,3,7,3,'#749a50');r(14,3,4,1,'#b1ba62');return c;
 }
 if(type==='arrow'){
  // Five real parallel arrow shafts (legacy smaller quantities remain true).
  const n=Math.max(1,Math.min(5,Math.floor(qty)||1));
  for(let i=0;i<n;i++){const x=4+i*3,y=3+(i%2);r(x,y+3,2,15,'#775436');r(x,y+4,1,14,'#cfad74');
   r(x,y,2,3,'#59666b');r(x-1,y+2,4,2,'#59666b');r(x,y+1,1,2,'#d9ded4');
   r(x-1,y+17,4,3,'#e6d8a5');r(x,y+17,1,3,'#9c7951');}
  r(3,11,Math.min(16,n*3+1),3,'#6d4837');r(3,11,Math.min(16,n*3+1),1,'#bf9c67');return c;
 }
 if(type==='empty_jar'||clawPrizeDef(type).kind==='jar'){
  // Readable corked cylinder at a lying-down angle: narrow neck, sloped
  // rounded shoulders, curved glass base, one continuous reflection.
  const outline='#315657',glass='#7aaca5',lit='#c1e3c9',shadow='#4b7d7a';
  r(8,2,8,3,'#745538');r(9,2,6,1,'#c7a36b');r(8,5,8,2,outline);r(9,5,6,2,glass);
  r(6,7,12,2,outline);r(5,9,14,11,outline);r(6,20,12,2,outline);r(8,22,8,1,outline);
  r(7,8,10,2,lit);r(6,10,12,9,glass);r(7,19,10,2,shadow);r(8,21,8,1,lit);
  r(7,10,2,8,lit);r(16,10,2,8,shadow);r(9,10,7,8,'#94c1ae');
  if(type==='caught_frog'){r(10,14,6,4,'#54794b');r(10,13,2,2,'#b2cc72');r(14,13,2,2,'#b2cc72');r(11,14,1,1,'#304b39');r(15,14,1,1,'#304b39');}
  else if(type==='caught_dragonfly'){r(11,12,2,6,'#367c88');r(9,13,6,1,'#d4ecdd');r(9,15,6,1,'#b9e1df');r(12,11,1,2,'#f0f2cf');}
  else if(type==='caught_marsh_firefly'){r(11,12,3,5,'#7d7040');r(11,15,3,3,'#e9ec9f');r(12,16,1,1,'#fff9bd');}
  else if(type==='caught_grave_moth'){r(9,13,6,4,'#c9b6a7');r(11,12,2,6,'#77665d');r(10,14,1,1,'#efdbbc');r(14,14,1,1,'#efdbbc');}
  else if(type==='caught_crypt_beetle'){r(11,12,4,6,'#60526e');r(12,12,2,5,'#a491b3');r(12,11,2,1,'#4f435d');}
  else if(type==='caught_fairy'){r(10,12,2,4,'#ddd9ed');r(14,12,2,4,'#ddd9ed');r(12,12,2,6,'#a87ac4');r(12,11,2,2,'#f5eacb');}
  return c;
 }
 if(['magic_essence','dark_essence','legendary_essence'].includes(type)){
  const col=type==='magic_essence'?['#24465e','#4287ad','#70d4ed','#d4f9f1']:type==='dark_essence'?['#3c274f','#8855ae','#b380e0','#ebc9ff']:['#6b4b2d','#c18d45','#f0bd68','#fff2b5'];
  // One organic faceted essence with two broad planes and a luminous core.
  for(const [x,y,w,h] of [[10,2,4,2],[8,4,8,3],[6,7,12,3],[4,10,16,5],[6,15,12,4],[9,19,6,3],[11,22,2,1]])r(x,y,w,h,col[0]);
  r(9,5,6,13,col[1]);r(6,10,12,4,col[2]);r(8,15,8,3,col[2]);r(11,4,3,8,col[3]);r(8,10,3,3,col[3]);r(10,19,4,2,col[1]);return c;
 }
 return null;
}
// Drawn only by the visible prize pass, never the surface shadow mask.
// Two deterministic small floating pixels + soft colored pools per essence.
export function drawClawEssenceGlow(c,prize,x,y,size,time=0){
 if(clawPrizeDef(prize.type).kind!=='essence')return false;
 const colors=prize.type==='magic_essence'?['#64c8ef','#d2f8f9']:prize.type==='dark_essence'?['#b77be2','#e9ccff']:['#edb85c','#fff1b0'];
 const old=c.globalAlpha,phase=(hash(prize.id??prize.type)%61)*.13+time*1.35;
 c.globalAlpha=old*.09;c.fillStyle=colors[0];c.beginPath();c.ellipse(Math.round(x),Math.round(y),size*.51,size*.35,0,0,Math.PI*2);c.fill();
 c.globalAlpha=old*.16;c.beginPath();c.ellipse(Math.round(x),Math.round(y),size*.36,size*.24,0,0,Math.PI*2);c.fill();
 for(let i=0;i<2;i++){const a=phase+i*Math.PI,xx=x+Math.cos(a)*size*.37,yy=y+Math.sin(a)*size*.22-4;c.fillStyle=colors[i];c.globalAlpha=old*(.42+.18*Math.sin(a*2));c.fillRect(Math.round(xx),Math.round(yy),1,1);}
 c.globalAlpha=old;return true;
}
function solidPrize(prize,size){
 if(typeof document==='undefined')return null;
 const spec=clawPrizeArtSpec(prize),key=[prize.type,prize.type==='arrow'?prize.qty:0,outlineWidth(),size,spec.tilt,spec.flatten,spec.depth].join(':');
 if(cache.has(key))return cache.get(key);
 const margin=12,span=size+margin,face=layer(span),pen=face.getContext('2d');
 pen.imageSmoothingEnabled=false;pen.translate(span/2,span/2-spec.depth/2);pen.scale(1,spec.flatten);pen.rotate(spec.tilt);
 pen.drawImage(prize.type==='chocolate_frog'?chocolateBoxFace():(iconFace(prize.type,prize.qty)||detailedItemCanvas(prize.type)),-size/2,-size/2,size,size);
 const dark=edge(face,.56,prize.type);
 const mid=edge(face,.77,prize.type);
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

