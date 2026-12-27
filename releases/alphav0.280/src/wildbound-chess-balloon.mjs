// One contour prevents the translucent tail from darkening where it meets the box.
export function balloon(c,x,y,w,h,tail,above,fill,outline) {
  const r=Math.min(4,h/3),b=y+h,end=x+w;
  const tx=Math.max(x+r+3,Math.min(end-r-3,tail));
  c.save();
  c.globalAlpha*=.92;
  c.beginPath();
  c.moveTo(x+r,y);
  if(!above){c.lineTo(tx-3,y);c.lineTo(tail,y-4);c.lineTo(tx+3,y);}
  c.lineTo(end-r,y);c.quadraticCurveTo(end,y,end,y+r);
  c.lineTo(end,b-r);c.quadraticCurveTo(end,b,end-r,b);
  if(above){c.lineTo(tx+3,b);c.lineTo(tail,b+4);c.lineTo(tx-3,b);}
  c.lineTo(x+r,b);c.quadraticCurveTo(x,b,x,b-r);
  c.lineTo(x,y+r);c.quadraticCurveTo(x,y,x+r,y);
  c.closePath();
  c.fillStyle=fill;c.fill();
  c.lineWidth=1;c.strokeStyle=outline;c.stroke();
  c.restore();
}
