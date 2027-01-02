import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';

// One pixel per step. The narrower crown rocks while the last rows stay
// tucked into the silk mat. Frames include a long pause after the recoil.
const widths=[2,4,5,6,7,8,8,9,9,10,10,11,11,11,12,12,12,12,12,12,12,11,11,11,10,10,9,8,7,6,4,2];
const silk=['#25243e','#383550','#504b69','#696480','#87819b','#a59fb6','#c3bfd1','#dedbe4','#f3edf0','#fff9ef'];
const kicks=[0,-1,-2,1,4,2,-3,-4,-1,2,1,-1,0,0,0,1,2,-1,-2,1,0];
export function eggLean(time){
 const frame=Math.floor(time*16);
 return kicks[(frame%48+48)%48]??0;
}

// Build the silk once. Each pass over the shell has a raised lip, a
// turning plane and a narrow contact shadow under the next winding.
function wrap(variant){
 const rows=widths.map((w,i)=>{
  const y=i-16;
  return Array.from({length:w*2+1},(_,j)=>{
   const x=j-w;
   if(Math.abs(x)===w)return 0;
   const u=x/w,v=(y-1)/16;
   const z=Math.sqrt(Math.max(0,(1-u*u)*(1-v*v)));
   const value=Math.round(2+4.6*z-1.6*u-2*v);
   return Math.max(1,Math.min(7,value));
  });
 });
 const put=(x,y,tone)=>{
  const row=rows[y+16],w=widths[y+16];
  if(row&&Math.abs(x)<w)row[x+w]=Math.max(1,Math.min(9,tone));
 };
 const bands=[[-12,.26,1,3],[-9,-.38,2,4],[-6,.46,2,4],[-2,-.48,3,4],
  [1,.28,3,4],[5,-.36,3,4],[9,.31,2,3],[11,-.23,2,2]];
 for(const [i,[level,slope,bow,depth]] of bands.entries()){
  for(let x=-11;x<=11;x++){
   const u=x/12;
   const y=level+Math.round(slope*x*(variant===1?-1:1)+bow*(1-u*u)+(variant===2?Math.sin(i+x*.2):0));
   const w=widths[y+16];
   if(!w)continue;
   const light=Math.round(7.1-4*((x+3)/w)**2-.16*(y+4));
   put(x,y+1,light-4);
   put(x,y,light-2);
   for(let d=1;d<depth;d++)put(x,y-d,light+(d===depth-1?1:0));
  }
 }
 // Stray fibres catching light across different depths of the winding.
 for(const [x,y,len,dir] of [[-7,-10,8,1],[6,-9,13,-1],[-9,-3,10,1],[8,1,9,-1],[-7,6,6,1]]){
  for(let i=0;i<len;i++){
   const u=x+dir*Math.round(i*.66),v=y+i;
   const tone=rows[v+16][widths[v+16]+u];
   if(tone)put(u,v,tone+2);
  }
 }
 return rows.map((row,i)=>{
  const runs=[];
  for(let x=0;x<row.length;){
   let end=x+1;
   while(row[end]===row[x])end++;
   runs.push([x-widths[i],end-x,silk[row[x]]]);
   x=end;
  }
  return runs;
 });
}
const shells=[0,1,2].map(wrap);
const shadow=[[-12,12],[-7,9],[7,9],[13,13],[8,17],[-6,17]].map(([x,y])=>({x,y}));
const ties=[[-18,9],[-13,17],[-6,20],[8,19],[17,14],[16,5]];

export function drawSpiderEgg(ctx,actor){
 const x=Math.round(actor.x),y=Math.round(actor.y);
 const shell=shells[Math.abs(x+y*2)%3],lean=eggLean(actor.eggPhase||0);
 ctx.save();ctx.translate(x,y);
 pixelPolygon(ctx,shadow,'#111125a6');
 for(const [u,v] of ties)pixelLine(ctx,{x:Math.round(u*.4),y:10},{x:u,y:v},'#cbc5d477');
 for(let i=0;i<shell.length;i++){
  const shift=Math.round(lean*Math.min(1,(31-i)/25));
  for(const [left,width,color] of shell[i]){
   ctx.fillStyle=color;ctx.fillRect(left+shift,i-16,width,1);
  }
 }
 for(const side of [-1,1]){
  pixelLine(ctx,{x:side*14,y:16},{x:side*6,y:9},'#c3bfd18e');
  pixelLine(ctx,{x:side*11,y:17},{x:side*2,y:13},'#8e8ba988');
 }
 ctx.restore();
}
