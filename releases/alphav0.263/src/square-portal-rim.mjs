import {portalPalette} from './portal-floor.mjs';

// A square aperture, drawn in the same mint-to-white ramp as private storage.
// Only a narrow perimeter is animated; the scene visible through the doorway
// is supplied separately and never processed into a dark well.
const SIZE=118, HALF=SIZE/2, R=40, SAMPLES=128, FRAMES=48, LOOP=2.4, TAU=Math.PI*2;
const cells=[];
function squareSample(x,y){
 const ax=Math.abs(x),ay=Math.abs(y),r=Math.max(ax,ay)||1;
 const u=x/r,v=y/r;
 let q;
 if(v<=-Math.abs(u))q=(u+1)/2;
 else if(u>=Math.abs(v))q=1+(v+1)/2;
 else if(v>=Math.abs(u))q=2+(1-u)/2;
 else q=3+(1-v)/2;
 return {r,q:q/4};
}
function squarePoint(q,r){
 const u=((q%1+1)%1)*4,v=(u%1)*2-1;
 switch(Math.floor(u)){case 0:return [v*r,-r];case 1:return [r,v*r];case 2:return [-v*r,r];default:return [-r,-v*r];}
}
let asset;
function create(){
 const canvas=typeof OffscreenCanvas==='function'?new OffscreenCanvas(SIZE,SIZE):document.createElement('canvas');
 canvas.width=canvas.height=SIZE;const pen=canvas.getContext('2d'),frame=pen.createImageData(SIZE,SIZE);
 if(!cells.length)for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){
  const {r,q}=squareSample(x-HALF+.5,y-HALF+.5);
  // The center must be completely transparent; the true wardrobe scene
  // and coat silhouettes are not part of the animated raster.
  if(r>=34&&r<=56)cells.push({i:(y*SIZE+x)*4,e:r-R,q:Math.floor(q*SAMPLES)%SAMPLES});
 }
 return {canvas,pen,frame,key:'',shift:new Float32Array(SAMPLES),hot:new Float32Array(SAMPLES),outer:new Float32Array(SAMPLES)};
}
const rgb=hex=>[1,3,5].map(n=>parseInt(hex.slice(n,n+2),16));
const wrap=n=>n-Math.floor(n);
export function drawSquarePortalRim(c,time,color='#79d7ba'){
 asset??=create();
 const n=Math.floor(wrap((Number.isFinite(time)?time:0)/LOOP)*FRAMES+1e-7)%FRAMES;
 const key=color+':'+n;
 if(asset.key!==key){
  asset.key=key;
  const {frame,pen,shift,hot,outer}=asset,data=frame.data,ph=n/FRAMES,breath=.83+.17*Math.sin(TAU*ph*2);
  const pal=portalPalette(color).map(rgb);
  // Continuous perimeter coordinate lets crests pass through all four corners,
  // rather than four unrelated strips. Motion is a small normal displacement.
  for(let k=0;k<SAMPLES;k++){
   const q=k/SAMPLES,a=q*TAU;
   shift[k]=.7*Math.sin(5*a-TAU*ph*2)+.45*Math.sin(9*a+TAU*ph);
   const crest=.5+.5*Math.cos(2*a-TAU*ph*2-.6);
   hot[k]=Math.pow(crest,8);
   outer[k]=.5+.5*Math.sin(7*a-TAU*ph*3+.7*Math.sin(3*a+TAU*ph));
  }
  data.fill(0);
  const pixel=(i,shade,alpha)=>{
   if(alpha*255<data[i+3])return;
   data[i]=shade[0];data[i+1]=shade[1];data[i+2]=shade[2];data[i+3]=Math.round(Math.min(1,alpha)*255);
  };
  for(const {i,e,q} of cells){
   const d=e-shift[q],h=hot[q],f=outer[q];
   if(d>=-5&&d<=12)pixel(i,pal[4],Math.max(0,1-Math.abs(d-1)/11)**2*(.16+.12*h)*breath);
   // Narrow dark-mint inner transition gives the shining edge contrast even
   // against bright snow, and partially lights only the first 3 scene pixels.
   if(d>=-4&&d<-2)pixel(i,pal[3],(.29+.2*f)*breath);
   if(d>=-2&&d<-.25)pixel(i,pal[5],.8+.2*h);
   if(d>=-.25&&d<1.15)pixel(i,h>.3?pal[7]:pal[6],.89+.11*breath);
   if(d>=1.15&&d<2.5)pixel(i,pal[4],(.65+.3*h)*breath);
   if(d>=2.9+f*.8&&d<4+f*.8&&f>.42)pixel(i,h>.42?pal[6]:pal[5],(.5+.42*h)*breath);
   if(d>=4.2&&d<5.2&&h>.82)pixel(i,pal[7],.65*breath);
  }
  // Small moving square flecks, independent of world/particle simulation.
  // No offscreen updates or indefinite accumulation.
  for(let k=0;k<14;k++){
   const q=wrap(k*.618034+ph*.5+(.03*Math.sin(TAU*ph*2+k)));
   const life=wrap(ph*2+k*.381966),r=R+3+life*10;
   const [x,y]=squarePoint(q,r);
   const i=((Math.round(y)+HALF)*SIZE+Math.round(x)+HALF)*4;
   const a=Math.sin(Math.PI*life)*(.55+.3*hue(k));
   pixel(i,k%3?pal[6]:pal[7],a);
   if(k%5===0&&a>.45)pixel(i+4,pal[5],a*.66);
  }
  pen.putImageData(frame,0,0);
 }
 c.drawImage(asset.canvas,-HALF,-47-HALF);
}
function hue(k){return (k*.618034)%1;}

