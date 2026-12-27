import {head,coat,glove,legs,boot,pen} from './atelier-pixels.mjs';
import {pieces} from './atelier-sets.mjs';
import {humanoidChestFrame} from './default-explorer-art.mjs';

const drawings={head, chest:coat, gloves:glove, pants:legs, feet:boot};
const cache=new Map();
function cached(key,build){
 if(!cache.has(key))cache.set(key,build());
 return cache.get(key);
}
function raster(sprite,width,height,lookup){
 const data=[];
 for(let y=0;y<height;y++)for(let x=0;x<width;x++)data.push(lookup(x,y));
 return {data,w:width,h:height,palette:sprite.palette};
}
function at(sprite,x,y){
 if(x>=0&&x<sprite.w&&y>=0&&y<sprite.h)return sprite.data[Math.floor(y)*sprite.w+Math.floor(x)];
}
function ink(sprite,dye){
 if(!/^#[0-9a-f]{6}$/i.test(dye))return sprite.palette;
 const result={...sprite.palette};
 for(const k of '01234')result[k]='#'+result[k].slice(1).match(/../g).map((v,i)=>
   Math.round(parseInt(v,16)*.65+parseInt(dye.slice(i*2+1,i*2+3),16)*.35).toString(16).padStart(2,'0')).join('');
 return result;
}
// Canvas output keeps subcell detail. The editor and collision pens need
// integer rectangles at native resolution, including the silhouette edge.
function paint(c,sprite,x,y,w,h,dye){
 const palette=ink(sprite,dye);
 x=Math.round(x);y=Math.round(y);w=Math.max(1,Math.round(w));h=Math.max(1,Math.round(h));
 if(c.drawImage && c.save && typeof document!=='undefined'){
  if(!sprite.canvas||sprite.dye!==dye){
   const v=document.createElement('canvas');v.width=sprite.w;v.height=sprite.h;
   const ctx=v.getContext('2d');
   sprite.data.forEach((a,i)=>{if(a){ctx.fillStyle=palette[a];ctx.fillRect(i%sprite.w,Math.floor(i/sprite.w),1,1)}});
   sprite.canvas=v;sprite.dye=dye;
  }
  c.save();c.imageSmoothingEnabled=false;c.drawImage(sprite.canvas,x,y,w,h);c.restore();
 }else{
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const a=at(sprite,(i+.5)*sprite.w/w,(j+.5)*sprite.h/h);
   if(a){c.fillStyle=palette[a];c.fillRect(x+i,y+j,1,1)}
  }
 }
 return true;
}
export function atelierIcon(c,id,size){
 const piece=pieces[id];if(!piece)return false;
 const {slot,index}=piece;
 const sprite=cached('icon'+id,()=>{
  const src=drawings[slot](index,false);
  return slot==='head'?raster(src,32,32,(x,y)=>at(src,(x-2.5)*32/26,(y+.5)*40/32)):src;
 });
 return paint(c,sprite,0,0,size,size);
}

