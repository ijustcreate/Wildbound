import {projectPoint} from './actor-projection.mjs';
export function pixelLine(c,a,b,color,width=1){
 const length=Math.hypot(b.x-a.x,b.y-a.y);
 if(c.__humanoidDetail&&length){
  const ux=(b.x-a.x)/length,uy=(b.y-a.y)/length,half=width/2;
  const point=(p,along,across)=>({x:p.x+ux*along-uy*across,y:p.y+uy*along+ux*across});
  return humanoidPolygon(c,[point(a,-half,-half),point(b,half,-half),point(b,half,half),point(a,-half,half)],color);
 }
 c.fillStyle=color;const w=Math.max(1,Math.round(width)),n=Math.ceil(length);
 const dx=b.x-a.x,dy=b.y-a.y,steps=Math.max(1,n),half=w/2;
 for(let i=0;i<=n;i++)c.fillRect(Math.round(a.x+dx*i/steps-half),Math.round(a.y+dy*i/steps-half),w,w);
}
export function pixelPolygon(c,points,color){
 if(points.length<3)return;
 if(c.__humanoidDetail)return humanoidPolygon(c,points,color);
 c.fillStyle=color;
 let low=Infinity,high=-Infinity;
 for(const p of points){low=Math.min(low,p.y);high=Math.max(high,p.y);}
 const max=Math.floor(high);
 for(let y=Math.ceil(low);y<=max;y++){
  // Typical rows cross just two edges. Only allocate and sort for
  // disjoint spans. Keep the original interpolation and inclusive ends.
  const scan=y+.5;
  let first,second,hits;
  for(let i=0;i<points.length;i++){
   const a=points[i],b=points[(i+1)%points.length];
   if((a.y>scan)===(b.y>scan))continue;
   const at=a.x+(scan-a.y)*(b.x-a.x)/(b.y-a.y);
   if(first===undefined)first=at;
   else if(second===undefined)second=at;
   else (hits??=[first,second]).push(at);
  }
  if(second===undefined)continue;
  if(!hits){
   const x=Math.ceil(Math.min(first,second)),right=Math.floor(Math.max(first,second));
   if(right>=x)c.fillRect(x,y,right-x+1,1);
   continue;
  }
  hits.sort((a,b)=>a-b);
  for(let i=0;i+1<hits.length;i+=2){
   const x=Math.ceil(hits[i]),right=Math.floor(hits[i+1]);
   if(right>=x)c.fillRect(x,y,right-x+1,1);
  }
 }
}
export const HUMANOID_PIXEL = .5;

export function humanoidPolygon(c, points, color) {
 if(points.length<3)return;
 const step=HUMANOID_PIXEL;
 let low=Infinity,high=-Infinity;
 const edges=[];
 for(let i=0;i<points.length;i++){
  const a=points[i],b=points[(i+1)%points.length];
  low=Math.min(low,a.y);high=Math.max(high,a.y);
  if(a.y!==b.y)edges.push([a.x,a.y,b.x-a.x,b.y-a.y,b.y]);
 }
 const min=Math.ceil(low/step-.5),max=Math.ceil(high/step-.5),hits=[];
 let runLeft=0,runRight=0,runStart=0,runEnd=0,canMerge;
 const flush=()=>{
  if(runEnd>runStart)c.fillRect(runLeft*step,runStart*step,(runRight-runLeft)*step,(runEnd-runStart)*step);
  runEnd=runStart;
 };
 c.fillStyle=color;
 for(let row=min;row<max;row++){
  const y=(row+.5)*step;
  hits.length=0;
  for(const [x,from,dx,dy,to] of edges)
   if((from>y)!==(to>y))hits.push(x+(y-from)*dx/dy);
  if(hits.length===2){
   const left=Math.ceil(Math.min(hits[0],hits[1])/step-.5);
   const right=Math.ceil(Math.max(hits[0],hits[1])/step-.5);
   if(right>left){
    if(runEnd===row&&runEnd>runStart&&left===runLeft&&right===runRight){
     // Merge only where a half-pixel cell maps to whole, axis-aligned device pixels.
     // Fitted or rotated gear still paints each original row independently.
     if(canMerge===undefined){
      const m=c.getTransform?.();
      canMerge=!!m&&!m.b&&!m.c&&!c.shadowBlur&&!c.shadowOffsetX&&!c.shadowOffsetY&&
        (!c.filter||c.filter==='none')&&[m.a*step,m.d*step,m.e,m.f].every(Number.isInteger);
     }
     if(canMerge){runEnd++;continue;}
    }
    flush();runLeft=left;runRight=right;runStart=row;runEnd=row+1;
    continue;
   }
  }
  flush();
  if(hits.length>2){
   hits.sort((a,b)=>a-b);
   for(let i=0;i+1<hits.length;i+=2){
    const left=Math.ceil(hits[i]/step-.5),right=Math.ceil(hits[i+1]/step-.5);
    if(right>left)c.fillRect(left*step,row*step,(right-left)*step,step);
   }
  }
 }
 flush();
}
const volumes=new Map();export const PIXEL_VOLUME_CACHE_LIMIT=256;
export function pixelVolume(c,center,rx,ry,rz,d,pal,markings){
 rx=Math.max(.5,rx);ry=Math.max(.5,ry);rz=Math.max(.5,rz);
 const key=[rx,ry,rz,d,pal.body,pal.shade,pal.light,pal.outline,markings?.key].join(':');let spans=volumes.get(key);
 if(!spans){
  spans=[];const a=d*Math.PI/4,co=Math.cos(a),si=Math.sin(a),lim=Math.ceil(Math.max(rx,ry)+rz+1);
  for(let y=-lim;y<=lim;y++)for(let x=-lim;x<=lim;x++){
   const bx=x*co,by=-x*si,bz=-y,A=si*si/rx**2+co*co/ry**2+.25/rz**2,B=2*(bx*si/rx**2+by*co/ry**2+bz*.5/rz**2),C=bx*bx/rx**2+by*by/ry**2+bz*bz/rz**2-1,disc=B*B-4*A*C;if(disc<0)continue;
   const depth=(-B+Math.sqrt(disc))/(2*A),sx=bx+si*depth,sy=by+co*depth,sz=bz+.5*depth;
   const nx=sx/rx**2,ny=sy/ry**2,nz=sz/rz**2,light=(-.45*nx-.3*ny+.82*nz)/Math.hypot(nx,ny,nz);
   const material=markings?.material(sx/rx,sy/ry,sz/rz)||pal;
   const color=Math.sqrt(disc)/A<1.3?pal.outline||pal.shade:light>.72?material.light:light>.08?material.body:material.shade,last=spans.at(-1);
   if(last&&last[1]===y&&last[3]===color&&last[0]+last[2]===x)last[2]++;else spans.push([x,y,1,color]);
  }
  if(volumes.size>=PIXEL_VOLUME_CACHE_LIMIT)volumes.delete(volumes.keys().next().value);volumes.set(key,spans);
 }
 const p=projectPoint(center,d),x=Math.round(p.x),y=Math.round(p.y);for(const [xx,yy,w,color]of spans){c.fillStyle=color;c.fillRect(x+xx,y+yy,w,1);}
}
