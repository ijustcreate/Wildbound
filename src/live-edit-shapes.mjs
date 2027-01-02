// All coordinates here are integer cells. Generate lazily so even a long
// stroke can be processed over several frames without dropping samples.
export function* paintShape(shape,start,end,size,radius,brush){
 const x0=Math.floor(start.x/size),y0=Math.floor(start.y/size);
 const x1=Math.floor(end.x/size),y1=Math.floor(end.y/size);
 const dx=x1-x0,dy=y1-y0;
 if(shape==='free'||shape==='line'||shape==='square'){
  const count=Math.max(1,Math.abs(dx),Math.abs(dy));
  const span=Array.from({length:2*radius+1},(_,i)=>shape==='square'?radius:Math.floor(Math.sqrt((radius+.35)**2-(i-radius)**2)));
  let prev;
  for(let i=0;i<=count;i++){
   const cx=x0+Math.round(dx*i/count),cy=y0+Math.round(dy*i/count);
   for(let j=-radius;j<=radius;j++){
    const width=span[j+radius],prior=prev&&span[cy+j-prev.y+radius];
    for(let k=-width;k<=width;k++){
     if(prior!=null&&Math.abs(cx+k-prev.x)<=prior)continue;
     yield {x:(cx+k)*size,y:(cy+j)*size,brush};
    }
   }
   prev={x:cx,y:cy};
  }
  return;
 }
 const rx=(Math.abs(dx)+1)/2,ry=(Math.abs(dy)+1)/2;
 for(let j=Math.min(y0,y1);j<=Math.max(y0,y1);j++){
  for(let i=Math.min(x0,x1);i<=Math.max(x0,x1);i++){
   const u=i-(x0+x1)/2,v=j-(y0+y1)/2;
   const inside=inset=>rx>inset&&ry>inset&&(u/(rx-inset))**2+(v/(ry-inset))**2<=1;
   if(shape!=='box'&&!inside(0))continue;
   const band=Math.max(1,Math.floor(Math.min(rx,ry)*.13));
   const material=shape==='lake'?(!inside(band)?'shore':!inside(2*band)?'shallow':'water'):brush;
   yield {x:i*size,y:j*size,brush:material};
  }
 }
}
