import {pixelLine} from './pixel-shapes.mjs';

const width=174,height=108,frames=16;
const framesByVariant=new Map(),edgesByVariant=new Map();
const clamp=(value,low,high)=>Math.min(high,Math.max(low,value));
const mix=(a,b,t)=>a+(b-a)*t;
const between=(a,b,t)=>({x:mix(a.x,b.x,t),y:mix(a.y,b.y,t)});
const tau=Math.PI*2;

function hash(a,b){
 const n=Math.imul(a+431,0x58346231)^Math.imul(b+27,0x1b274c85);
 return ((n^n>>>16)>>>0)/4294967296;
}

function clipToNearSide(vertices,site,neighbor){
 const dx=neighbor.x-site.x,dy=neighbor.y-site.y;
 const limit=((neighbor.x+site.x)*dx+(neighbor.y+site.y)*dy)*.5;
 const distance=p=>p.x*dx+p.y*dy-limit;
 const next=[];
 for(let i=0;i<vertices.length;i++){
  const from=vertices[i],to=vertices[(i+1)%vertices.length];
  const a=distance(from),b=distance(to);
  if(a<=0)next.push(from);
  if((a<0)!==(b<0))next.push(between(from,to,a/(a-b)));
 }
 return next;
}

function edgesFor(variant){
 if(edgesByVariant.has(variant))return edgesByVariant.get(variant);
 const sites=[];
 for(let row=-1;row<=6;row++)for(let column=-1;column<=7;column++){
  const index=column+11*row;
  sites.push({row,column,x:column*28+hash(index,variant*17)*25+(row%2?8:-5),y:row*20+hash(index,63+variant)*18});
 }
 const edges=[];
 for(const site of sites){
  if(site.x<0||site.x>width||site.y<0||site.y>height)continue;
  let vertices=[{x:0,y:0},{x:width,y:0},{x:width,y:height},{x:0,y:height}];
  for(const near of sites){
   if(near===site||Math.abs(near.column-site.column)>2||Math.abs(near.row-site.row)>2)continue;
   vertices=clipToNearSide(vertices,site,near);
  }
  for(let i=0;i<vertices.length;i++){
   const a=vertices[i],b=vertices[(i+1)%vertices.length];
   if(a.x>b.x||a.x===b.x&&a.y>b.y)continue;
   const mid=between(a,b,.5);
   const radius=Math.hypot((mid.x-width/2)/(width*.49),(mid.y-height/2)/(height*.49));
   const length=Math.hypot(a.x-b.x,a.y-b.y);
   if(length<2||radius>1)continue;
   edges.push({a,b,mid,length,weight:(1-radius)**.74});
  }
 }
 edgesByVariant.set(variant,edges);
 return edges;
}

function causticFrame(variant,frame){
 const key=variant*frames+frame;
 if(framesByVariant.has(key))return framesByVariant.get(key);
 const canvas=typeof OffscreenCanvas==='function'?new OffscreenCanvas(width,height):globalThis.document?.createElement('canvas');
 if(!canvas)return null;
 canvas.width=width;canvas.height=height;
 const c=canvas.getContext('2d'),phase=frame*tau/frames;
 const drift=point=>({
  x:point.x+Math.sin(phase+point.x*.047+point.y*.05)*3.4+Math.cos(phase*2-point.y*.04)*1.3,
  y:point.y+Math.cos(phase+point.y*.055-point.x*.034)*2.7,
 });
 for(const [i,{a,b,mid,length,weight}] of edgesFor(variant).entries()){
  const wave=Math.sin(phase+mid.x*.075+mid.y*.061),cross=Math.cos(phase*2+mid.x*.031-mid.y*.05);
  const alpha=weight*(.28+.55*(.5+.5*wave));
  let leading=hash(i,variant)>.56?.11:0,trailing=hash(i,variant+47)>.68?.81:1;
  if(wave<-.26&&length>8){leading+=.09;trailing-=.17;}
  const first=drift(between(a,b,leading)),last=drift(between(a,b,trailing));
  const center=drift(between(a,b,.46+cross*.065));
  c.globalAlpha=alpha*.38;
  pixelLine(c,first,center,'#81b7ad',3);pixelLine(c,center,last,'#81b7ad',3);
  c.globalAlpha=alpha*.69;
  const color=wave>.31?'#d4d3a0':'#acd2bf';
  pixelLine(c,first,center,color);pixelLine(c,center,last,color);
  if(wave>.44&&weight>.3){
   c.globalAlpha=alpha*.83;
   pixelLine(c,between(first,center,.5),between(center,last,.37),'#ede5b9');
   if(cross>.36)c.fillRect(Math.round(center.x),Math.round(center.y)+1,1,1);
  }
 }
 framesByVariant.set(key,canvas);
 return canvas;
}

export function paintReefCaustic(c,{x,y,rx,ry,seed,strength},time){
 const variant=(seed%4+4)%4;
 const frame=(Math.floor(time*7+seed*1.17)%frames+frames)%frames;
 const paint=causticFrame(variant,frame);
 if(!paint)return;
 const phase=time*.62+seed*2.4;
 const left=Math.round(x-rx+Math.sin(phase)*3),top=Math.round(y-ry+Math.cos(phase*.85)*2);
 c.save();c.imageSmoothingEnabled=false;
 c.globalAlpha*=clamp(strength*(.83+.17*Math.sin(phase*.64)),0,1);
 c.drawImage(paint,left,top,Math.round(rx*2),Math.round(ry*2));
 c.restore();
}
