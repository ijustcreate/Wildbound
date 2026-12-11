import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';

const ink='#413430';
const linen='#dfc7a0';
const darkLinen='#a78d73';
const front=[1,.76,.34,0,0,0,.34,.76];
const rear=[0,0,.12,.73,1,.73,.12,0];
const turn=[0,-1,-1,-1,0,1,1,1];
const pixel=(c,color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
const line=(c,color,x,y,a,b,width=1)=>pixelLine(c,{x,y},{x:a,y:b},color,width);
const poly=(c,color,points)=>pixelPolygon(c,points.map(([x,y])=>({x,y})),color);

export function drawEasterBodice(c,p,d,costume){
 const x=p.chest.x,y=p.chest.y,waist=p.pelvis.y;
 const width=Math.max(3.8,Math.abs(p.shoulderL.x-p.shoulderR.x)*.51+1);
 const seam=x+turn[d]*(front[d]<.5?2.5:1);
 if(costume==='orchard'){
  poly(c,'#965d46',[[x-width,y-1],[x-2.5,y-3],[x+3,y-3],[x+width,y],[x+width-1,waist+.5],
   [x-1,waist+2],[x-width+1,waist]]);
  if(front[d]>.25){
   poly(c,linen,[[seam-2.6,y-2],[seam+2.4,y-2],[seam+1.5,y+3],[seam+1.4,waist],[seam-1.8,waist]]);
   poly(c,'#c68a66',[[seam-2.7,y-3],[seam-4.5,y],[seam-1.4,y+3],[seam-2.2,y+1]]);
   poly(c,'#b97754',[[seam+2.2,y-3],[seam+4.3,y-.1],[seam+1.2,y+3],[seam+1.6,y+.65]]);
   pixel(c,'#a4694a',seam+2.3,y+4,3,1);
   pixel(c,'#f0d2b3',seam+3.1,y+2,1,1);pixel(c,'#869266',seam+3.25,y+3,1,1);
  }else{
   line(c,'#ac7257',x-width+1,y+.3,x+width-1,y+1,1);
   line(c,'#80523c',x-width+1,waist-1,x+width-1,waist-1,1);
  }
  line(c,'#654c3e',x-width+1,waist,x+width-1,waist,1);
  return;
 }
 if(costume==='chocolate'){
  if(front[d]>.25){
   const half=width*(front[d]>.5?.68:.55);
   line(c,'#664534',x-width+1,y-2,seam-half+.1,y+4,2);
   if(front[d]>.52)line(c,'#765341',x+width-1,y-2,seam+half-.25,y+4,2);
   poly(c,'#5e4035',[[seam-half,y+2],[seam+half,y+2],[seam+half+1,waist],[seam-half-1,waist+1]]);
   poly(c,'#775143',[[seam-half+.6,y+2.7],[seam+half-1,y+2.7],[seam+half,waist-.22],[seam-half,waist+.6]]);
   pixel(c,'#be905c',seam-1,y+4,3,2);
   pixel(c,'#6f8659',seam-.4,y+3,1,1);
  }else{
   line(c,'#745343',x-width+1,y-2,x+width-2,waist,2);
   line(c,'#594137',x+width-1,y-2,x-width+2,waist,2);
   pixel(c,'#b58455',x-.55,y+4,2,1);
  }
  line(c,'#9c6b4e',x-width+.6,waist,x+width-.6,waist,2);
  return;
 }
 if(costume==='ranger'){
  poly(c,'#4e5b44',[[x-width,y-1],[x-2.5,y-3],[x+2.6,y-3],[x+width,y-.1],[x+width-.55,waist+.5],[x-width+.7,waist+.5]]);
  poly(c,'#687451',[[x-width+1,y-.4],[x-2.6,y-2.3],[x+2.7,y-2.2],[x+width-1,y+.2],[x+width-1.2,waist-.7],
   [x-width+1.35,waist-.07]]);
  if(front[d]>.2){
   poly(c,linen,[[seam-1.55,y-.6],[seam+1.75,y-.4],[seam+1.3,waist-.7],[seam-1.05,waist-.5]]);
   line(c,'#9b7690',seam-3,y-2.8,seam+2.2,y-1,2);
   poly(c,'#a986a0',[[seam+.6,y-.6],[seam+1.8,y-.55],[seam+2.8,y+3.2],[seam+1.23,y+3.1],[seam+.35,y+1.5]]);
   pixel(c,'#515844',seam-4,waist-3,3,2);
   pixel(c,'#dacaaa',seam+2.9,y+3.1,2,1);
  }else{
   const mark=y+3;
   pixel(c,'#d2c6a1',seam-3,mark-1,2,2);pixel(c,'#d2c6a1',seam+1,mark-1,2,2);
   pixel(c,'#b6ac8c',seam-2,mark+1,4,1);pixel(c,'#8c795e',seam-.2,mark-.7,1,3);
  }
  line(c,'#564536',x-width+.5,waist,x+width-.55,waist,1);
 }
}

export function drawEasterApron(c,p,d){
 const x=p.pelvis.x,y=p.pelvis.y,fr=front[d],side=turn[d],hem=y+9;
 if(fr>.25){
  poly(c,ink,[[x-5.5,y],[x+4.6,y-.3],[x+5.4,hem],[x-4.9,hem+1],[x-6,hem-.8]]);
  poly(c,'#6b4a3e',[[x-4.6,y+.35],[x+3.7,y+.1],[x+4.6,hem-.6],[x-3.9,hem+.1],[x-5.1,hem-.9]]);
  pixel(c,'#8b604c',x-2.5,y+2.6,4,2);
  pixel(c,'#583e37',x-2.6,y+4,4,1);
  pixel(c,'#967052',x-3,hem-2,2,1);
 }else{
  line(c,'#724c3d',x-4.5,y+.3,x+4.3,y+.45,2);
  poly(c,'#9e674d',[[x-2.2,y],[x+2.1,y],[x+3,y+2],[x+.3,y+1.6],[x-1.3,y+4],[x-1.8,y+1.4]]);
 }
 const tie=x+(side||1)*4;
 poly(c,darkLinen,[[tie-1,y+1],[tie+1,y],[tie+2,y+7],[tie+.9,y+9],[tie-1,y+8]]);
 line(c,linen,tie,y+1,tie+.55,y+7,1);
 pixel(c,'#aa7770',tie-.4,y+7,2,1);
}

export function drawEasterRibbon(c,head,d,costume){
 if(!['orchard','ranger'].includes(costume))return;
 const dx=turn[d],behind=rear[d]>.4;
 const side=costume==='orchard'?1:-1;
 const x=head.x+(dx||side)*(behind?3.8:5.4),y=head.y-(costume==='orchard'?6.5:2.5);
 if(behind||dx===-side){
  poly(c,darkLinen,[[x-2,y],[x+1.4,y-1.1],[x+3,y+.1],[x+1.4,y+1.3],[x+2.6,y+4],
   [x+.7,y+4],[x-.2,y+1.6],[x-2.8,y+3.3],[x-3.4,y+2.8],[x-.8,y+.35]]);
  line(c,linen,x-2,y,x+1.8,y-.65,1);
 }
}

function branch(c,x,y){
 line(c,'#624e38',x-.8,y+1,x+1.8,y-14,1.2);
 line(c,'#776445',x+.2,y-6,x-4,y-10);
 line(c,'#6f7e54',x+1.1,y-8,x+5,y-11,1.4);
 line(c,'#8f965f',x-4,y-10,x-6,y-13,1.4);
 pixel(c,'#d29d94',x-1,y-14,3,2);pixel(c,'#f6d7b8',x,y-15,2,1);
 pixel(c,'#efb9a1',x+3,y-10,2,1);
}

function basket(c,x,y,angle){
 const h=x+angle*.5;
 poly(c,'#3e4532',[[x-6,y+4],[x-5,y],[h-2,y-2],[h+2,y-2],[x+5,y],[x+7,y+4],
  [x+5,y+11],[x+2,y+13],[x-3,y+13],[x-5,y+11]]);
 line(c,'#737a48',x-4,y+4,h-2,y,2);line(c,'#7d8452',h-2,y,h+2,y,2);
 line(c,'#737a48',h+2,y,x+5,y+4,2);pixel(c,'#d79c9b',x-2,y+2,3,3);
 pixel(c,'#e9cc95',x+2,y+2,2,3);
 poly(c,'#798048',[[x-5,y+5],[x+5,y+5],[x+4,y+10],[x+2,y+12],[x-3,y+12],[x-5,y+10]]);
 line(c,'#9b985e',x-4,y+6,x+4,y+6,1);line(c,'#62653b',x-4,y+9,x+4,y+9,1);
 poly(c,'#e1c1a1',[[x+.8,y+5],[x+5,y+5],[x+2.8,y+9],[x+1.5,y+8]]);
}

function paddle(c,x,y,angle){
 const tilt=angle*3.1;
 line(c,'#5d3e32',x-.3,y+5,x+tilt,y-13,3);
 line(c,'#b77851',x-.55,y+5,x+tilt-.4,y-13,1);
 const a=x+tilt;
 poly(c,'#624032',[[a-3.2,y-10],[a-4.4,y-18],[a-3,y-20],[a+3.1,y-20],[a+4.1,y-17],[a+3.2,y-12],[a+1.1,y-9]]);
 poly(c,'#bc8058',[[a-2.9,y-10.8],[a-3.2,y-17.5],[a-2.1,y-19],[a+2.75,y-18.5],[a+3,y-13],[a+1,y-10]]);
 poly(c,'#744938',[[a-3,y-18],[a+.2,y-18.5],[a+1.8,y-18.2],[a+1.4,y-14],[a+.5,y-15.5],[a-.4,y-13.1],[a-1,y-16]]);
 line(c,'#e1ad70',a-2,y-12,a+1,y-12,1);
}

function net(c,x,y,angle){
 const side=angle||1,top=x+side*2;
 line(c,ink,x-.25,y+8,top,y-15,3);
 line(c,'#9e744d',x-.65,y+8,top-.4,y-15,1);
 const reach=angle?4.3:5.4;
 poly(c,'#92795e',[[top-reach,y-17],[top-reach-.3,y-24],[top-2.4,y-28],[top+2.5,y-28],
  [top+reach,y-25],[top+reach+.1,y-17],[top+1,y-13],[top-2,y-13]]);
 poly(c,'#dfc9a0',[[top-reach+1,y-18],[top-reach+.78,y-24],[top-2.1,y-27],[top+2.1,y-27],
  [top+reach-.75,y-24],[top+reach-1,y-19],[top+.7,y-15],[top-1.2,y-15]]);
 line(c,'#a89070',top-2.9,y-22,top+3,y-22);line(c,'#bea583',top-1.8,y-18,top+2.3,y-18);
 line(c,'#b09675',top-1.4,y-26,top-1.2,y-17);line(c,'#b09675',top+1.4,y-26,top+1.2,y-18);
 line(c,'#e9d6ac',top-reach+.3,y-24,top-2,y-27);
}

export function drawEasterHandProp(c,p,d,costume,side){
 const {x,y}=p['hand'+side],dx=turn[d];
 if(costume==='orchard'){
  if(side==='L')basket(c,x,y,dx);
  else branch(c,x,y);
 }else if(costume==='chocolate')paddle(c,x,y,Math.sign(x-p.head.x)||dx||1);
 else if(costume==='ranger')net(c,x,y,dx);
}
