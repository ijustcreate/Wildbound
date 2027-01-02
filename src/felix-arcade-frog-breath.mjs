// A small chest inhale/exhale, anchored to the planted hind legs. Native
// physical pixels remain sharp; no whole-frog bounce, scale or collision shift.
export function crossingFrogBreath(time,phase=0){
 if(!Number.isFinite(time))return 0;
 const t=((time+phase)%1.8+1.8)%1.8;
 return t>=.35&&t<1.08?1:0;
}
export function drawCrossingFrogBreath(c,pattern,palette,x,y,scale,breath=0){
 const inhale=breath?1:0;
 for(let row=0;row<pattern.length;row++){
  // The trunk expands by one native render pixel, eyes/upper body rise one;
  // all foot/haunch pixels (rows 6 and 7) stay anchored exactly.
  const dy=row<5?-inhale:0,h=scale+(row===4?inhale:0);
  for(let col=0;col<pattern[row].length;col++){
   const ink=palette[pattern[row][col]];if(!ink)continue;
   c.fillStyle=ink;c.fillRect(Math.round(x+col*scale),Math.round(y+row*scale+dy),scale,h);
  }
 }
}
