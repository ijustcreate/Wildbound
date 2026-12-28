import {ICE_CELL} from './ice-thermal.mjs';
import {underIceDepthFraction} from './wild-ice-depth.mjs';
import {wildIceRenderPatches} from './wild-ice-heat.mjs';
import {pixelLine} from './pixel-shapes.mjs';
import {drawWaterSurface,prepareWaterSurface} from './water-surface.mjs';
import {nativeWildIceCoverAt,nativeIceSnowEdges,nativeWarmIceWaterMask} from './wild-native-biomes.mjs';
import {nativeIceSpans,drawNativeIce} from './native-ice-art.mjs';
import {WaterCoverage} from './water-coverage.mjs';
import {REGION_SHAPES} from './wild-lands-geography.mjs';

// The frozen-lake raster is immutable and already streamed. These small
// transparent overlays are only for damaged cells, clear water, and swimmers
// beneath the sheet. No world canvas copies, per-frame path geometry or
// permanent terrain paint edits.
const SIZE=ICE_CELL,TERRAIN_TILE=32,CACHE_LIMIT=360;
const cache=new Map();
const key=(x,y)=>x+':'+y;
const hash=(x,y)=>((Math.imul(x,2654435761)^Math.imul(y,1597334677))>>>0);
const cardinals=[[0,-SIZE],[SIZE,0],[0,SIZE],[-SIZE,0]];
const artCanvas=(w,h)=>typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(w,h):
 typeof document!=='undefined'?Object.assign(document.createElement('canvas'),{width:w,height:h}):null;
function raster(id,w,h,paint){
 let tile=cache.get(id);
 if(tile){cache.delete(id);cache.set(id,tile);return tile;}
 tile=artCanvas(w,h);if(!tile)return null;
 paint(tile.getContext('2d'));
 if(cache.size>=CACHE_LIMIT)cache.delete(cache.keys().next().value);
 cache.set(id,tile);return tile;
}
function drawStamp(c,id,x,y,w,h,paint){
 const tile=c.drawImage&&raster(id,w,h,paint);
 if(tile){c.drawImage(tile,Math.round(x),Math.round(y));return;}
 c.save();c.translate(Math.round(x),Math.round(y));paint(c);c.restore();
}

