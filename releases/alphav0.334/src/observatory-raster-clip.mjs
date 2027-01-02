// Telescope-specific raster guards. Work stays within the actual lens even
// when a projected direction approaches the camera's near plane.
export const finiteLensPoint=p=>!!p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
export function clipUnitLensSegment(a,b){
 if(!finiteLensPoint(a)||!finiteLensPoint(b))return null;
 const dx=b.x-a.x,dy=b.y-a.y,span=dx*dx+dy*dy;
 if(!Number.isFinite(span)||span<1e-12)return null;
 const at=-(a.x*dx+a.y*dy)/span,radialGap=1-(a.x+at*dx)**2-(a.y+at*dy)**2;
 if(!Number.isFinite(radialGap)||radialGap<0)return null;
 const reach=Math.sqrt(radialGap/span),lo=Math.max(0,at-reach),hi=Math.min(1,at+reach);
 if(!(lo<hi))return null;
 return [lo,hi].map(t=>{let x=a.x+t*dx,y=a.y+t*dy;const d=Math.hypot(x,y);if(d>1){x/=d;y/=d;}return {x,y};});
}
export function clipLensRasterPolygon(points,width,height=width){
 if(!points.every(finiteLensPoint)||!(width>0&&height>0))return [];
 let output=points;
 for(const [axis,bound,sign] of [['x',0,1],['x',width,-1],['y',0,1],['y',height,-1]]){
  const input=output;output=[];if(input.length<3)return [];
  const inside=p=>(p[axis]-bound)*sign>=0;
  let a=input.at(-1),aInside=inside(a);
  for(const b of input){const bInside=inside(b);
   if(aInside!==bInside){const f=(bound-a[axis])/(b[axis]-a[axis]);output.push({x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f,[axis]:bound});}
   if(bInside)output.push(b);a=b;aInside=bInside;
  }
 }
 return output;
}
