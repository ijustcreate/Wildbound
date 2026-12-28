import {trainOcclusionGeometry,paintTrainOcclusionGeometry,selectTrainOcclusionGroups} from './train-occlusion-geometry.mjs';
import {drawTrainPart,trainPartPhase,trainPartVisibilitySignature,trainViewIndex,trainVisualPartCar} from './train-art.mjs';
import {TRAIN_PARTS} from './train-design.mjs';
import {railwayRaster,railwayRasterReady} from './railway-raster-health.mjs';

const surfaces=new WeakMap();
const masks=new WeakMap(),MASK_BUDGET=8*1024*1024;
function matteKey(actor,occluders,left,top){
 if(!actor.trainRide?.seat&&!actor.trainRide?.driving)return null;
 const parts=[];
 for(const {car,rider,options} of occluders){
  const d=options.design,view=trainViewIndex(car.a),alpha=options.roofAlpha??1;
  if(car.kind==='tender'||alpha>.025&&alpha<.995||TRAIN_PARTS.some(part=>d.art?.[car.kind+':'+part+':'+view]))return null;
  const posed=trainVisualPartCar(d,car,'body');
  const bodyWalls=trainPartVisibilitySignature(d,posed,'body',options);
  const furnitureWalls=trainPartVisibilitySignature(d,posed,'furniture',options);
  parts.push([car.id,Math.round(car.a*128/Math.PI),Math.round(car.x-left),Math.round(car.y-car.z-top),
   car.length,car.width,Math.round(rider.x),Math.round(rider.y),Math.round(rider.height||0),rider.seatCushionId,
   alpha>.995,trainPartPhase(car,'body',options.time),trainPartPhase(car,'furniture',options.time),options.engine,bodyWalls,furnitureWalls,
   Object.entries(options.doors||{}).filter(([id])=>id.startsWith(car.id+':')),
   [...(options.cocoaTaken||[])].filter(id=>id.startsWith(car.id+':'))]);
 }
 const d=occluders[0].options.design;
 return JSON.stringify([d.trackRevision,d.paint,parts]);
}
// Store one fully opaque interval per scanline in the live roof raster. Choosing
// the longest interval is conservative even if artwork has disconnected spans.
const roofRows=new WeakMap();
function coveredByRoof(image,left,top,right,bottom){
 const w=image.canvas.width,h=image.canvas.height;
 left=Math.floor(left)-1;right=Math.ceil(right)+1;top=Math.floor(top)-1;bottom=Math.ceil(bottom)+1;
 if(left<0||right>w||top<0||bottom>h)return false;
 let rows=roofRows.get(image);
 if(!rows){
  rows=new Int32Array(h*2);
  const pixels=image.canvas.getContext('2d').getImageData(0,0,w,h).data;
  for(let y=0;y<h;y++){
   let start=0;
   for(let x=0;x<=w;x++){
    if(x<w&&pixels[(y*w+x)*4+3]===255)continue;
    if(x-start>rows[y*2+1]-rows[y*2]){rows[y*2]=start;rows[y*2+1]=x;}
    start=x+1;
   }
  }
  roofRows.set(image,rows);
 }
 for(let y=top;y<bottom;y++)if(left<rows[y*2]||right>rows[y*2+1])return false;
 return true;
}
function actorPixelBounds(c,size){
 const pixels=c.getImageData(0,0,size,size).data;
 let left=size,right=0,top=size,bottom=0;
 for(let y=0;y<size;y++)for(let x=0;x<size;x++)if(pixels[(y*size+x)*4+3]){
  left=Math.min(left,x);right=Math.max(right,x+1);top=Math.min(top,y);bottom=y+1;
 }
 return {left,right,top,bottom};
}
const exteriorPoses=new WeakMap();
export function drawExteriorPassenger(ctx,renderer,actor,size,time,roof,car,paint,timing){
 // Rigged passengers already come from accelerated canvases. Keep them on
 // that path and let the opaque roof painted immediately afterwards cover
 // them. Reading back each pose here forces a GPU flush on every miss.
 const rigged=!!(actor.sprite||actor.trainPuppy);
 let poses=exteriorPoses.get(renderer);
 if(!poses){poses=new Map();exteriorPoses.set(renderer,poses);}
 const frame=actor.moving||actor.trainPuppy?Math.floor(time*8)%8:Math.floor(time*2)%2;
 const facing=Math.round(Math.atan2(actor.faceY,actor.faceX)*4/Math.PI);
 const key=JSON.stringify([actor.id,actor.sprite,actor.trainPuppy,actor.trainStudent,frame,size,facing,actor.animationAction,actor.behavior,actor.appearance,actor.equipment,actor.speechMouth]);
 let pose=poses.get(key);
 if(!pose||!railwayRasterReady(pose.canvas)||time<pose.sampledAt||time-pose.sampledAt>2){
  const span=actor.trainPuppy||actor.trainStudent?120:192,above=span===120?84:128;
  const canvas=railwayRasterReady(pose?.canvas)?pose.canvas:makeSurface(span,!rigged),pen=canvas.getContext('2d');
  pen.clearRect(0,0,span,span);pen.save();pen.translate(span/2-actor.x,above-actor.y);
  paint(pen);pen.restore();
  pose={canvas,above,sampledAt:time,bounds:rigged?null:actorPixelBounds(pen,span)};
  if(!poses.has(key)&&poses.size>=64)poses.delete(poses.keys().next().value);
  poses.set(key,pose);
 }
 const {bounds,canvas,above}=pose,x=actor.x-canvas.width/2,y=actor.y-above;
 if(!bounds){ctx.drawImage(canvas,x,y);return;}
 if(!bounds.right)return;
 if(roof){
  const rx=x-car.x+roof.half,ry=y-car.y+car.z+roof.top;
  const previous=timing?.switchTo('maskMs');
  const covered=coveredByRoof(roof,rx+bounds.left,ry+bounds.top,rx+bounds.right,ry+bounds.bottom);
  timing?.switchTo(previous);
  if(covered){
   const metrics=renderer.trainLayerMetrics;if(metrics)metrics.roofCulled=(metrics.roofCulled||0)+1;
   return;
  }
 }
 ctx.drawImage(canvas,bounds.left,bounds.top,bounds.right-bounds.left,bounds.bottom-bounds.top,
  x+bounds.left,y+bounds.top,bounds.right-bounds.left,bounds.bottom-bounds.top);
}
function makeSurface(size,cpu=false){
 return railwayRaster(size,size,'train-rider',undefined,{cpu}).canvas;
}
// Keep compositing on the same accelerated path as the scene.
function layerContext(canvas){return canvas.getContext('2d');}
function maskCache(renderer,design){
 let cache=masks.get(renderer);
 if(!cache||cache.design!==design){cache={design,images:new Map(),probes:new Map(),bytes:0};masks.set(renderer,cache);}
 return cache;
}
function riderMatte(cache,key,size,maker){
 const cached=cache.images.get(key);
 if(cached){cache.images.delete(key);if(railwayRasterReady(cached.tint)&&railwayRasterReady(cached.mask)){cache.images.set(key,cached);return cached;}cache.bytes-=cached.bytes;cache.probes.set(key,true);}
 if(!cache.probes.delete(key)){
  if(cache.probes.size>=128)cache.probes.delete(cache.probes.keys().next().value);
  cache.probes.set(key,true);
  return null;
 }
 const tint=makeSurface(size),mask=makeSurface(size),bytes=size*size*8;
 maker(layerContext(tint),layerContext(mask));
 while(cache.images.size&&cache.bytes+bytes>MASK_BUDGET){const id=cache.images.keys().next().value;cache.bytes-=cache.images.get(id).bytes;cache.images.delete(id);}
 const image={tint,mask,bytes};cache.images.set(key,image);cache.bytes+=bytes;
 return image;
}
function paintRiderOcclusion(c,m,occluders,left,top,composite,crop){
 const groups=[];
 let maskPath,opaqueFaces,opaqueLines;
 c.save();c.translate(-left,-top);
 for(const {car,rider,options}of occluders){
  c.save();c.translate(car.x,car.y-car.z);
  const transform=c.getTransform(),query={depth:0,left:(crop?.left??0)-transform.e-1,right:(crop?.right??c.canvas.width)-transform.e+1,
   top:(crop?.top??0)-transform.f-1,bottom:(crop?.bottom??c.canvas.height)-transform.f+1};
  let carMask=false;
  for(const part of TRAIN_PARTS){
   const alpha=part==='roof'?(options.roofAlpha<.025?0:options.roofAlpha??1):1;
   if(!alpha||part==='roof'&&car.kind==='tender')continue;
   // The frame belongs to one car. Reuse its posed part transform for
   // every passenger, retaining the original order of floating-point math.
   const frame=options.occlusionFrame;
   const transforms=frame&&(frame.transforms??=new Map());
   let pose=transforms?.get(part);
   if(!pose||pose.car!==car){
    const nativeWheels=part==='wheels'&&!options.design.art?.[car.kind+':wheels:'+trainViewIndex(car.a)];
    const posed=trainVisualPartCar(options.design,car,nativeWheels?'chassis':part),delta=car.a-posed.a;
    pose={car,posed,cos:Math.cos(delta),sin:Math.sin(delta),sa:Math.sin(posed.a),ca:Math.cos(posed.a)};
    transforms?.set(part,pose);
   }
   const {posed,cos,sin}=pose;
   const clip={...rider,x:cos*rider.x-sin*rider.y,y:sin*rider.x+cos*rider.y};
   c.globalAlpha=alpha;c.globalCompositeOperation=composite;
   const mesh=trainOcclusionGeometry(c,options.design,posed,part,options);
   query.depth=pose.sa*clip.x+pose.ca*clip.y;
   if(mesh&&!selectTrainOcclusionGroups(mesh,query,groups).length)continue;
   if(!maskPath){
    m.setTransform(1,0,0,1,0,0);m.globalAlpha=1;m.globalCompositeOperation='source-over';
    m.clearRect(0,0,m.canvas.width,m.canvas.height);
    maskPath={path:new Path2D(),count:0,lines:new Map()};opaqueFaces=[];opaqueLines=new Map();
   }
   if(!carMask){m.save();m.setTransform(transform);carMask=true;}
   if(mesh)paintTrainOcclusionGeometry(c,m,groups,query,transform,posed,clip,options,opaqueFaces,opaqueLines,maskPath,composite);
   else drawTrainPart(c,options.design,posed,part,{...options,riderClip:clip,actorMask:true,opaqueFaces,opaqueLines,opaqueRaster:m});
  }
  c.restore();if(carMask)m.restore();
 }
 c.restore();
 if(!maskPath)return null;
 for(const face of opaqueFaces){
  const area=face.reduce((sum,[x,y],i)=>{const b=face[(i+1)%face.length];return sum+x*b[1]-y*b[0];},0);
  if(area<0)face.reverse();
  face.forEach(([x,y],i)=>i?maskPath.path.lineTo(x,y):maskPath.path.moveTo(x,y));maskPath.path.closePath();
 }
 m.fillStyle='#ffffff';m.fill(maskPath.path);m.strokeStyle='#ffffff';m.lineCap='butt';m.lineJoin='round';
 for(const [width,segments]of opaqueLines){
  let path=maskPath.lines.get(width);
  if(!path){path=new Path2D();maskPath.lines.set(width,path);}
  for(const [a,b]of segments){path.moveTo(a[0],a[1]);path.lineTo(b[0],b[1]);}
 }
 for(const [width,path]of maskPath.lines){m.lineWidth=width;m.stroke(path);}
 return opaqueFaces.length+maskPath.count;
}
// Composite foreground faces onto this actor alone. Repainting a region of the
// world after each rider could otherwise cover an already drawn neighbour.
export function drawTrainRiderLayer(ctx,renderer,actor,occluders,paint,timing){
 if(!occluders.length||typeof document==='undefined'){paint(ctx);return;}
 timing?.count('maskCalls');
 const previous=timing?.switchTo('maskMs');
 const metrics=renderer.trainLayerMetrics,started=metrics?performance.now():0;
 // The seated NPC pose has no combat equipment or trails. Its tighter crop
 // lets the geometry pass discard the rest of the nearby carriage earlier.
 const size=actor.trainStudent?120:192,above=actor.trainStudent?84:128;
 let layers=surfaces.get(renderer);
 if(!layers){layers=new Map();surfaces.set(renderer,layers);}
 let layer=layers.get(size);
 if(!layer||!railwayRasterReady(layer.canvas)||!railwayRasterReady(layer.mask)){const canvas=makeSurface(size),mask=makeSurface(size);layer={canvas,ctx:layerContext(canvas),mask,maskCtx:layerContext(mask)};layers.set(size,layer);}
 const c=layer.ctx,m=layer.maskCtx,elevation=actor.jumpHeight||actor.groundHeight||0,left=Math.floor(actor.x)-size/2,top=Math.floor(actor.y-elevation)-above;
 const own=actor.trainRide&&!actor.trainRide.gangway&&!elevation&&occluders.find(({car,options})=>
  car.index===actor.trainRide.car&&(!car.service||car.service===actor.trainRide.service)&&options.occlusionFrame?.closedRoof);
 const roof=own&&own.options.occlusionFrame.closedRoof;
 const rx=roof?left-own.car.x+roof.half:0,ry=roof?top-own.car.y+own.car.z+roof.top:0;
 const culled=()=>{if(metrics)metrics.roofCulled=(metrics.roofCulled||0)+1;};
 if(roof&&coveredByRoof(roof,rx,ry,rx+size,ry+size)){culled();timing?.switchTo(previous);return;}
 c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.clearRect(0,0,size,size);c.imageSmoothingEnabled=false;
 c.save();c.translate(-left,-top);timing?.switchTo(previous);paint(c);timing?.switchTo('maskMs');c.restore();
 if(roof){
  c.globalCompositeOperation='destination-out';c.drawImage(roof.canvas,-rx,-ry);
  c.globalCompositeOperation='source-over';
 }
 const painted=metrics?performance.now():0,key=matteKey(actor,occluders,left,top);
 const cached=key?riderMatte(maskCache(renderer,occluders[0].options.design),size+':'+key,size,
  (tint,mask)=>paintRiderOcclusion(tint,mask,occluders,left,top,'source-over')):null;
 let faces;
 if(cached){c.globalCompositeOperation='source-atop';c.drawImage(cached.tint,0,0);}
 else {
  const crop=actor.trainStudent?{left:24,right:96,top:19,bottom:110}:null;
  faces=paintRiderOcclusion(c,m,occluders,left,top,'source-atop',crop);
 }
 if(cached||faces!==null){
  c.globalAlpha=1;c.globalCompositeOperation='destination-out';c.drawImage(cached?.mask||layer.mask,0,0);
 }
 const masked=metrics?performance.now():0;
 // Keep the complete occlusion path: removing even distant edges can
 // change Canvas antialiasing on the visible face. Crop only the final
 // copy, and only when its destination actually clips the rider.
 const t=ctx.getTransform?.();
 if(!actor.trainStudent&&t&&t.a>0&&t.d>0&&!t.b&&!t.c&&!ctx.imageSmoothingEnabled&&
    ctx.globalCompositeOperation==='source-over'&&ctx.filter==='none'&&!ctx.shadowBlur&&!ctx.shadowOffsetX&&!ctx.shadowOffsetY){
  const x0=Math.max(0,Math.floor(-t.e/t.a-left)-1),y0=Math.max(0,Math.floor(-t.f/t.d-top)-1);
  const x1=Math.min(size,Math.ceil((ctx.canvas.width-t.e)/t.a-left)+1),y1=Math.min(size,Math.ceil((ctx.canvas.height-t.f)/t.d-top)+1);
  if(x1>x0&&y1>y0)ctx.drawImage(layer.canvas,x0,y0,x1-x0,y1-y0,left+x0,top+y0,x1-x0,y1-y0);
 }else ctx.drawImage(layer.canvas,left,top);
 timing?.switchTo(previous);
 if(metrics){metrics.calls=(metrics.calls||0)+1;metrics.cached=(metrics.cached||0)+Number(!!cached);metrics.empty=(metrics.empty||0)+Number(faces===null);metrics.paintMs=(metrics.paintMs||0)+painted-started;metrics.maskMs=(metrics.maskMs||0)+masked-painted;metrics.copyMs=(metrics.copyMs||0)+performance.now()-masked;metrics.faces=(metrics.faces||0)+(faces||0);}
}
export function trainRiderLayerSize(){return {width:192,height:192};}
