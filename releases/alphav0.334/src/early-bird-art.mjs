import {EARLY_BIRD_FACADE} from './early-bird-facade-raster.mjs';
import {pixelPolygon} from './pixel-shapes.mjs';
let facade=null,done=Promise.resolve();
if(typeof Image==='function')try{
 const img=new Image();done=new Promise(resolve=>{img.onload=()=>{if((img.naturalWidth||img.width)===344&&(img.naturalHeight||img.height)===229)facade=img;resolve();};img.onerror=resolve;img.src=EARLY_BIRD_FACADE;if(img.complete)img.onload();});
}catch{}
export async function preloadEarlyBirdFacade(){let id;try{await Promise.race([done,new Promise(r=>{id=setTimeout(r,3000);})]);}finally{clearTimeout(id);}}
const r=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
const poly=(c,color,a)=>pixelPolygon(c,a.map(([x,y])=>({x,y})),color);
function ellipse(c,x,y,rx,ry,col){for(let i=-ry;i<=ry;i++){let w=Math.floor(rx*Math.sqrt(Math.max(0,1-(i/ry)**2)));r(c,x-w,y+i,2*w+1,1,col);}}
export function drawEarlyBirdFacade(c,layout,time=0,mini=false){
 if(!facade)return false;
 const {x,y}=layout;
 c.save();c.imageSmoothingEnabled=false;c.drawImage(facade,Math.round(x-172),Math.round(y-229),344,229);
 // The generated illustration's baked smoke was removed; small live puffs rise
 // from the chimney with discrete pixel clusters and softly vanish.
 if(!mini)for(let n=0;n<3;n++){
  const q=((time*.36+n/3)%1+1)%1,px=x+95+Math.round(q*11),py=y-229-Math.round(q*31);
  c.globalAlpha=(1-q)*.52;const size=3+Math.floor(q*5);ellipse(c,px,py,size,size-1,'#e1d9cb');ellipse(c,px-2,py+1,Math.max(1,size-2),Math.max(1,size-3),'#a9ada8');
 }
 c.restore();return true;
}
const deep='#20382d',edge='#335343',green='#537951',lit='#8b9c69',cream='#e4d7a7';
function feet(c,x,y,spread=12){for(const a of [-1,1]){r(c,x+a*spread-1,y-12,3,13,deep);r(c,x+a*spread,y-12,1,12,green);}}
export function paintCafeTable(c,t){
 const x=t.x,y=t.y-12;
 ellipse(c,x,t.y+1,20,7,'#353a2c65');feet(c,x,t.y+7,11);
 ellipse(c,x,y+2,22,13,deep);ellipse(c,x,y-1,20,10,edge);ellipse(c,x,y-2,18,8,green);
 for(const dy of [-5,-2,1])r(c,x-13,y+dy,26,1,'#719063');r(c,x-10,y-9,18,1,lit);
 // Little cream vase, three flower pixels, a saucer and cup.
 r(c,x-2,y-5,4,6,'#b8bd9f');r(c,x-1,y-7,1,3,'#425a37');r(c,x-2,y-8,2,2,'#efaeb4');r(c,x,y-7,2,2,'#dd7d96');r(c,x+6,y,5,2,cream);r(c,x+7,y-2,3,3,'#ece2bf');r(c,x+10,y-1,1,2,'#b9aa8b');
}
export function paintCafeChair(c,s,front=false){
 const x=s.x,y=s.y,sign=s.side;
 if(!front){
  ellipse(c,x,y,11,4,'#37392e55');feet(c,x,y+4,6);
  ellipse(c,x,y-11,11,7,deep);ellipse(c,x,y-12,9,5,green);r(c,x-5,y-15,10,1,lit);
  // Curved side profile backrest faces the table; slatted wrought frame.
  poly(c,deep,[[x+sign*10,y-29],[x+sign*16,y-26],[x+sign*17,y-15],[x+sign*10,y-8],[x+sign*7,y-12]]);
  poly(c,green,[[x+sign*10,y-27],[x+sign*14,y-24],[x+sign*15,y-17],[x+sign*10,y-12],[x+sign*9,y-14]]);
  r(c,x+sign*11,y-23,2,7,lit);
 }else{
  // Only the near leg/rim is redrawn over the actor; no whole-chair occlusion.
  r(c,x-7,y-5,14,2,deep);r(c,x-6,y-6,12,1,edge);r(c,x-7,y-4,2,6,deep);r(c,x+5,y-4,2,6,deep);
 }
}
export function paintCafePlanter(c,p){
 const x=p.x,y=p.y;ellipse(c,x,y+1,10,4,'#35352c55');
 r(c,x-8,y-18,16,14,'#683b2d');r(c,x-6,y-17,12,12,'#a55c3a');r(c,x-4,y-17,2,9,'#d08a54');r(c,x-9,y-19,18,3,'#c98252');
 for(const [dx,dy,rr,col] of [[-4,-27,6,'#3d5738'],[4,-26,6,'#426b3b'],[0,-33,6,'#658944'],[-3,-22,6,'#55783e'],[3,-20,5,'#45633a']])ellipse(c,x+dx,y+dy,rr,Math.max(2,rr-2),col);
 for(const [dx,dy] of [[-4,-29],[5,-25],[0,-34],[-6,-23],[0,-24]]){r(c,x+dx,y+dy,3,2,'#d98da2');r(c,x+dx+1,y+dy,1,1,'#ffe0c2');}
}
export function paintCafeUmbrella(c,t,occupied=false){
 const x=t.x,y=t.y-48;
 c.save();c.globalAlpha=occupied?.52:1;
 r(c,x-1,y-1,3,37,'#826647');
 poly(c,'#796646',[[x-39,y+9],[x-28,y-5],[x,y-23],[x+28,y-5],[x+39,y+9],[x+25,y+17],[x-25,y+17]]);
 const v=[[x-38,y+8],[x-25,y-7],[x,y-22],[x+25,y-7],[x+38,y+8],[x+24,y+14],[x,y+18],[x-24,y+14]];
 for(let i=0;i<v.length;i++)poly(c,['#e0c28e','#f4dfad','#e9cf98','#f9e8bc','#d9bb82','#f0d6a1','#d9b77c','#ebcc92'][i],[[x,y-14],v[i],v[(i+1)%v.length]]);
 r(c,x-1,y-16,3,3,'#ffedba');c.restore();
}

