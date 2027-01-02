// Native entry animation. Spawn timing/position remains in the game engine;
// this module only paints a brief cue and clipped rise in the same feet space.
import {drawArcadeSprite} from './felix-arcade-sprite-art.mjs';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function pixel(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));}
export function drawIronwoodEntryPortal(c,actor,x,y,scale=1){
 const left=Number(actor?.entryPortal)||0;if(left<=0)return false;
 const q=clamp(left/(actor.entryPortalMax||.55),0,1),radius=Math.max(5,Math.round(scale*9)),height=Math.max(12,Math.round(scale*18));
 c.save();try{
  c.globalAlpha=.24+.48*q;const cx=Math.round(x),cy=Math.round(y-height*.52);
  // Two elliptic rows of pixel edge clusters, not a full-screen glint.
  for(let i=0;i<24;i++){const a=i*Math.PI/12,xx=cx+Math.cos(a)*radius,yy=cy+Math.sin(a)*height*.55;
   pixel(c,xx-1,yy-1,3,3,i%3===0?'#bca6ec':'#80578d');}
  c.globalAlpha=.55*q;for(let i=0;i<9;i++){const a=i*2.399963,q2=(i%3+1)/4;pixel(c,cx+Math.cos(a)*radius*q2,cy+Math.sin(a)*height*q2,1,2,'#d6c3f5');}
  pixel(c,cx-radius,y-1,radius*2,2,'#ab82bd');
 }finally{c.restore();}return true;
}
export function drawIronwoodSkeletonRise(c,atlas,{actor,x,y,direction,scale=1,flash=false}){
 const left=Number(actor?.emerge)||0;if(actor?.type!=='skeleton'||left<=0||!atlas)return false;
 const q=clamp(left/(actor.emergeMax||.55),0,1),rise=Math.round(q*q*24*scale);
 c.save();try{
  // Broken ground opens around the feet and dust drifts away as the skull rises.
  const width=9*scale;pixel(c,x-width,y-1,width*2,2,'#574642');
  for(let i=0;i<5;i++){const side=i%2?1:-1,offset=side*(i+2)*(1+q*3),hop=Math.sin(Math.PI*q)*(i%3+1)*2;
   pixel(c,x+offset,y-2-hop,2+(i%2),1,i%2?'#9a8061':'#78604e');}
  c.beginPath();c.rect(Math.round(x-35*scale),Math.round(y-34*scale),Math.round(70*scale),Math.round(34*scale+1));c.clip();
  c.globalAlpha=.85+.15*(1-q);
  return drawArcadeSprite(c,atlas,{id:'skeleton',x,y:y+rise,direction,action:'idle',frame:0,scale,flash});
 }finally{c.restore();}
}
