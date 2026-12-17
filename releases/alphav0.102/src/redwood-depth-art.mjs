const softened=new WeakMap(),staticArt=new WeakMap();
const resolution=[1,.72,.55,.42,.33];
let blurScratch;

function depthCopy(source,gap){
 const level=Math.min(resolution.length-1,gap);
 let variants=softened.get(source);
 if(!variants){variants=new Map();softened.set(source,variants);}
 let tile=variants.get(level);
 if(!tile){
  const scale=resolution[level];
  tile=new OffscreenCanvas(Math.max(1,Math.ceil(source.width*scale)),Math.max(1,Math.ceil(source.height*scale)));
  // Filter at the original resolution to keep small bark and rope details
  // from aliasing back into sharper bands during the downsample.
  blurScratch??=new OffscreenCanvas(1,1);
  blurScratch.width=source.width;blurScratch.height=source.height;
  const filter=blurScratch.getContext('2d');
  filter.filter=`blur(${.45+level*.42}px)`;
  filter.drawImage(source,0,0);
  const pen=tile.getContext('2d');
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
 if(!tile){
  tile=new OffscreenCanvas(w,h);
  const pen=tile.getContext('2d');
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
 movingTile??=new OffscreenCanvas(208,224);
 const pen=movingTile.getContext('2d'),x=Math.floor(actor.x)-104,y=Math.floor(actor.y)-172;
 pen.resetTransform();pen.clearRect(0,0,208,224);pen.save();pen.translate(-x,-y);paint(pen);pen.restore();
 c.save();c.filter='blur('+(1+gap*.55)+'px)';c.drawImage(movingTile,x,y);c.restore();
}
