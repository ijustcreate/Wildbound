import {drawPixelChatText,pixelChatTextWidth} from './pixel-chat-font.mjs';

const ink='#39292a',shade='#65402f',wood='#995c39',light='#c18450',edge='#e1ae70';
const r=(c,col,x,y,w,h)=>{if(w>0&&h>0){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));}};
export const westernRoofColors=Object.freeze(['#40242b','#75372b','#a45235','#d1834c']);
export function westernHomeView(home){
 return {...home,floors:home.floors.map(f=>({...f,roofColors:westernRoofColors}))};
}
// Only the outer walls of the authored house receive the timber siding.
export function westernExteriorWall(b,home){
 if(b.kind!=='wall'||!home?.floors)return false;
 return home.floors.some(f=>{
  const horizontal=b.w>b.h;
  return horizontal?b.x<f.x+f.w&&b.x+b.w>f.x&&
   (b.y===f.y||b.y+b.h===f.y+f.h):
   b.y<f.y+f.h&&b.y+b.h>f.y&&(b.x===f.x||b.x+b.w===f.x+f.w);
 });
}
export function drawWesternHomeWall(c,b){
 const {x,y,w,h}=b;
 r(c,ink,x,y,w,h);r(c,shade,x+1,y+1,w-2,h-2);
 if(w>=h){
  for(let u=3,n=0;u<w-3;u+=32,n++){
   const span=Math.min(31,w-3-u);
   r(c,n%3===0?light:wood,x+u,y+2,span,h-6);
   r(c,edge,x+u,y+2,span,1);
   r(c,shade,x+u+3,y+h-6,Math.max(0,span-7),1);
   r(c,ink,x+u+1,y+h-8,2,2);
  }
  r(c,shade,x,y+h-4,w,3);r(c,edge,x+1,y+h-5,w-2,1);
 }else{
  for(let v=3,n=0;v<h-3;v+=12,n++){
   const len=Math.min(11,h-3-v);
   r(c,n%3===0?wood:shade,x+2,y+v,w-5,len);
   r(c,light,x+2,y+v,2,len);r(c,ink,x+w-5,y+v+2,2,2);
  }
 }
}
export function westernHomeTrim(c,f){
 const y=f.y+f.h-42,x=f.x,w=f.w;
 r(c,ink,x-8,y-3,w+16,7);r(c,wood,x-6,y-2,w+12,4);
 r(c,edge,x-5,y-2,w+10,1);
 for(let u=8;u<w-8;u+=24){r(c,shade,x+u,y+1,5,5);r(c,light,x+u,y+1,4,2);}
 for(const u of [x+3,x+w-10]){
  r(c,ink,u-1,y+3,8,38);r(c,wood,u,y+4,5,35);r(c,edge,u,y+4,1,32);
  r(c,shade,u-2,y+34,9,7);r(c,light,u-1,y+34,7,2);
 }
 if(f.garageBay||w<300)return;
 // A modest painted ranch plaque hangs at the eave, clear of the central door.
 const title='MAPLE RANCH',span=pixelChatTextWidth(title),left=x+20;
 r(c,ink,left,y+6,span+12,15);r(c,shade,left+1,y+7,span+10,12);
 r(c,edge,left+2,y+8,span+8,1);
 drawPixelChatText(c,title,left+6,y+10,'#f6d398');
}