function hood(s,d){
 const front=head(s,true);
 if(!d)return front;
 const view=Math.min(d,8-d),sign=d>4?1:-1;
 // Side panels replace the face aperture as the skull turns away.
 const side=pen(s,32,40);
 const {p,l,star}=side;
 p('0',2,20,7,14,15,11,24,13,29,19,30,30,26,36,17,38,6,35,1,29);
 p('1',2,21,7,14,18,12,27,16,29,26,23,33,14,36,4,30);
 if(s===0){
  p('2',3,21,10,14,18,13,11,20,6,29);
  l('3',4,21,8,17,11,16);l('0',13,24,16,32,21,25);
  l('d',3,30,15,36,28,30);star(16,30,2);
 }else if(s===1){
  for(const [x,y] of [[3,20],[19,20],[11,23],[4,14],[18,14],[11,13]]){
   p('0',x,y,x+9,y,x+5,y+11);
   p('2',x,y,x+8,y,x+4,y+8);l('3',x+1,y+1,x+4,y+6);
  }
 }else{
  p('2',3,19,9,13,20,12,26,16,28,26,22,31,8,30,3,25);
  p('3',4,20,10,14,15,13,9,27,5,25);
  l('4',5,20,8,16,11,15);l('1',3,26,14,30,28,26);
  l('d',4,30,15,34,27,30);l('3',10,32,15,33,22,31);
 }
 const back=side.finish();
 return raster(front,32,40,(x,y)=>{
  const u=sign<0?x:31-x;
  if(view>=3){
   if(y<13)return at(front,x,y);
   if(s===2&&y<=20&&(x<8||x>23))return at(front,x,y)||at(back,x,y);
   if(view===3&&u<5&&y<24)return at(front,x,y);
   return at(back,x,y);
  }
  const offset=view===1?4:8;
  if(y<13)return at(front,x,y);
  // At a quarter turn the far fold curves inward under the cheek.
  // Keep a continuous dark lining from the brow to the collar.
  if(view===1&&y>=21&&u<12){
   const edge=y<28?2:y<31?3:y<33?4:y<35?6:8;
   if(y>36||u<edge)return null;
   if(u===edge)return 'k';
   if(u<edge+3)return u===edge+1?'1':'0';
   return null;
  }
  if(s===2&&y<20&&u>23)return at(front,x,y)||at(back,x,y);
  if(u<(view===1?20:14)){
   const sx=x-sign*Math.min(offset,y-12);
   if(view===2&&y>21&&u<13)return null;
   if(u<2&&y>16)return null;
   return at(front,sx,y);
  }
  return at(back,x,y);
 });
}
export function atelierHead(c,id,h,d,dye){
 const s=pieces[id]?.index;if(s==null)return false;
 return paint(c,cached(id+d,()=>hood(s,d)),h.x-7,h.y-10,14,16,dye);
}