// Transparent edges only. The shared world-space WebGL water surface is
// rendered once through the connected hole mask underneath these chiseled
// lips. No seams or opaque filler covering the proper animated water shader.
// A connected opening uses only its exterior banks. Quantized facet widths
// and chamfered corners match the native ice/snow palette; each cached stamp
// leaves the centre transparent, so the actual water shader remains visible.
// Build banks in world-coherent phases, not little rectangular tile decals.
// A broad irregular scallop plus fine chips makes a continuous, carved edge.
// All silhouettes are eroded into the authoritative opening; never paint
// playable-looking water beyond its logical 16-unit cell.
const corners=[[0,1],[1,2],[2,3],[3,0]],PERIOD=128,TWO_PI=Math.PI*2;
const phaseOf=n=>((n%PERIOD)+PERIOD)%PERIOD;
const shapePhase=(x,y)=>phaseOf(x)+':'+phaseOf(y);
function facet(along,axis,side){
 const a=along/PERIOD*TWO_PI,b=axis/PERIOD*TWO_PI;
 const broad=1.65*Math.sin(a*2+b*1.3+side*1.7)+1.15*Math.sin(a*3-b*.8+side*.9);
 const chip=.65*Math.sin(a*9+b*3)+.38*Math.cos(a*13-b*4+side);
 return Math.max(.6,Math.min(SIZE*.30,2.5+broad+chip));
}
const bankGeometry=new Map();
function geometry(edgeMask,cornerMask,variant,worldX=0,worldY=0){
 const id=edgeMask+':'+cornerMask+':'+variant+':'+shapePhase(worldX,worldY);
 let result=bankGeometry.get(id);if(result)return result;
 const distances=new Float32Array(SIZE*SIZE),sides=new Uint8Array(SIZE*SIZE),runs=[];
 const edge=Array.from({length:4},(_,i)=>!!(edgeMask&(1<<i)));
 const convex=Array.from({length:4},(_,i)=>edge[corners[i][0]]&&edge[corners[i][1]]);
 const facets=Array.from({length:4},(_,i)=>Array.from({length:SIZE},(_,a)=>{
  const along=(i%2?worldY:worldX)+a+.5,axis=(i===0?worldY:i===1?worldX+SIZE:i===2?worldY+SIZE:worldX);
  return facet(phaseOf(along),phaseOf(axis),i);
 }));
 for(let y=0;y<SIZE;y++){
  let start=-1;
  for(let x=0;x<=SIZE;x++){
   let d=-Infinity,side=0;
   if(x<SIZE){
    const px=x+.5,py=y+.5,e=SIZE-px,s=SIZE-py;
    d=Infinity;
    let q;
    if(edge[0]){q=py-facets[0][x];if(q<d){d=q;side=0;}}
    if(edge[1]){q=e-facets[1][y];if(q<d){d=q;side=1;}}
    if(edge[2]){q=s-facets[2][x];if(q<d){d=q;side=2;}}
    if(edge[3]){q=px-facets[3][y];if(q<d){d=q;side=3;}}
    // Round the stair-step corners at a larger scale than the tiny chip
    // pixels. Concave diagonals retain a softer inward ice shoulder.
    const pair=[[py,e],[e,s],[s,px],[px,py]];
    for(let i=0;i<4;i++){
     const [u,v]=pair[i];
     if(convex[i]){
      const r=SIZE*.47+((variant+i)%3-1)*.65;
      if(u<r&&v<r){q=r-Math.hypot(r-u,r-v)-.45;if(q<d){d=q;side=i;}}
     }else if(cornerMask&(1<<i)){
      const radius=SIZE*.23+(variant+i)%2;
      q=Math.hypot(u,v)-radius;if(q<d){d=q;side=i;}
     }
    }
    distances[y*SIZE+x]=d;sides[y*SIZE+x]=side;
   }
   if(d>=0&&start<0)start=x;
   if(d<0&&start>=0){runs.push([start,y,x-start,1]);start=-1;}
  }
 }
 if(bankGeometry.size>=320)bankGeometry.delete(bankGeometry.keys().next().value);
 result={distances,sides,runs,id};bankGeometry.set(id,result);return result;
}
function waterCell(c,shape,warmMask=0){
 const {distances,sides}=shape;
 // Fine, interrupted pale facets instead of a flat white rectangle frame.
 const palette=['#86afbd8a','#79a7b891','#b3d7decc','#a4cbd4bf','#dfeff1','#d2e8ec','#315e775f','#173f5549','#657e46','#7e8d58','#9eaa78','#728a6c','#718e73','#45684d77'];
 for(let y=0;y<SIZE;y++){
  let start=0,last=-1;
  for(let x=0;x<=SIZE;x++){
   let tone=-1;
   if(x<SIZE){
    const d=distances[y*SIZE+x],side=sides[y*SIZE+x],light=side===0||side===3;
    const chip=((x*11+y*7+side*3)%13)<3;
    tone=(warmMask&(1<<side))?(d>2.8?-1:d<-.9?8:d<0?9:d<.9?10:d<1.7?11:d<2.1?12:13):d<-.9||d>2.6?-1:d<0?(light?0:1):d<=.8?(light?2:3):d<=1.45?(chip?(light?4:5):(light?2:3)):d<=2?6:7;
   }
   if(tone===last)continue;
   if(last>=0){c.fillStyle=palette[last];c.fillRect(start,y,x-start,1);}
   start=x;last=tone;
  }
 }
}
function ripples(c,shape,variant,phase){
 const travel=1+phase*.31,alpha=Math.round(91*(1-phase/8)).toString(16).padStart(2,'0');
 c.fillStyle='#c1eff5'+alpha;
 const {distances,sides}=shape;
 for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){
  const d=distances[y*SIZE+x],side=sides[y*SIZE+x],along=side%2?y:x;
  const wave=((along+phase+variant*3)%9<4?.45:-.3);
  if(d>=2.2&&Math.abs(d-travel-1.1+wave)<.48&&(Math.floor(along/5)+variant+side)%4!==3)c.fillRect(x,y,1,1);
 }
}
function frostCell(c,shape,variant,stage){
 const reach=1+stage,{distances}=shape;
 for(let y=0;y<SIZE;y+=2)for(let x=0;x<SIZE;x+=2){
  const d=distances[y*SIZE+x];
  if(d<1||d>reach||(Math.imul(x+variant,7)+y*11)%9===0)continue;
  c.fillStyle=d<reach-2?'#cae8ed66':'#e6f8fa30';c.fillRect(x,y,2,2);
 }
}

