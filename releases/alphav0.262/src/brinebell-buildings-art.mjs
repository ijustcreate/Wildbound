import {shopSign} from './brinebell-room-art.mjs';
import {workshop,noise,raster,timber,stone,iron,copper,clay} from './brinebell-pixel-workshop.mjs';
const slate=['#34424b','#49596a','#657988','#8b99a2','#b2babb'];
const straw=['#665037','#927044','#ba914f','#d9b96f','#f3d491'];
const charcoal=['#373b3a','#535650','#72746a','#94958a','#b4b3a0'];
const roofs={orchard:straw,croft:straw,bakery:clay,inn:clay,fish:clay,ferry:clay,herbs:copper,marsh:copper,chapel:copper,hall:slate,boats:slate,cooper:straw,nets:charcoal,forge:charcoal};
const cache=new Map();
const modelScale=1.6;
function roofPlane(c,pts,p,side,thatch){
 const b=workshop(c,modelScale,modelScale);b.poly(pts,p[0]);c.save();c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x*modelScale,y*modelScale):c.moveTo(x*modelScale,y*modelScale));c.closePath();c.clip();
 const minX=Math.floor(Math.min(...pts.map(a=>a[0]))),maxX=Math.ceil(Math.max(...pts.map(a=>a[0]))),minY=Math.floor(Math.min(...pts.map(a=>a[1]))),maxY=Math.ceil(Math.max(...pts.map(a=>a[1])));
 for(let y=minY-3,row=0;y<=maxY;y+=thatch?5:6,row++){
  const offset=row%2?4:0;
  for(let x=minX-10+offset;x<=maxX+5;x+=thatch?5:9){
   const n=noise(x,y,3),light=side===0?2:side===1?1:2;
   b.r(x,y,thatch?6:10,thatch?6:7,p[light]);
   if(thatch){b.l(x+2,y-1,x+(side===1?4:0),y+5,p[n>.65?3:1]);if(n>.5)b.r(x,y+4,2,1,p[3]);}
   else {b.r(x+1,y+1,7,4,p[Math.min(4,light+(n>.38?1:0))]);b.r(x+2,y+1,4,1,p[side===1?2:3]);b.r(x+6,y+4,2,1,p[1]);b.r(x+5,y+5,4,1,p[0]);}
  }
 }
 c.restore();for(let i=0;i<pts.length;i++)b.l(...pts[i],...pts[(i+1)%pts.length],p[0]);
}
function window(b,x,y,glow,arch=false){
 b.r(x-9,y-14,19,21,timber[0]);b.r(x-7,y-13,15,17,glow?'#d9a55d':'#65817c');b.r(x-6,y-12,5,7,glow?'#ffe6a4':'#a7c5b7');
 b.r(x-1,y-13,2,17,timber[1]);b.r(x-7,y-5,15,2,timber[1]);b.r(x-10,y+5,21,3,timber[3]);if(arch)b.oval(x,y-14,8,3,timber[2]);
}
function chimney(b,x,y,h){b.box(x,y,14,h,stone);for(let j=7;j<h-4;j+=5){b.r(x+1,y-h+j,11,1,stone[1]);b.r(x+(j%2?4:9),y-h+j+1,1,4,stone[1]);}b.box(x-2,y-h+6,18,9,stone);b.r(x+2,y-h-1,10,3,stone[0]);}
function roof(c,x,y,w,h,p,thatch=false){
 const b=workshop(c,modelScale,modelScale),left=x-4,right=x+w+4,top=y-40,bottom=y+h-25;
 const rise=Math.min(w*.22,Math.max(13,h*.35)),cy=top+(bottom-top)*.43,lo=left+rise,hi=right-rise;
 b.r(left+3,bottom+1,right-left-2,4,timber[0]);
 roofPlane(c,[[left,top],[right,top],[hi,cy],[lo,cy]],p,1,thatch);
 roofPlane(c,[[left,top],[lo,cy],[left,bottom]],p,0,thatch);
 roofPlane(c,[[right,top],[right,bottom],[hi,cy]],p,1,thatch);
 roofPlane(c,[[left,bottom],[lo,cy],[hi,cy],[right,bottom]],p,2,thatch);
 for(const [ax,ay,bx,by] of [[left,top,lo,cy],[right,top,hi,cy],[left,bottom,lo,cy],[right,bottom,hi,cy],[lo,cy,hi,cy]]){
  b.l(ax,ay,bx,by,p[0],3);b.l(ax,ay-1,bx,by-1,p[3],2);
  const n=Math.hypot(bx-ax,by-ay);for(let u=2;u<n;u+=7)b.r(ax+(bx-ax)*u/n,ay+(by-ay)*u/n-1,2,2,p[1]);
 }
}
function facade(c,x,y,w,h,door,site,night){
 const b=workshop(c,modelScale,modelScale),base=y+h;
 b.box(x,base,w,37,site==='forge'||site==='chapel'?stone:['#423b31','#806954','#bba882','#e2d2a8','#f0dfb1']);
 b.r(x+2,base-4,w-4,5,stone[1]);for(let z=0;z<w-4;z+=9)b.r(x+3+z,base-4,7,2,stone[3]);
 for(let k=4;k<w-3;k+=33){b.r(x+k,base-34,3,30,timber[1]);if(k+27<w-4)b.l(x+k+3,base-7,x+k+28,base-29,timber[2],2);}
 for(let k=20;k<w-12;k+=47)if(Math.abs(x+k-door)>31){
  const mid=x+k;
  window(b,mid,base-13,night,site==='chapel');
  for(const side of [-1,1]){
   const sx=mid+(side<0?-14:10),shutter=roofs[site]||slate;
   b.r(sx,base-22,5,15,shutter[0]);b.r(sx,base-22,4,14,shutter[2]);b.r(sx,base-22,1,14,shutter[3]);
   for(const dy of [10,19])b.r(sx,base-dy,4,1,timber[1]);
  }
  if(['herbs','orchard','inn','hall','chapel','bakery','ferry'].includes(site)){
   b.box(mid-11,base-3,23,6);
   for(let t=-11;t<=10;t+=2){
    const yy=base-9+Math.cos(t*3)*2,petal=site==='herbs'?'#ba92d2':site==='hall'?'#88bdcd':'#db7962';
    b.oval(mid+t,yy,2,2,'#435b37');b.r(mid+t-1,yy-2,2,1,'#99ac57');
    if(t%3)b.r(mid+t,yy-3,2,2,petal);b.r(mid+t,yy-4,1,1,'#eed098');
   }
  }
 }
 if(door<x||door>x+w)return;
 b.box(door-11,base,22,30,timber);b.oval(door,base-24,10,6,timber[0]);b.r(door-7,base-24,15,23,timber[2]);
 for(let j=-6;j<8;j+=4)b.r(door+j,base-23,1,22,timber[1]);b.r(door+4,base-12,2,2,'#efc275');b.r(door-12,base,25,3,stone[4]);
 if(site==='forge'){
  b.r(door-7,base-19,15,17,'#473326');b.oval(door,base-17,7,5,'#413129');
  b.oval(door,base-6,7,5,'#95502c');b.flame(door-2,base-4,.57);b.flame(door+3,base-5,.42);
  b.r(door-9,base-2,19,2,'#c37d43');
 }
 shopSign(b,site,door-19,base-13);
 b.r(door+14,base-22,5,8,timber[0]);b.r(door+15,base-21,3,4,night?'#ffdf85':'#cca95e');b.r(door+13,base-24,7,2,iron[1]);
}
function gable(b,x,y,w,h,p,chapel){b.poly([[x-w,y],[x,y-h],[x+w,y]],timber[0]);b.poly([[x-w+3,y-2],[x,y-h+3],[x+w-3,y-2]],p[3]);b.l(x-w,y,x,y-h,p[4],2);b.l(x,y-h,x+w,y,p[1],3);if(chapel){b.l(x,y-h-11,x,y-h+2,'#c9b773',3);b.l(x-5,y-h-6,x+5,y-h-6,'#c9b773',3);}else b.oval(x,y-5,3,2,'#ac894e');}
function tower(c,w,h,night){
 const b=workshop(c,modelScale,modelScale),cx=Math.round(w/2),rx=Math.floor(w*.45);
 const light=night?'#ffe9a4':'#e5bd73';
 // Curved courses of salt-stained granite, with the door at the surveyed sill.
 b.oval(cx,h-5,rx+3,11,'#23343777');
 for(let row=0;row<14;row++){
  const y=h-81+row*6,base=row===13;
  for(let i=0;i<15;i++){
   const angle=n=>Math.PI*(Math.min(14,n)/14-.5);
   const a=angle(i-(row%2)*.5),z=angle(i+1-(row%2)*.5);
   const x=Math.round(cx+Math.sin(a)*(rx+base*2)),end=Math.round(cx+Math.sin(z)*(rx+base*2));
   const off=Math.round(10*Math.cos((a+z)/2))-11,n=noise(row,i);
   if(x>=end)continue;
   b.r(x,y+off,end-x,8,stone[0]);
   b.r(x,y+off,end-x-1,6,stone[(i>9||base?1:2)+(n>.67?1:0)]);
   b.r(x,y+off,end-x-2,1,stone[i>9?2:3]);
   if(n<.4)b.r(x+1,y+off+3,2,1,stone[1]);
  }
 }
 for(const side of [-1,1]){
  const x=cx+side*31;
  window(b,x,h-31,night,true);
  b.r(x-11,h-23,23,3,stone[0]);b.r(x-10,h-23,20,1,stone[4]);
 }
 b.oval(cx,h-21,13,12,stone[4]);b.oval(cx,h-20,11,11,timber[0]);
 b.r(cx-11,h-20,23,21,timber[0]);
 for(let i=-9;i<=9;i+=3){
  const top=h-20-Math.round(Math.sqrt(84-i*i));
  b.r(cx+i,top,2,h-top-1,timber[i<4?2:1]);
 }
 for(const v of [6,19])b.r(cx-9,h-v,19,2,iron[0]);
 b.r(cx+5,h-13,2,3,'#ecba68');b.r(cx-14,h,29,3,stone[4]);
 // Staggered copper shingles follow the curve, leaving room for a lantern gallery.
 for(let row=9;row>=0;row--){
  const rad=13+row*5,top=h-127+row*6;
  b.oval(cx,top,rad,3+row,copper[0]);
  for(let i=-rad+1;i<rad-2;i+=6){
   const v=top+Math.round((3+row)*Math.sqrt(1-(i/rad)**2));
   const shade=(i>rad*.35?1:2)+(noise(i,row)>.78?1:0);
   b.r(cx+i,v-4,6,6,copper[0]);b.r(cx+i,v-4,5,5,copper[shade]);b.r(cx+i,v,4,1,copper[shade+1]);
  }
 }
 for(let x=-55;x<=55;x++){
  const y=h-64+Math.round(11*Math.sqrt(1-(x/56)**2));
  b.r(cx+x,y,1,4,iron[0]);b.r(cx+x,y,1,1,copper[3]);
 }
 for(let x=-50;x<=50;x+=10){
  const y=h-63+Math.round(11*Math.sqrt(1-(x/58)**2));
  b.r(cx+x,y,3,5,timber[0]);b.r(cx+x,y,2,2,timber[3]);
 }
 b.r(cx-14,h-145,29,23,iron[0]);
 for(let i=-10;i<12;i+=8){
  b.r(cx+i,h-143,5,16,light);b.r(cx+i,h-141,2,10,'#fff4bd');b.r(cx+i,h-135,5,1,timber[1]);
 }
 for(const y of [h-146,h-125]){b.r(cx-17,y,35,4,iron[0]);b.r(cx-16,y,33,1,timber[4]);}
 b.poly([[cx-17,h-146],[cx,h-159],[cx+18,h-146]],copper[0]);
 b.poly([[cx-13,h-147],[cx,h-157],[cx+4,h-147]],copper[3]);
 b.r(cx-1,h-165,3,9,timber[1]);b.oval(cx,h-165,3,3,'#d6ab5c');
 for(const side of [-1,1]){
  const x=cx+side*16;
  b.r(x-3,h-21,7,10,iron[0]);b.r(x-2,h-20,4,6,'#ef9c43');b.r(x-1,h-20,2,5,'#ffec99');
  b.r(x-4,h-23,9,3,copper[0]);b.r(x-2,h-24,4,2,copper[3]);
 }
}
function make(h,night){
 const scale=modelScale,margin=12,lift=78,w=h.base.w/scale,ht=h.base.h/scale;
 const image=raster((w+margin*2)*scale,(ht+lift+16)*scale,c=>{
  c.translate(Math.round(margin*scale),Math.round(lift*scale));const b=workshop(c,modelScale,modelScale),d=(h.x-h.base.x)/scale,style=h.key,p=roofs[style]||slate;
  if(style==='beacon'){tower(c,w,ht,night);return;}
  const pieces=h.floors.map(f=>({x:(f.x-h.base.x)/scale,y:(f.y-h.base.y)/scale,w:f.w/scale,h:f.h/scale}));
  for(const [i,f] of pieces.entries()){
   const door=style==='inn'&&i===0?-100:d;
   facade(c,f.x,f.y,f.w,f.h,door,style,night);roof(c,f.x,f.y,f.w,f.h,p,['orchard','croft'].includes(style));
  }
  if(['hall','cooper','forge','chapel'].includes(style))gable(b,d,ht-23,style==='hall'?22:17,style==='chapel'?23:15,p,style==='chapel');
  if(style==='chapel'){
   // Timber porch over the entrance and a small stained-glass rose.
   gable(b,d,ht-24,31,32,copper,false);
   b.oval(d,ht-36,8,8,timber[0]);b.oval(d,ht-36,6,6,'#437988');
   for(const dx of [-3,3])for(const dy of [-3,3])b.r(d+dx-1,ht-37+dy,3,3,'#f5d59a');
   b.r(d-1,ht-40,2,9,iron[0]);b.r(d-5,ht-37,10,2,iron[0]);
   for(const dx of [-18,18]){
    b.beam(d+dx,ht-27,d+dx,ht,4);b.box(d+dx-4,ht+1,9,6,stone);
    b.beam(d+dx,ht-17,d+dx*.5,ht-26,2);
   }
   for(const x of [w*.25,w*.74]){b.l(x,-49,x,-36,'#d2c98e',3);b.l(x-4,-44,x+4,-44,'#d2c98e',3);}}
  else chimney(b,style==='fish'||style==='nets'?w*.76:w*.18,style==='forge'?ht*.40:-14,style==='forge'?48:25);
  if(style==='bakery'){const cx=w-7,y=ht-9;b.oval(cx,y,16,13,stone[0]);b.oval(cx,y-2,15,13,stone[3]);b.oval(cx,y+2,9,8,stone[1]);b.r(cx-7,y,14,7,'#4b372a');b.flame(cx,y+6,.58);}
  if(style==='marsh'){for(const x of [3,w-8]){b.beam(x,ht-4,x,ht+10,4);b.beam(x+4,ht+10,x+12,ht-7,2);}}
 });return {image,x:h.base.x-margin*scale,y:h.base.y-lift*scale,scale};
}
export function drawHarborBuilding(c,h,night=false){
 const key=[h.key,h.base.w,h.base.h,night].join(',');let item=cache.get(key);if(!item){item=make(h,night);cache.set(key,item);}
 c.save();c.imageSmoothingEnabled=false;
 c.drawImage(item.image,h.base.x-12*item.scale,h.base.y-78*item.scale,item.image.width,item.image.height);c.restore();
}
