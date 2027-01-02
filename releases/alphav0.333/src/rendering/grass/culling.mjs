// Conservative CPU rejection of already shader-rejected grass instances.
// Instance data is sorted by root Y at construction; retain exact order in
// small contiguous runs. Metadata built once per upload, never per frame.
// Keep the whole blade-height + 12/zoom shader guard (plus float tolerance).
const STRIDE=8,BYTES=32,BAND=64,EPS=.05;
export function grassCullBands(data,chunkY){
 const rows=[];let lastY=-Infinity;
 for(let i=0;i<data.length;i+=STRIDE){
  const x=data[i],y=data[i+1],h=data[i+2];
  if(!Number.isFinite(x)||!Number.isFinite(y)||!Number.isFinite(h)||h<0||y<lastY)return null;
  lastY=y;
  const bucket=Math.floor((y-chunkY)/BAND);let r=rows.at(-1);
  if(!r||r.bucket!==bucket){
   r={bucket,start:i/STRIDE,end:i/STRIDE+1,minX:x,maxX:x,minY:y,maxY:y,maxHeight:h};rows.push(r);
  }else{
   r.end=i/STRIDE+1;r.minX=Math.min(r.minX,x);r.maxX=Math.max(r.maxX,x);
   r.minY=Math.min(r.minY,y);r.maxY=Math.max(r.maxY,y);r.maxHeight=Math.max(r.maxHeight,h);
  }
 }
 return rows;
}
function slice(entry,start,end){
 if(start===0&&end===entry.count)return entry;
 const key=start+':'+end;const cache=entry.cullSlices??=new Map();let result=cache.get(key);
 if(!result){result={buffer:entry.buffer,x:entry.x,y:entry.y,count:end-start,bytes:(end-start)*BYTES,offset:start*BYTES};cache.set(key,result);}
 // Four bands normally yield <=10 distinct contiguous ranges; cap
 // defensive outliers. Cache identity preserves backLayer's stable merge.
 if(cache.size>16)cache.delete(cache.keys().next().value);
 return result;
}
export function visibleGrassBatches(batches,camera,worldWidth,worldHeight){
 // Extremely distant boundless coordinates or atlas overviews can exceed
 // the fixed float32 rounding allowance. Keep the original shader-only
 // culling there rather than risk rejecting a root at a precision edge.
 if(!(camera.zoom>=.05)||Math.abs(camera.x)>100000||Math.abs(camera.y)>100000||Math.max(worldWidth,worldHeight)>50000)return batches;
 const left=camera.x-worldWidth/2,right=camera.x+worldWidth/2,top=camera.y-worldHeight/2,bottom=camera.y+worldHeight/2,extra=12/camera.zoom+EPS;
 let result=null;
 for(let i=0;i<batches.length;i++){
  const b=batches[i],bands=b.cullBands;
  if(!bands?.length){if(result)result.push(b);continue;}
  let start=-1,end=-1,changed=false;
  const flush=()=>{if(start>=0){result.push(slice(b,start,end));start=end=-1;}};
  for(const r of bands){
   const margin=r.maxHeight+extra;
   if(r.maxX<left-margin||r.minX>right+margin||r.maxY<top-margin||r.minY>bottom+margin){
    if(!changed){if(!result)result=batches.slice(0,i);changed=true;}
    flush();continue;
   }
   if(start<0)start=r.start;
   end=r.end;
  }
  if(changed)flush();else if(result)result.push(b);
 }
 return result||batches;
}