const rays=[
 [[0,0],[-4,-5],[-7,-8],[-6,-12],[-11,-15]],
 [[0,0],[6,-2],[8,-6],[14,-8]],
 [[0,0],[2,5],[7,7],[7,11],[13,14]],
 [[0,0],[-5,3],[-9,3],[-12,9],[-15,10]],
 [[0,0],[1,-5],[5,-8],[4,-14]]
];
function fractureCell(c,stage,variant,links){
 const origin=[SIZE/2-1+(variant&1?1:0),SIZE/2-1+(variant&2?1:0)];
 const flipX=variant&4?-1:1,flipY=variant&2?-1:1,swap=variant&1;
 const project=([x,y])=>({x:Math.max(1,Math.min(SIZE-2,origin[0]+(swap?y:x)*flipX*.5)),
  y:Math.max(1,Math.min(SIZE-2,origin[1]+(swap?x:y)*flipY*.5))});
 const ink='#3d7189',glint='#d4eef1';
 const line=(a,b)=>{
  const p=project(a),q=project(b);
  // Native one-pixel fracture plus a lit cut plane to its northwest. The
  // offset is one pixel, so even the hairline has thickness and a cold edge.
  pixelLine(c,{x:p.x-1,y:p.y-1},{x:q.x-1,y:q.y-1},stage>6?'#e1f2f1':glint,1);
  pixelLine(c,p,q,ink,1);
 };
 // Hit one starts the short hairline; later jumps extend several distinct
 // fractures and branch outward as the stressed plate approaches breakage.
 let reach=stage/10;
 for(let i=0;i<rays.length;i++){
  const ray=rays[i],growth=Math.max(0,reach*1.7-i*.18),segments=Math.min(ray.length-1,growth*(ray.length-1));
  for(let j=0;j<Math.ceil(segments);j++){
   const a=ray[j],b=ray[j+1],u=Math.min(1,segments-j);
   line(a,[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u]);
  }
 }
 // Adjacent stressed plates share a deterministic join at the exact seam.
 // The line runs through matching endpoints on either side of the cell.
 for(let i=0;i<4;i++){
  const k=links[i];if(k<0)continue;
  const p={x:origin[0],y:origin[1]},q=i===0?{x:k,y:0}:i===1?{x:SIZE-1,y:k}:i===2?{x:k,y:SIZE-1}:{x:0,y:k};
  const m={x:Math.round((p.x+q.x)/2)+(i%2?0:variant%3-1),y:Math.round((p.y+q.y)/2)+(i%2?variant%3-1:0)};
  pixelLine(c,{x:p.x-1,y:p.y-1},{x:m.x-1,y:m.y-1},glint,1);
  pixelLine(c,{x:m.x-1,y:m.y-1},{x:q.x-1,y:q.y-1},glint,1);
  pixelLine(c,p,m,ink,1);pixelLine(c,m,q,ink,1);
 }
 if(stage>=5){line([-7,-8],[-12,-9]);line([7,7],[11,5]);}
 if(stage>=8){line([-9,3],[-13,-1]);line([8,-6],[8,-11]);line([7,11],[4,15]);
  const p=project([1,1]);c.fillStyle='#e6f5f5';c.fillRect(p.x-2,p.y-2,3,1);c.fillRect(p.x,p.y,1,2);
 }
}

