// Case scenery and cast share a one-world-pixel grid. Snap at the last step.
export function rect(c,x,y,w,h,color){
 c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);
}
export function oval(c,x,y,rx,ry,color){
 c.fillStyle=color;
 for(let i=-ry;i<=ry;i++){
  const span=Math.round(rx*Math.sqrt(1-i*i/((ry+.25)**2)));
  c.fillRect(Math.round(x)-span,Math.round(y)+i,2*span+1,1);
 }
}
export function line(c,x,y,u,v,color,w=1){
 const n=Math.max(1,Math.ceil(Math.max(Math.abs(u-x),Math.abs(v-y))));
 c.fillStyle=color;
 for(let i=0;i<=n;i++)c.fillRect(Math.round(x+(u-x)*i/n),Math.round(y+(v-y)*i/n),w,w);
}
export function glow(c,x,y,r,color){
 const g=c.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
 c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
}
export function star(c,x,y,r,color){
 rect(c,x-r,y,2*r+1,1,color);rect(c,x,y-r,1,r*2+1,color);
}
export function wheel(c,x,y,r,a,metal){
 oval(c,x,y,r+2,r+2,'#211e32');oval(c,x,y,r,r,metal);oval(c,x,y,r-2,r-2,'#3b3140');
 for(let i=0;i<5;i++){
  const th=a+i*Math.PI*2/5;
  line(c,x,y,x+(r-1)*Math.cos(th),y+(r-1)*Math.sin(th),metal,2);
 }
 oval(c,x,y,2,2,'#ffe1a2');
}