// Stage deck, front steps, and thin planked side/back lip. The native support
// query uses the same 8px elevation and 18px ramp as this art.
export function paintCafeStage(c,s){
 const l=s.x-s.w/2,rgt=s.x+s.w/2,top=s.top-s.z,front=s.front-s.z;
 ellipse(c,s.x+4,s.front+4,52,8,'#26372c44');
 r(c,l-2,top-2,s.w+4,s.h+4,'#523b30');r(c,l,top,s.w,s.h,'#a67950');
 for(let i=0;i<Math.floor(s.w/8);i++){
  const px=l+i*8+1;r(c,px,top+2,7,s.h-4,i%3===0?'#b88b59':i%3===1?'#a97a4a':'#c39865');r(c,px,top+2,1,s.h-4,'#d9ad77');
  for(let dy=14+(i%3)*9;dy<s.h-4;dy+=28){r(c,px+1,top+dy,4,1,'#986945');r(c,px+2,top+dy+1,2,1,'#cba06c');}
 }
 r(c,l-2,top-2,s.w+4,4,'#573d2d');r(c,l,top,2,s.h,'#593c29');r(c,rgt-2,top,2,s.h,'#593c29');
 r(c,l,front,s.w,s.z+2,'#71472e');r(c,l+1,front,s.w-2,2,'#d1a373');r(c,l+2,front+s.z-1,s.w-4,1,'#422f26');
 for(let i=0;i<2;i++){const stairY=front+s.z+i*8,w=2*s.entryHalf+4+i*5;r(c,s.x-w/2,stairY,w,9,'#765139');r(c,s.x-w/2+1,stairY,w-2,3,'#c79a68');r(c,s.x-w/2+2,stairY+7,w-4,1,'#49342a');}
 for(const side of [-1,1]){const px=s.x+side*(s.w/2-3);r(c,px-2,top-12,4,14,'#60402c');r(c,px-1,top-11,1,11,'#d4a576');}
}
export function paintCafeLamp(c,p){
 const x=p.x,y=p.y;
 ellipse(c,x+2,y,6,3,'#303a2b55');r(c,x-5,y-4,10,5,'#364337');r(c,x-2,y-42,4,40,'#34483a');r(c,x-1,y-40,1,35,'#82907a');
 poly(c,'#2b3a31',[[x-10,y-49],[x-7,y-61],[x+7,y-61],[x+10,y-49],[x+7,y-46],[x-7,y-46]]);
 r(c,x-6,y-58,12,10,'#d7d4a6');r(c,x-5,y-57,4,8,'#f4dfa9');r(c,x-1,y-58,2,10,'#5d6b59');r(c,x-7,y-48,14,2,'#4c5543');poly(c,'#323e34',[[x-11,y-61],[x,y-67],[x+11,y-61]]);r(c,x-1,y-69,2,4,'#b5b184');
}
export function paintCafeBorder(c,layout){
 // A narrow slate border defines the terrace without putting an obstacle
 // across the open center aisle or the walkable stage stairs.
 const x=layout.x,y=layout.y;
 r(c,x-191,y-2,4,116,'#8a8066');r(c,x-188,y-2,2,116,'#c5b899');
 r(c,x-191,y+113,156,4,'#8b8169');r(c,x-190,y+113,154,1,'#d4c4a7');
 r(c,x+35,y+113,251,4,'#8b8169');r(c,x+35,y+113,250,1,'#d4c4a7');
 r(c,x+286,y-19,4,135,'#8a8066');r(c,x+286,y-18,1,133,'#c5b899');
}