// Cache static cover geometry by 256-world-unit block and camera block
// range. The authored Frostmere/Overlook ice lies inside this padded biome
// extent, so other regions never generate lake geometry in the frame loop.
// Match the same 2px rounded shoreline mask used by the native ice artwork.
// sketchBiome's authored ice polygon covers Frostmere and the separate
// hand-painted Overlook snow shape (inside this AABB). nativeWildBiome's
// blend samples up to 256 units from its center, so a 512-unit margin also
// contains all possible blended native ice tiles outside the polygon.
const coordinates=REGION_SHAPES.ice,margin=512;
const ICE_EXTENT={
 left:Math.min(...coordinates.map(([x])=>x))*16000-margin,
 right:Math.max(...coordinates.map(([x])=>x))*16000+margin,
 top:Math.min(...coordinates.map(([,y])=>y))*9600-margin,
 bottom:Math.max(...coordinates.map(([,y])=>y))*9600+margin,
},BLOCK=256;
const covers=new WeakMap(),holeMasks=new WeakMap();
function coverBlock(t,state,bx,by){
 const id=key(bx,by);
 if(state.blocks.has(id))return state.blocks.get(id);
 const coverage=new WaterCoverage();let count=0;const bank=[];
 for(let y=by;y<by+BLOCK;y+=TERRAIN_TILE)for(let x=bx;x<bx+BLOCK;x+=TERRAIN_TILE){
  if(!nativeWildIceCoverAt(t,x+16,y+16))continue;
  for(let dy=0;dy<TERRAIN_TILE;dy+=SIZE)for(let dx=0;dx<TERRAIN_TILE;dx+=SIZE){const warmMask=nativeWarmIceWaterMask(t,x+dx+SIZE/2,y+dy+SIZE/2);if(warmMask)bank.push({x:x+dx,y:y+dy,size:SIZE,open:true,depth:'shallow',warmMask,natural:true});}
  const edges=nativeIceSnowEdges(t,x,y);
  if(edges.some(Boolean))nativeIceSpans(x,y,edges,(left,row,width,level)=>{
   if(level>=3){coverage.addRuns([[x+left,y+row,width,2]]);count++;}
  });
  else{coverage.addRuns([[x,y,TERRAIN_TILE,TERRAIN_TILE]]);count++;}
 }
 const value=count?coverage.finish():null;
 if(state.blocks.size>=96){const old=state.blocks.keys().next().value;state.blocks.delete(old);state.bankBlocks.delete(old);}
 state.bankBlocks.set(id,bank);
 state.blocks.set(id,value);return value;
}
function coverView(t,bounds){
 if(typeof Path2D==='undefined'||!t?.design?.wildLands||t.design.activeRoom||t.activeTwilightReality||
    bounds.right<ICE_EXTENT.left||bounds.left>ICE_EXTENT.right||bounds.bottom<ICE_EXTENT.top||bounds.top>ICE_EXTENT.bottom||
    (t.viewZoom||1)<.42||bounds.right-bounds.left>1600||bounds.bottom-bounds.top>1600)return null;
 let state=covers.get(t);
 const routes=[t.route,...(t.otherRoutes||[])].filter(Boolean);
 if(!state||state.design!==t.design||state.routes.length!==routes.length||!routes.every(route=>state.routes.includes(route))){
  state={design:t.design,routes,blocks:new Map(),bankBlocks:new Map(),views:new Map()};covers.set(t,state);
 }
 const left=Math.floor(Math.max(bounds.left,ICE_EXTENT.left)/BLOCK)*BLOCK;
 const top=Math.floor(Math.max(bounds.top,ICE_EXTENT.top)/BLOCK)*BLOCK;
 const right=Math.ceil(Math.min(bounds.right,ICE_EXTENT.right)/BLOCK)*BLOCK;
 const bottom=Math.ceil(Math.min(bounds.bottom,ICE_EXTENT.bottom)/BLOCK)*BLOCK;
 const id=[left,top,right,bottom].join(':');
 let view=state.views.get(id);
 if(!view){
  view={path:new Path2D(),left,top,width:right-left,height:bottom-top,has:false,pending:[],banks:[]};
  const cx=(bounds.left+bounds.right)/2,cy=(bounds.top+bounds.bottom)/2;
  for(let y=top;y<bottom;y+=BLOCK)for(let x=left;x<right;x+=BLOCK){
   const blockKey=key(x,y);
   if(state.blocks.has(blockKey)){
    const block=state.blocks.get(blockKey);if(block){view.path.addPath(block);view.has=true;}view.banks.push(...(state.bankBlocks.get(blockKey)||[]));
   }else view.pending.push({x,y,dist:(x+BLOCK/2-cx)**2+(y+BLOCK/2-cy)**2});
  }
  // Build near the player first, only one 8Ãƒâ€”8 block of native terrain tests
  // per camera draw. A moving or split-screen view progressively acquires
  // untouched edge blocks, never synchronously samples an entire zoomed-out
  // biome. Existing static ice remains visible while a block is pending.
  view.pending.sort((a,b)=>a.dist-b.dist);
  if(state.views.size>=4)state.views.delete(state.views.keys().next().value);
  state.views.set(id,view);
 }
 state.lastView=view;
 while(view.pending.length){
  const {x,y}=view.pending.shift(),id=key(x,y),already=state.blocks.has(id),block=coverBlock(t,state,x,y);
  if(block){view.path.addPath(block);view.has=true;}
  view.banks.push(...(state.bankBlocks.get(id)||[]));
  if(!already)break;
 }
 // Never disclose a partial clip: its block boundaries are not ice edges.
 // Use only fully prepared masks. A nearby completed camera mask remains
 // usable if it covers every pixel in the new requested view; otherwise
 // leave the native static ice untouched until the new mask is complete.
 if(!view.pending.length)return view.has?view:null;
 const visibleLeft=Math.max(bounds.left,ICE_EXTENT.left),visibleTop=Math.max(bounds.top,ICE_EXTENT.top);
 const visibleRight=Math.min(bounds.right,ICE_EXTENT.right),visibleBottom=Math.min(bounds.bottom,ICE_EXTENT.bottom);
 for(const candidate of state.views.values()){
  if(!candidate.pending.length&&candidate.has&&candidate.left<=visibleLeft&&candidate.top<=visibleTop&&
     candidate.left+candidate.width>=visibleRight&&candidate.top+candidate.height>=visibleBottom)return candidate;
 }
 return null;
}
function drawCoverWater(c,g,t,bounds){
 // If WebGL cannot run, do not pay for an extra full-screen fallback wave
 // simulation beneath opaque ice. Exposed holes still use the normal
 // bounded software fallback below. The original static ice remains intact.
 if(!g)return false;
 const view=coverView(t,bounds);if(!view||!prepareWaterSurface())return view;
 c.save();c.clip(view.path);c.globalAlpha*=.24;
 drawWaterSurface(c,g,view.left,view.top,view.width,view.height,{shallow:false,shoreRipples:false});
 c.restore();return view;
}
function shallowFloor(c,variant,deepMask,warmMask=0){
 // Shared water surface; feather translucent sediment toward deeper cells.
 const colors=warmMask?['#839b81','#a0b191','#a8bca2','#bcc9aa']:['#8db0b3','#9ec5c9','#abd0cf','#b7d8d5'];
 const feather=(x,y)=>{
  let depth=6;
  if(deepMask&1)depth=Math.min(depth,y-1);
  if(deepMask&2)depth=Math.min(depth,SIZE-x-1);
  if(deepMask&4)depth=Math.min(depth,SIZE-y-1);
  if(deepMask&8)depth=Math.min(depth,x-1);
  return Math.max(0,Math.min(1,depth/6));
 };
 for(let y=0;y<SIZE;y+=2)for(let x=0;x<SIZE;x+=2){
  const n=Math.sin(x*.15+y*.11+variant*1.7)+.5*Math.cos(y*.45-x*.22);
  c.globalAlpha=.56*feather(x+1,y+1);
  c.fillStyle=colors[Math.max(0,Math.min(3,Math.round(n+1.4)))];c.fillRect(x,y,2,2);
 }
 for(let i=0;i<5;i++){
  const x=2+(i*11+variant*7)%(SIZE-4),y=2+(i*7+variant*9)%(SIZE-4);
  c.globalAlpha=.5*feather(x,y);c.fillStyle='#517a8b';c.fillRect(x,y,3+(i%2),2);
  c.fillStyle='#c2d9d8';c.fillRect(x,y,2,1);
 }
 c.globalAlpha=1;
}
function bankFor(p,open){
 const {x,y}=p,variant=hash(Math.floor(x/SIZE),Math.floor(y/SIZE))%8,texture=variant%4;
 let mask=0,cornerMask=0,deepMask=0;
 for(const [i,[dx,dy]]of cardinals.entries()){
  const near=open.get(key(x+dx,y+dy));
  if(!near)mask|=1<<i;
  else if(p.depth==='shallow'&&near!=='shallow')deepMask|=1<<i;
 }
 for(const [i,[a,b]]of corners.entries()){
  if((mask&(1<<a))||(mask&(1<<b)))continue;
  if(!open.has(key(x+cardinals[a][0]+cardinals[b][0],y+cardinals[a][1]+cardinals[b][1])))cornerMask|=1<<i;
 }
 const shape=mask||cornerMask?geometry(mask,cornerMask,texture,x,y):geometry(0,0,0,0,0);
 return {p,x,y,texture,mask,cornerMask,deepMask,shape};
}
// Read only recent genuine contact effects, draw a pair of expanding pixel
// ripples inside the exact open-water stencil. No particles or ripple state
// are created while drawing and solid ice never receives these water rings.
export function drawIceWaterImpactRipples(c,g,mask){
 const effects=g?.effects||[];let drawn=0;
 for(let i=effects.length-1;i>=Math.max(0,effects.length-128)&&drawn<6;i--){
  const fx=effects[i];if(fx.particle!=='jump-splash'||!(fx.life>0)||fx.x<mask.left-40||fx.x>mask.left+mask.width+40||fx.y<mask.top-24||fx.y>mask.top+mask.height+24)continue;
  const age=(fx.duration||1)-fx.life;if(age<0||age>.92||mask.cells&&!mask.cells.has(key(Math.floor(fx.x/SIZE)*SIZE,Math.floor(fx.y/SIZE)*SIZE)))continue;
  const strength=fx.waterImpact??1;drawn++;
  for(let layer=0;layer<2;layer++){
   const a=age-layer*.12;if(a<0||a>.84)continue;
   const radius=4+a*(24+strength*17),opacity=Math.round(160*(1-a/.84)*Math.min(1,strength)*(layer?.52:1));if(opacity<4)continue;
   const color='#d1f3f5'+opacity.toString(16).padStart(2,'0');
   for(let j=0;j<16;j++){
    const b=j*Math.PI/8,e=(j+1)*Math.PI/8;
    pixelLine(c,{x:Math.round(fx.x+Math.cos(b)*radius),y:Math.round(fx.y+Math.sin(b)*radius*.57)},{x:Math.round(fx.x+Math.cos(e)*radius),y:Math.round(fx.y+Math.sin(e)*radius*.57)},color,1);
   }
  }
 }
 return drawn;
}
function drawHoleWater(c,g,t,holes){
 if(!holes.length)return;
 const sorted=holes.slice().sort((a,b)=>a.y-b.y||a.x-b.x),id=sorted.map(v=>key(v.x,v.y)+':'+v.shape.id).join(';');
 let masks=holeMasks.get(t);if(!masks){masks=new Map();holeMasks.set(t,masks);}
 let mask=masks.get(id);
 if(mask){masks.delete(id);masks.set(id,mask);}
 if(!mask){
  let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
  const path=typeof Path2D!=='undefined'?new Path2D():null;
  for(const v of sorted){
   const {x,y}=v;
   if(v.mask||v.cornerMask){for(const [dx,dy,w,h] of v.shape.runs)path?.rect(x+dx,y+dy,w,h);}
   else path?.rect(x,y,SIZE,SIZE);
   left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x+SIZE);bottom=Math.max(bottom,y+SIZE);
  }
  mask={id,path,left,top,width:right-left,height:bottom-top,cells:new Set(sorted.map(v=>key(v.x,v.y)))};
  if(masks.size>=6)masks.delete(masks.keys().next().value);masks.set(id,mask);
 }
 c.save();
 if(mask.path)c.clip(mask.path);
 else{
  c.beginPath();
  for(const v of sorted){if(v.mask||v.cornerMask){for(const [dx,dy,w,h]of v.shape.runs)c.rect(v.x+dx,v.y+dy,w,h);}else c.rect(v.x,v.y,SIZE,SIZE);}
  c.clip();
 }
 // One cold animated surface clipped to the sculpted bank, not 16-pixel rectangles.
 if(g)drawWaterSurface(c,g,mask.left,mask.top,mask.width,mask.height,{shallow:false,shoreRipples:false,fineIce:true});
 else{c.fillStyle='#28576e';c.fillRect(mask.left,mask.top,mask.width,mask.height);}
 c.fillStyle='#235d8333';c.fillRect(mask.left,mask.top,mask.width,mask.height);
 for(const v of sorted)if(v.p.depth==='shallow')drawStamp(c,'sediment:'+v.texture+':'+v.deepMask+':'+(v.p.warmMask||0),v.x,v.y,SIZE,SIZE,pen=>shallowFloor(pen,v.texture,v.deepMask,v.p.warmMask));
 drawIceWaterImpactRipples(c,g,mask);
 c.restore();
}
export function iceDamageBounds(bounds){return {left:bounds.left-SIZE,right:bounds.right+SIZE,top:bounds.top-SIZE,bottom:bounds.bottom+SIZE};}
export function drawIceDamagePatches(c,g,t,bounds,patches){
 if(!patches?.length)return 0;
 const open=new Map(),cracks=new Set();
 for(const p of patches){if(p.open)open.set(key(p.x,p.y),p.depth);else if(!p.heat&&p.progress>0)cracks.add(key(p.x,p.y));}
 const thinning=patches.some(p=>p.heat&&p.thinning>0&&p.progress>0);
 if(!open.size&&!cracks.size&&!thinning)return 0;
 const inView=p=>p.x+SIZE>=bounds.left&&p.x<=bounds.right&&p.y+SIZE>=bounds.top&&p.y<=bounds.bottom;
 const holes=patches.filter(p=>p.open&&inView(p)).map(p=>bankFor(p,open));
 drawHoleWater(c,g,t,holes);
 let painted=0;
 c.save();c.imageSmoothingEnabled=false;
 // Local translucent thin ice, not the entire active heat radius. A cached
 // soft pixel facet reveals the original texture through its tint.
 const priorAlpha=c.globalAlpha;
 if(thinning)for(const p of patches){
  if(!p.heat||p.thinning<=0||!inView(p))continue;
  c.globalAlpha=priorAlpha*.32*p.thinning*p.progress;
  const variant=hash(Math.floor(p.x/SIZE),Math.floor(p.y/SIZE))%4;
  drawStamp(c,'thinning:'+variant,p.x,p.y,SIZE,SIZE,pen=>{
   for(let y=0;y<SIZE;y++){
    const width=Math.max(2,Math.floor(Math.sqrt(Math.max(0,1-((y-7.5)/9)**2))*7));
    const offset=variant%2?1:-1;
    pen.fillStyle='#31566770';pen.fillRect(Math.max(0,8-width+offset),y,Math.min(15,width*2),1);
    if(width>3){pen.fillStyle='#315667';pen.fillRect(8-width+2+offset,y,width*2-4,1);}
   }
  });painted++;
 }
 c.globalAlpha=priorAlpha;
 for(const v of holes){
  const {p,x,y,texture,mask,cornerMask,shape}=v;
  if(mask||cornerMask){
   drawStamp(c,'bank:'+shape.id+':'+(p.warmMask||0),x,y,SIZE,SIZE,pen=>waterCell(pen,shape,p.warmMask));
   const phase=(Math.floor((g?.time??t.time??0)*6)+Math.floor(x*.035+y*.021))&7;
   drawStamp(c,'rip:'+shape.id+':'+phase,x,y,SIZE,SIZE,pen=>ripples(pen,shape,texture,phase));
  }
  const freeze=Math.max(0,Math.min(4,Math.ceil((p.freezeProgress??0)*4))),freezeMask=p.freezeMask??mask;
  if(freeze&&freezeMask){
   const freezeShape=geometry(freezeMask,0,texture,x,y);
   drawStamp(c,'frost:'+freezeShape.id+':'+freeze,x,y,SIZE,SIZE,pen=>frostCell(pen,freezeShape,texture,freeze));
  }
  painted++;
 }
 for(const p of patches){
  if(p.open||p.heat||!(p.progress>0)||!inView(p))continue;
  const {x,y}=p,variant=hash(Math.floor(x/SIZE),Math.floor(y/SIZE))%8;
  const stage=Math.max(1,Math.min(9,Math.ceil(p.progress*10)));
  const links=cardinals.map(([dx,dy],i)=>{
   if(!cracks.has(key(x+dx,y+dy))&&!open.has(key(x+dx,y+dy)))return -1;
   const sx=x+(i===1?SIZE:0),sy=y+(i===2?SIZE:0);
   return 3+hash(sx,sy)%(SIZE-6);
  });
  drawStamp(c,'crack:'+stage+':'+variant+':'+links.join(','),x,y,SIZE,SIZE,pen=>fractureCell(pen,stage,variant,links));
  painted++;
 }
 c.restore();return painted;
}

