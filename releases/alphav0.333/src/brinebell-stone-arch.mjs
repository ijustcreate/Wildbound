import {raster,noise} from './brinebell-pixel-workshop.mjs';

// The surveyed crossing is unchanged in plan. The crown and parapets share
// this actual height profile with the player's elevation and collision.
export const BRINEBELL_ARCH_RAIL=14;
export function brinebellArchLift(deck,x){
 const u=Math.max(0,Math.min(1,(x-deck.x)/deck.w));
 return 1+28*Math.sin(Math.PI*u);
}
export function brinebellArchRailBlocked(deck,x,y,r,over,from){
 if(over||from?.swimming||from?.underBridge||(from?.jumpHeight||0)>=BRINEBELL_ARCH_RAIL)return false;
 const x1=deck.x+10,x2=deck.x+deck.w-10;
 if(x<x1-r||x>x2+r)return false;
 for(const y0 of [deck.y+3,deck.y+deck.h-3]){
  const distance=(px,py)=>Math.hypot(px-Math.max(x1,Math.min(x2,px)),py-y0);
  const d=distance(x,y),reach=r+3;
  if(d>=reach)continue;
  if(from&&distance(from.x,from.y)<reach&&d>distance(from.x,from.y)+1e-6)continue;
  return true;
 }
 return false;
}
const colors={outline:'#57564c',deep:'#6b685c',shade:'#8f8975',stone:'#b5ac92',pale:'#c7bba0',bright:'#e0d2ad',moss:'#71806b',mossHi:'#9ca77b'};
let cached=null;
function art(deck){
 const w=Math.round(deck.w),h=Math.round(deck.h),pad=45,side=14,top=46,bottom=25;
 const W=w+side*2,H=h+top+bottom;
 const lift=x=>Math.round(brinebellArchLift({x:0,w},x));
 const back=x=>-lift(x),front=x=>h-lift(x);
 // The surveyed brook reaches the front of the bridge right of the deck midpoint.
 const opening=x=>{
  const v=(x-w*.65)/(w*.195);
  return Math.abs(v)<1?Math.round(h+19-35*Math.sqrt(1-v*v)):h+19;
 };
 const palette=['#a79f88','#b0a68d','#beb196','#c8b99d','#aaa38b'];
 function paintRail(c,edge){
  c.save();c.translate(side,top);
  const r=(x,y,W,H,col)=>{if(W>0&&H>0){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(W),Math.round(H));}};
  // Continuous stone coping follows the deck crown. Ends stay on their bank.
  for(let x=5;x<w-5;x++){
   const y=edge(x)-BRINEBELL_ARCH_RAIL+2;
   const course=Math.floor((x+6)/18),joint=(x+6)%18===0;
   r(x,y,1,BRINEBELL_ARCH_RAIL+1,colors.outline);
   r(x,y+3,1,BRINEBELL_ARCH_RAIL-4,joint?colors.shade:palette[course%palette.length]);
   r(x,y+6,1,1,colors.shade);r(x,y+1,1,2,joint?colors.stone:colors.bright);
   if(noise(x,13,71)>.91)r(x,y+9,1,2,colors.moss);
  }
  for(const x of [7,w-15]){
   const y=edge(x)-BRINEBELL_ARCH_RAIL;
   r(x-1,y-3,12,BRINEBELL_ARCH_RAIL+5,colors.outline);r(x,y-2,10,BRINEBELL_ARCH_RAIL+3,colors.stone);
   r(x-2,y-4,14,5,colors.shade);r(x-1,y-4,12,2,colors.bright);r(x+1,y+2,2,BRINEBELL_ARCH_RAIL-1,colors.pale);
  }
  c.restore();
 }
 const core=raster(W,H,c=>{
  c.translate(side,top);
  const r=(x,y,ww,hh,col)=>{if(ww>0&&hh>0){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(ww),Math.round(hh));}};
  // Solid curved masonry spandrel. The transparent arch allows the REAL
  // moving channel beneath, rather than baking a dark fake hole into stone.
  for(let x=-5;x<w+5;x++){
   const f=front(x),lower=opening(x);if(lower<=f+1)continue;
   r(x,f+1,1,lower-f+1,colors.outline);
   for(let y=f+3;y<lower;y++){
    const row=Math.floor((y-h)/8),column=Math.floor((x+(row&1)*9)/18),joint=((x+(row&1)*9)%18+18)%18===0,grout=((y-h)%8+8)%8===0;
    const n=noise(column,row,41),color=grout||joint?colors.deep:n>.77?colors.stone:n>.4?palette[0]:colors.shade;
    r(x,y,1,1,color);
    if(!grout&&!joint&&((y-h)%8+8)%8===1&&n>.65)r(x,y,1,1,colors.pale);
   }
   // Distinct radial stone voussoirs around the visible opening.
   if(lower<h+19){
    const v=(x-w*.65)/(w*.195),a=Math.asin(Math.max(-1,Math.min(1,v))),joint=Math.abs(Math.sin((a+Math.PI/2)*6))<.15;
    r(x,lower-8,1,7,joint?colors.deep:(x<w*.65?colors.pale:colors.stone));
    r(x,lower-9,1,1,colors.shade);r(x,lower-1,1,2,colors.outline);
   }else if(noise(x,6,11)>.7){
    r(x,h+14,1,4,colors.moss);r(x,h+13,1,1,colors.mossHi);
   }
  }
  // Actual paving courses follow the arch. Alternate worn flagstones and
  // fine highlights rather than long stretched rectangles.
  for(let x=-4;x<w+4;x++){
   const y0=back(x),y1=front(x);
   r(x,y0,1,y1-y0+2,colors.outline);
   for(let v=2;v<h-2;v++){
    const row=Math.floor(v/12),column=Math.floor((x+(row&1)*10)/20),joint=((x+(row&1)*10)%20+20)%20===0||v%12===0;
    const n=noise(column,row,89);
    let col=joint?colors.shade:palette[Math.floor(n*palette.length)];
    if(!joint&&v%12===1)col=colors.bright;
    if(!joint&&noise(x,v,91)>.98)col=colors.stone;
    r(x,y0+v,1,1,col);
   }
   r(x,y1-1,1,3,colors.stone);r(x,y1+1,1,1,colors.outline);
  }
  // Flared abutment capstones, low on both path joins.
  for(const x of [-8,w-1]){
   for(let v=5;v<h-2;v+=14){
    r(x,back(x)+v,9,12,colors.stone);r(x,back(x)+v,9,2,colors.pale);r(x,back(x)+v+11,9,1,colors.shade);
   }
  }
  c.translate(-side,-top);paintRail(c,back);
 });
 const near=raster(W,H,c=>paintRail(c,front));
 return {core,near,left:Math.round(deck.x)-side,top:Math.round(deck.y)-top};
}
export function drawBrinebellArch(c,deck,front=false){
 if(!cached)cached=art(deck);
 c.save();c.imageSmoothingEnabled=false;c.drawImage(front?cached.near:cached.core,cached.left,cached.top);c.restore();
}
export function brinebellArchVisible(deck,b){
 return deck.x+deck.w+16>b.left&&deck.x-16<b.right&&deck.y+deck.h+30>b.top&&deck.y-52<b.bottom;
}
