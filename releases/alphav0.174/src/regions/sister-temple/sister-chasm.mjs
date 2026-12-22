import {forestNoise} from '../../forest-landscape.mjs';
import {box,cut,glow,line,noise,pick,raster} from './sister-pixels.mjs';
import {axis,halls} from '../../sister-layout.mjs';

// The cavern walls are split along two bedding planes. Narrow broken facets on
// the top of a stone catch light, the tall front falls into the next shelf.
const rock=['#080913','#101121','#17192c','#22273e','#313650','#464d65','#585e77'];
const litRock=['#06151e','#092127','#103133','#17493f','#23634d','#388164','#7dad73'];
// A small atlas of native cliff fragments avoids re-rasterising hundreds
// of identical bedding planes. Draw them unscaled on integer coordinates.
const fragments=new Map();
function outcrop(c,x,y,w,h,n,colors){
 const size=w<23?0:w<38?1:w<52?2:3;
 const variant=(n+Math.floor(h/3)+size*2)%6;
 const key=(colors===rock?0:24)+size*6+variant;
 let sprite=fragments.get(key);
 if(!sprite){
  const width=[22,35,49,63][size]+variant-2,depth=[23,43,49,54][size]+variant%3*5;
  const pen=raster(width+8,depth+34);
  paintFragment(pen,4,25,width,depth,variant,colors);
  sprite=pen.canvas;
  fragments.set(key,sprite);
 }
 c.drawImage(sprite,Math.round(x-4),Math.round(y-25));
}
function paintFragment(c,x,y,w,h,n,colors){
 c.save();c.translate(x,y);
 const split=Math.floor(w*(.19+.07*(n%5))),lip=Math.floor(h*(.17+.025*(n%6))),step=Math.floor(w*.13);
 if(n%2)c.transform(-1,0,0,1,w,0);
 cut(c,colors[0],[[-3,1],[split,-lip],[w-2,-lip-4],[w+2,4],[w-2,h-1],[w/2,h+5],[2,h],[1,lip]]);
 cut(c,colors[2],[[0,1],[split,-lip],[w-4,-lip-2],[w,4],[w-step,h-6],[split,h+2],[1,h-2]]);
 cut(c,colors[1],[[w-step,2],[w,2],[w-step,h-5],[split+1,h+3],[split+6,h/2]]);
 cut(c,colors[3],[[1,1],[split,1-lip],[split+4,lip],[split-1,h-2],[3,h-3],[5,h/2]]);
 cut(c,colors[4+n%2],[[0,1],[split,-lip],[w-5,-lip-2],[w-3,0],[split+3,5],[split,2]]);
 cut(c,colors[4],[[split+3,4],[w-4,-lip-2],[w,2],[split+3,lip+2]]);
 line(c,colors[5],[[2,1],[split,-lip],[w-6,-lip-2]]);
 if(n%3){
  line(c,colors[1],[[split+5,-lip],[split+3,0],[split,3],[split+2,6],[split-2,lip+6]]);
  line(c,colors[5],[[split+2,-lip],[split,0],[split-2,2]]);
 }
 // Recess a few broken courses. Split the cleaved side into two or
 // three planes so neighbouring boulders don't all have the same profile.
 if(n%4===1||n%4===2){
  const k=Math.floor(h*.36);
  cut(c,colors[1],[[0,k],[w*.44,k-3],[w-2,k-6],[w-6,k+5],[split,k+12],[2,k+11]]);
  cut(c,colors[3],[[2,k+6],[split,k+3],[w-4,k],[w-step,k+9],[split,k+17],[3,k+13]]);
  cut(c,colors[4],[[2,k+6],[split,k+3],[w-4,k],[w-6,k+3],[split,k+8]]);
 }
 if(n%3===0){
  const foot=Math.round(h*.77);
  line(c,colors[0],[[4,foot],[split,foot-4],[split+2,foot-8],[w-9,foot-13]],2);
  line(c,colors[3],[[split+1,foot-3],[split+3,foot-7],[w-9,foot-12]]);
 }
 for(let k=0;k<6;k++){
  const dx=pick(w-6,x+k,y)+3,dy=pick(h-3,y+k,x);
  box(c,dx,dy,1+n%2,1+k%5,colors[(k+1)%4]);
 }
 c.restore();
}
export function cavern(c){
 box(c,388,-50,824,1820,rock[0]);
 for(let row=-2;row<63;row++){
  const y=row*29;
  for(let x=406+pick(22,row,71);x<1180;){
   const n=pick(129,x,y),w=25+n%43,h=32+pick(29,y,x);
   const d=Math.abs(x+w/2-axis);
   if(d>120||!halls.some(cy=>Math.abs(cy-y)<161)){
    const light=Math.hypot(d,y-halls[1])<264+pick(43,y,x);
    outcrop(c,x,y+pick(16,x+y,19),w,h,n,light?litRock:rock);
    if(n%4===0)outcrop(c,x+w-11,y+18,18,22,n+5,light?litRock:rock);
   }
   x+=w-5;
  }
 }
 // Broken pinnacles at the exposed outer rim.
 for(const s of [-1,1])for(let j=0;j<78;j++){
  const y=21*j,dx=237+pick(58,j,s);
  if(Math.abs(y-halls[1])<157+pick(89,j,s))continue;
  outcrop(c,axis+s*dx,y,16+pick(27,y,s),24+pick(42,j,12),j,rock);
 }
 for(const s of [-1,1]){
  const fade=c.createLinearGradient(axis+225*s,0,axis+357*s,0);
  fade.addColorStop(0,'#08091600');fade.addColorStop(.5,'#08091693');fade.addColorStop(1,'#080916');
  box(c,axis+(s>0?225:-410),-50,185,1820,fade);
 }
 for(const [y,end] of [[44,-40],[1660,1748]]){
  const fade=c.createLinearGradient(0,y,0,end);
  fade.addColorStop(0,'#08091600');fade.addColorStop(1,'#080916');
  box(c,390,Math.min(y,end)-2,820,Math.abs(end-y)+12,fade);
 }
}

