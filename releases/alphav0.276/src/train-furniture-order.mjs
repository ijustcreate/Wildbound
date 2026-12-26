import {trainSeatBack} from './train-surfaces.mjs';
// Sort physical pieces, rather than whole seats/tables by their floor centers.
// A raised tabletop must cover a lower cushion even when its center is farther
// from the camera. Separating axes retain the correct near/far wall ordering.
export function sortTrainFurniturePieces(pieces,angle){
 const sa=Math.sin(angle),ca=Math.cos(angle),prepared=pieces.map((piece,index)=>{
  // Each projection is linear. Select the two extremal corners directly.
  const b=piece.bounds;
  return {bounds:b,index,
   left:ca*(ca<0?b.x1:b.x0)-sa*(sa<0?b.y0:b.y1),
   right:ca*(ca<0?b.x0:b.x1)-sa*(sa<0?b.y1:b.y0),
   top:sa*(sa<0?b.x1:b.x0)+ca*(ca<0?b.y1:b.y0)-b.z1,
   bottom:sa*(sa<0?b.x0:b.x1)+ca*(ca<0?b.y0:b.y1)-b.z0,
   depth:sa*(b.x0+b.x1)/2+ca*(b.y0+b.y1)/2+(b.z0+b.z1)/2};
 }),edges=prepared.map(()=>[]),incoming=prepared.map(()=>0);
 const separated=(a,b,axis,direction)=>direction>1e-6?a[axis+'1']<=b[axis+'0']+.001:direction< -1e-6?a[axis+'0']>=b[axis+'1']-.001:false;
 // Sweep along the long axis of the projected car. Pieces beyond the
 // current interval cannot overlap, even when the track turns end-on.
 const vertical=Math.abs(sa)>Math.abs(ca);
 const sweep=prepared.slice().sort(vertical?(a,b)=>a.top-b.top:(a,b)=>a.left-b.left);
 for(let u=0;u<sweep.length;u++)for(let v=u+1;v<sweep.length;v++){
  const a=sweep[u],b=sweep[v],i=a.index,j=b.index;
  if(vertical?a.bottom<b.top-1.5:a.right<b.left-1.5)break;
  if(a.right<b.left-1.5||b.right<a.left-1.5||a.bottom<b.top-1.5||b.bottom<a.top-1.5)continue;
  const ab=separated(a.bounds,b.bounds,'x',sa)||separated(a.bounds,b.bounds,'y',ca)||a.bounds.z1<=b.bounds.z0+.001,ba=separated(b.bounds,a.bounds,'x',sa)||separated(b.bounds,a.bounds,'y',ca)||b.bounds.z1<=a.bounds.z0+.001;
  if(ab===ba)continue;const from=ab?i:j,to=ab?j:i;edges[from].push(to);incoming[to]++;
 }
 const order=[],done=new Uint8Array(pieces.length),ready=[];
 const priority=(i,j)=>prepared[i].depth-prepared[j].depth||i-j;
 // Descending priority keeps the nearest eligible index at the end.
 function admit(i){
  let lo=0,hi=ready.length;
  while(lo<hi){
   const mid=(lo+hi)>>>1;
   if(priority(ready[mid],i)>0)lo=mid+1;else hi=mid;
  }
  ready.splice(lo,0,i);
 }
 for(let i=0;i<incoming.length;i++)if(!incoming[i])admit(i);
 while(order.length<pieces.length){
  let next=ready.pop();
  // Custom overlapping furniture can form cycles. Keep the original
  // deterministic minimum-depth fallback and skip already emitted pieces.
  if(next===undefined)for(let i=0;i<pieces.length;i++)if(!done[i]&&(next===undefined||priority(i,next)<0))next=i;
  done[next]=1;order.push(pieces[next]);
  for(const to of edges[next])if(!--incoming[to]&&!done[to])admit(to);
 }
 return order;
}
export function trainFurniturePainter(painter,car){
 const pieces=[],add=(method,args,bounds)=>pieces.push({method,args,bounds});
 const vertices=(method,points,args)=>{const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]),zs=points.map(p=>p[2]||0);add(method,args,{x0:Math.min(...xs),x1:Math.max(...xs),y0:Math.min(...ys),y1:Math.max(...ys),z0:Math.min(...zs),z1:Math.max(...zs)});};
 const box=method=>(x,y,z,w,h,depth,...args)=>add(method,[x,y,z,w,h,depth,...args],{x0:x-w/2,x1:x+w/2,y0:y-h/2,y1:y+h/2,z0:z,z1:z+depth});
 return {box:box('box'),wallBox:box('wallBox'),poly:(points,...args)=>vertices('poly',points,[points,...args]),line:(points,...args)=>vertices('line',points,[points,...args]),flush(){for(const piece of sortTrainFurniturePieces(pieces,car.a))painter[piece.method](...piece.args);}};
}

// Clip physical table faces to the part in front of this rider's vertical body plane.
// This preserves a near-side sitter in front and covers the legs of a far-side sitter.
export function trainTableForegroundFaces(table,angle,rider){
 return trainFurnitureForegroundFaces(table,angle,rider);
}
export function trainFurnitureForegroundFaces(table,angle,rider){
 const sa=Math.sin(angle),ca=Math.cos(angle),depth=sa*rider.x+ca*rider.y;
 const clip=points=>{const out=[];for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length],da=sa*a[0]+ca*a[1]-depth,db=sa*b[0]+ca*b[1]-depth;if(da>=0)out.push(a);if((da>=0)!==(db>=0)){const u=da/(da-db);out.push(a.map((v,j)=>v+(b[j]-v)*u));}}return out;};
 const {x,y}=table,faces=[],elevation=rider.height||rider.groundHeight||0;
 const box=(o,z,top)=>{if(elevation>=top-20-.01)return;const x0=o.x-o.w/2,x1=o.x+o.w/2,y0=o.y-o.h/2,y1=o.y+o.h/2;faces.push([[x0,y0,top],[x1,y0,top],[x1,y1,top],[x0,y1,top]],[[x0,y0,z],[x1,y0,z],[x1,y0,top],[x0,y0,top]],[[x0,y1,z],[x1,y1,z],[x1,y1,top],[x0,y1,top]],[[x0,y0,z],[x0,y1,z],[x0,y1,top],[x0,y0,top]],[[x1,y0,z],[x1,y1,z],[x1,y1,top],[x1,y0,top]]);};
 if(!table.kind||table.kind==='table'){box(table,31,34);box({...table,w:4,h:4},20,31);}
 if(table.kind==='seat'){box(table,20,28);if(!table.stool)box(trainSeatBack(table),25,39);}
 if(table.kind==='console')box(table,20,41);
 if(table.kind==='firebox')box(table,20,45);
 // The saucer/cup and its steam have their own raised occlusion footprint.
 if((!table.kind||table.kind==='table')&&elevation<30&&sa*x+ca*y>depth)faces.push([[x-9,y,34],[x+9,y,34],[x+9,y,50],[x-9,y,50]]);
 return faces.map(clip).filter(p=>p.length>=3);
}
