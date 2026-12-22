export function shoreStrip(path,x,y,nx,ny,from,to,length=1.9){
 const tx=-ny*length,ty=nx*length;
 const ax=x+nx*from,ay=y+ny*from,bx=x+nx*to,by=y+ny*to;
 path.moveTo(Math.round(ax-tx),Math.round(ay-ty));
 path.lineTo(Math.round(bx-tx),Math.round(by-ty));
 path.lineTo(Math.round(bx+tx),Math.round(by+ty));
 path.lineTo(Math.round(ax+tx),Math.round(ay+ty));
 path.closePath();
}

export function fillStrips(c,paths,colors){
 paths.forEach((path,i)=>{
  c.fillStyle=colors[i];
  c.fill(path);
 });
}

export const washColors=['#95785032','#e4d9ae66','#c5e2cf55','#fff1ce47','#fff6d9d6','#fbf5d29a'];
export function oceanWashPaths(points,time){
 const paths=Array.from({length:6},()=>new Path2D());
 for(const p of points){
  const {x,y}=p;
  const phase=time*.91+Math.sin(x*.013+y*.008)*.30+Math.cos(y*.018-x*.009)*.24;
  const swell=(1+Math.sin(phase))*.5;
  const curl=Math.sin(x*.023+y*.017-time*.7)*3.1+Math.sin(x*.063+y*.075+time*.9)*2.1+Math.sin(x*.151-y*.133-time*.54)*.8;
  const front=15-24*swell*swell*(3-2*swell)+curl;
  const cluster=Math.sin(x*.107+y*.088+time*1.2)+.44*Math.sin(y*.263-x*.219);
  p.front=front;p.damp=-14+curl;p.outer=34-swell*13+curl*1.5;
  p.crest=front+2+swell*1.8+cluster*.72;
 }
 function band(path,p,q,a,b,d,e){
  // Overlap the shared ends by half a pixel. Keep subpixel coverage on the sloping edges.
  path.moveTo(p.x+p.nx*a+p.ny*.5,p.y+p.ny*a-p.nx*.5);
  path.lineTo(p.x+p.nx*b+p.ny*.5,p.y+p.ny*b-p.nx*.5);
  path.lineTo(q.x+q.nx*e-q.ny*.5,q.y+q.ny*e+q.nx*.5);
  path.lineTo(q.x+q.nx*d-q.ny*.5,q.y+q.ny*d+q.nx*.5);
  path.closePath();
 }
 // Keep individual path builders small, with one composite fill per layer.
 for(let start=0;start<points.length;start+=64){
  const batch=paths.map(()=>new Path2D());
  const [damp,wash,backwash,haze,foam,lace]=batch;
  for(let i=start;i<Math.min(start+64,points.length);i++){
   const p=points[i],q=p.next||p;
   band(damp,p,q,p.damp,p.damp+12,q.damp,q.damp+12);
   band(wash,p,q,p.damp+8,p.crest,q.damp+8,q.crest);
   band(haze,p,q,p.front-2,p.crest+3,q.front-2,q.crest+3);
   band(foam,p,q,p.front,p.crest,q.front,q.crest);
   band(backwash,p,q,p.outer,p.outer+1.4,q.outer,q.outer+1.4);
   if(p.grain>.52)shoreStrip(lace,p.x,p.y,p.nx,p.ny,p.crest+1,p.crest+2+p.grain*2,1);
  }
  batch.forEach((part,i)=>paths[i].addPath(part));
 }
 return paths;
}
