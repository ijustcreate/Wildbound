import {onCourt,courtWater} from './maple-court.mjs';
import {wildHomestead,wildHomesteadPoolAt} from './wild-homestead-layout.mjs';
import {waterShadowPaths} from './water-shadow-composite.mjs';
// Maple's local terrain replaces the Wild Lands map completely, including
// the underlying coast. Both reflection and shadow callers share this mask.
export function courtVisualSurface(g,x,y){
 const d=g.trainTest?.design;
 return wildHomesteadPoolAt(d,x,y)?'water':courtWater(x,y);
}
const caches=new WeakMap();
export function courtWaterVisualPaths(g,bounds){
 if(!onCourt(g.trainTest)||typeof Path2D==='undefined')return null;
 const d=g.trainTest.design,pools=(wildHomestead(d)?.pools||[]).filter(p=>wildHomesteadPoolAt(d,p.x+p.w*.5,p.y+p.h*.5)),signature=(g.trainTest.finalGame.western?'west:':'modern:')+pools.map(p=>[p.x,p.y,p.w,p.h].join(':')).join('|');
 let slots=caches.get(d);
 if(!slots||slots.signature!==signature){slots={signature,views:[]};caches.set(d,slots);}
 const at=slots.views.findIndex(prior=>bounds.left>=prior.left&&bounds.top>=prior.top&&bounds.right<=prior.right&&bounds.bottom<=prior.bottom);
 if(at>=0){const [prior]=slots.views.splice(at,1);slots.views.push(prior);return prior.paths;}
 const step=32,pad=96,left=Math.floor((bounds.left-pad)/step)*step,top=Math.floor((bounds.top-pad)/step)*step,right=Math.ceil((bounds.right+pad)/step)*step,bottom=Math.ceil((bounds.bottom+pad)/step)*step;
 const wet=new Path2D(),shallow=new Path2D();let n=0,s=0;
 // Skip entirely dry tiles with five probes: these native creeks are much
 // wider than a 32px tile. Refine intersecting tiles at 4px to match banks.
 for(let y=top;y<bottom;y+=step)for(let x=left;x<right;x+=step){
  if(![[2,2],[30,2],[2,30],[30,30],[16,16]].some(([u,v])=>courtWater(x+u,y+v)!=='grass'))continue;
  for(let row=y;row<y+step;row+=4){
   let start=x,prev='grass';
   for(let col=x;col<=x+step;col+=4){
    const m=col<x+step?courtWater(col+2,row+2):'grass';
    if(m===prev&&col<x+step)continue;
    if(prev!=='grass'){wet.rect(start,row,col-start,4);n++;if(prev==='shallow'){shallow.rect(start,row,col-start,4);s++;}}
    start=col;prev=m;
   }
  }
 }
 // Editable villa pools are actual authored rectangles, never underlying
 // world water. Use their true shape independent of the coarse creek scan.
 for(const p of pools)if(p.x+p.w>left&&p.x<right&&p.y+p.h>top&&p.y<bottom){wet.rect(p.x,p.y,p.w,p.h);n++;}
 const paths=n?waterShadowPaths(wet,s?shallow:null):null;
 // Bound per-design coverage across split-screen views as well as the
 // reflection renderer's slightly larger view. No alternating rebuild.
 if(slots.views.length>=4)slots.views.shift();slots.views.push({left,top,right,bottom,paths});return paths;
}
