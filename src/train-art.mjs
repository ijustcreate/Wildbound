import {railwayRaster,railwayRasterReady} from './railway-raster-health.mjs';
import {paintCoachSides,paintTrainFrame,paintTrainDeckEdge,paintTrainEndFrames,paintTrainRoofEnd,trainEngineProfile} from './train-construction.mjs';
import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';
import {opaqueLine} from './rendering/railway/opaque-line.mjs';
import {solidPart} from './rendering/railway/solid-part.mjs';
import {paintTrainSeat,paintTrainTable,paintTrainMachinery,paintTrainCoachPanels,paintTrainCoachLining,paintTrainAisleCloth,paintTrainRoofDetails,paintTrainPartition,paintTrainPartitionSill,paintTrainCabWindows,paintTrainControls,paintTrainFirebox,paintTrainWallLining,paintTrainCabFloor} from './train-craft.mjs';
import {clipTrainFace,clipTrainLine} from './train-depth-clip.mjs';
import {drawTrainWreath} from './holiday-decor.mjs';
import {trainFurniturePainter} from './train-furniture-order.mjs';
import {trainAisleCutaway,trainWallOccludes} from './train-visibility.mjs';
import {drawTenderCoal,coalClusters} from './train-coal.mjs';
import {vehicleReflectionColors} from './car-art.mjs';
import {TRAIN_PARTS,TRAIN_VIEWS,trainInterior,tenderLayout,trainDoorGeometry,trainSideDoorSpans} from './train-design.mjs';
import {trainCocoaCups,nativeCompartmentAisle,isTrainChessTable} from './train-interior.mjs';
import {trainLiveryKey,trainLiveryPaint} from './train-livery.mjs';
import {trainWorld} from './train-track.mjs';
import {trainRoofVents} from './train-craft.mjs';
export const TRAIN_ART_SIZE={width:560,height:300,x:280,y:210};
export const trainViewAngle=i=>Math.PI/2+i*Math.PI/4;
export const trainViewIndex=a=>((Math.round((a-Math.PI/2)/(Math.PI/4))%8)+8)%8;
const shades=new Map();
function shade(hex,k){
 const key=hex+':'+Math.round(k*1024);
 if(shades.has(key))return shades.get(key);
 const value='#'+[1,3,5].map(i=>Math.round(Math.max(0,Math.min(255,parseInt(hex.slice(i,i+2),16)*k))).toString(16).padStart(2,'0')).join('');
 if(shades.size>=4096)shades.delete(shades.keys().next().value);
 shades.set(key,value);
 return value;
}
const pixel=n=>Math.round(n);
// Native part caches are drawn at 1:1 with an integer translation. Merge
// equal scanlines there only. The camera and custom art keep their original
// subpixel sampling, which would otherwise change the edges.
const partPens=new WeakSet();
// A projected convex face crosses each integer row twice. Walk each edge
// once instead of testing every edge at every row. Reuse scratch storage
// only while calculating spans, before issuing any drawing calls.
const firstX=new Float64Array(1024),lastX=new Float64Array(1024),crossings=new Uint8Array(1024);
function faceSpans(c,points,top,bottom){
 const height=bottom-top;
 if(height>crossings.length)return false;
 crossings.fill(0,0,height);
 let a=points[points.length-1];
 for(let i=0;i<points.length;i++){
  const b=points[i],x=a[0],y=a[1],dx=b[0]-x,dy=b[1]-y;
  const end=Math.max(y,b[1]);
  for(let row=Math.min(y,b[1]);row<end;row++){
   const k=row-top;
   // Preserve the original order of operations at exact pixel boundaries.
   const hit=x+(row+.5-y)*dx/dy;
   if(crossings[k]===2)return false; // concave or self-intersecting face
   if(crossings[k]++===0)firstX[k]=hit;
   else lastX[k]=hit;
  }
  a=b;
 }
 let left=0,right=-1,start=0;
 for(let k=0;k<height;k++){
  const l=Math.ceil(Math.min(firstX[k],lastX[k])),r=Math.floor(Math.max(firstX[k],lastX[k]));
  if(l===left&&r===right)continue;
  if(right>=left)c.fillRect(left,top+start,right-left+1,k-start);
  left=l;right=r;start=k;
 }
 if(right>=left)c.fillRect(left,top+start,right-left+1,height-start);
 return true;
}
function partFace(c,points,color){
 if(!partPens.has(c))return pixelPolygon(c,points.map(([x,y])=>({x,y})),color);
 let top=Infinity,bottom=-Infinity;
 for(const [,y] of points){top=Math.min(top,y);bottom=Math.max(bottom,y);}
 c.fillStyle=color;
 // Axis-aligned panels have identical integer spans on every row.
 if(points.length===4){
  const [a,b,d,e]=points;
  if((a[0]===b[0]&&b[1]===d[1]&&d[0]===e[0]&&e[1]===a[1])||
     (a[1]===b[1]&&b[0]===d[0]&&d[1]===e[1]&&e[0]===a[0])){
   if(bottom>top)c.fillRect(Math.min(a[0],d[0]),top,Math.abs(d[0]-a[0])+1,bottom-top);
   return;
  }
 }
 if(!faceSpans(c,points,top,bottom))pixelPolygon(c,points.map(([x,y])=>({x,y})),color);
}
function partEdge(c,a,b,color,width){
 if(partPens.has(c)&&c.globalAlpha===1&&/^#[0-9a-f]{6}$/i.test(color)){
  const w=Math.max(1,Math.round(width));
  c.fillStyle=color;
  opaqueLine(c,a[0],a[1],b[0],b[1],w);
 }else pixelLine(c,{x:a[0],y:a[1]},{x:b[0],y:b[1]},color,width);
}
function painter(ctx,car,{riders=[],world=null,occlusionOnly=false,exteriorFront=false,signatureOnly=false,visibilityBits=null,riderClip=null,maskFaces=null,actorMask=false,opaqueFaces=null,opaqueLines=null,wallVisibility=null,primitiveSink=null,occlusionCapture=false}={}){
 let wallDrawing=false;const a=car.a,ca=Math.cos(a),sa=Math.sin(a),project=([x,y,z=0])=>[pixel(ca*x-sa*y),pixel(sa*x+ca*y-z)];
 const opaque=color=>actorMask&&opaqueFaces&&ctx.globalAlpha*(typeof color==='string'&&/^#[a-f0-9]{8}$/i.test(color)?parseInt(color.slice(7,9),16)/255:1)>=.999;
 const maskTransform=opaqueFaces?ctx.getTransform():null;
 const record=points=>{const m=maskTransform,face=points.map(([x,y])=>[m.a*x+m.c*y+m.e,m.b*x+m.d*y+m.f]);if(face.every(p=>p[0]<-1)||face.every(p=>p[0]>ctx.canvas.width+1)||face.every(p=>p[1]<-1)||face.every(p=>p[1]>ctx.canvas.height+1))return;opaqueFaces.push(face);};
 const path=points=>{ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();};
 function line(vertices,color,width=2,seatCushionId=null){
  if(signatureOnly||occlusionOnly&&!wallDrawing)return;
  if(primitiveSink){primitiveSink({kind:'line',points:vertices,color,width,alpha:ctx.globalAlpha,seatCushionId});return;}
  if(!riderClip&&!maskFaces&&!actorMask){const points=vertices.map(project);for(let i=1;i<points.length;i++)partEdge(ctx,points[i-1],points[i],color,width);return;}
  const segments=riderClip?clipTrainLine(vertices,a,riderClip):vertices.slice(1).map((p,i)=>[vertices[i],p]);
  for(const segment of segments){
   const points=segment.map(project),[[x0,y0],[x1,y1]]=points,len=Math.hypot(x1-x0,y1-y0)||1,nx=-(y1-y0)/len*width/2,ny=(x1-x0)/len*width/2,quad=[[x0+nx,y0+ny],[x1+nx,y1+ny],[x1-nx,y1-ny],[x0-nx,y0-ny]];
   if(maskFaces){maskFaces.push(quad);continue;}if(opaque(color)){if(opaqueLines){const m=maskTransform,segment=points.map(([x,y])=>[m.a*x+m.c*y+m.e,m.b*x+m.d*y+m.f]),pad=width/2+1;if(segment.every(p=>p[0]<-pad)||segment.every(p=>p[0]>ctx.canvas.width+pad)||segment.every(p=>p[1]<-pad)||segment.every(p=>p[1]>ctx.canvas.height+pad))continue;let lines=opaqueLines.get(width);if(!lines){lines=[];opaqueLines.set(width,lines);}lines.push(segment);}else record(quad);continue;}
   if(actorMask)ctx.globalCompositeOperation='source-atop';ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineJoin='round';ctx.stroke();
  }
 }
 function poly(vertices,color,outline=false,seatCushionId=null){
  if(signatureOnly||occlusionOnly&&!wallDrawing)return;
  if(primitiveSink){primitiveSink({kind:'poly',points:vertices,color,alpha:ctx.globalAlpha,seatCushionId});if(outline)line([...vertices,vertices[0]],outline===true?'#20242c':outline,1.5,seatCushionId);return;}
  const clipped=riderClip?clipTrainFace(vertices,a,riderClip):vertices;if(clipped.length<3)return;const points=clipped.map(project);
  if(maskFaces)maskFaces.push(points);else if(opaque(color))record(points);else {if(actorMask)ctx.globalCompositeOperation='source-atop';partFace(ctx,points,color);}
  if(outline){const ink=outline===true?'#20242c':outline;if(riderClip||actorMask||maskFaces)line([...vertices,vertices[0]],ink,1.5);else{for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length];partEdge(ctx,a,b,ink,1);}}}
 }
 const outsideBox=(x,y,z,w,h,depth)=>{if(!riderClip)return false;const cx=ca*x-sa*y,cy=sa*x+ca*y,hx=Math.abs(ca)*w/2+Math.abs(sa)*h/2,hy=Math.abs(sa)*w/2+Math.abs(ca)*h/2;if(cy+hy<sa*riderClip.x+ca*riderClip.y-1e-6)return true;if(actorMask&&maskTransform&&maskTransform.a===1&&maskTransform.d===1&&!maskTransform.b&&!maskTransform.c){const sx=cx+maskTransform.e,sy=cy+maskTransform.f;return sx+hx<-2||sx-hx>ctx.canvas.width+2||sy+hy-z<-2||sy-hy-z-depth>ctx.canvas.height+2;}return false;};
 // Every box on this part sees the same two side normals. Resolve their
 // stable paint order once and only allocate vertices for the visible sides.
 const nx=Math.abs(sa),ny=Math.abs(ca);
 const box=(x,y,z,w,h,depth,color,outline=false,seatCushionId=null)=>{
  if(signatureOnly||occlusionOnly&&!wallDrawing||seatCushionId&&seatCushionId===riderClip?.seatCushionId||outsideBox(x,y,z,w,h,depth))return;
  const x0=x-w/2,x1=x+w/2,y0=y-h/2,y1=y+h/2,z1=z+depth;
  const sideX=sa>0?x1:x0,sideY=ca>0?y1:y0;
  const across=()=>poly([[x0,sideY,z],[x1,sideY,z],[x1,sideY,z1],[x0,sideY,z1]],shade(color,.68+ny*.12),outline,seatCushionId);
  if(ny&&ny<=nx)across();
  if(nx)poly([[sideX,y0,z],[sideX,y1,z],[sideX,y1,z1],[sideX,y0,z1]],shade(color,.68+nx*.12),outline,seatCushionId);
  if(ny>nx)across();
  poly([[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],color,outline,seatCushionId);
 };
 const obscures=(x,y,z,w,h,depth)=>{
  if(!riders.length){visibilityBits?.push(0);return false;}
  const key=wallVisibility?[car.a,x,y,z,w,h,depth].join(':'):null;
  let fade=key?wallVisibility.get(key):undefined;
  if(fade===undefined){fade=trainWallOccludes(car,riders,x,y,z,w,h,depth);if(key)wallVisibility.set(key,fade);}
  visibilityBits?.push(fade?1:0);
  return fade;
 };
 // The front cab bulkhead sits behind the boiler in front-facing headings.
 // It must fade in its original layer, not be replayed over the cylinder.
 const wallBox=(x,y,z,w,h,depth,color,outline=false)=>{
  const engineCab=car.kind==='engine',frontWall=engineCab&&Math.abs(x+car.length*.07)<car.length*.026&&h>w*2,
   beneathBoiler=frontWall&&sa>1e-6;
  const fade=obscures(x,y,z,w,h,depth);if(signatureOnly&&!engineCab)return;
  if(engineCab&&fade){
   const alongX=w>h,span=alongX?w:h,count=span>=34?3:1;
   for(let i=0;i<count;i++){
    const offset=(i+.5)*span/count-span/2,xx=x+(alongX?offset:0),yy=y+(alongX?0:offset),ww=alongX?w/count:w,hh=alongX?h:h/count;
    const localFade=count===1?fade:obscures(xx,yy,z,ww,hh,depth);
    if(signatureOnly)continue;
    if(occlusionOnly){if(beneathBoiler||!localFade&&!exteriorFront)continue;}
    else if(localFade&&!beneathBoiler&&!riderClip&&!occlusionCapture)continue;
    if(exteriorFront&&sa*xx+ca*yy<0)continue;
    wallDrawing=true;
    if(!localFade)box(xx,yy,z,ww,hh,depth,color,count===1&&outline);
    else{ctx.save();const sill=Math.min(depth,Math.max(0,24-z));if(sill)box(xx,yy,z,ww,hh,sill,color,count===1&&outline);
     const remaining=depth-sill,steps=Math.ceil(remaining/6);
     for(let j=0;j<steps;j++){const height=z+sill+j*6;ctx.globalAlpha=Math.max(.14,.54-.34*Math.max(0,height-24)/40);box(xx,yy,height,ww,hh,Math.min(6,z+depth-height),color);}
     ctx.restore();}
    wallDrawing=false;
   }
   return;
  }
  if(signatureOnly)return;
  if(occlusionOnly&&(!fade&&!exteriorFront||beneathBoiler))return;
  if(exteriorFront&&sa*x+ca*y<0)return;
  if(fade&&!occlusionOnly&&!riderClip&&!occlusionCapture)return;
  wallDrawing=true;
  if(!fade)box(x,y,z,w,h,depth,color,outline);
  else{ctx.save();for(let dz=0;dz<depth;dz+=3){const height=z+dz;ctx.globalAlpha=height<27?1:Math.max(.12,.7-.57*((height-20)/45));box(x,y,height,w,h,Math.min(3,depth-dz),color,dz===0&&height<27?outline:false);}ctx.restore();}
  wallDrawing=false;
 };
 const windowPane=(x,y,z,w,h)=>{if(outsideBox(x,y,z,w,2,h))return;const fade=obscures(x,y,z,w,2,h);if(signatureOnly)return;if(occlusionOnly&&!fade&&!exteriorFront||fade&&!occlusionOnly&&!riderClip&&!occlusionCapture)return;if(exteriorFront&&sa*x+ca*y<0)return;wallDrawing=true;ctx.save();ctx.globalAlpha*=fade?.2:.65;poly([[x-w/2,y,z],[x+w/2,y,z],[x+w/2,y,z+h],[x-w/2,y,z+h]],'#457881');const colors=vehicleReflectionColors(car,world||{time:0,scenery:[]});ctx.globalAlpha*=.4;for(let row=0;row<3;row++)for(let col=0;col<5;col++){const x0=x-w/2+w*col/5,x1=x-w/2+w*(col+1)/5,z0=z+h*row/3,z1=z+h*(row+1)/3;poly([[x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1]],colors[(2-row)*8+Math.floor(col*8/5)]);}ctx.globalAlpha=fade?.2:1;
  for(const side of[-1,1]){const edge=x+side*(w/2-1);poly([[edge-.7,y,z],[edge+.7,y,z],[edge+.7,y,z+h],[edge-.7,y,z+h]],'#736347');}
  line([[x-w/2+1,y,z+h],[x+w/2-1,y,z+h]],'#c6b184',1);line([[x-w/2+1,y,z+1],[x+w/2-1,y,z+1]],'#344f53',1);
  ctx.restore();wallDrawing=false;};
 return {project,poly,line,box,wallBox,windowPane};
}
const wheelRailHalf=d=>(Number.isFinite(d?.gauge)?d.gauge:52)/2;
const wheelFace=(d,side,car)=>side*(wheelRailHalf(d)+(car?.kind==='engine'?7:5));
const wheelCenterZ=r=>r+1;
// A wide top-down car body overhangs the track gauge. Near-side wheel
// housings expose only the lower rim through the dark underframe recess;
// full axle circles remain under the body, never pasted onto the deck.
function wheelCut(points,maxZ){
 if(!Number.isFinite(maxZ))return points;
 const out=[];let a=points.at(-1);
 for(const b of points){const inside=b[2]<=maxZ,was=a[2]<=maxZ;
  if(inside!==was){const t=(maxZ-a[2])/(b[2]-a[2]);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,maxZ]);}
  if(inside)out.push(b);a=b;
 }
 return out;
}
function wheelSpokes(p,x,y,phase,r,from=0,recess=false){
 const z=wheelCenterZ(r),maxZ=recess?z+2:Infinity;
 for(let i=0;i<6;i++){
  const a=phase+i*Math.PI/3,dx=Math.cos(a),dz=Math.sin(a);
  const start=[x+dx*from,y-.4,z+dz*from],end=[x+dx*r*.7,y-.4,z+dz*r*.7];
  if(start[2]>maxZ)continue;
  if(end[2]>maxZ){const t=(maxZ-start[2])/(end[2]-start[2]);end[0]=start[0]+(end[0]-start[0])*t;end[2]=maxZ;}
  p.line([start,end],'#99a1a0',2);
 }
}
function wheel(p,x,y,phase,large=true,details=true,recess=false,railY=y){
 const r=large?14:9,z=wheelCenterZ(r),cap=recess?z+3:Infinity,points=[];
 for(let i=0;i<16;i++){const a=i*Math.PI/8;points.push([x+Math.cos(a)*r,y,z+Math.sin(a)*r]);}
 if(recess){
  // Slightly wider shadow pocket reads as a wheel well, not an object
  // sitting over the flat walkway. Keep its bottom above the rail.
  const pocket=points.map(v=>[x+(v[0]-x)*1.13,y,z+(v[2]-z)*1.02]);
  p.poly(wheelCut(pocket,cap+1),'#29353c');
 }
 // The visible disk is the outer face; its broad steel tread extends
 // inward to the actual rail centerline. Only the lower arc contacts steel.
 for(let i=8;i<16;i++){const a=points[i],b=points[(i+1)%16];
  p.poly([a,b,[b[0],railY,b[2]],[a[0],railY,a[2]]],i===11||i===12?'#55636a':'#303b43');
 }
 p.poly(wheelCut(points,cap),'#1c2630',true);
 const rim=points.map(v=>[x+(v[0]-x)*.82,y-.1,z+(v[2]-z)*.82]);
 p.poly(wheelCut(rim,cap),'#78858a');
 p.poly(wheelCut(rim.map(v=>[x+(v[0]-x)*.72,y-.2,z+(v[2]-z)*.72]),cap),'#37434d');
 if(details)wheelSpokes(p,x,y,phase,r,0,recess);
 p.box(x,y,z-2,5,3,4,'#b4a78b');
}
export function drawTrainPart(ctx,d,car,part,{time=0,distance=0,speed=0,engine=false,doors={},painted=true,staticArt=false,riders=[],world=null,occlusionOnly=false,exteriorFront=false,signatureOnly=false,visibilityBits=null,cocoaTaken=new Set(),tablesOnly=false,furnitureForeground=false,riderClip=null,maskFaces=null,actorMask=false,opaqueFaces=null,opaqueRaster=null,opaqueLines=null,wallVisibility=null,primitiveSink=null,occlusionCapture=false,omitFurnitureId=null,wheelPass='all',wheelMotionOnly=false,bellAngle=0}={}){
 const key=car.kind+':'+part+':'+trainViewIndex(car.a),custom=painted&&d.art?.[key];
 if(custom&&!occlusionOnly&&!riderClip){drawTrainPixelSprite(ctx,custom,-TRAIN_ART_SIZE.x,-TRAIN_ART_SIZE.y);if(part==='machinery'&&car.kind==='engine')drawTrainWreath(painter(ctx,car),car);if(part==='wheels')drawWheelMotion(painter(ctx,car),car,distance);return;}
 if(custom&&riderClip){const faces=[];drawTrainPart(ctx,d,car,part,{time,distance,speed,engine,doors,painted:false,staticArt,riders,world,riderClip,maskFaces:faces,tablesOnly,furnitureForeground});if(!faces.length)return;ctx.save();ctx.beginPath();for(const face of faces){const area=face.reduce((sum,[x,y],i)=>{const b=face[(i+1)%face.length];return sum+x*b[1]-y*b[0];},0);if(area<0)face.reverse();face.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();}ctx.clip();if(actorMask)ctx.globalCompositeOperation='source-atop';drawTrainPixelSprite(ctx,custom,-TRAIN_ART_SIZE.x,-TRAIN_ART_SIZE.y);ctx.restore();if(actorMask&&opaqueRaster&&ctx.globalAlpha>=.999&&custom.palette.every(color=>color==='transparent'||color.length===7||color.endsWith('ff'))){opaqueRaster.save();opaqueRaster.beginPath();for(const face of faces){face.forEach(([x,y],i)=>i?opaqueRaster.lineTo(x,y):opaqueRaster.moveTo(x,y));opaqueRaster.closePath();}opaqueRaster.clip();drawTrainPixelSprite(opaqueRaster,custom,-TRAIN_ART_SIZE.x,-TRAIN_ART_SIZE.y);opaqueRaster.restore();}return;}
 const p=painter(ctx,car,{riders,world,occlusionOnly,exteriorFront,signatureOnly,visibilityBits,riderClip,maskFaces,actorMask,opaqueFaces,opaqueLines,wallVisibility,primitiveSink,occlusionCapture}),L=car.length,W=car.width,P=trainLiveryPaint(d,car),phase=-distance/14,details=!(primitiveSink||actorMask||maskFaces||signatureOnly||occlusionCapture);
 if(part==='chassis'){
  paintTrainFrame(p,car,P);
  p.box(0,0,5,L+4,W-8,8,'#29333b',true);p.box(0,0,11,L-12,W-3,4,'#4c5555');
  for(const x of[-L/2-9,L/2+9]){p.box(x,0,5,20,12,7,'#212a32');for(const y of[-W*.32,W*.32])p.box(x,y,10,8,12,5,'#676e6a');}
 }
 if(part==='wheels'){
  const xs=car.kind==='engine'?[-L*.2,-L*.02,L*.16,L*.34]:car.kind==='tender'?[-L*.28,L*.28]:[-L*.34-12,-L*.34+12,L*.34-12,L*.34+12];
  const engineWheel=car.kind==='engine';
  const sides=[-1,1].filter(side=>wheelPass==='all'||(side*Math.cos(car.a)>=-1e-6?wheelPass==='near':wheelPass==='far')).sort((a,b)=>a*Math.cos(car.a)-b*Math.cos(car.a));
  for(const side of sides){
   const y=wheelFace(d,side,car),railY=side*wheelRailHalf(d),recess=wheelPass==='near';
   for(const x of xs){
    if(wheelMotionOnly)wheelSpokes(p,x,y,phase,engineWheel?14:9,2.8,recess);
    else wheel(p,x,y,phase,engineWheel,!staticArt,recess,railY);
   }
   if(engineWheel&&!staticArt){
    const z=Math.min(wheelCenterZ(14)+(recess?2:7),wheelCenterZ(14)+Math.sin(phase)*7),crank=Math.cos(phase)*7;
    p.line([[xs[0]+crank,y,z],[xs.at(-1)+crank,y,z]],'#c1c1ac',4);
    if(!recess)p.box(L*.35,y-side*5,11,30,13,13,'#4c565c');
    p.line([[L*.35,y+side,17],[L*.15+Math.cos(phase)*9,y+side,z]],'#a9aaa2',3);
   }
  }
 }
 if(part==='body'){
  const aisle=nativeCompartmentAisle(d,car);
  if(!d.art?.[car.kind+':trim:'+trainViewIndex(car.a)])for(const side of[-1,1].filter(side=>side*Math.cos(car.a)<-1e-6))p.line([[-L/2+6,side*(W/2+1),22],[L/2-6,side*(W/2+1),22]],P.lining,2);
  p.box(0,0,14,L-5,W,5,['seats','caboose'].includes(car.kind)?P.wood:'#64727b',true);
  if(['seats','caboose'].includes(car.kind)){for(let x=-L/2+12,i=0;x<L/2-5;x+=16,i++){p.line([[x,-W/2+5,20],[x,W/2-5,20]],shade(P.wood,.75),1);const y=i%2?W*.12:-W*.2;p.line([[x+1,y,20],[Math.min(x+14,L/2-6),y,20]],shade(P.wood,.84),1);p.line([[x+3,-W*.31,20],[x+3,-W*.12,20]],shade(P.wood,1.08),1);}}
  paintTrainDeckEdge(p,car,P);
  if(car.kind==='compartments'){
   p.box(0,0,19,L-18,W-15,1,'#526d72');
   const center=aisle?.center??W/2-16,half=aisle?.half??6;
   p.box(0,center,20,L-24,2*half+2,.2,shade(P.seats,.55));
   for(const y of[center-half,center+half])p.line([[-L/2+14,y,20.3],[L/2-14,y,20.3]],shade(P.lining,.73),1);
  }
  if(details&&!occlusionOnly)paintTrainAisleCloth(p,car,P,aisle);
  if(car.kind==='tender'){
   const bunker=tenderLayout(car),BW=bunker.bunkerWidth,BL=bunker.bunkerLength;
   p.box(0,0,19,L-5,W-7,2,'#a58c64',true);
   // Raised, brass-edged grating visibly follows the playable perimeter.
   for(const side of[-1,1]){const y=side*(BW/2+13);p.box(0,y,21,L-10,23,2,'#69756c');for(let x=-L/2+8;x<L/2-5;x+=9)p.line([[x,y-9,24],[x,y+9,24]],'#89968a',1);p.line([[-L/2+5,side*(W/2-6),24],[L/2-5,side*(W/2-6),24]],P.lining,2);p.wallBox(0,side*(W/2-3),20,L-8,4,10,P.body,true);}
   for(const x of[-L/2+13,L/2-13]){p.box(x,0,21,23,W-12,2,'#89907a');for(let y=-W/2+8;y<W/2-6;y+=9)p.line([[x-8,y,24],[x+8,y,24]],'#97a18a',1);}
   p.box(0,0,23,BL,BW,7,'#232c31');
   const bunkerWalls=[...[-BW/2,BW/2].map(y=>({x:0,y,w:BL+4,h:4})),...[-BL/2,BL/2].map(x=>({x,y:0,w:4,h:BW+4}))],near=o=>Math.sin(car.a)*o.x+Math.cos(car.a)*o.y>=-1e-6,paintWall=o=>{p.wallBox(o.x,o.y,23,o.w,o.h,18,P.body,true);p.wallBox(o.x,o.y,40,o.w+1,o.h+1,3,shade(P.body,.7),true);};
   for(const wall of bunkerWalls.filter(o=>!near(o)))paintWall(wall);
   if(primitiveSink&&!occlusionOnly)primitiveSink({kind:'coal'});else if(!occlusionOnly&&!(maskFaces?false:drawTenderCoal(actorMask&&opaqueRaster?opaqueRaster:ctx,car,time,speed,riderClip)))paintCoalFallback(p,car,time,speed);
   for(const wall of bunkerWalls.filter(near))paintWall(wall);

  }else if(car.kind==='engine'){
   if(details&&!occlusionOnly)paintTrainCabFloor(p,car,P);
   paintTrainEndFrames(p,car,P);
   // Cab ends stay open at the footboards; doors match the boarding geometry.
   for(const y of[-W/2+3,W/2-3]){const doorway=trainSideDoorSpans(car)[0],front=-L*.12,rear=doorway.max;p.wallBox((rear+front)/2,y,19,front-rear,6,18,P.body,true);p.wallBox((rear+front)/2,y,48,front-rear,5,5,P.lining);for(const x of[doorway.min-2,doorway.max+2,-L*.15])p.wallBox(x,y,36,4,6,28,P.body);p.windowPane((rear+front)/2,y,39,Math.max(12,front-rear-10),10);}
   p.wallBox(trainEngineProfile(car).cabFront,0,19,9,W-6,41,P.body,true);
  }else{
   paintTrainEndFrames(p,car,P);
   const wallY=W/2-3;
   const middle=trainSideDoorSpans(car)[1].min;
   paintCoachSides(p,car,P,middle);
   if(details){
    paintTrainCoachPanels(p,car,P);
    if(!occlusionOnly)paintTrainCoachLining(p,car,P,middle*2,wallY);
   }
   // End wall door opening remains traversable between coaches.
   for(const x of[-L/2+4,L/2-4])for(const side of[-1,1])p.wallBox(x,side*(W/4+10),19,6,W/2-20,41,P.body,true);
  }
 }
 if(part==='furniture'){
  const interior=trainInterior(d,car),aisle=nativeCompartmentAisle(d,car);
  const cutaway=!d.art?.[key]&&trainAisleCutaway(car,aisle,riders),isAislePanel=o=>cutaway&&o.y===aisle.wallY&&(o.kind==='wall'||o.kind==='door');
  if(signatureOnly){
   visibilityBits?.push(Number(cutaway));
   for(const o of interior){
    if(isAislePanel(o))continue;
    if(o.kind==='wall'&&!(car.kind==='engine'&&o.id==='cab-bulkhead'&&!d.interiors?.[car.id]))p.wallBox(o.x,o.y,20,o.w,o.h,27,'#51433e',true);
    else if(o.kind==='door'){const panel=trainDoorGeometry(o,doors[car.id+':'+o.id]??o.open);p.wallBox(panel.x,panel.y,20,o.w,o.h,25,'#6f4d3c',true);}
   }
   if(car.kind==='engine')paintTrainCabWindows(p,car,P);
   return;
  }
  const furniture=actorMask||maskFaces?p:trainFurniturePainter(p,car),cups=trainCocoaCups(car,interior).sort((a,b)=>Math.sin(car.a)*(a.x-b.x)+Math.cos(car.a)*(a.y-b.y)),objects=interior.filter(o=>o.id!==omitFurnitureId&&(!tablesOnly||o.kind==='table')&&(!furnitureForeground||['table','seat','console','firebox'].includes(o.kind))).slice().sort((a,b)=>Math.sin(car.a)*(a.x-b.x)+Math.cos(car.a)*(a.y-b.y));
  for(const o of objects){const {x,y,w,h}=o;
   if(isAislePanel(o)){paintTrainPartitionSill(furniture,o,P,doors[car.id+':'+o.id]??o.open);continue;}
   if(o.kind==='wall'){if(car.kind==='engine'){if(o.id!=='cab-bulkhead'||d.interiors?.[car.id])furniture.wallBox(x,y,20,w,h,27,shade(P.body,.82),true);}else paintTrainPartition(furniture,o,P,details);}
   if(o.kind==='door'){const open=doors[car.id+':'+o.id]??o.open,panel=trainDoorGeometry(o,open);furniture.wallBox(panel.x,panel.y,20,w,h,25,'#6f4d3c',true);furniture.box(panel.x+w*.3,y,34,3,4,3,P.lining);}
   if(o.kind==='table'){paintTrainTable(furniture,o,P,isTrainChessTable(car,o));for(const {table,id,x,y,scale} of cups){if(table!==o||cocoaTaken.has(car.id+':'+id))continue;const ring=(radius,z)=>Array.from({length:12},(_,i)=>{const a=i*Math.PI/6;return[x+Math.cos(a)*radius*scale,y+Math.sin(a)*radius*scale,z];});furniture.poly(ring(6,34.5),'#d9c49c',true);furniture.poly(ring(4.5,35),'#eee1bf');const low=ring(3.4,35),high=ring(3.8,41);for(let i=0;i<12;i++){const j=(i+1)%12;furniture.poly([low[i],low[j],high[j],high[i]],i<6?'#c1b18f':'#eee4c7');}furniture.poly(ring(3.8,41),'#fff2cf',true);furniture.poly(ring(2.8,41.5),'#754532');furniture.poly([[x-1.5,y-1,41.7],[x+.5,y-1,41.7],[x+1,y,41.7],[x-1,y+.4,41.7]],'#b27d50');const handle=Array.from({length:10},(_,i)=>{const a=i*Math.PI*2/9;return[x+(4.7+Math.cos(a)*2.2)*scale,y,38+Math.sin(a)*2.5];});furniture.line(handle,'#f2e4c4',1.6);for(let i=0;i<2;i++){const drift=Math.sin(time*2+i)*1.5;furniture.line([[x-1+i*2,y,43],[x+drift-1+i*2,y,46],[x-drift+i*2,y,49]],'#d8e5d16a',1);}}}

   if(o.kind==='seat'){
    paintTrainSeat(furniture,o,car.kind,P,details);
   }
   if(o.kind==='console')paintTrainControls(furniture,o,P,engine,details);
   if(o.kind==='firebox')paintTrainFirebox(furniture,o,engine,Math.sin(car.a)<=1e-6);
   if(o.kind==='lamp'){furniture.box(x,y,20,3,3,24,'#bda05d');furniture.box(x,y,44,9,9,7,'#e9cd87');}
  }
  if(car.kind==='engine')paintTrainCabWindows(furniture,car,P);
  furniture.flush?.();
 }
 if(part==='machinery'&&car.kind==='engine'){
  paintTrainMachinery(p,car,P,bellAngle);if(Math.sin(car.a)>=-1e-6)drawTrainWreath(p,car);
 }
 if(part==='trim'){
  if(car.kind==='caboose'){if(Math.sin(car.a)<=1e-6)for(const side of[-1,1]){p.box(-L/2-2,side*(W*.34),36,5,8,8,'#50232b',true);p.box(-L/2-5,side*(W*.34),39,3,5,4,'#f37557');}p.line([[-L/2+16,-W*.36,29],[-L/2+16,-W*.36,50],[-L/2+16,-15,50]],P.lining,2);p.line([[-L/2+16,W*.36,29],[-L/2+16,W*.36,50],[-L/2+16,15,50]],P.lining,2);}
  for(const side of[-1,1].filter(side=>side*Math.cos(car.a)>=-1e-6)){p.line([[-L/2+6,side*(W/2+1),22],[L/2-6,side*(W/2+1),22]],P.lining,2);if(car.kind!=='engine'&&car.kind!=='tender'){p.box(0,side*(W/2+2),26,46,1,7,'#5c2f38');p.line([[-16,side*(W/2+3),29],[16,side*(W/2+3),29]],'#e3cc93',2);}}
 }
 if(part==='roof'&&car.kind!=='tender'){
  const x0=car.kind==='engine'?-L/2-4:-L/2+1,x1=car.kind==='engine'?trainEngineProfile(car).cabFront:L/2-1;
  paintTrainRoofEnd(p,car,P,x0,x1);
  for(let j=0;j<8;j++){const y0=-W/2-4+(W+8)*j/8,y1=-W/2-4+(W+8)*(j+1)/8,z0=64+12*Math.sin(j*Math.PI/8),z1=64+12*Math.sin((j+1)*Math.PI/8);p.poly([[x0,y0,z0],[x1,y0,z0],[x1,y1,z1],[x0,y1,z1]],shade(P.roof,.7+.5*Math.sin((j+.5)*Math.PI/8)),j===0||j===7);}
  for(let x=x0+18;x<x1;x+=42)p.line([[x,-W/2-2,65],[x,-W/4,73],[x,0,77],[x,W/4,73],[x,W/2+2,65]],shade(P.roof,.78),1.5);
  if(car.kind!=='engine')for(const x of trainRoofVents(car))p.box(x,0,76,22,16,4,'#27343d',true);
  if(details)paintTrainRoofDetails(p,car,P,x0,x1);
  if(car.kind==='caboose'){p.box(0,0,70,66,W*.68,6,shade(P.roof,.65),true);p.box(0,0,74,60,W*.64,27,P.body,true);for(const side of[-1,1]){p.box(0,side*(W*.32+.5),82,38,2,12,'#85b2b5',true);p.line([[-19,side*(W*.32+2),96],[19,side*(W*.32+2),96]],P.lining,2);}p.box(0,0,100,70,W*.74,2,shade(P.roof,.65),true);for(let j=0;j<6;j++){const y0=-W*.37+W*.74*j/6,y1=-W*.37+W*.74*(j+1)/6,z0=102+5*Math.sin(j*Math.PI/6),z1=102+5*Math.sin((j+1)*Math.PI/6);p.poly([[-35,y0,z0],[35,y0,z0],[35,y1,z1],[-35,y1,z1]],shade(P.roof,.78+.34*Math.sin((j+.5)*Math.PI/6)));}p.box(L*.26,0,76,8,8,15,'#26323a',true);}
 }
}
function paintCoalFallback(p,car,time,speed){for(const q of coalClusters(car)){const jitter=speed>0?Math.round(Math.sin(time*19+q.seed)*Math.min(1,speed/35)):0;p.box(q.x+jitter,q.y,q.z,q.r*2,q.r*1.5,4,'#3d484e',true);p.box(q.x+jitter-1,q.y-1,q.z+4,q.r,2,1,'#687078');}}
export function drawTrainCoalFallback(ctx,car,time=0,speed=0,options={}){paintCoalFallback(painter(ctx,car,options),car,time,speed);}
const spriteCanvases=new WeakMap();
export function drawTrainPixelSprite(ctx,s,x,y){let canvas=spriteCanvases.get(s);if(!railwayRasterReady(canvas)){const raster=railwayRaster(s.width,s.height,'custom-train-art');canvas=raster.canvas;const c=raster.context,image=c.createImageData(s.width,s.height);for(let i=0;i<s.pixels.length;i++){const hex=s.palette[s.pixels[i]];if(!hex||hex==='transparent')continue;image.data[i*4]=parseInt(hex.slice(1,3),16);image.data[i*4+1]=parseInt(hex.slice(3,5),16);image.data[i*4+2]=parseInt(hex.slice(5,7),16);image.data[i*4+3]=hex.length===9?parseInt(hex.slice(7,9),16):255;}c.putImageData(image,0,0);spriteCanvases.set(s,canvas);}ctx.drawImage(canvas,x,y);}
export function trainPartSprite(d,car,part,view){const existing=d.art[car.kind+':'+part+':'+view];if(existing)return structuredClone(existing);const s=TRAIN_ART_SIZE,canvas=document.createElement('canvas');canvas.width=s.width;canvas.height=s.height;const c=canvas.getContext('2d');c.translate(s.x,s.y);drawTrainPart(c,d,{...car,a:trainViewAngle(view)},part,{painted:false,staticArt:true});const rgba=c.getImageData(0,0,s.width,s.height).data,palette=['transparent'],map=new Map(),pixels=[];for(let i=0;i<rgba.length;i+=4){if(rgba[i+3]<128){pixels.push(0);continue;}const hex='#'+[rgba[i],rgba[i+1],rgba[i+2]].map(v=>(Math.round(v/8)*8>255?255:Math.round(v/8)*8).toString(16).padStart(2,'0')).join('');if(!map.has(hex)){map.set(hex,palette.length);palette.push(hex);}pixels.push(map.get(hex));}return{width:s.width,height:s.height,palette,pixels};}
const livePartCaches=new WeakMap();
const signatureContext={save(){},restore(){},globalAlpha:1};
const ENGINE_REAR_PARTS=['chassis','wheels','body','machinery','furniture','trim','roof'];
export function trainPaintOrder(d,car){
 if(car.kind!=='engine'||Math.sin(car.a)>=-1e-6)return TRAIN_PARTS;
 const view=trainViewIndex(car.a);
 if(d.art?.['engine:furniture:'+view]||d.art?.['engine:machinery:'+view])return TRAIN_PARTS;
 // On the cab side the boiler is behind the bulkhead, grate and cab controls.
 return ENGINE_REAR_PARTS;
}
export function trainPartPhase(car,part,time=0){
 const offset=car.index*.19||0;
 if(part==='body'&&car.kind==='tender')return Math.floor((time+offset)*6);
 if(part==='body'&&car.kind!=='tender')return Math.floor((time+offset)*1.25);
 if(part==='furniture'&&car.kind==='compartments')return Math.floor((time+offset)*2);
 return 0;
}
export function trainVisualPartCar(d,car,part){
 if(d.art?.[car.kind+':'+part+':'+trainViewIndex(car.a)])return car;
 return {...car,a:Math.round(car.a/(Math.PI*2)*256)/256*Math.PI*2};
}
export function trainPartVisibilitySignature(d,car,part,options){
 if(!options.riders?.length||part!=='body'&&part!=='furniture')return '';
 // Car drawing and rider masking see the same posed car and riders in a frame.
 const frame=options.occlusionFrame;
 const signatures=frame&&(frame.wallSignatures??=new Map());
 const key=part+':'+car.a;
 if(signatures?.has(key))return signatures.get(key);
 const bits=[];
 drawTrainPart(signatureContext,d,car,part,{riders:options.riders,doors:options.doors,
  wallVisibility:options.wallVisibility,occlusionOnly:true,signatureOnly:true,visibilityBits:bits});
 const signature=bits.join('');
 signatures?.set(key,signature);
 return signature;
}
// Project the local footprint and height interval into an integer canvas.
// half and top are the original anchor, even for an asymmetric cab roof.
export function trainPartRaster(car,part,pass,design){
 const c=Math.cos(car.a),s=Math.sin(car.a),L=car.length,W=car.width;
 let x=0,y=0,u=L/2+5,v=W/2+6,low=0,high=72;
 if(part==='chassis'){u=L/2+20;high=18;}
 if(part==='trim'){u=L/2+9;low=17;high=car.kind==='caboose'?55:38;}
 if(part==='body'){low=9;high=car.kind==='tender'?54:72;}
 if(part==='furniture'){low=12;high=72;}
 if(part==='machinery'){u=L/2+20;high=trainEngineProfile(car).stackTop+10;}
 if(part==='roof'){
  low=56;high=car.kind==='caboose'?110:85;
  if(car.kind==='engine'){
   const front=trainEngineProfile(car).cabFront;
   x=(front-L/2-4)/2;u=(front+L/2+4)/2+4;
  }
 }
 if(part==='wheels'){
  u=car.kind==='engine'?L*.34+16:car.kind==='tender'?L*.28+11:L*.34+23;
  low=-4;high=car.kind==='engine'?30:20;
  if(Math.abs(c)>1e-6&&(pass==='near'||pass==='far')){
   y=wheelFace(design,(pass==='near'?1:-1)*Math.sign(c),car);v=12;
  }
 }
 const cx=c*x-s*y,cy=s*x+c*y,dx=Math.abs(c)*u+Math.abs(s)*v+4,dy=Math.abs(s)*u+Math.abs(c)*v+4;
 const half=Math.ceil(dx-cx),top=Math.ceil(dy+high-cy);
 return {half,top,width:half+Math.ceil(dx+cx),height:top+Math.ceil(dy+cy-low)};
}
function livePart(ctx,d,car,part,options,lookup=false){
 if(typeof document==='undefined'||d.art?.[car.kind+':'+part+':'+trainViewIndex(car.a)]){if(!lookup)drawTrainPart(ctx,d,car,part,options);return;}
 if(part==='machinery'&&car.kind!=='engine'||part==='roof'&&car.kind==='tender')return;
 const {angle,posed,livery,view}=options;
 // Default tenders have an empty interior. The saloon and caboose have
 // furniture but no partition walls to paint in the rider foreground.
 if(part==='furniture'&&car.kind!=='engine'){
  const custom=d.interiors?.[car.id];
  if(custom?custom.length===0:car.kind==='tender')return;
  if(options.occlusionOnly&&(custom?!custom.some(o=>o.kind==='wall'||o.kind==='door'):
     car.kind==='seats'||car.kind==='caboose'))return;
 }
 if(part==='wheels'&&options.wheelPass==='far'&&Math.abs(Math.cos(posed.a))<=1e-6)return;
 // A pane can see the cab roof without the wheels, or the converse. Reject
 // layers before building visibility signatures, door lists or new canvases.
 const raster=trainPartRaster(posed,part,options.wheelPass,d);
 if(view){
  const left=car.x-raster.half,top=car.y-(car.z||0)-raster.top;
  if(left>view.right+4||left+raster.width<view.left-4||
     top>view.bottom+4||top+raster.height<view.top-4)return;
 }
 const walls=trainPartVisibilitySignature(d,posed,part,options),furniture=part==='furniture';
 const staticForeground=options.occlusionOnly&&(furniture||part==='body'&&car.kind==='tender');
 const parkedCoal=car.kind==='tender'&&part==='body'&&!(options.speed>0);
 const phase=staticForeground||parkedCoal?0:trainPartPhase(car,part,options.time||0);
 const doors=furniture?Object.entries(options.doors||{}).filter(([k])=>k.startsWith(car.id+':')).map(([k,v])=>k+':'+v).join(','):'';
 const cups=furniture&&!options.occlusionOnly?[...(options.cocoaTaken||[])].filter(k=>k.startsWith(car.id+':')).join(','):'';
 const key=[d.trackRevision||0,car.id,part,angle,car.length,car.width,phase,part==='machinery'?(options.bellAngle||0):0,furniture&&!options.occlusionOnly&&car.kind==='engine'&&options.engine?1:0,options.occlusionOnly?1:0,options.exteriorFront?1:0,walls,doors,cups,part==='wheels'?[options.wheelPass,d.gauge].join(':'):'',furniture?car.service:'',part==='body'&&!options.occlusionOnly&&car.kind==='tender'&&options.speed>0?1:0,livery].join('|');
 let cache=livePartCaches.get(d);if(!cache){cache={images:new Map(),pixels:0};livePartCaches.set(d,cache);}let image=cache.images.get(key);
 if(image&&!railwayRasterReady(image.canvas)){cache.images.delete(key);cache.pixels-=image.pixels;image=null;}
 if(!image){
  const {half,top,width,height}=raster;
  // Evict before allocating. The rider mask can still reference a roof
  // after its cache entry expires, so never repaint a retired roof.
  let canvas;
  while(cache.pixels+width*height>12*1024*1024&&cache.images.size){
   const [first,old]=cache.images.entries().next().value;
   cache.pixels-=old.pixels;cache.images.delete(first);
   if(!old.roof&&railwayRasterReady(old.canvas))canvas??=old.canvas;
  }
  const rasterCanvas=railwayRaster(width,height,'train-part',canvas);
  canvas=rasterCanvas.canvas;const ctx2d=rasterCanvas.context;
  if(!railwayRasterReady(canvas)){if(!lookup)drawTrainPart(ctx,d,car,part,options);return;}
  ctx2d.translate(half,top);
  // Furniture starts with opaque spans. solidPart hands off to the
  // original Canvas when the first translucent steam wisp is reached.
  const solid=part!=='body'&&!(part==='furniture'&&options.occlusionOnly)&&
   !d.art?.[car.kind+':'+part+':'+trainViewIndex(posed.a)]&&solidPart(ctx2d,width,height,half,top);
  const pen=solid||ctx2d;partPens.add(pen);
  drawTrainPart(pen,d,posed,part,part==='wheels'?{...options,staticArt:true}:options);
  if(solid)solid.finish();
  image={canvas,half,top,pixels:width*height,roof:part==='roof'};
  if(!railwayRasterReady(canvas)){if(!lookup)drawTrainPart(ctx,d,car,part,options);return;}
  cache.images.set(key,image);cache.pixels+=image.pixels;
 }
 else{cache.images.delete(key);cache.images.set(key,image);}if(lookup)return image;ctx.imageSmoothingEnabled=false;ctx.drawImage(image.canvas,-image.half,-image.top);
 if(part==='wheels'&&!options.staticArt)drawTrainPart(ctx,d,posed,part,{...options,wheelMotionOnly:true});
 return image;
}
function carPaintOptions(d,car,options){
 const angle=Math.round(car.a/(Math.PI*2)*256);
 return {...options,angle,posed:{...car,a:angle/256*Math.PI*2},livery:trainLiveryKey(d,car)};
}
export function drawTrainCar(ctx,d,car,options={},occupants){
 options=carPaintOptions(d,car,options);
 const nativeWheels=!d.art?.[car.kind+':wheels:'+trainViewIndex(car.a)];
 const alpha=options.roofAlpha??1,hasRiders=!!options.riders?.length;
 if(options.occlusionFrame)options.occlusionFrame.closedRoof=null;
 ctx.save();ctx.translate(car.x,car.y-car.z);
 for(const part of trainPaintOrder(d,car)){
  if(part==='furniture'&&car.kind!=='engine'&&car.kind!=='tender'&&!hasRiders&&alpha>=.995)continue;
  if(part==='roof'){
   occupants?.(alpha===1?livePart(ctx,d,car,'roof',options,true):null);
   if(hasRiders){
    for(const wall of ['body','furniture'])livePart(ctx,d,car,wall,{...options,occlusionOnly:true});
   }else livePart(ctx,d,car,'body',{...options,occlusionOnly:true,exteriorFront:true});
   ctx.globalAlpha=alpha<.025?0:alpha;
  }
  if(ctx.globalAlpha>0){
   const image=livePart(ctx,d,car,part,{...options,wheelPass:part==='wheels'&&nativeWheels&&Math.abs(Math.cos(car.a))>.025?'far':'all'});
   if(part==='roof'&&options.occlusionFrame&&ctx.globalAlpha===1)options.occlusionFrame.closedRoof=image;
  }

  if(part==='body'&&nativeWheels&&Math.abs(Math.cos(car.a))>.025){
   ctx.save();ctx.globalAlpha*=Math.min(1,Math.abs(Math.cos(car.a))/.35);
   livePart(ctx,d,car,'wheels',{...options,wheelPass:'near'});ctx.restore();
  }
  ctx.globalAlpha=1;
 }
 ctx.restore();
}
export function drawTrainTurnaround(canvas,d,{cutaway=false}={}){const c=canvas.getContext('2d');canvas.width=1120;canvas.height=960;c.fillStyle='#20352f';c.fillRect(0,0,1120,960);for(let v=0;v<8;v++){const ox=(v%2)*560+280,oy=Math.floor(v/2)*240+165;c.fillStyle='#e9d6aa';c.font='14px monospace';c.fillText(TRAIN_VIEWS[v],ox-250,oy-143);c.save();c.translate(ox,oy);c.scale(.95,.95);const car={...d.cars[0],a:trainViewAngle(v)};for(const part of trainPaintOrder(d,car)){c.globalAlpha=cutaway&&part==='roof'?.12:1;drawTrainPart(c,d,car,part,{engine:true,time:.5,distance:7,wheelPass:part==='wheels'&&!d.art?.[car.kind+':wheels:'+v]&&Math.abs(Math.cos(car.a))>.025?'far':'all'});if(part==='body'&&!d.art?.[car.kind+':wheels:'+v]&&Math.abs(Math.cos(car.a))>.025){c.save();c.globalAlpha*=Math.min(1,Math.abs(Math.cos(car.a))/.35);drawTrainPart(c,d,car,'wheels',{engine:true,time:.5,distance:7,wheelPass:'near'});c.restore();}}c.restore();}}

