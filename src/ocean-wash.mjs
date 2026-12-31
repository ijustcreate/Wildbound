import {oceanArrivalPhase,shoreArrival,shoreExposure,advanceShoreWave,shoreCrestLife,offshoreRippleLife} from './ocean-swell.mjs';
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
  p.arrival??=oceanArrivalPhase(x,y);
  p.exposure??=shoreExposure(p.nx,p.ny);
  const phase=shoreArrival(p.arrival,time),reach=p.exposure,life=shoreCrestLife(phase),travel=advanceShoreWave(phase);
  const curl=Math.sin(x*.023+y*.017-time*.70)*2.5+Math.sin(x*.063+y*.075+time*.9)*1.4;
  const front=34-(34+10*reach)*travel+curl;
  const cluster=Math.sin(x*.107+y*.088+time*1.2)+.44*Math.sin(y*.263-x*.219);
  p.phase=phase;p.life=life;p.front=front;p.damp=-10-4*reach+curl*.45;
  p.crest=front+Math.max(0,(1.6+reach*2.4+cluster*.7)*life);
  p.wash=Math.max(p.damp+8,Math.min(13,p.crest));
  p.outer=42-25*travel+curl*.52;p.outerLife=offshoreRippleLife(phase)*reach;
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
   const p=points[i],neighbor=p.next||p;
   // A wrap between adjacent samples is the gap between two different
   // incoming waves, not a diagonal stripe joining their opposite ends.
   const q=Math.abs(p.phase-neighbor.phase)>.6?p:neighbor;
   band(damp,p,q,p.damp,p.damp+12,q.damp,q.damp+12);
   band(wash,p,q,p.damp+8,p.wash,q.damp+8,q.wash);
   if(p.life>.025||q.life>.025){
    band(haze,p,q,p.front-2*p.life,p.crest+3*p.life,q.front-2*q.life,q.crest+3*q.life);
    band(foam,p,q,p.front,p.crest,q.front,q.crest);
    if(p.life>.35&&p.grain>.52)shoreStrip(lace,p.x,p.y,p.nx,p.ny,p.crest+1,p.crest+1+(1+p.grain*2)*p.life,1);
   }
   if(p.outerLife>.02||q.outerLife>.02)band(backwash,p,q,p.outer,p.outer+1.8*p.outerLife,q.outer,q.outer+1.8*q.outerLife);
  }
  batch.forEach((part,i)=>paths[i].addPath(part));
 }
 return paths;
}
