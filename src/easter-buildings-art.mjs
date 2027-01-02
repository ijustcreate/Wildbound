import {houseRoofGeometry} from './house-roof.mjs';
import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';

const spruce=['#3c342e','#55443a','#775c47','#a47e59','#caa278','#e3bb89'];
const iron=['#273737','#3a4c4b','#576f67','#7b9284','#9eaa8f'];
const stone=['#494940','#68695a','#82806e','#a39a7e','#c5b490'];
const palette={
 'orchard-cottage':{slate:['#3d3949','#544a61','#70637c','#897890','#a8979d'],wall:['#736359','#b19a79','#c4b08e'],sign:'#bf9268'},
 'cocoa-workshop':{slate:['#403538','#55434a','#6d5057','#875f62','#ab806d'],wall:['#665149','#886752','#ad8a68'],sign:'#9d6951'},
 'butterfly-glasshouse':{slate:['#344744','#425d56','#648681','#7a9a91','#aac1af'],wall:['#455b50','#64816d','#92a78d'],sign:'#819c72'},
};
const poly=(c,p,color)=>pixelPolygon(c,p.map(([x,y])=>({x,y})),color);
const line=(c,[x,y],[a,b],color,w=1)=>pixelLine(c,{x,y},{x:a,y:b},color,w);
const rect=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
const mix=(a,b,x)=>[a[0]+(b[0]-a[0])*x,a[1]+(b[1]-a[1])*x];

function straightSlates(c,points,colors){
 const [base,shadow,glint]=colors;
 poly(c,points,base);
 const start=Math.floor(Math.min(...points.map(p=>p[1]))),finish=Math.ceil(Math.max(...points.map(p=>p[1])));
 for(let row=start+4;row<finish-2;row+=5){
  const ends=[];
  for(let i=0;i<points.length;i++){
   const [x,y]=points[i],[a,b]=points[(i+1)%points.length];
   if((y<=row&&b>row)||(b<=row&&y>row))ends.push(x+(a-x)*(row-y)/(b-y));
  }
  if(ends.length!==2)continue;
  const l=Math.ceil(Math.min(...ends))+3,r=Math.floor(Math.max(...ends))-4;
  for(let x=l+(row%3)*3,i=0;x+4<r;x+=13,i++){
   const span=Math.min(r-x,10+i%4);
   rect(c,x,row,span,1,shadow);
   if((row+i)%4===0)rect(c,x+1,row-1,Math.min(6,span-1),1,glint);
  }
 }
}

function roof(c,p,half,glass,workshop){
 const h=glass?56:49,proportion=half*2;
 const geometry=houseRoofGeometry({x:-half+4,y:-h+5,w:proportion-8,h});
 const [nw,ne,se,sw]=geometry.perimeter.map(([x,y])=>[x*.93,y-9]);
 const [a,b]=geometry.ridge.map(([x,y],i)=>[x+(glass?0:workshop?10:-10+i*3),y-9-(glass?4:7)]);
 const farLeft=[nw[0]+4,nw[1]],farRight=[ne[0]-4,ne[1]+2],nearLeft=[sw[0]+1,sw[1]],nearRight=[se[0]-4,se[1]+1];
 const [ink,dim,mid,base,highlight]=p.slate;
 poly(c,[farLeft,farRight,nearRight,[nearRight[0]+1,nearRight[1]+3],[nearLeft[0]-2,nearLeft[1]+4],nearLeft],ink);
 const planes=[[farLeft,farRight,a],[farLeft,a,b,nearLeft],[a,farRight,nearRight,b],[nearLeft,b,nearRight]];
 if(glass){
  for(const [i,plane] of planes.entries())poly(c,plane,[dim,base,mid,base][i]);
  for(const [from,to] of [[farLeft,a],[farRight,a],[nearRight,b],[nearLeft,b],[a,b]])line(c,from,to,highlight,2);
  for(let i=1;i<7;i++){
   const k=i/7,f1=mix(farLeft,a,k),f2=mix(nearLeft,b,k),r1=mix(farRight,a,k),r2=mix(nearRight,b,k);
   line(c,f1,f2,dim,2);line(c,mix(f1,f2,.18),mix(f1,f2,.43),highlight);
   line(c,r1,r2,dim,2);line(c,mix(r1,r2,.35),mix(r1,r2,.55),base);
  }
  line(c,mix(nearLeft,farLeft,.22),mix(b,a,.22),highlight,2);
 }else{
  for(const [i,plane] of planes.entries())straightSlates(c,plane,[[dim,ink,mid],[base,mid,highlight],[dim,ink,mid],[mid,dim,base]][i]);
  line(c,a,b,highlight,2);
  line(c,nearLeft,b,base,2);line(c,nearRight,b,dim,2);
  const cap=a[0]+(workshop?-28:29),capY=(a[1]+b[1])*.5+2;
  rect(c,cap-5,capY-13,12,23,stone[0]);rect(c,cap-4,capY-12,9,20,stone[2]);
  rect(c,cap-4,capY-9,9,1,stone[1]);rect(c,cap-4,capY-4,9,1,stone[1]);rect(c,cap-4,capY+1,9,1,stone[1]);
  rect(c,cap-7,capY-15,16,4,stone[1]);rect(c,cap-7,capY-15,16,1,stone[4]);
 }
 line(c,[nearLeft[0],nearLeft[1]+2],[nearRight[0],nearRight[1]+2],ink,4);
 line(c,nearLeft,nearRight,highlight,2);
}

