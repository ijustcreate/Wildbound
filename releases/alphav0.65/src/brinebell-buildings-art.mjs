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
 const b=workshop(c,modelScale,modelScale),cx=w/2,rx=w*.46,cy=h-23;
 b.oval(cx,cy,rx,18,stone[1]);for(let y=cy-32;y<cy;y+=5){for(let x=-rx;x<rx;x+=9){const off=Math.round(12*Math.sqrt(Math.max(0,1-(x/rx)**2)));b.r(cx+x,y+off,9,5,stone[1]);b.r(cx+x+1,y+off,7,4,stone[x>0?2:3]);}}
 b.oval(cx,cy-32,rx,15,stone[0]);b.oval(cx,cy-34,rx-3,14,stone[3]);
 for(let k=0;k<12;k++){const ang=i=>Math.PI*2*i/12;const pt=i=>[cx+Math.cos(ang(i))*(rx-4),cy-41+Math.sin(ang(i))*16];b.poly([[cx,cy-83],pt(k),pt(k+1)],copper[k<5?3:k>=9?2:1]);b.l(cx,cy-83,...pt(k),'#b8a06c',2);}
 b.oval(cx,cy-84,4,4,'#e9be75');window(b,cx,cy+1,night);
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
  if(style==='chapel'){for(const x of [w*.25,w*.74]){b.l(x,-49,x,-36,'#d2c98e',3);b.l(x-4,-44,x+4,-44,'#d2c98e',3);}}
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