// Cache the static bank stencil at the authored 32-unit terrain resolution;
// only the coarse tiles actually touched by dynamic fine cells are sampled.
const patchShoreCaches=new WeakMap(),classicBankArt=new WeakMap();
const eight=[[0,-1],[1,0],[0,1],[-1,0],[1,-1],[1,1],[-1,1],[-1,-1]];
const classicSnowEdges=(g,x,y)=>eight.map(([dx,dy])=>{
 const tx=x/TERRAIN_TILE+dx,ty=y/TERRAIN_TILE+dy;
 return tx>=0&&tx<50&&ty>=0&&ty<50&&g.terrain?.[ty*50+tx]==='snow';
});
// The Classic immutable floor uses the native bank art only near a snow
// neighbour, so the snow/frost lip exactly matches the dynamic stencil.
export function drawClassicIceBank(c,g,x,y){
 let state=classicBankArt.get(g);
 if(!state||state.source!==g.terrain){state={source:g.terrain,tiles:new Map()};classicBankArt.set(g,state);}
 const id=key(x,y);
 let tile=state.tiles.get(id);
 if(tile===undefined){
  const edges=classicSnowEdges(g,x,y);
  if(!edges.some(Boolean))tile=null;
  else{tile=artCanvas(TERRAIN_TILE,TERRAIN_TILE);if(!tile)return false;drawNativeIce(tile.getContext('2d'),0,0,x,y,edges);}
  if(state.tiles.size>=768)state.tiles.delete(state.tiles.keys().next().value);
  state.tiles.set(id,tile);
 }
 if(tile){c.drawImage(tile,x,y);return true;}
 return false;
}
function damageShoreStencil(t,patches,classic=false){
 if(typeof Path2D==='undefined'||!patches.length)return null;
 let state=patchShoreCaches.get(t);
 const source=classic?t.terrain:t.design;
 if(!state||state.source!==source){state={source,tiles:new Map()};patchShoreCaches.set(t,state);}
 const unique=new Map();let bank=false;
 for(const p of patches){
  const x=Math.floor(p.x/TERRAIN_TILE)*TERRAIN_TILE,y=Math.floor(p.y/TERRAIN_TILE)*TERRAIN_TILE,id=key(x,y);
  if(unique.has(id))continue;
  let stamp=state.tiles.get(id);
  if(stamp===undefined){
   const edges=classic?classicSnowEdges(t,x,y):nativeIceSnowEdges(t,x,y);
   if(edges.some(Boolean)){
    stamp=new Path2D();
    nativeIceSpans(x,y,edges,(left,row,width,level)=>{if(level>=3)stamp.rect(x+left,y+row,width,2);});
   }else stamp=null;
   if(state.tiles.size>=256)state.tiles.delete(state.tiles.keys().next().value);
   state.tiles.set(id,stamp);
  }
  if(stamp)bank=true;
  unique.set(id,{x,y,stamp});
 }
 if(!bank)return null;
 const path=new Path2D();
 for(const {x,y,stamp} of unique.values()){if(stamp)path.addPath(stamp);else path.rect(x,y,TERRAIN_TILE,TERRAIN_TILE);}
 return path;
}
export function drawClassicIceDamage(c,g,bounds,patches){
 patches=patches.filter(p=>!p.heat||p.thinning>0);
 const shore=damageShoreStencil(g,patches,true);
 if(!shore)return drawIceDamagePatches(c,g,g,bounds,patches);
 c.save();c.clip(shore);
 try{return drawIceDamagePatches(c,g,g,bounds,patches);}finally{c.restore();}
}
export function drawWildIceLakeDamage(c,t,bounds,g){
 if(!t?.design?.wildLands||t.design.activeRoom||t.activeTwilightReality)return 0;
 const view=drawCoverWater(c,g,t,bounds),banks=view?.banks||covers.get(t)?.lastView?.banks||[];
 const b=iceDamageBounds(bounds),patches=wildIceRenderPatches(t,b).filter(p=>!p.heat||p.thinning>0);
 for(const p of banks)if(p.x+SIZE>=b.left&&p.x<=b.right&&p.y+SIZE>=b.top&&p.y<=b.bottom)patches.push(p);
 const shore=damageShoreStencil(t,patches);
 if(!shore)return drawIceDamagePatches(c,g,t,bounds,patches);
 c.save();c.clip(shore);
 try{return drawIceDamagePatches(c,g,t,bounds,patches);}finally{c.restore();}
}

