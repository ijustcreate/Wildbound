import {WILD_DESERT_QUICKSAND,wildQuicksandRadius} from './wild-desert-quicksand.mjs';
// Cached two-world-pixel color clusters: warm darker compressed sand, pale rim,
// and slowly inward-drifting broken ripples. No full terrain paint per frame.
const rasters=new Map(),P=2,TAU=Math.PI*2;
const palette=[[102,72,44],[118,82,48],[137,95,53],[149,105,57],[163,116,65],[180,132,76],[194,151,94],[207,168,111]];
const fract=n=>n-Math.floor(n);
const hash=(a,b)=>fract(Math.sin(a*127.1+b*311.7)*43758.5453);
function raster(p){
 if(rasters.has(p.id))return rasters.get(p.id);
 const halfX=Math.ceil(p.rx*1.16/P),halfY=Math.ceil(p.ry*1.16/P);
 const w=halfX*2,h=halfY*2,canvas=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):document.createElement('canvas');
 canvas.width=w;canvas.height=h;
 const c=canvas.getContext('2d'),im=c.createImageData(w,h);
 for(let iy=0;iy<h;iy++)for(let ix=0;ix<w;ix++){
  const x=p.x+(ix-halfX+.5)*P,y=p.y+(iy-halfY+.5)*P,r=wildQuicksandRadius(p,x,y);
  if(r>1.022)continue;
  const a=Math.atan2((y-p.y)/p.ry,(x-p.x)/p.rx);
  const broken=.55+.45*Math.sin(a*4+p.phase+r*7)**2;
  const ripple=Math.sin(r*47+a*3+p.phase+1.15*Math.sin(a*5+r*4))*.84*broken;
  const speckle=(hash(ix,iy)-.5)*.65;
  const rim=Math.max(0,(r-.79)/.21)*2.4;
  const streak=.24*Math.sin((x-p.x)*.09+(y-p.y)*.04)*Math.sin((y-p.y)*.11-r*6);
  const tone=Math.max(0,Math.min(palette.length-1,Math.round(.93+r*2+rim+ripple+speckle+streak)));
  const alpha=r<.975?255:Math.round(Math.max(0,Math.min(1,(1.022-r)/.047))*255);
  im.data.set([...palette[tone],alpha],(iy*w+ix)*4);
 }
 c.putImageData(im,0,0);
 const out={canvas,left:p.x-halfX*P,top:p.y-halfY*P,width:w*P,height:h*P};
 rasters.set(p.id,out);return out;
}
export function drawWildDesertQuicksand(c,bounds,time=0){
 let count=0;
 for(const p of WILD_DESERT_QUICKSAND){
  if(p.x+p.rx*1.16<bounds.left||p.x-p.rx*1.16>bounds.right||p.y+p.ry*1.16<bounds.top||p.y-p.ry*1.16>bounds.bottom)continue;
  const r=raster(p),alpha=c.globalAlpha;
  c.save();c.imageSmoothingEnabled=false;
  c.drawImage(r.canvas,r.left,r.top,r.width,r.height);
  // Only 24 short pixels per on-screen patch; the rings suggest the existing
  // quicksand's inward current without a second animated world surface.
  for(let i=0;i<24;i++){
   const a=hash(i,p.phase)*TAU+time*.09;
   const band=.18+.68*fract(hash(i+19,p.phase)-time*.047);
   const x=p.x+Math.cos(a)*p.rx*band,y=p.y+Math.sin(a)*p.ry*band;
   if(wildQuicksandRadius(p,x,y)>.91)continue;
   c.globalAlpha=alpha*(.18+.20*Math.sin(time*1.3+i)**2);
   c.fillStyle=i%4===0?'#d9b27a':'#a77d50';
   c.fillRect(Math.round(x/P)*P,Math.round(y/P)*P,4+2*(i%3),2);
  }
  c.restore();count++;
 }
 return count;
}
