import {pixelEdge} from './wildbound-chess-highlights.mjs';

// Inputs are rotated, zoomed offsets from the tabletop center, before taper.
export function kingRimPoint(x,y){
  const across=x*(1+.095*y/160);
  if(Math.hypot(across/280,y/160)<=1)return null;
  // Intersect the camera ray with the tapered oval. Extrapolating taper to
  // distant terrain can invert bearings behind the camera.
  let low=0,high=1;
  for(let i=0;i<40;i++){
    const t=(low+high)/2;
    if(Math.hypot(x*t*(1+.095*y*t/160)/280,y*t/160)>1)high=t;
    else low=t;
  }
  const t=(low+high)/2;
  return {x:x*t*(1+.095*y*t/160)*1.025,y:y*t*1.025};
}

export function drawKingBeacon(c,x,y,side,bearing){
  x=Math.round(x);y=Math.round(y);
  const ink=side==='w'?'#205e87':'#8c2639';
  for(const [r,color] of [[9,'#352822'],[8,'#ebc68a'],[6,ink]]){
    c.fillStyle=color;
    for(let dy=-r;dy<=r;dy++){
      const half=Math.min(r-2,r-Math.abs(dy));
      c.fillRect(x-half,y+dy,half*2+1,1);
    }
  }
  c.fillStyle='#fff1bd';
  c.fillRect(x-4,y,9,3);c.fillRect(x-3,y+4,7,1);
  for(const dx of [-4,0,4])c.fillRect(x+dx,y-(dx?3:4),1,dx?4:5);
  c.fillStyle=side==='w'?'#a7e8ff':'#ffb5bc';
  c.fillRect(x-3,y-6,5,1);
  if(bearing){
    const length=Math.hypot(bearing.x,bearing.y),dx=bearing.x/length,dy=bearing.y/length;
    const tip=[x-dx*11,y-dy*11];
    for(const sign of [-1,1])pixelEdge(c,tip,[x-dx*15-dy*3*sign,y-dy*15+dx*3*sign],'#fff1bd',2);
  }
}
