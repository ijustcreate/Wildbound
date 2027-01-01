import {SHOP_FRONTAGES,frontageRoofGeometry} from './diagon-shop-frontages.mjs';
import {wandRoofProfile} from './diagon-wand-shop-architecture.mjs';
import {OLLIVANDERS_LAYOUT,ollivandersRoomOpen} from './diagon-wand-shop-layout.mjs';
import {shopCutawayOpen,shopEntrySide} from './diagon-shop-rooms.mjs';
import {isWorkshop} from './alley-workshops.mjs';
import {DAY_LENGTH,daylight} from './night-cycle.mjs';
import {runtimeSun} from './realtime-shadows.mjs';
import {addPixelShadowPolygon} from './pixel-shadow.mjs';

// Artwork is authored in screen coordinates. Lift each exact eave/ridge vertex
// into a physical (x,y,z) position so projecting y-z recreates its silhouette.
// Inferred roof pitch is explicit data, not the old arbitrary blob caster.
const pitches={library:38,mansard:36,gable:52,coping:28,roost:45,awning:19,pediment:32,slate:48,nightglass:33,borgin:45,greenhouse:24,meridian:36,locksmith:32,wand:38};
const facadeProfiles={stationery:'library',pottery:'coping',clockmaker:'gable',weaver:'mansard','garden-glazier':'greenhouse','garden-spindle':'roost','night-weaver':'slate',undertaker:'borgin','tallow-workshop':'nightglass'};
const {halfWidth:W,halfDepth:D}=OLLIVANDERS_LAYOUT;
const EAVE=40,MAX_REACH=6.3,DEG=Math.PI/180;
const cache=new WeakMap(),receiverCache=new WeakMap(),sunProjectionCache=new WeakMap(),groundSpanCache=new WeakMap();
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const midpoint=(a,b)=>a.map((v,i)=>(v+b[i])*.5),screen=([x,y,z])=>[x,y-z];
const cross2=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
const hull=pts=>{const p=pts.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]),lo=[],hi=[];for(const q of p){while(lo.length>1&&cross2(lo.at(-2),lo.at(-1),q)<=1e-6)lo.pop();lo.push(q);}for(const q of p.slice().reverse()){while(hi.length>1&&cross2(hi.at(-2),hi.at(-1),q)<=1e-6)hi.pop();hi.push(q);}return lo.slice(0,-1).concat(hi.slice(0,-1));};
const rectVertices=(x,y,rx,ry,z0,z1)=>[z0,z1].flatMap(z=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[x+a*rx,y+b*ry,z]));
const bounding=pts=>({left:Math.min(...pts.map(p=>p[0])),right:Math.max(...pts.map(p=>p[0])),top:Math.min(...pts.map(p=>p[1])),bottom:Math.max(...pts.map(p=>p[1]))});
const intersects=(a,b)=>a.right>b.left&&a.left<b.right&&a.bottom>b.top&&a.top<b.bottom;
function pointInTriangle(p,t){const a=cross2(t[0],t[1],p),b=cross2(t[1],t[2],p),c=cross2(t[2],t[0],p);return Math.min(a,b,c)>=-.001||Math.max(a,b,c)<=.001;}
function roofTriangles(eaves,ridge){
 // Fan about the ridge midpoint, then insert the two true ridge endpoints
 // into the appropriate triangles. Every projected visible plane is retained.
 const m=midpoint(...ridge),tri=eaves.map((p,i)=>[p,eaves[(i+1)%eaves.length],m]);
 for(const r of ridge){const i=tri.findIndex(t=>pointInTriangle(screen(r),t.map(screen)));if(i<0)continue;const [a,b,c]=tri[i];tri.splice(i,1,[a,b,r],[b,c,r],[c,a,r]);}
 return tri.filter(t=>Math.abs(cross2(...t.map(screen)))>.01);
}
function planesFor(vertices,faces){const center=vertices[0].map((_,i)=>vertices.reduce((a,p)=>a+p[i],0)/vertices.length);return faces.map(face=>{const a=vertices[face[0]],b=vertices[face[1]],c=vertices[face[2]],normal=cross(sub(b,a),sub(c,a)),len=Math.hypot(...normal);if(len<.0001)return null;let n=normal.map(v=>v/len),d=dot(n,a);if(dot(n,center)>d){n=n.map(v=>-v);d=-d;}return [n,d];}).filter(Boolean);}
function volume(vertices,owner,faces=null){const b=bounding(vertices),minZ=Math.min(...vertices.map(p=>p[2])),maxZ=Math.max(...vertices.map(p=>p[2]));return {owner,x:(b.left+b.right)/2,y:(b.top+b.bottom)/2,rx:(b.right-b.left)/2,ry:(b.bottom-b.top)/2,minZ,maxZ,shape:faces?'convex':'box',opacity:.97,vertices,...(faces?{planes:planesFor(vertices,faces)}:{})};}
function prism(tri,owner,eave){const vertices=[...tri.map(([x,y])=>[x,y,eave-.5]),...tri];return volume(vertices,owner,[[0,2,1],[3,4,5],[0,1,4],[1,2,5],[2,0,3]]);}
function makeGeometry(b,closed){
 const facade=b.halfWidth!=null,profile=facade?facadeProfiles[b.theme]:b.id==='ollivanders'?'wand':(b.frontage??SHOP_FRONTAGES[b.id])?.profile;
 const raw=profile==='wand'?wandRoofProfile():frontageRoofGeometry(profile);if(!raw)return null;
 // Closed decorative facade art is raster-scaled by its native draw function.
 const kx=facade?(b.halfWidth/98)*(216/248):1,ky=facade?207/230:1,oy=facade?b.halfDepth-78-.1:0;
 const rx=(facade?b.halfWidth:W),ry=(facade?b.halfDepth:D),eave=EAVE*ky;
 const lift=([x,y],z)=>[b.x+x*kx,b.y+y*ky+oy+z,z];
 const eaves=raw.outline.map(v=>lift(v,eave)),ridge=raw.ridge.map(v=>lift(v,eave+(pitches[profile]||35)*ky));
 // Ollivanders' first ridge vertex is also its rear silhouette apex.
 if(profile==='wand')eaves[1]=ridge[0];
 const owner=`alley-building:${b.id||b.theme}:${b.x}:${b.y}`,faces=closed?roofTriangles(eaves,ridge):[];
 const wall=(x,y,xr,yr,h)=>volume(rectVertices(x,y,xr,yr,0,h),owner),volumes=[];
 if(closed){volumes.push(wall(b.x,b.y,rx,ry,eave));for(const tri of faces)if(Math.abs(cross2(...tri.map(([x,y])=>[x,y])))>.01)volumes.push(prism(tri,owner,eave));}
 else{
  // Cutaway reveals the interior; only visible rear and low side walls cast.
  volumes.push(wall(b.x,b.y-ry+3,rx,3,48));const side=facade?(b.x===8261?-1:1):shopEntrySide(b);
  volumes.push(wall(b.x-side*(rx-3),b.y,3,ry,18));
  if(b.frontEntrance)volumes.push(wall(b.x+side*(rx-3),b.y,3,ry,18));
  else for(const sign of [-1,1]){const h=(ry-24)/2;volumes.push(wall(b.x+side*(rx-3),b.y+sign*(24+h),3,h,18));}
 }
 const facadeFace=[[-rx,ry,eave],[rx,ry,eave],[rx,ry,0],[-rx,ry,0]].map(([x,y,z])=>[b.x+x,b.y+y,z]);
 const maxZ=Math.max(...volumes.map(v=>v.maxZ));
 const lightGeometry={owner,x:b.x,y:b.y,height:maxZ,rx:rx+20,ry:ry+24,volumes};
 const prop={id:owner+':'+(closed?'closed':'open'),kind:'shop',x:b.x,y:b.y,rootY:b.y,width:rx*2,depth:ry*2,height:maxZ,lightOpacity:.97,lightBlocker:true,lightGeometry};
 return {building:b,profile,owner,closed,eaves,ridge,faces:closed?[...faces,facadeFace]:[],volumes,prop,maxZ};
}
export function alleyRoofGeometry(b,closed=true){let slots=cache.get(b);if(!slots){slots=new Map();cache.set(b,slots);}if(!slots.has(closed))slots.set(closed,makeGeometry(b,closed));return slots.get(closed);}
function openBuilding(b,g){if(b.halfWidth!=null)return isWorkshop(b)&&g.players.some(p=>Math.abs(p.y-b.y)<b.halfDepth&&Math.abs(p.x-b.x)<b.halfWidth+18);if(b.id==='ollivanders')return ollivandersRoomOpen(b,g.players);return shopCutawayOpen(b,g.players.filter(p=>!p.room))||b.id==='floreans'&&!g.trainTest?.activeTwilightReality&&shopCutawayOpen(b,g.trainTest?.alleyVisitors||[]);}
export function alleyRoofSun(g){const elapsed=((g.sky?.elapsed||0)%DAY_LENGTH+DAY_LENGTH)%DAY_LENGTH,bucket=Math.round(elapsed/1.5)*1.5;
 const angle=runtimeSun({sky:{elapsed:bucket}},206,54).azimuth*DEG,elevation=9+56*Math.max(0,Math.sin((bucket+30)/300*Math.PI));
 const reach=Math.min(MAX_REACH,1/Math.tan(elevation*DEG));return {bucket,dx:-Math.cos(angle)*reach,dy:-Math.sin(angle)*reach*.69,strength:daylight(g)};
}
function projectedVolumes(geometry,sun){
 let slot=sunProjectionCache.get(geometry);if(slot?.bucket===sun.bucket)return slot.volumes;
 const volumes=geometry.volumes.map(v=>{const poly=hull(v.vertices.map(([x,y,z])=>[x+z*sun.dx,y+z*sun.dy]));return {v,poly,bounds:bounding(poly)};});
 sunProjectionCache.set(geometry,{bucket:sun.bucket,volumes});return volumes;
}
function castGround(ctx,geometry,frame,step,bounds){
 const sun=frame.sun,volumes=projectedVolumes(geometry,sun);if(!volumes.some(({bounds:extent})=>intersects(extent,bounds)))return;
 if(ctx.setCaster){const x=geometry.building.x,y=geometry.building.y,len=Math.hypot(sun.dx,sun.dy)||1,ux=sun.dx/len,uy=sun.dy/len;let extent=0;for(const {poly} of volumes)for(const p of poly)extent=Math.max(extent,(p[0]-x)*ux+(p[1]-y)*uy);ctx.setCaster(x,y,extent);}
 let slot=groundSpanCache.get(geometry);if(slot?.bucket!==sun.bucket||slot.step!==step){
  // Geometry changes together, but preparing every persistent span cache
  // together would hitch. Render exact uncached spans for the remainder;
  // fill a limited number of caches on successive frames.
  if(frame.groundRefreshCount>=2){for(const {poly,bounds:extent} of volumes)if(poly.length>=3&&intersects(extent,bounds))addPixelShadowPolygon(ctx,poly,step,bounds);return;}
  frame.groundRefreshCount++;
  const byRow=new Map(),collect={rect(x,y,w){let row=byRow.get(y);if(!row)byRow.set(y,row=[]);row.push([x,x+w]);}};
  for(const {poly} of volumes)if(poly.length>=3)addPixelShadowPolygon(collect,poly,step);
  const spans=[];for(const [y,row] of byRow){row.sort((a,b)=>a[0]-b[0]);let [left,right]=row[0];for(const [a,b] of row.slice(1)){if(a<=right)right=Math.max(right,b);else{spans.push([y,left,right]);left=a;right=b;}}spans.push([y,left,right]);}
  slot={bucket:sun.bucket,step,spans};groundSpanCache.set(geometry,slot);
 }
 const left=Math.floor(bounds.left/step)*step,right=Math.ceil(bounds.right/step)*step,top=Math.floor(bounds.top/step)*step,bottom=Math.ceil(bounds.bottom/step)*step;
 for(const [y,a,b] of slot.spans)if(y>=top&&y<bottom){const x=Math.max(a,left),r=Math.min(b,right);if(r>x)ctx.rect(x,y,r-x,step);}
}
export function alleyRoofFrame(g,bounds,shops,facades){const sun=alleyRoofSun(g),pad=800;
 const near=b=>b.x>=bounds.left-pad&&b.x<=bounds.right+pad&&b.y>=bounds.top-pad&&b.y<=bounds.bottom+pad;
 const geometries=[...shops,...facades].filter(near).map(b=>alleyRoofGeometry(b,!openBuilding(b,g))).filter(Boolean);
 return {sun,geometries,props:geometries.map(g=>g.prop),byBuilding:new Map(geometries.map(g=>[g.building,g])),signature:geometries.map(g=>g.prop.id).join('|'),receiverRefreshMs:0,receiverRefreshCount:0,groundRefreshCount:0};
}
export function drawAlleyRoofGroundCasters(ctx,frame,step,bounds){if(frame.sun.strength<.025)return;for(const geometry of frame.geometries)castGround(ctx,geometry,frame,step,bounds);}
function projectedOnPlane(vertices,receiver,dir){const a=receiver[0],normal=cross(sub(receiver[1],a),sub(receiver[2],a)),den=dot(normal,dir);if(Math.abs(den)<1e-6)return [];
 const t=vertices.map(p=>dot(normal,sub(a,p))/den),points=[];
 for(let i=0;i<vertices.length;i++)if(t[i]>=0){const p=vertices[i];points.push(screen(p.map((v,k)=>v+dir[k]*t[i])));}
 // Include the volume's crossing of the receiver plane. A small (6–8 vertex)
 // convex solid can use all vertex pairs; interior diagonals do not affect hull.
 for(let i=0;i<vertices.length;i++)for(let j=i+1;j<vertices.length;j++)if((t[i]<0)!==(t[j]<0)){const u=t[i]/(t[i]-t[j]);points.push(screen(vertices[i].map((v,k)=>v+(vertices[j][k]-v)*u)));}
 return points.length>=3?hull(points):[];
}
function receiverPolygons(target,frame){const key=frame.sun.bucket+':'+frame.signature;let slot=receiverCache.get(target);if(slot?.key===key)return slot.faces;
 // Wide/handheld views can show dozens of facades. Rebuild at most two per
 // frame, stop after a small cumulative CPU budget, and retain the previous
 // projected shade while the moving sun changes. No full-scene refresh spike.
 if(frame.receiverRefreshCount>=2||frame.receiverRefreshMs>=2.0)
  return slot&&Math.abs(slot.bucket-frame.sun.bucket)<=12?slot.faces:[];
 const start=globalThis.performance?.now?.()??Date.now();frame.receiverRefreshCount++;

 const dir=[frame.sun.dx,frame.sun.dy,-1],others=frame.geometries.filter(g=>g!==target&&Math.hypot(g.building.x-target.building.x,g.building.y-target.building.y)<g.maxZ*MAX_REACH+300);
 const casters=others.flatMap(g=>projectedVolumes(g,frame.sun));
 const faces=[];for(const face of target.faces){const clip=face.map(screen),bounds=bounding(clip),polys=[];if(bounds.right-bounds.left<.5||bounds.bottom-bounds.top<.5)continue;
  // Parallel shadow rays retain (x+dx*z,y+dy*z). Cull in this invariant
  // ground projection before doing any 3D volume/face intersection.
  const projectedBounds=bounding(face.map(([x,y,z])=>[x+z*frame.sun.dx,y+z*frame.sun.dy]));
  for(const {v,bounds:extent} of casters){if(extent.right<projectedBounds.left-1e-5||extent.left>projectedBounds.right+1e-5||extent.bottom<projectedBounds.top-1e-5||extent.top>projectedBounds.bottom+1e-5)continue;const p=projectedOnPlane(v.vertices,face,dir);if(p.length>=3&&intersects(bounding(p),bounds))polys.push(p);}
  if(polys.length){const path=typeof Path2D==='function'?new Path2D():null;if(path)for(const p of polys)addPixelShadowPolygon(path,p,2,bounds);faces.push({clip,bounds,polys,path});}
 }
 receiverCache.set(target,{key,bucket:frame.sun.bucket,faces});frame.receiverRefreshMs+=(globalThis.performance?.now?.()??Date.now())-start;return faces;
}
export function drawAlleyBuildingSunShade(c,frame,building){if(!frame||frame.sun.strength<.025)return;const target=frame.byBuilding.get(building);if(!target?.closed||target.building.x>=8890)return;
 for(const {clip,bounds,polys,path} of receiverPolygons(target,frame)){c.save();c.beginPath();clip.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.clip();c.fillStyle=`rgba(15,30,44,${.27*Math.sqrt(frame.sun.strength)})`;if(path)c.fill(path);else{c.beginPath();for(const p of polys)addPixelShadowPolygon(c,p,2,bounds);c.fill();}c.restore();}
}
