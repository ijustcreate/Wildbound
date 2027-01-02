import {drawGraveyardProp} from './graveyard-art.mjs';
import {addPixelShadowPolygon} from './pixel-shadow.mjs';

const silhouettes=new WeakMap();
// Capture the native pixel recipe at the root, including the Wilds brush
// scale. Merge overlapping bark, stone and highlight runs before projection.
function silhouette(p){
 const key=[p.kind,p.variant,p.size,p.treeType,p.treeVariantSeed,p.seed,p.x,p.y,p.tilt,p.width,p.height,p.wildCemeteryScale,p.orientation,p.small].join('/');
 const old=silhouettes.get(p);
 if(old?.key===key)return old.runs;
 const rows=new Map();
 const brush={save(){},restore(){},translate(){},fillRect(x,y,w,h){
  for(let z=Math.max(0,1-y-h);z<=-y;z++){
   if(!rows.has(z))rows.set(z,[]);
   rows.get(z).push([x,x+w]);
  }
 }};
 drawGraveyardProp(brush,{...p,hp:p.maxHp},0);
 const runs=[];
 for(const [z,row] of rows){
  row.sort((a,b)=>a[0]-b[0]);
  let [a,b]=row[0];
  for(const [l,r] of row){
   if(l>b){runs.push(a,b,z);a=l;}
   b=Math.max(b,r);
  }
  runs.push(a,b,z);
 }
 silhouettes.set(p,{key,runs});
 return runs;
}

// Wrought iron is real ground depth + height. The vertical view's three
 // posts stand at separate ground roots, not one screen-y height column.
 // Project the same five/horizontal or three/vertical posts and two rails
 // as the authored pixel recipe. Open gaps stay open.
 function ironFenceShadow(c,p,dx,dy,step,bounds){
  const vertical=p.orientation==='vertical',root=p.rootY??p.y,x=p.x,scale=p.wildCemeteryScale||1;
  const len=Math.hypot(dx,dy)||1,ux=dx/len,uy=dy/len;
  const box=(ox,oy,rx,ry,z0,z1)=>{
   const cx=x+ox*scale,cy=root+oy*scale;rx*=scale;ry*=scale;z0*=scale;z1*=scale;
   c.setCaster?.(cx,cy,z1*len+Math.abs(ux)*rx+Math.abs(uy)*ry);
   const a=[cx+dx*z0,cy+dy*z0],b=[cx+dx*z1,cy+dy*z1],sx=dx<0?-rx:rx,sy=dy<0?-ry:ry;
   addPixelShadowPolygon(c,[[a[0]-sx,a[1]-sy],[a[0]+sx,a[1]-sy],[b[0]+sx,b[1]-sy],[b[0]+sx,b[1]+sy],[b[0]-sx,b[1]+sy],[a[0]-sx,a[1]+sy]],step,bounds);
  };
  if(vertical){for(const z of [-16,0,16])box(0,z,4,2,0,48);for(const z of [16,34])box(0,0,2,16,z-2,z+2);}
  else{for(let u=-16;u<=16;u+=8)box(u,0,2.5,2,0,49);for(const z of [14,33])box(0,0,16,2,z-2,z+2);}
  return true;
 }
export function drawCemeteryShadow(c,p,dx,dy,step,bounds,treesOnly){
 const fence=p.kind==='cemetery_fence'||p.kind==='grave_fence';
 if(fence&&!treesOnly){if(p.fallen||p.falling||p.depleted||p.destroyed||p.cut)return true;return ironFenceShadow(c,p,dx,dy,step,bounds);}
 if(p.lightGeometry||p.lightBlocker===false)return false;
 const tree=p.kind==='grave_forest_tree'||p.kind==='leafless_tree';
 if(!tree&&(treesOnly||!['grave_briar','gravestone','mausoleum','grave_candles','cemetery_fence','grave_fence','cemetery_gate','grave_gate'].includes(p.kind)))return false;
 if(p.fallen||p.falling||p.depleted||p.destroyed||p.cut)return true;
 const left=Math.floor((bounds?.left??-Infinity)/step)*step,right=Math.ceil((bounds?.right??Infinity)/step)*step;
 const top=Math.floor((bounds?.top??-Infinity)/step)*step,bottom=Math.ceil((bounds?.bottom??Infinity)/step)*step;
 const root=p.rootY??p.y,runs=silhouette(p);
 if(c.setCaster&&!c.legacy){
  const cached=silhouettes.get(p),len=Math.hypot(dx,dy)||1,ux=dx/len;
  if(cached.extent===undefined||cached.dx!==dx||cached.dy!==dy){
   let extent=0;for(let i=0;i<runs.length;i+=3)extent=Math.max(extent,runs[i+2]*len+Math.max(runs[i]*ux,runs[i+1]*ux));
   cached.extent=extent;cached.dx=dx;cached.dy=dy;
  }c.setCaster(p.x,root,cached.extent);
 }
 // Keep a little branch depth when the light is almost parallel to the ground row.
 const depth=tree?-.32*dx:0;
 for(let i=0;i<runs.length;i+=3){
  const a=runs[i],b=runs[i+1],z=runs[i+2],x=p.x+dx*z;
  const y=Math.round((root+dy*z+depth*(a+b)/2)/step)*step;
  if(y<top||y>=bottom)continue;
  const l=Math.max(left,Math.floor((x+a)/step)*step),r=Math.min(right,Math.ceil((x+b)/step)*step);
  if(r>l)c.rect(l,y,r-l,step);
 }
 return true;
}