function garment(s,slot,d){
 const view=Math.min(d,8-d);
 const front=drawings[slot](s);
 if(!view)return front;
 const reverse=pen(s);
 const {p,l,pair,star}=reverse;
 if(slot==='chest'){
  p('1',3,14,6,7,11,4,20,4,27,8,28,14,22,16,23,26,15,28,8,26,9,15);
  pair(()=>{
   p('2',3,13,6,8,12,6,9,13);l('3',5,11,8,8,11,7);
   l('0',9,16,12,19,14,22);
  });
  p(s===1?'s':'2',6,7,15,9,24,7,16,16);
  l(s===1?'t':'e',7,7,15,10,23,7);
  if(!s)star(16,15,3);
  if(s===2){l('4',9,13,15,18,22,13);l('d',9,17,15,21,22,17)}
  l('g',9,22,15,23,22,22);l('i',9,23,15,24,22,23);
 }else{
  p('1',8,4,23,4,25,14,17,16,14,16,6,14);
  l('g',8,6,23,6);l('i',8,7,23,7);
  pair(()=>{p('0',7,8,15,10,12,21,5,19);p('2',8,9,14,10,8,17);l('d',6,18,12,20)});
 }
 const rear=reverse.finish();
 return raster(front,32,32,(x,y)=>{
  const u=d<4?x:31-x;
  if(view>=3)return at(rear,x,y);
  const n=view===1?5:11;
  return u<32-2*n?at(front,x+(d<4?n:-n),y):at(rear,x,y);
 });
}
// Map a fitted panel to the projected axis of the bone. Canvas uses the
// native subpixels, while recording pens sample the same transformed grid.
function panel(c,sprite,a,b,width,top,bottom,dye){
 const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);
 const height=Math.max(3,length+bottom-top);
 const angle=length<.1?0:Math.atan2(-dx,dy);
 if(c.save&&c.rotate&&c.drawImage){
  c.save();
  try{
   c.translate(a.x,a.y);c.rotate(angle);
   c.scale(width/sprite.w,height/sprite.h);
   return paint(c,sprite,-sprite.w/2,top*sprite.h/height,sprite.w,sprite.h,dye);
  }finally{c.restore()}
 }
 const cos=Math.cos(angle),sin=Math.sin(angle),palette=ink(sprite,dye);
 const extent=Math.ceil(height+width/2+Math.abs(top));
 for(let y=-extent;y<=extent;y++)for(let x=-extent;x<=extent;x++){
  const u=(x+.5)*cos+(y+.5)*sin,v=(y+.5)*cos-(x+.5)*sin;
  const cell=at(sprite,(u/width+.5)*sprite.w,(v-top)*sprite.h/height);
  if(cell){c.fillStyle=palette[cell];c.fillRect(Math.round(a.x)+x,Math.round(a.y)+y,1,1)}
 }
 return true;
}
export function atelierSleeve(c,id,shoulder,elbow,d,side,dye){
 const s=pieces[id].index;
 const left=(side==='L')!==(d>=3&&d<=5);
 const sleeve=cached(id+'-sleeve-'+left,()=>{
  const src=coat(s);
  return raster(src,12,14,(x,y)=>at(src,left?x:20+x,y+5));
 });
 const end={x:shoulder.x+(elbow.x-shoulder.x)*.55,y:shoulder.y+(elbow.y-shoulder.y)*.55};
 return panel(c,sleeve,shoulder,end,6,-1.6,.5,dye);
}
export function atelierThigh(c,id,hip,knee,d,side,dye){
 const s=pieces[id].index;
 const left=(side==='L')!==(d>=3&&d<=5);
 const part=cached(id+'-thigh-'+left+'-'+(d>=3&&d<=5),()=>{
  const src=garment(s,'pants',d>=3&&d<=5?4:0);
  return raster(src,14,22,(x,y)=>at(src,x+(left?2:16),y+8));
 });
 return panel(c,part,hip,knee,s===0?6.6:5.7,-1,s===2?1:0,dye);
}
export function atelierBody(c,id,p,d,dye){
 const piece=pieces[id];if(!piece)return false;
 const {slot,index}=piece;
 const cloth=cached(id+d,()=>garment(index,slot,d));
 const hip=p.pelvis;
 if(slot==='pants'){
  const belt=cached(id+'-belt-'+d,()=>raster(cloth,20,8,(x,y)=>at(cloth,x+6,y+2)));
  const width=Math.round(Math.min(11,Math.max(7,Math.abs(p.hipL.x-p.hipR.x)+5)));
  return paint(c,belt,hip.x-width/2,hip.y-2,width,4,dye);
 }
 // The inventory coat includes a display belt. The worn waist is supplied
 // by the pelvis layer, so end the bodice above that second buckle.
 const bodice=cached(id+'-chest-'+d,()=>raster(cloth,32,21,(x,y)=>at(cloth,x,y)));
 const frame=humanoidChestFrame(p,d);
 return panel(c,bodice,p.chest,hip,frame.width*2+3,-3,0,dye);
}
function extremity(s,slot,d,side){
 const foot=slot==='feet',rear=d>=3&&d<=5;
 const part=pen(s,14,18);
 const {p,l,d:dot}=part;
 if(foot){
  p('g',5,2,11,2,11,16,1,16,1,14,5,11);
  p(s===2?'2':'i',2,14,6,11,10,12,10,14);
  l(s===2?'4':'j',3,13,6,12,8,12);
  p('1',4,1,11,1,10,11,5,10);p('2',5,2,9,3,7,10);
  l('3',5,3,6,8);l(s===1?'t':'e',4,3,8,5,11,3);
  l(s===1?'i':'d',5,10,9,12);
  if(s===2&&!rear)dot('v',7,6);
 }else{
  // A closed hand reads at gameplay size. Keep finger detail on the icon.
  p(s===2?'1':'h',3,7,9,7,11,10,11,12,9,12,8,14,4,14,2,12,2,9);
  p(s===2?'2':'i',3,8,8,8,9,10,7,12,3,12);
  l(s===2?'3':'j',3,9,3,11);
  p('1',1,2,11,2,10,7,3,7);
  p('2',2,2,9,2,8,5,3,5);
  l(s===1?'t':'e',3,6,9,6);
 }
 const source=part.finish();
 const right=foot?(d%4?d>4:(side==='L')!==rear):(side==='R')!==rear;
 return raster(source,14,18,(x,y)=>at(source,right?13-x:x,y));
}
export function atelierLimb(c,id,h,d,side,dye){
 const piece=pieces[id];if(!piece)return false;
 const foot=piece.slot==='feet';
 const sprite=cached(id+d+side,()=>extremity(piece.index,piece.slot,d,side));
 return paint(c,sprite,foot?h.x-3:h.x-2.5,foot?h.y-6:h.y-4,foot?7:5,foot?9:7,dye);
}
