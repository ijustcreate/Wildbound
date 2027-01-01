import {pixelLightQuality} from './pixel-light-quality.mjs';
import {reduceEffects} from './simulation-cadence.mjs';
// A GPU/Worker-disabled renderer previously lost the meadow carpet entirely.
// Preserve the worker's native 4-unit cells and feathered mask, but prepare
// them in small incremental slices. No gameplay state or floor tiles modified.
import {meadowAllowed} from './pixel-meadow.mjs';
import {meadowColors,meadowTone,meadowTuft,tuftSpacing,bladeColors} from './meadow-art.mjs';
import {forestHash} from './forest-landscape.mjs';
import {WILD_LANDS_SITES} from './wild-lands-content.mjs';

const SIZE=256, GRID=70, CAP=48, PENDING_CAP=6, MAX_WORK=240, BUDGET=2;
const states=new WeakMap();
export function fallbackMeadowOptIn(game){
 if(game&&reduceEffects(game))return false;
 if(pixelLightQuality(game).tier!=='classic')return true;
 try{return globalThis.wildboundFallbackMeadow===true||globalThis.localStorage?.getItem('wildbound-fallback-meadow')==='on';}catch{return false;}
}
const shades=[.9,.98,1.06].map(k=>bladeColors.map(rgb=>'rgb('+rgb.map(v=>Math.round(v*255*k)).join(',')+')'));
function stateFor(t,seed){
 let s=states.get(t);
 if(!s||s.design!==t.design||s.seed!==seed){s={design:t.design,seed,tiles:new Map(),pending:new Map(),composites:new Map(),completed:0,work:0,maxSlice:0};states.set(t,s);}
 return s;
}
function createTile(g,x,y){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
 return {x,y,canvas,c:canvas.getContext('2d'),mask:new Uint8Array(GRID*GRID),cursor:0,paint:0,blades:0,done:false,
   sites:WILD_LANDS_SITES.filter(s=>!s.room&&Math.abs(s.x-x-128)<=138+220&&Math.abs(s.y-y-128)<=138+160)};
}
function advance(g,tile,remaining,start){
 let n=0;
 const {x,y,c,mask,sites}=tile;
 while(tile.cursor<GRID*GRID&&n<remaining){
  const i=tile.cursor++,col=i%GRID,row=Math.floor(i/GRID),wx=x+(col-3)*4+2,wy=y+(row-3)*4+2;
  mask[i]=meadowAllowed(g,wx,wy,0,false,false,sites)?1:0;
  if(++n&&performance.now()-start>=BUDGET)return n;
 }
 while(tile.cursor===GRID*GRID&&tile.paint<4096&&n<remaining){
  const i=tile.paint++,dx=(i%64)*4,dy=Math.floor(i/64)*4,wx=x+dx,wy=y+dy,index=(dy/4+3)*GRID+dx/4+3;
  if(mask[index]){
   const edge=(mask[index-3]+mask[index+3]+mask[index-210]+mask[index+210])/4;
   c.globalAlpha=edge*edge;c.fillStyle=meadowColors[meadowTone(wx,wy,g.seed)];c.fillRect(dx/2,dy/2,2,2);
   if(forestHash(wx,g.seed+wy)>.88&&mask[index-70])c.fillRect(dx/2,dy/2-1,2,1);
  }
  if(++n%16===0&&performance.now()-start>=BUDGET)return n;
 }
 if(tile.paint===4096){
  c.globalAlpha=1;
  // Fixed, world-aligned tuft roots include neighboring edges. Pixel-width
  // silhouettes use the same native blade palette and curvature as the GPU.
  // A conservative apron mask excludes paths, water, rails and landmarks.
  const sx=Math.ceil((x-8)/tuftSpacing)*tuftSpacing,sy=Math.ceil((y-4)/tuftSpacing)*tuftSpacing;
  const columns=Math.ceil((x+SIZE+8-sx)/tuftSpacing),rows=Math.ceil((y+SIZE+18-sy)/tuftSpacing);
  while(tile.blades<columns*rows&&n<remaining){
   const i=tile.blades++,wx=sx+(i%columns)*tuftSpacing,wy=sy+Math.floor(i/columns)*tuftSpacing,roll=forestHash(wx+g.seed,wy);
   if(roll<=.72){
    meadowTuft(wx,wy,roll,(px,py,height,width,lean)=>{
     const mx=Math.floor((px-x)/4)+3,my=Math.floor((py-y)/4)+3,at=my*GRID+mx;
     if(mx<1||mx>=GRID-1||my<1||my>=GRID-1||!mask[at]||!mask[at-1]||!mask[at+1]||!mask[at-GRID]||!mask[at+GRID])return;
     const colors=shades[Math.min(2,Math.floor(forestHash(wx+91,wy)*3))];
     for(let row=0;row<height;row+=2){
      const t=row/height,center=px-x+lean*t*t,r=width*(1-t*.93),left=Math.floor((center-r)/2),right=Math.floor((center+r)/2);
      c.fillStyle=colors[t<.34?0:t<.82?1:2];c.fillRect(left,Math.floor((py-y-row)/2),Math.max(1,right-left),1);
     }
    });
   }
   if(++n&&performance.now()-start>=BUDGET)return n;
  }
  if(tile.blades>=columns*rows)tile.done=true;
 }
 return n;
}
export function drawFallbackMeadow(c,g,bounds,{build=true}={}){
 const t=g.trainTest;if(!t?.design.wildLands||t.design.activeRoom||t.wildLandsOverview)return;
 const s=stateFor(t,g.seed),cx=(bounds.left+bounds.right)/2,cy=(bounds.top+bounds.bottom)/2,visible=[];
 for(let y=Math.floor(bounds.top/SIZE)*SIZE;y<bounds.bottom;y+=SIZE)
 for(let x=Math.floor(bounds.left/SIZE)*SIZE;x<bounds.right;x+=SIZE)visible.push({x,y,key:x+':'+y,d:(x+128-cx)**2+(y+128-cy)**2});
 if(visible.length>CAP)return;
 visible.sort((a,b)=>a.d-b.d);
 // Preserve a small pending LRU across split cameras. Discarding all other
 // views' incomplete tiles every draw would starve alternating co-op views.
 // Composite the completed tile set only on a cache miss/new tile.
 // Steady frames issue one nearest-neighbor raster copy, not N tile copies.
 const ready=[];
 for(const v of visible){const tile=s.tiles.get(v.key);if(tile){s.tiles.delete(v.key);s.tiles.set(v.key,tile);ready.push({v,tile});}}
 if(ready.length){
  const left=Math.floor(bounds.left/SIZE)*SIZE,top=Math.floor(bounds.top/SIZE)*SIZE,right=Math.ceil(bounds.right/SIZE)*SIZE,bottom=Math.ceil(bounds.bottom/SIZE)*SIZE;
  const key=[left,top,right,bottom].join(':'),signature=ready.map(q=>q.v.key).sort().join('|');
  let layer=s.composites.get(key);if(layer)s.composites.delete(key);
  if(!layer||layer.signature!==signature){
   const canvas=layer?.canvas||document.createElement('canvas');canvas.width=(right-left)/2;canvas.height=(bottom-top)/2;
   const pen=canvas.getContext('2d');pen.imageSmoothingEnabled=false;
   for(const {v,tile} of ready)pen.drawImage(tile.canvas,(v.x-left)/2,(v.y-top)/2);
   layer={canvas,signature};
  }
  s.composites.set(key,layer);while(s.composites.size>2)s.composites.delete(s.composites.keys().next().value);
  c.save();c.imageSmoothingEnabled=false;c.drawImage(layer.canvas,left,top,right-left,bottom-top);c.restore();
 }
 if(!build)return;
 const start=performance.now();let work=0;
 for(const v of visible){
  if(s.tiles.has(v.key))continue;
  let tile=s.pending.get(v.key);if(tile)s.pending.delete(v.key);else tile=createTile(g,v.x,v.y);s.pending.set(v.key,tile);while(s.pending.size>PENDING_CAP)s.pending.delete(s.pending.keys().next().value);
  const count=advance(g,tile,MAX_WORK-work,start);work+=count;
  if(tile.done){s.pending.delete(v.key);s.tiles.set(v.key,tile);s.completed++;while(s.tiles.size>CAP)s.tiles.delete(s.tiles.keys().next().value);}
  if(work>=MAX_WORK||performance.now()-start>=BUDGET)break;
 }
 s.work+=work;s.maxSlice=Math.max(s.maxSlice,performance.now()-start);
}
export function fallbackMeadowStats(t){const s=states.get(t);return s?{tiles:s.tiles.size,pending:s.pending.size,completed:s.completed,work:s.work,maxSlice:s.maxSlice,cap:CAP}:null;}