function drawWheelMotion(p,car,distance){const L=car.length,W=car.width,phase=-distance/14,xs=car.kind==='engine'?[-L*.2,-L*.02,L*.16,L*.34]:car.kind==='tender'?[-L*.28,L*.28]:[-L*.34-12,-L*.34+12,L*.34-12,L*.34+12],r=car.kind==='engine'?14:9;for(const side of[-1,1]){const y=side*(W/2-4);for(const x of xs)for(let i=0;i<6;i++){const a=phase+i*Math.PI/3;p.line([[x,y,r-1],[x+Math.cos(a)*r*.7,y,r-1+Math.sin(a)*r*.7]],'#99a1a0',2);}if(car.kind==='engine'){const z=13+Math.sin(phase)*7;p.line([[xs[0]+Math.cos(phase)*7,side*(W/2+1),z],[xs.at(-1)+Math.cos(phase)*7,side*(W/2+1),z]],'#c1c1ac',4);p.line([[L*.35,y+side,17],[L*.15+Math.cos(phase)*9,y+side,z]],'#a9aaa2',3);}}}

export function drawTrainForeground(ctx,d,car,options){ctx.save();ctx.translate(car.x,car.y-car.z);const opts=carPaintOptions(d,car,{...options,occlusionOnly:true});for(const part of ['body','furniture'])livePart(ctx,d,car,part,opts);ctx.restore();}

export function drawTrainTableForeground(ctx,d,car,rider,options={}){
 return drawRiderFurniture(ctx,d,car,rider,options,true);
}
export function drawTrainRiderFurnitureForeground(ctx,d,car,rider,options={}){
 return drawRiderFurniture(ctx,d,car,rider,options,false);
}
function drawRiderFurniture(ctx,d,car,rider,options,tablesOnly){
 ctx.save();ctx.translate(car.x,car.y-car.z);drawTrainPart(ctx,d,car,'furniture',{...options,tablesOnly,furnitureForeground:true,riderClip:rider});ctx.restore();return true;
}