const mist=['#051320','#052126','#072b2b','#07362f','#074632','#085735','#0a713c','#0a8a42','#159e47','#27bb49','#54d744','#8eea50','#c5fb70','#efffa1'];
// Quantised channels of witch mist, generated at scenery resolution. The
// warped layers are shared by the altar well, mirror and pool under the spans.
export function witchMist(c,x,y,rx,ry,abyss=false){
 const w=rx*2,h=ry*2,pen=raster(w,h);
 const rgb=mist.map(hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)));
 const pixels=pen.createImageData(w,h),data=pixels.data;
 const f=abyss?1:.44;
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const u=i-rx,v=j-ry;
  if(abyss&&Math.abs(u)<171&&Math.abs(v)<145)continue;
  const distance=Math.hypot(u/rx,v/ry);
  if(distance>1.03)continue;
  const a=forestNoise(u/(27*f),v/(24*f),256);
  const depth=distance+(abyss ? .13*(a-.57):0);
  if(depth>=1)continue;
  const dx=u/f+24*a,dy=v/f+15*forestNoise(u/(19*f),v/(21*f),39);
  const bank=forestNoise(dx/29,dy/21,14);
  const spray=forestNoise(dx/7,dy/6,113);
  const eddy=forestNoise(dx/41-a,dy/17,64);
  const channel=Math.abs(eddy-.5+.11*(spray-.5));
  const curb=abyss?Math.max(0,(depth-.92)*53):Math.max(0,(depth-.74)*17);
  const value=1+bank*5+spray*1.9+Math.max(0,1-channel*6)*5+(abyss?0:1.2)-curb;
  const index=(i+j*w)*4;
  const [r,g,b]=rgb[Math.min(13,Math.max(0,Math.floor(value)))];
  data[index]=r;data[index+1]=g;data[index+2]=b;data[index+3]=255;
 }
 pen.putImageData(pixels,0,0);c.drawImage(pen.canvas,x-rx,y-ry);
}
export function chasm(c){
 const y=halls[1];
 witchMist(c,axis,y,287,291,true);
 for(let i=0;i<100;i++){
  const angle=i*2.4,dx=Math.round(Math.cos(angle)*275),dy=Math.round(Math.sin(angle)*279);
  const x=axis+dx,b=y+dy;
  glow(c,x,b,43,'#13ac3f25');
  if(Math.abs(dx)<57)continue;
  const w=14+pick(22,dx,dy),h=w+pick(19,dy,dx);
  outcrop(c,x-w/2,b,w,h,i,litRock);
  if(i%3===0){
   outcrop(c,x-w/2,b-11,15,18,i,litRock);
   glow(c,x,b-4,32,'#6cff561e');
  }
 }
 // Small, broken reflections keep the current readable from the bridge.
 for(let i=0;i<660;i++){
  const dx=pick(528,i,35)-264,dy=pick(546,17,i)-273;
  if(Math.hypot(dx,dy)>260)continue;
  const x=axis+dx,b=y+dy;
  box(c,x,b,2+i%6,1,'#b4ff773f');
  if(noise(x,b)>.78)box(c,x+2,b-2,3,1,'#dbffbc89');
 }
}
