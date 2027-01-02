// Emit ordered half-unit samples. Fractional transforms make even two
// overlapping draws of the same ink observable at the boundary.
export function robeTrianglePainter(c,tones,grid){
 const edge=(a,b,x,y)=>(b.x-a.x)*(y-a.y)-(b.y-a.y)*(x-a.x);
 let inkIndex=-1;
 return function triangle(a,b,d,color){
   const l=Math.min(a.x,b.x,d.x),r=Math.max(a.x,b.x,d.x);
   const t=Math.min(a.y,b.y,d.y),bottom=Math.max(a.y,b.y,d.y);
   // Sample centers are half a cell in. With |twice area| > .01 the
   // 1e-6 edge tolerance permits two barycentric weights down to -1e-4.
   // For a span <= 2 this can extend the projection by at most .0004
   // units (.0008 cells). Allow .001 cells. Keep the full candidate
   // box for larger, skinny or degenerate triangles.
   const pad=r-l<=2 && bottom-t<=2 && Math.abs(edge(a,b,d.x,d.y))>.01 ? .499 : 0;
   const minX=Math.floor(2*l+pad),maxX=Math.ceil(2*r-pad);
   const minY=Math.floor(2*t+pad),maxY=Math.ceil(2*bottom-pad);
   for(let y=minY;y<maxY;y++)for(let x=minX;x<maxX;x++){
     const px=x*.5+.25,py=y*.5+.25;
     const e=edge(a,b,px,py),f=edge(b,d,px,py);
     if((e>1e-6&&f< -1e-6)||(e< -1e-6&&f>1e-6))continue;
     const g=edge(d,a,px,py);
     if((e>=-1e-6&&f>=-1e-6&&g>=-1e-6)||(e<=1e-6&&f<=1e-6&&g<=1e-6)){
       if(inkIndex!==color){c.fillStyle=tones[color];inkIndex=color;}
       if(grid)grid.pixel(x*.5,y*.5);
       else c.fillRect(x*.5,y*.5,.5,.5);
     }
   }
 };
}
