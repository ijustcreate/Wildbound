// Native 48px inventory and independent 24px ground silhouette. The
// hooked tip and warm enamel planes are not enlarged from a small thumbnail.
export function paintAnacondaFang(c,size=48){
 const scale=size/48;
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const px=(x+.5)/scale,py=(y+.5)/scale,t=(py-5)/38;
  if(t<0||t>1)continue;
  const center=15+18.7*t*t-.8*Math.sin(t*Math.PI);
  const half=8.4*Math.pow(1-t,.79)+.5;
  const rel=(px-center)/half;
  if(Math.abs(rel)>1||t<.075&&Math.abs(rel)>.7+t*4)continue;
  let color='#e9d4a0';
  if(Math.abs(rel)>.84||t<.04)color='#4a4030';
  else if(rel>.42)color='#ac8c57';
  else if(rel>.12)color='#c9ac75';
  else if(rel<-.2)color='#f4e7c2';
  if(t<.15&&Math.abs(rel)<.55)color=rel<0?'#e7cf96':'#be9d68';
  if(t>.87&&Math.abs(rel)<.6)color='#f5e9c3';
  c.fillStyle=color;c.fillRect(x,y,1,1);
 }
}
