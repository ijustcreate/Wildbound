import {figurePins} from './observatory-figure-pins.mjs';
import catalog from '../assets/astronomy/sky-catalog.json' with {type:'json'};

const images=[],figures=new Map(),rad=Math.PI/180;
const dot=(a,b)=>a.reduce((n,value,i)=>n+value*b[i],0);
const unit=a=>a.map(v=>v/Math.hypot(...a));
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const anchors=new Set([...catalog.constellations.flatMap(c=>c[3].flat()),...Object.values(figurePins).flat().map(p=>p[2])]);
const positions=new Map(catalog.stars.filter(s=>anchors.has(s[0])).map(([id,ra,dec])=>[id,[Math.cos(dec*rad)*Math.cos(ra*rad),Math.cos(dec*rad)*Math.sin(ra*rad),Math.sin(dec*rad)]]));
function figure(id){
 if(figures.has(id))return figures.get(id);
 const index=catalog.constellations.findIndex(c=>c[0]===id);
 if(index<0)return null;
 const ids=[...new Set(catalog.constellations[index][3].flat())];
 const members=ids.map(i=>positions.get(i));
 const center=unit(members.reduce((sum,p)=>sum.map((v,i)=>v+p[i]),[0,0,0]));
 // On a sky chart east is left. Register the engraving in the figure's own
 // spherical longitude and latitude so it turns with the stars at every site and hour.
 let right=unit(cross(center,[0,0,1])),up=unit(cross(right,center));
 if(id==='Gem'){
  const heads=unit(positions.get(36850).map((v,i)=>v+positions.get(37826)[i]));
  up=unit(heads.map((v,i)=>v-center[i]*dot(heads,center)));right=unit(cross(center,up));
 }
 const angles=p=>[Math.atan2(dot(p,right),dot(p,center)),Math.asin(Math.max(-1,Math.min(1,dot(p,up))))];
 const surface=(s,t)=>center.map((n,i)=>Math.cos(t)*(Math.cos(s)*n+Math.sin(s)*right[i])+Math.sin(t)*up[i]);
 const projected=members.map(angles);
 const xs=projected.map(p=>p[0]),ys=projected.map(p=>p[1]);
 const left=Math.min(...xs),top=Math.max(...ys),width=Math.max(...xs)-left,height=top-Math.min(...ys);
 const artWidth=Math.max(.035,width,height*.58)*1.24,artHeight=Math.max(.035,height,width*.58)*1.24;
 const steps=figurePins[id]?.length>4?6:4;const grid=[];
 for(let y=0;y<=steps;y++)for(let x=0;x<=steps;x++){
  const u=x/steps,v=y/steps;
  grid.push(surface(left+(u-.5)*artWidth+width*.5,top-(v-.5)*artHeight-height*.5));
 }
 const uv=grid.map((_,i)=>[i%(steps+1)/steps,Math.floor(i/(steps+1))/steps]);
 const triangles=[];
 for(let y=0;y<steps;y++)for(let x=0;x<steps;x++){
  const i=y*(steps+1)+x;triangles.push([i,i+1,i+steps+2],[i,i+steps+2,i+steps+1]);
 }
 const hipAt=new Map();
 const pins=figurePins[id];
 if(pins){
  const measured=pins.map(([x,y,hip])=>{
   const [s,t]=angles(positions.get(hip));return {x:x/128,y:y/128,s,t};
  });
  // Use a fitted rotation and scale for the outer paper, then subdivide it
  // at each authored landmark. Each pin projects exactly onto its own star.
  const avg=key=>measured.reduce((n,p)=>n+p[key],0)/measured.length;
  const cx=avg('x'),cy=avg('y'),cs=avg('s'),ct=avg('t');
  // Choose the orientation from every landmark, not the sign of one noisy
  // three-point triangle (e.g. the nearly collinear stars of Aries).
  const candidate=hand=>{
    let cosine=0,sine=0,den=0;
    for(const p of measured){
      const x=p.x-cx,y=(p.y-cy)*hand;den+=x*x+y*y;
      cosine+=x*(p.s-cs)+y*(p.t-ct);sine+=x*(p.t-ct)-y*(p.s-cs);
    }
    cosine/=den;sine/=den;
    const fitted=(x,y)=>[cs+(x-cx)*cosine-(y-cy)*hand*sine,ct+(x-cx)*sine+(y-cy)*hand*cosine];
    const error=measured.reduce((sum,p)=>{const [s,t]=fitted(p.x,p.y);return sum+(s-p.s)**2+(t-p.t)**2;},0);
    return {error,fitted};
  };
  const fits=[candidate(1),candidate(-1)].sort((a,b)=>a.error-b.error);
  const {fitted}=fits[0];
  for(let i=0;i<uv.length;i++){
   const [x,y]=uv[i],[s,t]=fitted(x,y);
   let ds=0,dt=0,total=0;
   for(const p of measured){const weight=1/Math.max(1e-12,((x-p.x)**2+(y-p.y)**2)**2),[h,v]=fitted(p.x,p.y);ds+=weight*(p.s-h);dt+=weight*(p.t-v);total+=weight;}
   grid[i]=surface(s+ds/total,t+dt/total);
  }
 }
 // Register unillustrated chart landmarks by their tangent-plane UVs as well.
 const registered=pins||projected.map(([s,t],i)=>[128*(.5+(s-left-width*.5)/artWidth),128*(.5+(top-height*.5-t)/artHeight),ids[i]]);
 for(const [px,py,hip] of registered){
   const x=px/128,y=py/128,k=uv.length;
   const contains=([a,b,c])=>[[a,b],[b,c],[c,a]].every(([j,h])=>(uv[h][0]-uv[j][0])*(y-uv[j][1])-(uv[h][1]-uv[j][1])*(x-uv[j][0])>=-1e-10);
   const existing=uv.findIndex(([u,v])=>Math.abs(u-x)+Math.abs(v-y)<1e-9);
   if(existing>=0){grid[existing]=positions.get(hip);hipAt.set(existing,hip);continue;}
   const which=triangles.findIndex(contains);if(which<0)continue;
   const [a,b,c]=triangles[which];uv.push([x,y]);grid.push(positions.get(hip));
   hipAt.set(k,hip);triangles.splice(which,1,[a,b,k],[b,c,k],[c,a,k]);
 }
 // Split long angular edges before projecting the inside of the globe onto the lens.
 const midpoints=new Map(),fine=[];
 function split(a,b,c,depth=0){
  if(fine.length>=8192)return;
  if(![grid[a],grid[b],grid[c]].every(v=>v?.every(Number.isFinite)))return;
  if(depth>=8){fine.push([a,b,c]);return;}
  if(dot(grid[a],grid[b])>Math.cos(8*rad)&&dot(grid[b],grid[c])>Math.cos(8*rad)&&dot(grid[c],grid[a])>Math.cos(8*rad)){fine.push([a,b,c]);return;}
  const mid=(i,j)=>{
   const key=Math.min(i,j)+','+Math.max(i,j);
   if(midpoints.has(key))return midpoints.get(key);
   const k=grid.length,[sa,ta]=angles(grid[i]),[sb,tb]=angles(grid[j]);
   grid.push(surface(sa+Math.atan2(Math.sin(sb-sa),Math.cos(sb-sa))/2,(ta+tb)/2));
   uv.push(uv[i].map((v,n)=>(v+uv[j][n])/2));midpoints.set(key,k);return k;
  };
  const ab=mid(a,b),bc=mid(b,c),ca=mid(c,a);
  split(a,ab,ca,depth+1);split(ab,b,bc,depth+1);split(ca,bc,c,depth+1);split(ab,bc,ca,depth+1);
 }
 for(const tri of triangles)split(...tri);
 const result={grid,index,uv,triangles:fine,hipAt};figures.set(id,result);return result;
}
export function figureLandmarkPositions(sky,id,camera){
 const f=figure(id);if(!f)return [];
 return [...f.hipAt].map(([i,hip])=>({hip,uv:f.uv[i],screen:camera.point(sky.starById.get(hip)?.direction||sky.horizontalFromICRS(f.grid[i]))}));
}
function projectedFigure(sky,id,camera,m,r){
 if(!id||!sky.horizontalFromICRS||typeof Image==='undefined')return;
 const f=figure(id);if(!f)return;
 const sheet=Math.floor(f.index/16);
 if(!images[sheet]){const img=new Image();img.src=new URL('../assets/astronomy/figures-'+sheet+'.png',import.meta.url).href;images[sheet]=img;}
 const image=images[sheet];if(!image.naturalWidth)return;
 const sw=image.naturalWidth/4,sh=image.naturalHeight/4,sx=f.index%4*sw,sy=Math.floor(f.index%16/4)*sh;
 const uv=f.uv.map(([x,y])=>[sx+x*sw,sy+y*sh]);
 const points=f.grid.map((v,i)=>{const dir=sky.starById.get(f.hipAt.get(i))?.direction||sky.horizontalFromICRS(v),p=camera.point(dir);return p&&{x:m+r*p.x,y:m+r*p.y};});
 return {f,image,uv,points};
}
// Read each local atlas sheet once. Rasterize into the lens bounds so a
// triangle near the projection plane cannot generate offscreen raster work.
const sheetPixels=new WeakMap(),layers=new WeakMap();
function pixelsFor(image){
 let pixels=sheetPixels.get(image);
 if(!pixels){
  const canvas=document.createElement('canvas');
  canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(image,0,0);
  pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;
  sheetPixels.set(image,pixels);
 }
 return pixels;
}

