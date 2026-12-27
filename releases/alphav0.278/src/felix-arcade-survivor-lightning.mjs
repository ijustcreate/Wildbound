/** Constant-cost native-pixel luminous lightning. All mechanics and target positions remain in the caller. */
export function drawHuntLightning(c,x,y,x2,y2,color,opacity=1){
  const dx=x2-x,dy=y2-y,d=Math.hypot(dx,dy)||1,amp=Math.min(7,d*.16),nx=-dy/d*amp,ny=dx/d*amp;
  const phase=(Math.round(x2+y2)&1)?1:-1;
  // Four angular segments snapped to the native 384×216 pixel grid.
  // One path reused for each glow band, so no gradient allocation or shadow blur.
  c.save();c.lineJoin='bevel';c.lineCap='butt';c.beginPath();
  c.moveTo(Math.round(x),Math.round(y));
  c.lineTo(Math.round(x+dx*.29+nx*phase),Math.round(y+dy*.29+ny*phase));
  c.lineTo(Math.round(x+dx*.56-nx*phase*.7),Math.round(y+dy*.56-ny*phase*.7));
  c.lineTo(Math.round(x+dx*.76+nx*phase*.42),Math.round(y+dy*.76+ny*phase*.42));
  c.lineTo(Math.round(x2),Math.round(y2));
  const a=Math.max(0,Math.min(1,opacity));c.strokeStyle=color;
  c.globalAlpha=a*.10;c.lineWidth=8;c.stroke();
  c.globalAlpha=a*.22;c.lineWidth=5;c.stroke();
  c.globalAlpha=a*.62;c.lineWidth=2.5;c.stroke();
  c.strokeStyle='#fff9df';c.globalAlpha=a*.90;c.lineWidth=1;c.stroke();
  c.restore();
}
