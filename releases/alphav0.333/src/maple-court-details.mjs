import {X,Y,cottages,lots,inCottage,doorNear,courtStructures,earlyBird} from './maple-court.mjs';
import {lanterns} from './maple-court-square.mjs';

import {drawPixelChatText} from './pixel-chat-font.mjs';


const rect=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
const trim=['#7697bb','#c86548','#7d9350','#ad6b89','#79a0a6','#75a08b','#c75d4b','#d39145'];
// Each garden has one dominant bloom, with an occasional contrasting border.
export const blooms=['catmint','daisy','fern','heather','daisy','iris','heather','fern'];

export const gates=lots.flatMap(({gate,index})=>[-1,1].map(side=>{
 const {nx,ny}=cottages[index].entry;
 const span=index?55:71;
 return {x:gate.x+ny*side*span,y:gate.y-nx*side*span,index,side};
}));

export function address(c,p){
 if(p.side>0)return;
 const {x,y,index}=p;
 rect(c,x-12,y-32,24,15,'#422d2b');rect(c,x-11,y-31,22,12,'#e5b776');
 rect(c,x-10,y-30,20,10,'#2b4344');
 drawPixelChatText(c,String(11+index*2),x-6,y-29,'#fff0c2');
}
export function dormers(c,house,i,g){
 const t=(g.sky?.elapsed||0)%480;
 for(const [k,f] of house.floors.entries()){
  if(f.w<140||i===0&&k===1)continue;
  const x=Math.floor(f.x+f.w*(i===1?.74:.5)),y=f.y+f.h-52;
  const r=(u,v,w,h,col)=>rect(c,x+u,y+v,w,h,col);
  for(let j=0;j<12;j++)r(-29+j*2,-22+j*2,66,3,'#261f3250');
  r(-25,-26,50,29,'#392d32');r(-22,-25,44,24,'#deae75');
  for(let j=0;j<4;j++)r(-22,-24+j*6,44,1,'#ad7753');
  for(let j=0;j<14;j++){
   const a=j*2;
   const v=j*2-50;
   r(-a-5,v,2*a+10,2,'#302833');
   r(-a-3,v,a+3,2,trim[i]);
   r(0,v,a+3,2,'#513f44');
   r(1,v,a+2,2,trim[i]+'9c');
   if(j%3===2)r(-a,v+1,a*2,1,'#45344288');
   r(-a-3,v,3,2,'#ffdfa0');r(a,v,3,2,'#cf9163');r(-1,v,2,2,'#f6ce88');
  }
  r(-15,-24,30,21,'#4f3530');
  for(const u of [-12,1])for(const v of [-22,-13]){
   r(u,v,11,7,t>245&&t<305+i*3?'#ffcb72':'#476877');
   r(u,v,11,2,'#fff3c466');r(u+2,v+2,2,4,'#ffffff30');
  }
  r(-19,-4,38,5,'#754536');r(-19,-4,38,2,'#ffda91');
 }
}
export function neighborhoodLights(c,bounds,g,dark){
 if(dark<=0)return;
 c.save();c.globalCompositeOperation='screen';
 function glow(x,y,r,power){
  if(x+r<bounds.left||x-r>bounds.right||y+r<bounds.top||y-r>bounds.bottom)return;
  const light=c.createRadialGradient(x,y,0,x,y,r);
  light.addColorStop(0,'#ffbc5c');light.addColorStop(.45,'#fb972d65');light.addColorStop(1,'#ec803000');
  c.globalAlpha=Math.min(1,dark*1.5)*power;
  c.fillStyle=light;c.fillRect(x-r,y-r,2*r,2*r);
 }
 for(const p of [...gates,...lanterns]){
  glow(p.x,p.y-48,34,.92);glow(p.x,p.y,83,.48);
 }
 glow(X(29),Y(304)-37,99,.65);
 if(!g.trainTest.finalGame.western){for(const dx of [-100,100]){glow(X(29)+dx,Y(304)-42,49,.66);glow(X(29)+dx,Y(304)+5,50,.26);}for(const p of earlyBird.lamps){glow(p.x,p.y-53,36,.93);glow(p.x,p.y,78,.44);}}
 for(const b of courtStructures(g.trainTest.finalGame).cottages){
  if(g.trainTest.finalGame.western){
   glow(b.entry.x,b.entry.y-32,88,.53);
   continue;
  }
  if(!g.players.some(p=>inCottage(b,p)||doorNear(b,p)))continue;
  for(const f of b.furniture)if(!f.destroyed&&(f.lamp||f.television))
   glow(f.x+f.w/2,f.y+f.h/2-23,f.lamp?64:91,f.lamp?.52:.28);
 }
 c.restore();
}