function stampFigure(layer,shape,horizon,opacity){
 const {size,pixels,blocked,left,right}=layer;
 const {image,f,points,uv}=shape,source=pixelsFor(image),width=image.naturalWidth;
 const tileW=width/4,tileH=image.naturalHeight/4;
 const u0=f.index%4*tileW,v0=Math.floor(f.index%16/4)*tileH;
 left.fill(size);right.fill(-1);
 for(const [i,j,k] of f.triangles){
  const a=points[i],b=points[j],d=points[k];
  if(!a||!b||!d)continue;
  const x0=Math.max(0,Math.ceil(Math.min(a.x,b.x,d.x)-.5)),x1=Math.min(size-1,Math.floor(Math.max(a.x,b.x,d.x)-.5));
  const y0=Math.max(0,Math.ceil(Math.min(a.y,b.y,d.y)-.5)),y1=Math.min(horizon,Math.floor(Math.max(a.y,b.y,d.y)-.5));
  if(x0>x1||y0>y1)continue;
  const bx=b.x-a.x,by=b.y-a.y,dx=d.x-a.x,dy=d.y-a.y,det=bx*dy-by*dx;
  if(!Number.isFinite(det)||Math.abs(det)<1e-9)continue;
  const [u,v]=uv[i],du=uv[j][0]-u,dv=uv[j][1]-v,eu=uv[k][0]-u,ev=uv[k][1]-v;
  for(let y=y0;y<=y1;y++){
   let wb=((x0+.5-a.x)*dy-(y+.5-a.y)*dx)/det;
   let wd=(bx*(y+.5-a.y)-by*(x0+.5-a.x))/det;
   for(let x=x0;x<=x1;x++,wb+=dy/det,wd-=by/det){
    if(wb<0||wd<0||wb+wd>1)continue;
    const sx=Math.max(u0,Math.min(u0+tileW-1,Math.floor(u+wb*du+wd*eu)));
    const sy=Math.max(v0,Math.min(v0+tileH-1,Math.floor(v+wb*dv+wd*ev)));
    const src=4*(sy*width+sx),alpha=Math.round(opacity*source[src+3]);
    if(alpha<4)continue;
    left[y]=Math.min(left[y],x);right[y]=Math.max(right[y],x);
    const pixel=y*size+x;
    if(blocked[pixel])continue;
    const dst=pixel*4;
    pixels[dst]=source[src];pixels[dst+1]=source[src+1];pixels[dst+2]=source[src+2];pixels[dst+3]=alpha;
   }
  }
 }
 for(let y=0;y<=horizon;y++)if(right[y]>=0){
  for(let row=Math.max(0,y-1);row<=Math.min(size-1,y+1);row++)
   blocked.fill(1,row*size+Math.max(0,left[y]-1),row*size+Math.min(size,right[y]+2));
 }
}
function rasterFor(context,size){
 let cache=layers.get(context);
 if(!cache||cache.size!==size){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d'),result=ctx.createImageData(size,size);
  cache={canvas,ctx,size,result,pixels:result.data,blocked:new Uint8Array(size*size),left:new Int16Array(size),right:new Int16Array(size)};
  layers.set(context,cache);
 }
 return cache;
}

