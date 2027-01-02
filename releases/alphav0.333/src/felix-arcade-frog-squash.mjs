/** Cartoon-only squash pose in the existing road-death freeze interval. */
export function drawCrossingSquash(c,x,y,remaining){
 const elapsed=Math.max(0,.65-remaining),impact=Math.min(1,elapsed/.10),fade=Math.max(0,Math.min(1,remaining/.39));
 const rx=Math.round(7+impact*3),ry=Math.max(2,Math.round(4-impact*2)),px=Math.round(x),py=Math.round(y);
 c.save();c.globalAlpha=fade;const rect=(dx,dy,w,h,col)=>{c.fillStyle=col;c.fillRect(px+Math.round(dx),py+Math.round(dy),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)))};
 // Splayed feet and compact, smiling green middle; widen as the tires roll across.
 rect(-rx,-ry+1,rx*2+1,ry*2-1,'#244e3c');rect(-rx+2,-ry,rx*2-3,ry*2+1,'#397759');
 rect(-rx+3,-ry+1,rx*2-5,Math.max(1,ry*2-1),'#91df7b');rect(-rx+1,0,3,1,'#6eae63');rect(rx-2,0,3,1,'#6eae63');
 rect(-5,-ry+1,3,2,'#eaf6c9');rect(2,-ry+1,3,2,'#eaf6c9');rect(-4,-ry+1,1,1,'#16233a');rect(3,-ry+1,1,1,'#16233a');rect(-7,1,2,1,'#91df7b');rect(6,1,2,1,'#91df7b');
 // Tire stamp passes over the squash and fades with it, with only dark rubber pixels.
 if(elapsed>.07){c.globalAlpha=fade*.68;for(const dy of [-3,2]){rect(-rx-4,dy,rx*2+8,1,'#18242a');for(let i=-rx;i<rx;i+=4)rect(i,dy+1,2,1,'#18242a');}}
 c.restore();
}
