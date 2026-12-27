import {workshop,noise,timber,leaf,copper,stone} from './brinebell-pixel-workshop.mjs';
import {surveyPoint,brinebellRoadDistance,brinebellSite,brinebellSurface} from './brinebell-layout.mjs';
const flowers=['#d3a4af','#edc3ad','#d8c775','#d5d9ac','#af8cae'];
function flowerbed(b,x,y,w,seed){
 b.oval(x,y,w/2,5,'#566344');
 for(let i=0;i<w/2;i++){
  const n=noise(i,seed,21),px=x-w*.48+noise(i,seed,6)*w*.96,py=y-3+n*6;
  b.l(px,py,px+1,py-5-n*4,leaf[1]);b.r(px-2,py-3,3,2,leaf[3]);
  if(n>.28)b.blossom(px,py,flowers[(seed+i%3)%5],4+n*6);
 }
}
const gardens=new WeakMap();
export function yardPlanting(c,h){
 if(typeof document==='undefined'||!c.drawImage)return paintYard(c,h);
 const {x,y,w,h:height}=h.base;
 const key=[x,y,w,height,h.x,h.key].join(':');
 let garden=gardens.get(h);
 if(garden?.key!==key){
  const left=Math.floor(x)-16,top=Math.floor(y+height)-24;
  const canvas=document.createElement('canvas');
  canvas.width=Math.ceil(w)+32;canvas.height=48;
  const pen=canvas.getContext('2d');
  pen.translate(-left,-top);
  paintYard(pen,h);
  garden={key,canvas,left,top};gardens.set(h,garden);
 }
 c.save();c.imageSmoothingEnabled=false;
 c.drawImage(garden.canvas,garden.left,garden.top);c.restore();
}
function paintYard(c,h){
 const b=workshop(c),f=h.base,door=h.x,front=f.y+f.h,seed=h.key.charCodeAt(0);
 for(let x=f.x+13,i=0;x<f.x+f.w-12;x+=23,i++){
  if(Math.abs(x-door)<31||brinebellRoadDistance(x,front+6)<22)continue;
  flowerbed(b,x,front+4,22+(i%4)*4,seed+i);
 }
}
export function chimneySmoke(c,h,t){
 if(!['bakery','forge','fish','orchard','croft'].includes(h.key))return;
 const f=h.base,scale=1.6;
 const x=f.x+(h.key==='fish'?.76:.18)*f.w;
 const y=h.key==='forge'?f.y+.4*f.h-50*scale:f.y-40*scale;
 const b=workshop(c);
 for(let i=0;i<6;i++){const phase=(t*.39+i/6)%1,px=x+Math.sin(phase*6+i)*3+phase*20,py=y-phase*42;
  c.save();c.globalAlpha*=.34*(1-phase);b.oval(px,py,3+phase*6,3+phase*4,'#d9d1b4');c.restore();}
}
const pasture=[[150,86],[133,74],[109,80],[99,94],[98,119],[111,141],[140,150],[175,153],[191,150]];
export function harborGardenSubjects(bounds,time){
 const result=[],near=p=>p.x+120>bounds.left&&p.x-120<bounds.right&&p.y+90>bounds.top&&p.y-95<bounds.bottom;
 function add(p,paint){if(near(p))result.push({depth:p.y,brinebellPaint:c=>paint(workshop(c),p)});}
 for(let i=1;i<pasture.length;i++){
  const a=surveyPoint(...pasture[i-1]),z=surveyPoint(...pasture[i]),n=Math.ceil(Math.hypot(z.x-a.x,z.y-a.y)/31);
  for(let j=0;j<n;j++){const p={x:a.x+(z.x-a.x)*j/n,y:a.y+(z.y-a.y)*j/n};if(brinebellRoadDistance(p.x,p.y)<26)continue;
   add(p,b=>{const dx=(z.x-a.x)/n,dy=(z.y-a.y)/n;for(const h of [6,13])b.beam(p.x,p.y-h,p.x+dx,p.y+dy-h,3);b.beam(p.x,p.y,p.x,p.y-19,4);});}
 }
 const marsh=surveyPoint(992,145);
 for(let i=0;i<38;i++){
  const p={x:marsh.x+noise(i,2)*140-75,y:marsh.y+noise(i,3)*110-68};
  const hut=brinebellSite('marsh').base;
  if(brinebellRoadDistance(p.x,p.y)<27||p.x>hut.x-16&&p.x<hut.x+hut.w+16&&p.y>hut.y-6&&p.y<hut.y+hut.h+25)continue;
  add(p,b=>{for(let j=0;j<7;j++){const x=p.x+j*2,h=10+noise(i,j)*15;b.l(x,p.y,x-3,p.y-h,leaf[2]);if(j%3===0)b.l(x-3,p.y-h,x-3,p.y-h-5,timber[2],2);}});
 }
 for(let i=0;i<3;i++){
  const p=surveyPoint(982+i*12,122+i*7);
  add(p,b=>{b.beam(p.x,p.y,p.x,p.y-25,3);b.beam(p.x+29,p.y+2,p.x+29,p.y-23,3);for(let j=0;j<5;j++){b.l(p.x+2+j*5,p.y-22,p.x+6+j*5,p.y-8,'#bdad81');b.l(p.x+6+j*5,p.y-21,p.x+2+j*5,p.y-8,'#baaf88');}});
 }
 const falls=surveyPoint(847,350);
 const wet=(x,y)=>brinebellSurface(x,y,true)!=='grass';
 add(falls,b=>{for(let i=0;i<16;i++){const x=falls.x-24+i*3,y=falls.y-13+Math.sin(i)*4,end=y+12+Math.sin(time*4+i)*4;if(wet(x+4,y)&&wet(x,end))b.l(x+4,y,x,end,i%3?'#a9d4c2':'#e0e9cc',2);}for(let i=0;i<32;i++){const a=i*Math.PI/16,x=falls.x+25*Math.cos(a),y=falls.y+5+6*Math.sin(a);if(wet(x,y))b.r(x,y,2,2,'#add7c3');}});
 return result;
}