// Swimmers under unbroken ice never show their above-water head/torso or a
// surface shadow. A small submerged silhouette tracks the actual facing and
// stroke; two translucent planes suggest the deeper body under the blue ice.
// Frost threads cross the silhouette, leaving the intact surface legible.
function submergedStamp(c,direction,phase){
 const a=direction*Math.PI/4,fx=Math.cos(a),fy=Math.sin(a),sx=-fy,sy=fx;
 const point=(forward,side)=>[20+fx*forward+sx*side,18+(fy*forward+sy*side)*.77];
 const oval=(cx,cy,rx,ry,color)=>{
  c.fillStyle=color;
  for(let y=-ry;y<=ry;y++){
   const half=Math.round(rx*Math.sqrt(Math.max(0,1-(y/ry)**2)));
   c.fillRect(Math.round(cx-half),Math.round(cy+y),2*half+1,1);
  }
 };
 // Pixel-width samples on a source grid, not continuously rotated screen
 // polygons. The outer diffuse contact and interior body remain soft.
 oval(20,18,15,8,'#2b617638');
 const p=point(2,0),head=point(12,0),tail=point(-9,0);
 pixelLine(c,{x:tail[0],y:tail[1]},{x:p[0],y:p[1]},'#2c5c70a6',7);
 oval(head[0],head[1],4,3,'#37687ca8');
 for(const sign of [-1,1]){
  const arm=point(2,sign*(phase?7:9)),shoulder=point(4,sign*2);
  pixelLine(c,{x:shoulder[0],y:shoulder[1]},{x:arm[0],y:arm[1]},'#386b7d91',3);
  const foot=point(-15+(phase&&sign===1?2:0),sign*(phase?4:3));
  pixelLine(c,{x:tail[0],y:tail[1]},{x:foot[0],y:foot[1]},'#386c7f99',3);
 }
 // White-blue glints are ice on top of the swimmer, not air bubbles.
 c.fillStyle='#c7e6e86b';c.fillRect(11,14,9,1);c.fillRect(18,15,7,1);c.fillRect(24,20,6,1);
}
export function drawUnderWildIceSwimmer(c,actor,time,size=48){
 if(!actor.underWildIce)return false;
 const facing=Math.atan2(actor.faceY||0,actor.faceX||0),direction=(Math.round(facing/(Math.PI/4))+8)%8;
 const phase=actor.moving?Math.floor((time||0)*4)%2:0;
 const depth=underIceDepthFraction(actor),scale=Math.max(.65,Math.min(1.55,size/48))*(1-depth*.43);
 c.save();c.translate(Math.round(actor.x),Math.round(actor.y));c.scale(scale,scale);c.imageSmoothingEnabled=false;c.globalAlpha*=.60-depth*.23;
 drawStamp(c,'swimmer:'+direction+':'+phase,-20,-18,40,36,pen=>submergedStamp(pen,direction,phase));
 c.restore();return true;
}

