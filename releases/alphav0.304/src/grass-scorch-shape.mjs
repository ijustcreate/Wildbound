/** Native local surface soot. Every mark is still bounded by its original
 * world radius. The same irregular mask determines CPU and WebGL roots,
 * regardless of which overlapping meadow patch contains that root. */
const TAU=Math.PI*2,BINS=16,shapes=new WeakMap(),rasters=new Map(),RASTER_CAP=128;
const hash=(x,y=0)=>{const n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n);};
function shape(mark){
 let out=shapes.get(mark);if(out)return out;
 const seed=hash(mark.x,mark.y),a=seed*TAU,b=hash(mark.y,mark.x+31)*TAU,w=.79+.21*(.5+.5*Math.sin(mark.x*.071+mark.y*.057));
 // Coherent world-coordinate meander breaks long parallel and horizontal
 // streaks, instead of merely making a straight stripe a little speckled.
 const shiftX=Math.sin(mark.x*.044+mark.y*.092+.4)*mark.radius*.24,shiftY=Math.sin(mark.x*.087+mark.y*.051+1.9)*mark.radius*.31;
 const edges=Array.from({length:BINS},(_,i)=>{const t=i*TAU/BINS;return mark.radius*Math.max(.57,Math.min(1,w*(.86+.12*Math.sin(t*3+a)+.10*Math.cos(t*5+b)+.055*Math.sin(t*7-a))));});
 out={edges,core:Math.min(...edges),outer:Math.max(...edges),shiftX,shiftY};shapes.set(mark,out);return out;
}
function edgeAt(dx,dy,s){const a=(Math.atan2(dy,dx)+TAU)%TAU*BINS/TAU,i=Math.floor(a),t=a-i;return s.edges[i]+(s.edges[(i+1)%BINS]-s.edges[i])*t;}
export function scorchRootContains(mark,x,y){
 const ox=x-mark.x,oy=y-mark.y,r=mark.radius;
 if(ox*ox+oy*oy>=r*r)return false;
 const s=shape(mark),dx=ox-s.shiftX,dy=oy-s.shiftY,rr=dx*dx+dy*dy;if(rr<s.core*s.core)return true;if(rr>=s.outer*s.outer)return false;
 const edge=edgeAt(dx,dy,s);return rr<edge*edge;
}
function paint(c,mark,x,y){
 const s=shape(mark),r=mark.radius;
 // Coarse connected soot clusters with lighter toasted edges and irregular
 // one-pixel burnt stalks; no stamped ring or perfectly straight stripe.
 for(let dy=-Math.ceil(r);dy<=r;dy++)for(let dx=-Math.ceil(r);dx<=r;dx++){
  if(dx*dx+dy*dy>=r*r)continue;
  const ox=dx-s.shiftX,oy=dy-s.shiftY,rr=ox*ox+oy*oy;if(rr>=s.outer*s.outer)continue;
  const edge=rr===0?s.core:edgeAt(ox,oy,s),d=Math.sqrt(rr)/Math.max(1,edge);
  if(d>=1)continue;
  const wx=Math.round(mark.x+dx),wy=Math.round(mark.y+dy),coarse=hash(Math.floor(wx/3),Math.floor(wy/3)),grain=hash(wx,wy);
  // Denser middle, broken edge coverage, staggered along actual flight.
  const threshold=d<.58?.42:d<.82?.61:.82;
  if(coarse*.8+grain*.2<threshold)continue;
  c.fillStyle=d>.76?'#8570529c':coarse>.88?'#292a21e8':coarse>.73?'#40372adb':'#574530ad';
  c.fillRect(x+dx,y+dy,1,1);
  if(d<.75&&grain>.976){c.fillStyle='#302d25d4';c.fillRect(x+dx,y+dy-1,1,2);}
 }
}
export function drawScorchMark(c,m){
 const r=Math.ceil(m.radius),x=Math.round(m.x),y=Math.round(m.y);
 if(typeof document==='undefined'){paint(c,m,x,y);return;}
 const key=[m.x,m.y,m.radius].join('|');let image=rasters.get(key);
 if(!image){image=document.createElement('canvas');image.width=image.height=r*2+5;paint(image.getContext('2d'),m,r+2,r+2);if(rasters.size>=RASTER_CAP)rasters.delete(rasters.keys().next().value);rasters.set(key,image);}
 c.drawImage(image,x-r-2,y-r-2);
}
export const scorchRasterStats=()=>({entries:rasters.size,limit:RASTER_CAP});
