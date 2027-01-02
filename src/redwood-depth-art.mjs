import {railwayRasterReady,watchRailwayRaster} from './railway-raster-health.mjs';
const softened=new WeakMap(),staticArt=new WeakMap();
function regionalRaster(w,h,kind){
 const canvas=new OffscreenCanvas(w,h),pen=canvas.getContext('2d');
 watchRailwayRaster(canvas,kind);return {canvas,pen};
}
const resolution=[1,.72,.55,.42,.33];
let blurScratch;

function depthCopy(source,gap){
 const level=Math.min(resolution.length-1,gap);
 let variants=softened.get(source);
 if(!variants){variants=new Map();softened.set(source,variants);}
 let tile=variants.get(level);
 if(!railwayRasterReady(tile)){
  const scale=resolution[level];
  const raster=regionalRaster(Math.max(1,Math.ceil(source.width*scale)),Math.max(1,Math.ceil(source.height*scale)),'redwood-defocus');tile=raster.canvas;
  if(!railwayRasterReady(tile))return source;
  // Filter at the original resolution to keep small bark and rope details
  // from aliasing back into sharper bands during the downsample.
  if(!railwayRasterReady(blurScratch))blurScratch=regionalRaster(1,1,'redwood-blur-scratch').canvas;
  blurScratch.width=source.width;blurScratch.height=source.height;
  if(!railwayRasterReady(blurScratch))return source;
  const filter=blurScratch.getContext('2d');
  filter.filter=`blur(${.45+level*.42}px)`;
  filter.drawImage(source,0,0);
  const pen=raster.pen;
  pen.imageSmoothingEnabled=true;
  pen.drawImage(blurScratch,0,0,tile.width,tile.height);
  variants.set(level,tile);
 }
 return tile;
}

export function drawRedwoodDepthImage(c,source,x,y,w,h,gap,top=y,bottom=y+h){
 const lo=Math.max(y,top),hi=Math.min(y+h,bottom);
 if(hi<=lo)return;
 const blurred=gap>0&&typeof OffscreenCanvas==='function';
 const tile=blurred?depthCopy(source,gap):source;
 const scale=tile.height/h;
 c.imageSmoothingEnabled=blurred;
 c.drawImage(tile,0,(lo-y)*scale,tile.width,(hi-lo)*scale,x,lo,w,hi-lo);
}

export function drawRedwoodDepthObject(c,key,box,gap,paint){
 if(gap<=0||typeof OffscreenCanvas!=='function'){paint(c);return;}
 const {left,top,right,bottom}=box,w=Math.ceil(right-left),h=Math.ceil(bottom-top);
 let tile=staticArt.get(key);
 if(!railwayRasterReady(tile)){
  const raster=regionalRaster(w,h,'redwood-static-object');tile=raster.canvas;const pen=raster.pen;
  if(!railwayRasterReady(tile)){paint(c);return;}
  pen.translate(-left,-top);
  paint(pen);
  staticArt.set(key,tile);
 }
 c.save();drawRedwoodDepthImage(c,tile,left,top,w,h,gap);c.restore();
}

// Composite the changing pose once before defocusing it. Filtering every pixel-art
// brush stroke individually both fringes the silhouette and multiplies draw cost.
let movingTile;
export function drawRedwoodMovingSubject(c,actor,gap,paint){
 if(!gap||typeof OffscreenCanvas!=='function'){paint(c);return;}
 if(!railwayRasterReady(movingTile))movingTile=regionalRaster(208,224,'redwood-moving-pose').canvas;
 if(!railwayRasterReady(movingTile)){paint(c);return;}
 const pen=movingTile.getContext('2d'),x=Math.floor(actor.x)-104,y=Math.floor(actor.y)-172;
 pen.resetTransform();pen.clearRect(0,0,208,224);pen.save();pen.translate(-x,-y);paint(pen);pen.restore();
 c.save();c.filter='blur('+(1+gap*.55)+'px)';c.drawImage(movingTile,x,y);c.restore();
}

const groundBuffers=new WeakMap();
// Composite the actual lower world once: includes shore, waves, grass,
// low wildlife and railway without a separate filter on every prop.
export function softenRedwoodGround(c,tier){
 const level=Math.max(0,Math.min(4,tier|0));if(!level)return;
 const {canvas}=c,scale=[1,.72,.49,.32,.24][level],amount=[0,.20,.49,.76,.9][level];
 const w=Math.max(1,Math.ceil(canvas.width*scale)),h=Math.max(1,Math.ceil(canvas.height*scale));
 let buffer=groundBuffers.get(c);
 if(!buffer){buffer=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):document.createElement('canvas');groundBuffers.set(c,buffer);}
 if(buffer.width!==w||buffer.height!==h){buffer.width=w;buffer.height=h;}
 const pen=buffer.getContext('2d');pen.setTransform(1,0,0,1,0,0);pen.clearRect(0,0,w,h);
 pen.imageSmoothingEnabled=true;pen.drawImage(canvas,0,0,w,h);
 c.save();c.setTransform(1,0,0,1,0,0);c.imageSmoothingEnabled=true;c.globalAlpha*=amount;
 c.drawImage(buffer,0,0,canvas.width,canvas.height);c.globalAlpha=amount*.085;c.fillStyle='#78939a';c.fillRect(0,0,canvas.width,canvas.height);c.restore();
}
export function redwoodGroundFocus(subject,tier,height){
 if(!subject||!tier)return false;
 if(subject.redwoodMixed)return true;
 if(Number.isFinite(subject.redwoodTier))return subject.redwoodTier>=tier;
 if(subject.player?.redwoodTier>=tier||subject.enemy?.redwoodTier>=tier||subject.owl?.redwoodTier>=tier)return true;
 return (subject.lift||0)>=height-10;
}
