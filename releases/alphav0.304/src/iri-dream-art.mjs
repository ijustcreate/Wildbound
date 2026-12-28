// Native green flame, brass tabernacle, floor glyphs and candle dust.
import {workshop,timber,iron,copper} from './brinebell-pixel-workshop.mjs';
export function drawIriCircle(c,geometry,time=0){
 const {x,y}=geometry.candle,b=workshop(c);c.save();
 b.oval(x,y+4,64,31,'#314b3b35');
 b.ring(x,y+4,64,31,'#375e4a',2);b.ring(x,y+4,60,28,'#b2e2a2',1);
 b.ring(x,y+4,48,21,'#658f6c',1);
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4,xx=Math.round(x+Math.cos(a)*56),yy=Math.round(y+4+Math.sin(a)*25);
  b.l(xx-3,yy,xx+3,yy,'#d4efb4');b.l(xx,yy-2,xx,yy+2,'#96bd8d');
  const q=a+Math.PI/8;b.l(x+Math.cos(a)*48,y+4+Math.sin(a)*21,x+Math.cos(q)*60,y+4+Math.sin(q)*28,'#8bba91');
 }
 b.ring(x,y+4,10,5,'#d9edba',1);
 c.restore();
}
export function drawIriCandle(c,geometry,time=0){
 const {x,y}=geometry.candle,b=workshop(c);c.save();
 b.oval(x+2,y+1,15,5,'#242e2a55');
 b.box(x-12,y,24,8,timber);b.box(x-10,y-7,20,16,copper);
 b.r(x-7,y-21,14,12,'#203c34');b.r(x-6,y-20,12,10,'#43654b');
 b.r(x-5,y-18,10,7,'#8fc29c44');b.r(x-2,y-16,4,8,'#f4e0aa');
 b.r(x-3,y-9,6,2,'#d6b671');b.r(x-1,y-19,2,4,'#4c4c36');
 const wave=Math.sin(time*7)*1.6;
 b.poly([[x-4,y-18],[x-5,y-23],[x+wave-1,y-31],[x+4,y-24],[x+4,y-18]],'#559d77');
 b.poly([[x-2,y-18],[x-3,y-22],[x+wave,y-28],[x+2,y-22],[x+2,y-18]],'#b9f2ad');
 b.r(x,y-22,1,4,'#f1ffcd');
 b.r(x-10,y-24,3,16,iron[0]);b.r(x+7,y-24,3,16,iron[0]);
 b.r(x-12,y-25,24,2,copper[3]);b.r(x-8,y-28,16,3,iron[1]);
 for(let i=0;i<7;i++){const f=(time*.25+i*.169)%1,a=Math.sin(Math.PI*f);c.globalAlpha=a*.75;b.r(x+Math.sin(i*9+f*7)*12,y-22-f*25,1+i%2,1,'#b9e9b0');}
 c.restore();
}