export function drawAtlas(c,sky,id,camera,m,rad,opacity){
 const shape=opacity&&projectedFigure(sky,id,camera,m,rad);
 if(!shape)return false;
 const cache=rasterFor(c,m*2);
 cache.key=null;cache.pixels.fill(0);cache.blocked.fill(0);
 stampFigure(cache,shape,Math.min(cache.size-1,Math.floor(m+rad*camera.horizon-.5)),.59*opacity);
 cache.ctx.putImageData(cache.result,0,0);
 c.drawImage(cache.canvas,0,0);
 return true;
}

export function drawAtlasLayer(c,sky,scene,focus,camera,m,rad,opacity){
 const size=m*2,cache=rasterFor(c,size);
 const key=[camera.az,camera.alt,camera.depth({x:0,y:0,z:1}),camera.project({az:camera.az,alt:camera.alt-1})?.y,rad,focus,images.filter(im=>im?.naturalWidth).length].join('|');
 if(cache.sky!==sky||cache.key!==key){
 cache.pixels.fill(0);cache.blocked.fill(0);
 const horizon=Math.min(size-1,Math.floor(m+rad*camera.horizon-.5));
 const neighbors=[];
 for(const chart of scene.constellations){
  if(chart.constellation.id===focus||!chart.members.some(s=>s.alt>=0))continue;
  const center=camera.point(chart.mean);
  if(center&&Math.hypot(center.x,center.y)<1.12)neighbors.push({id:chart.constellation.id,distance:Math.hypot(center.x,center.y)});
 }
 neighbors.sort((a,b)=>a.distance-b.distance);
 for(const id of [focus,...neighbors.map(n=>n.id)]){
  const shape=projectedFigure(sky,id,camera,m,rad);
  if(shape)stampFigure(cache,shape,horizon,.59*(id===focus?1:.45));
 }
 cache.ctx.putImageData(cache.result,0,0);cache.sky=sky;cache.key=key;
 }
 c.save();c.globalAlpha=opacity;c.drawImage(cache.canvas,0,0);c.restore();
}
