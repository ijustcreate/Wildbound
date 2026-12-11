// Brinebell joins the alley's integer-pixel brush and joinery with harbor materials.
import {block,shape,line,casework} from './diagon-shop-brush.mjs';
export const timber=['#362e28','#654634','#94613d','#bd8650','#e2b478'];
export const stone=['#343e40','#57605a','#858674','#b4ac90','#d9cca5'];
export const iron=['#263638','#435456','#738483','#a7b7ac','#dee1c7'];
export const copper=['#314d43','#456f59','#68967c','#98b397','#cfce94'];
export const clay=['#56382c','#874533','#b35d3f','#d17f52','#efa574'];
export const leaf=['#293f36','#40563b','#657943','#93a451','#bec276'];
export function noise(x,y,seed=0){let h=Math.imul(x+71,374761393)^Math.imul(y+37,668265263)^Math.imul(seed+9,1274126177);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296;}
export function workshop(c,sx=1,sy=1){
 const r=(x,y,w,h,color)=>{if(w>0&&h>0)block(c,x*sx,y*sy,Math.max(1,w*sx),Math.max(1,h*sy),color);};
 const l=(x,y,X,Y,color,w=1)=>line(c,color,x*sx,y*sy,X*sx,Y*sy,Math.max(1,w*Math.min(sx,sy)));
 const poly=(points,color)=>shape(c,color,points.map(([x,y])=>[x*sx,y*sy]));
 const oval=(x,y,rx,ry,color)=>{const cy=y*sy,rad=ry*sy;
  for(let row=Math.ceil(cy-rad);row<=cy+rad;row++){const span=rx*sx*Math.sqrt(Math.max(0,1-((row-cy)/(rad+.35))**2));block(c,x*sx-span,row,2*span+1,1,color);}
 };
 const ring=(x,y,rx,ry,color,w=1)=>{let prev;const n=Math.max(16,Math.ceil(Math.max(rx*sx,ry*sy)*2));for(let j=0;j<=n;j++){const a=j*2*Math.PI/n,p=[x+Math.cos(a)*rx,y+Math.sin(a)*ry];if(prev)l(...prev,...p,color,w);prev=p;}};
 const box=(x,y,w,h,p=timber)=>{
  const left=x*sx,top=(y-h)*sy,W=w*sx,H=h*sy,lip=Math.min(6,H/3);
  casework(c,left,y*sy,W,H,lip,p);
  if(p!==timber||W<16||H<9)return;
  for(let row=lip+4;row<H-3;row+=4)for(let col=3;col<W-6;col+=11){
   const variation=noise(Math.round(col+x),Math.round(row+y));if(variation>.53)block(c,left+col,top+row,2+variation*4,1,variation>.86?'#ad7749':'#825638');
  }
 };
 const beam=(x,y,X,Y,w=4,p=timber)=>{l(x+1,y+1,X+1,Y+1,p[0],w+2);l(x,y,X,Y,p[2],w);l(x-1,y-1,X-1,Y-1,p[3]);};
 const barrel=(x,y,rx=10,h=22,open=false)=>{const top=y-h;
  oval(x+1,y,rx+1,3,'#2b342e69');poly([[x-rx+2,top],[x+rx-2,top],[x+rx,top+6],[x+rx-1,y-4],[x+rx-4,y],[x-rx+4,y],[x-rx+1,y-3],[x-rx,top+5]],timber[0]);
  for(let j=-rx+2;j<=rx-2;j++){const shade=timber[j%5===0?1:j<-rx*.15?3:j>rx*.5?1:2];r(x+j,top+3,1,h-6,shade);}
  for(const band of [.26,.75]){const by=top+h*band;l(x-rx+1,by-1,x-2,by+1,iron[1],2);l(x-2,by+1,x+rx-1,by-1,iron[2],2);r(x-rx+2,by-2,4,1,iron[3]);}
  oval(x,top+2,rx-1,3,timber[4]);oval(x,top+2,rx-3,2,open?'#49382c':timber[2]);if(!open)l(x-4,top+1,x+3,top+3,timber[1]);
 };
 const blossom=(x,y,color='#edb9ae',tall=6)=>{l(x,y,x+1,y-tall,leaf[1]);r(x-2,y-3,3,2,leaf[3]);oval(x+1,y-tall,2,2,color);r(x+1,y-tall,1,1,'#f0c776');};
 const table=(x,y,w,h=14)=>{r(x+2,y-3,3,5,timber[0]);r(x+w-6,y-3,3,5,timber[0]);box(x,y-4,w,h-3);l(x+3,y-9,x+w-3,y-9,timber[4]);};
 const bottle=(x,y,color,h=9)=>{r(x-1,y-h,3,3,'#b4a174');r(x,y-h+2,2,3,color);r(x-2,y-h+5,6,h-4,'#374244');r(x-1,y-h+5,4,h-5,color);r(x-1,y-h+6,1,2,'#d8dfba');};
 const flame=(x,y,s=1)=>{poly([[x-6*s,y],[x-7*s,y-6*s],[x-3*s,y-12*s],[x-2*s,y-7*s],[x+2*s,y-15*s],[x+6*s,y-5*s],[x+5*s,y]],'#d46236');poly([[x-3*s,y],[x-2*s,y-5*s],[x+1*s,y-9*s],[x+3*s,y]],'#ffd17b');};
 const crate=(x,y,w,h)=>{box(x,y,w,h);for(let i=7;i<w-2;i+=6)r(x+i,y-h+5,1,h-7,timber[1]);beam(x+3,y-2,x+w-3,y-h+5,2);};
 return {r,l,poly,oval,ring,box,beam,barrel,blossom,table,bottle,flame,crate};
}
export function raster(width,height,paint){const tile=document.createElement('canvas');tile.width=Math.ceil(width);tile.height=Math.ceil(height);const c=tile.getContext('2d');c.imageSmoothingEnabled=false;paint(c);return tile;}

