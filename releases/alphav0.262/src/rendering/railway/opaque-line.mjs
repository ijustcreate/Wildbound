// Native carriage layers project to integer endpoints on a 1:1 canvas.
// The line samples are at most one pixel apart. While the shorter axis
// stays fixed, the union of the squares is exactly one rectangle.
// Use the same evaluation order as pixelLine, including half-pixel ties.
export function opaqueLine(c,x,y,u,v,w){
 const dx=u-x,dy=v-y,ax=Math.abs(dx),ay=Math.abs(dy),half=w/2;
 if(!dx||!dy){
  c.fillRect(Math.round(Math.min(x,u)-half),Math.round(Math.min(y,v)-half),ax+w,ay+w);
  return;
 }
 const horizontal=ax>=ay,n=Math.ceil(Math.hypot(dx,dy));
 const major=horizontal?x:y,minor=horizontal?y:x;
 const along=horizontal?dx:dy,across=horizontal?dy:dx;
 let start=Math.round(major-half),row=Math.round(minor-half);
 for(let i=1;i<=n+1;i++){
  const next=Math.round(minor+across*i/n-half);
  if(i<=n&&next===row)continue;
  const end=Math.round(major+along*(i-1)/n-half);
  const lo=Math.min(start,end),span=Math.abs(start-end)+w;
  if(horizontal)c.fillRect(lo,row,span,w);
  else c.fillRect(row,lo,w,span);
  start=Math.round(major+along*i/n-half);
  row=next;
 }
}
