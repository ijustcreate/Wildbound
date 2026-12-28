import {drawGraveyardProp} from './graveyard-art.mjs';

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

export function drawCemeteryShadow(c,p,dx,dy,step,bounds,treesOnly){
 if(p.lightGeometry||p.lightBlocker===false)return false;
 const tree=p.kind==='grave_forest_tree'||p.kind==='leafless_tree';
 if(!tree&&(treesOnly||!['grave_briar','gravestone','mausoleum','grave_candles','cemetery_fence','grave_fence','cemetery_gate','grave_gate'].includes(p.kind)))return false;
 if(p.fallen||p.falling||p.depleted||p.destroyed||p.cut)return true;
 const left=Math.floor((bounds?.left??-Infinity)/step)*step,right=Math.ceil((bounds?.right??Infinity)/step)*step;
 const top=Math.floor((bounds?.top??-Infinity)/step)*step,bottom=Math.ceil((bounds?.bottom??Infinity)/step)*step;
 const root=p.rootY??p.y,runs=silhouette(p);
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