function windowBay(c,x,y,glass,wide){
 const r=wide/2;
 poly(c,[[x-r-2,y],[x-r-2,y-20],[x-r+3,y-27],[x+r-3,y-27],[x+r+2,y-21],[x+r+2,y]],spruce[0]);
 rect(c,x-r,y-21,wide,19,glass?iron[2]:'#a77958');
 rect(c,x-r+2,y-20,wide-4,16,glass?'#b7c4a6':'#e8bd84');
 rect(c,x-r+2,y-20,wide-4,2,glass?'#cbd1b2':'#f6d39b');
 rect(c,x-1,y-22,2,20,glass?iron[2]:spruce[1]);rect(c,x-r+1,y-12,wide-3,2,glass?iron[3]:spruce[3]);
 rect(c,x-r-3,y-1,wide+6,3,glass?iron[2]:spruce[4]);
 if(glass)line(c,[x-r+3,y-12],[x-2,y-19],'#d8d4ac');
}

function sillAndPortal(c,half,door,glass){
 const floor=24;
 poly(c,[[-half,floor-2],[-half+3,floor-7],[half-3,floor-7],[half,floor+2],[half-3,floor+6],[-half+6,floor+6]],stone[1]);
 for(let x=-half+4,i=0;x<half-5;x+=10,i++){
  rect(c,x,floor-4,9,3,stone[i%2+2]);rect(c,x+1,floor-4,7,1,stone[4]);rect(c,x+9,floor,1,3,stone[0]);
 }
 poly(c,[[-door-2,floor+1],[-door-2,floor-20],[-door+2,floor-28],[-door+7,floor-32],[door-7,floor-32],
  [door-2,floor-26],[door+2,floor-21],[door+2,floor+1]],spruce[0]);
 poly(c,[[-door+1,floor],[-door+1,floor-21],[-door+5,floor-27],[-door+9,floor-29],[door-8,floor-29],
  [door-4,floor-25],[door-1,floor-20],[door-1,floor]],glass?iron[3]:spruce[4]);
 rect(c,-door+4,floor-20,door*2-8,20,'#262f2b');
 rect(c,door-5,floor-21,4,20,glass?iron[4]:spruce[3]);rect(c,door-3,floor-19,1,14,stone[4]);
 rect(c,-door-1,floor,door*2+2,2,stone[4]);rect(c,-door-4,floor+4,door*2+8,2,stone[2]);
}

function paintBuilding(c,kind){
 const glass=kind==='butterfly-glasshouse',workshop=kind==='cocoa-workshop',p=palette[kind];
 const h=glass?55:49,half=glass?56:46,door=glass?16:14,top=24-h,left=-half,right=half;
 poly(c,[[left-3,10],[right+14,9],[right+23,20],[right+17,34],[left-9,35],[left-13,24]],'#293d3356');
 poly(c,[[left-2,top],[right+1,top-2],[right+10,top-5],[right+10,17],[right,24],[left-2,24]],spruce[0]);
 poly(c,[[left,top+1],[right,top],[right,24],[left,24]],p.wall[1]);
 poly(c,[[right,top],[right+8,top-4],[right+8,18],[right,24]],p.wall[0]);
 for(let y=top+6;y<22;y+=6){
  for(const [i,[low,high]] of [[left+3,-door-4],[door+4,right-2]].entries()){
   rect(c,low,y,high-low,1,p.wall[0]);
   rect(c,low+4+(y+i+72)%13,y+1,Math.min(high-low-6,12),1,p.wall[2]);
  }
 }
 for(const x of [left+1,right-5,-door-5,door+2]){rect(c,x,top+2,4,h-8,spruce[1]);rect(c,x+1,top+2,1,h-8,spruce[4]);}
 if(glass){
  for(const x of [-43,-29,29,43])windowBay(c,x,7,true,9);
 }else{
  windowBay(c,-28,8,false,16);windowBay(c,29,8,false,workshop?19:16);
 }
 roof(c,p,half,glass,workshop);
 sillAndPortal(c,half,door,glass);
 const fixture=glass?24:-21;
 rect(c,fixture-3,-7,7,8,spruce[1]);rect(c,fixture-2,-6,5,5,'#d4a168');
 rect(c,fixture,-5,2,4,'#ffe3a2');
 rect(c,-10,-15,21,7,spruce[1]);rect(c,-9,-14,19,5,p.sign);
 rect(c,-3,-13,7,3,glass?'#c3ceaa':workshop?'#d9b288':'#e1c2a2');
}

const caches=new Map();
export function drawEasterBuildingExterior(c,kind){
 let sprite=caches.get(kind);
 if(!sprite){
  sprite=typeof OffscreenCanvas==='function'?new OffscreenCanvas(160,150):document.createElement('canvas');
  sprite.width=160;sprite.height=150;
  const pen=sprite.getContext('2d');pen.translate(72,108);paintBuilding(pen,kind);caches.set(kind,sprite);
 }
 c.imageSmoothingEnabled=false;c.drawImage(sprite,-72,-108);
}
