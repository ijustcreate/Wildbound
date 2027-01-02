import {maple} from './maple-court-square.mjs';
import {drawGardenBed} from './diagon-mage-garden.mjs';

function brush(c,x,y){
 return (u,v,w,h,color)=>{
  c.fillStyle=color;c.fillRect(Math.round(x+u),Math.round(y+v),w,h);
 };
}
const fabric=['#456d85','#a14935','#577559','#91506a','#397870','#735c83','#b44f34','#9e7138'];
const cream='#ffe0a2',ink='#432e30';

// Painted shop emblems use the same small grid as the storefront lettering.
function plaque(r,w,h){
 for(const [d,color] of [[0,ink],[2,'#e5ac5b'],[4,'#633c31'],[5,'#334344']]){
  r(-w+d,-h+d+4,2*(w-d),2*(h-d)-8,color);
  r(-w+d+4,-h+d,2*(w-d)-8,2*(h-d),color);
 }
}
export function breadSign(c,x,y,g){
 const r=brush(c,x,y);
 for(const side of [-1,1]){
  for(let i=0;i<7;i++){
   const u=side*(32+i*11),v=3+Math.floor(Math.sin(i*.53)*5);
   r(u-6,v,12,2,ink);
   for(let j=0;j<5;j++)r(u-5+j,v+2+j*2,10-j*2,2,[cream,'#bb5140','#68a99a'][i%3]);
  }
  drawGardenBed(c,{x:x+side*94,y:y+78,kind:side>0?'heather':'daisy',seed:x+side},g);
 }
 plaque(r,29,17);
 r(-16,-4,32,10,'#b96634');r(-13,-7,26,14,'#de883d');
 r(-10,-8,20,3,'#ffcf6b');r(-14,-4,28,3,'#f5aa49');
 for(const u of [-9,-1,7]){
  r(u,-6,3,3,cream);r(u+2,-3,3,4,'#90452d');r(u+3,-3,3,2,cream);
 }
 r(-13,6,26,2,'#f5b64e');
}
export function lemonSign(c,x,y){
 const r=brush(c,x,y);
 plaque(r,16,15);
 r(-8,-3,16,8,'#e3a831');r(-6,-5,12,12,'#ffdc36');
 r(-4,-4,5,3,'#fffbaf');r(-3,-8,5,3,'#77b449');r(-7,-10,6,4,'#95cd65');
 for(const side of [-1,1]){
  r(34*side-3,22,7,12,'#4d382a');r(34*side-2,23,5,8,'#f9af39');
  r(34*side-1,23,2,5,'#fff8bc');
 }
}
function weave(c,x,y,w,h,color){
 const r=brush(c,x-w/2,y-h/2);
 r(0,2,w,h,'#39222d46');
 r(0,0,w,h,ink);r(1,1,w-2,h-2,color);
 for(const u of [3,w-5]){
  r(u,2,2,h-4,cream);
  for(let v=3;v<h;v+=4)r(u<5?-3:w,v,3,2,'#dbb886');
 }
 for(const v of [3,h-5])r(3,v,w-6,2,'#dba364');
 for(let u=10;u<w-6;u+=9){
  r(u,h/2-3,2,6,cream);r(u-2,h/2-1,6,2,cream);
 }
}
export function roomTextiles(c,b){
 const {x,y,nx,ny}=b.entry,accent=fabric[b.index];
 weave(c,x-29*nx,y-29*ny,nx?26:48,nx?48:26,accent);
 const {x:a,y:d,w}=b.bathroom;
 weave(c,a+w-60,d+99,52,20,'#568880');
 for(const f of b.furniture){
  if(f.destroyed||f.y>=b.front)continue;
  if(f.dining&&f.kind==='table'){
   const r=brush(c,f.x,f.y);
   r(-5,-2,f.w+10,f.h+6,'#41263630');
  }
  if(f.kind==='sink'){
   const [u,v]=[[0,1],[-1,0],[0,-1],[1,0]][f.artTurn||0];
   weave(c,f.x+16+u*29,f.y+16+v*29,u?19:38,u?38:19,accent);
  }
 }
}
// The trim lives on the original furniture layer, so a damaged section
// clips its accessories and a person walking behind it remains occluded.
export function furnishings(c,f){
 const i=Number(f.courtKey?.split(':')[1]||0),color=fabric[i];
 const r=brush(c,f.x,f.y);
 if(f.kind==='bed'){
  const v=f.h-37;
  r(3,v,f.w-6,13,'#382734');r(3,v,f.w-6,11,color);
  for(const j of [1,8])r(4,v+j,f.w-8,2,cream);
  for(let u=6;u<f.w-4;u+=7)r(u,v+4,3,3,'#f3b572');
 }
 if(f.kind==='counter'&&!f.dining){
  const x=f.w/2,y=f.h/2-18;
  for(let j=0;j<2;j++){
   const u=x-10+j*11;
   r(u,y-6,8,11,ink);r(u+1,y-5,6,9,j?color:'#ce9552');
   r(u+2,y-3,4,4,cream);r(u,y-7,8,2,'#876148');
  }
 }
 if(f.kind==='dresser'||f.kind==='piano'){
  const v=f.kind==='piano'?-24:-20;
  r(9,v-14,16,16,ink);r(10,v-13,14,13,cream);r(12,v-11,10,9,color);
  r(14,v-8,5,5,'#eab985');r(18,v-10,3,3,'#ffe2be');
  r(29,v-3,19,4,'#473531');r(30,v-5,17,4,'#a85339');r(31,v-8,16,3,'#537d70');
 }
 if(f.kind==='table'&&f.dining){
  const wide=f.w>f.h;
  r(wide?f.w/2-6:1,wide?-16:f.h/2-22,wide?12:f.w-2,wide?f.h:12,color);
  for(const k of [-4,3])r(wide?f.w/2+k:1,wide?-16:f.h/2-16+k,wide?1:f.w-2,wide?f.h:1,cream);
 }
}
export function bakeryMat(c,x,y){
 weave(c,x,y,54,30,'#436156');maple(c,x,y,1);
}
