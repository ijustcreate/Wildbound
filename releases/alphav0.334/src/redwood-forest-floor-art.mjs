import {REDWOOD_SITE,REDWOOD_TRAILS,REDWOOD_TREES,inRedwood,redwoodPathDistance,redwoodPoint} from './redwood-layout.mjs';
import {drawRedwoodDepthImage} from './redwood-depth-art.mjs';
import {railwayRasterReady,watchRailwayRaster} from './railway-raster-health.mjs';

const edge=REDWOOD_SITE.bounds;
const origin={x:edge.left-46,y:edge.top-26};
const width=edge.right-origin.x+36,height=edge.bottom-origin.y+174;
const clearings=[
 [-128,79,87,74],[-22,-19,124,85],[205,-152,110,95],[369,-313,129,80],
 [520,-162,116,76],[644,-308,103,89],[710,-493,149,85],
 [183,-502,153,96],[21,-553,130,82],[462,-610,128,89],
 [97,132,103,62],[432,110,95,68],[557,285,86,88],
];
const grainSize=2;
const palettes={
 moss:[[38,59,48],[47,75,53],[64,92,56],[85,111,61],[112,132,70]],
 duff:[[59,55,42],[73,65,47],[87,73,52],[99,84,59],[111,94,64]],
 trail:[[91,65,48],[122,85,55],[151,110,69],[174,133,82],[196,159,101]],
};
const leafTones=['#88502f','#a46339','#ba7b42','#8d5a38','#aa713f','#775137'];
const leafShapes=[[[0,2],[1,1],[2,0],[2,1],[3,1],[1,2]],
 [[0,0],[1,0],[2,1],[1,1],[2,2]],[[0,0],[1,0],[1,1],[1,2]],
 [[0,2],[1,1],[1,0],[2,1],[2,2]]];
const clamp=(n,lo=0,hi=1)=>Math.max(lo,Math.min(hi,n));
const hash=(x,y)=>{
 const base=Math.imul(x,374761393)^Math.imul(y,668265263);
 const mixed=Math.imul(base^(base>>>13),1274126177);
 return ((mixed^(mixed>>>16))>>>0)/4294967296;
};

function distanceSquared(x,y,{a,b}){
 const dx=b.x-a.x,dy=b.y-a.y,unit=clamp(((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1));
 return (x-a.x-dx*unit)**2+(y-a.y-dy*unit)**2;
}

const rootBeds=REDWOOD_TREES.map(tree=>({x:tree.x+tree.rx*.42,y:tree.y+tree.ry*.25,rx:tree.rx*2.6,ry:tree.ry*2.0}));
const hollows=clearings.map(([x,y,rx,ry])=>({...redwoodPoint(x,y),rx,ry}));
const clusters=Array.from({length:Math.ceil(width/64)},(_,cx)=>Array.from({length:Math.ceil(height/64)},(_,cy)=>{
 const x=origin.x+cx*64,y=origin.y+cy*64;
 const local=(p,padX,padY)=>p.x+padX>=x&&p.x-padX<=x+64&&p.y+padY>=y&&p.y-padY<=y+64;
 const trails=REDWOOD_TRAILS.flatMap(trail=>trail.slice(1).map((b,i)=>({a:trail[i],b}))).filter(({a,b})=>
  (Math.min(a.x,b.x)-52<=x+64&&Math.max(a.x,b.x)+52>=x)&&
  (Math.min(a.y,b.y)-52<=y+64&&Math.max(a.y,b.y)+52>=y));
 return {trails,roots:rootBeds.filter(p=>local(p,p.rx,p.ry)),beds:hollows.filter(p=>local(p,p.rx,p.ry))};
}));

function bedAmount(x,y,bed){
 const distance=((x-bed.x)/bed.rx)**2+((y-bed.y)/bed.ry)**2;
 return clamp(1-distance);
}

function paintLeafLitter(c,cols,rows){
 for(let row=4;row<rows-5;row+=3)for(let col=4;col<cols-5;col+=3){
  const seed=hash(col-617,row+66);
  if(seed<.62)continue;
  const x=origin.x+col*grainSize,y=origin.y+row*grainSize;
  if(!inRedwood(REDWOOD_SITE,x,y,-13))continue;
  const {roots,trails}=clusters[col>>5][row>>5];
  const path=trails.reduce((nearest,trail)=>Math.min(nearest,distanceSquared(x,y,trail)),Infinity);
  if(path<251)continue;
  const verge=path<1410,underBough=roots.some(root=>bedAmount(x,y,root)>.23);
  if(!verge&&!(underBough&&seed>.82))continue;
  const px=col+Math.floor(hash(col,row-3)*3),py=row+Math.floor(hash(col+5,row)*3);
  const shape=leafShapes[Math.floor(hash(row,col)*leafShapes.length)],flip=seed>.81?-1:1;
  c.fillStyle='#49372a72';c.fillRect(px+flip,py+2,2,1);
  c.fillStyle=leafTones[Math.floor(hash(row+27,col)*leafTones.length)];
  for(const [dx,dy] of shape)c.fillRect(px+dx*flip,py+dy,1,1);
  if(seed>.79){c.fillStyle='#ce955b';c.fillRect(px+flip,py+1,1,1);}
 }
}

let floor;
function paintForestFloor(c){
 const {width:cols,height:rows}=c.canvas,layer=c.createImageData(cols,rows),pixels=layer.data;
 for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
  const x=origin.x+col*grainSize,y=origin.y+row*grainSize;
  const {trails,roots,beds}=clusters[col>>5][row>>5];
  let path=10000,shade=0,litter=0;
  for(const segment of trails)path=Math.min(path,distanceSquared(x,y,segment));
  for(const root of roots)shade=Math.max(shade,bedAmount(x,y,root));
  for(const bed of beds)litter=Math.max(litter,bedAmount(x,y,bed));
  path=Math.sqrt(path);
  const brokenEdge=Math.sin(x*.12+y*.17)*2.8+Math.sin(x*.211-y*.075)*3.1;
  const verge=path+brokenEdge;
  const bleed=clamp(Math.min(x-edge.left,edge.right-x,y-edge.top,edge.bottom-y)/86);
  const continuation=y>edge.bottom?clamp((28-verge)*.057):0;
  const mask=Math.max(bleed,continuation);
  if(!mask)continue;
  const broad=Math.sin(x*.018+y*.014)*.48+Math.sin(y*.028-x*.023)*.34+Math.sin(x*.052+y*.085)*.18;
  const detail=hash(col,row),cluster=hash(col>>1,row>>1);
  const rutEdge=verge+(cluster-.48)*4.5;
  const worn=rutEdge<17.5+litter*3;
  const inDuff=verge<26+litter*3||(litter*.88+broad*.21+cluster*.18+shade*.42)>.55;
  const material=worn?palettes.trail:inDuff?palettes.duff:palettes.moss;
  // Worn, sunlit centre, a broken lip of cedar needles, then cooler moss.
  const wear=worn?clamp((14-rutEdge)/11)*.74-(rutEdge>14?.74:0):0;
  const sun=Math.sin(x*.044+y*.033)+Math.sin(x*.019-y*.054)+cluster*.65;
  const dapple=sun>1.73?.95:sun<-.84?-.52:0;
  const index=Math.round(clamp(2+wear+dapple+broad*1.07-litter*.23-shade*1.37+(cluster-.48)*.68,0,4));
  const [r,g,b]=material[index];
  const fleck=detail>.926?(worn?11:13):detail<.074?-9:0;
  const alpha=(worn||inDuff)?.91:.84;
  const i=(row*cols+col)*4;
  pixels[i]=r+fleck;pixels[i+1]=g+fleck;pixels[i+2]=b+fleck*.6;
  pixels[i+3]=Math.round(255*alpha*mask);
 }
 c.putImageData(layer,0,0);
 const glints=['#9892618f','#8d7652a3','#737345b8','#a0875790'];
 for(let row=4;row<rows-4;row+=3)for(let col=4;col<cols-4;col+=4){
  const seed=hash(col,row);
  if(seed<.56)continue;
  const {roots,trails}=clusters[col>>5][row>>5];
  const x=origin.x+col*grainSize,y=origin.y+row*grainSize;
  if(!inRedwood(REDWOOD_SITE,x,y,-22))continue;
  const rootsNear=roots.some(root=>bedAmount(x,y,root)>.26);
  const verge=trails.reduce((nearest,trail)=>Math.min(nearest,distanceSquared(x,y,trail)),Infinity);
  if(verge>420&&verge<1010&&seed>.81){
   // Split grass blades and paired gold tips along the trail shoulders.
   c.fillStyle='#344630';c.fillRect(col-2,row,5,1);
   c.fillStyle='#758849';c.fillRect(col,row-2,1,3);c.fillRect(col-1,row-1,3,1);
   c.fillStyle=seed>.95?'#e3b766':'#a5ae60';c.fillRect(col-2,row-2,1,1);c.fillRect(col+2,row-2,1,1);
  }
  if(verge<196||!rootsNear&&(verge>1300||seed<.83))continue;
  const px=col+Math.floor(hash(col,row+3)*3),py=row+Math.floor(hash(col+5,row)*3);
  c.fillStyle=glints[Math.floor(hash(col+9,row)*glints.length)];
  c.fillRect(px,py,1+Number(seed>.76),1);
  if(seed>.8){
   c.fillStyle='#565839a2';c.fillRect(px+1,py+1,2,1);
   if(rootsNear){c.fillStyle='#9a8a539d';c.fillRect(px+2,py-1,2,1);}
  }
 }
 paintLeafLitter(c,cols,rows);
}

export const redwoodUnderstory=[
 [-141,42,57],[-78,7,37],[-37,-80,43],[-115,-143,59],[92,-87,49],[72,42,45],
 [138,70,34],[26,109,36],[-161,121,44],[194,-81,36],[162,-164,62],[225,-183,43],
 [265,-255,50],[297,-153,40],[308,-246,49],[313,-319,40],[274,-384,47],
 [352,-439,68],[255,-545,61],[232,-454,45],[106,-439,46],[86,-549,49],[-36,-483,57],
 [-121,-532,47],[-62,-344,55],[73,-349,59],[144,-302,51],[-104,-292,51],
 [409,-414,46],[756,-446,56],[784,-471,41],[737,-535,37],[596,-502,67],
 [524,-578,48],[428,-624,52],[473,-467,36],[614,-395,52],[662,-361,57],[577,-361,45],
 [549,-265,42],[500,-177,52],[573,-154,57],[685,-231,72],[789,-274,62],
 [720,-102,43],[772,-176,43],[754,-116,56],[881,-163,46],[845,-87,59],
 [420,-73,55],[375,-2,54],[556,-58,55],[619,-36,55],[622,52,38],
 [349,81,42],[411,108,57],[546,127,50],[599,97,55],[660,95,50],
 [448,229,52],[534,237,58],[526,304,47],[433,344,54],[609,360,57],
].flatMap(([dx,dy,size],i)=>{
 const types=['forest_round_shrub_medium','fern','forest_moss_rock_scatter','fern','forest_porcini_pair','forest_round_shrub_small'];
 const positions=[[dx,dy,size,types[i%types.length]]];
 if(i%2===0)positions.push([dx+(hash(i,15)-.5)*31,dy+11+hash(i,18)*13,size*.67,'fern']);
 if(i%6===0)positions.push([dx+18,dy+7,size*.66,'forest_fly_agaric_pair']);
 return positions.map(([x,y,s,kind],j)=>({...redwoodPoint(x,y),size:s,seed:i*37+j,kind,rootY:REDWOOD_SITE.y+y}));
}).filter(p=>inRedwood(REDWOOD_SITE,p.x,p.y)&&redwoodPathDistance(p.x,p.y)>26&&
 !REDWOOD_TREES.some(tree=>Math.hypot(p.x-tree.x,p.y-tree.y)<tree.rx*.64));

export function buildRedwoodFloor(){
 const w=Math.ceil(width/grainSize),h=Math.ceil(height/grainSize);
 const canvas=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):document.createElement('canvas');
 canvas.width=w;canvas.height=h;
 const pen=canvas.getContext('2d',{willReadFrequently:true});watchRailwayRaster(canvas,'redwood-floor');
 if(railwayRasterReady(canvas))paintForestFloor(pen);
 return canvas;
}

// One static floor shared by every view. Start early enough for a moving
// train, but leave workers idle while exploring other parts of the map.
let requested=false,worker;
export function prepareRedwoodFloor(bounds){
 if(floor||requested||typeof Worker!=='function'||typeof OffscreenCanvas!=='function')return;
 const lead=2400;
 if(bounds.right<edge.left-lead||bounds.left>edge.right+lead||
    bounds.bottom<edge.top-lead||bounds.top>edge.bottom+lead)return;
 requested=true;
 try{
  const job=worker=new Worker(new URL('./redwood-floor-worker.mjs',import.meta.url),{type:'module'});
  job.onmessage=({data})=>{
   if(!railwayRasterReady(floor)&&data?.width===Math.ceil(width/grainSize)&&data?.height===Math.ceil(height/grainSize)&&data?.pixels instanceof ArrayBuffer&&data.pixels.byteLength===data.width*data.height*4){
    // A worker-transferred accelerated ImageBitmap can corrupt unrelated
    // native Canvas2D draws while the Redwood floor is visible. Transfer
    // only the static RGBA bytes and retain a locally owned raster instead.
    const canvas=document.createElement('canvas');canvas.width=data.width;canvas.height=data.height;
    const pen=canvas.getContext('2d',{willReadFrequently:true});watchRailwayRaster(canvas,'redwood-floor');
    if(railwayRasterReady(canvas)){pen.putImageData(new ImageData(new Uint8ClampedArray(data.pixels),data.width,data.height),0,0);floor=canvas;}
   }
   job.terminate();
   worker=null;
  };
  job.onerror=event=>{
   event.preventDefault();
   job.terminate();
   worker=null;
  };
 }catch{
  // Workers may be unavailable in an embedded viewer. Draw on demand.
 }
}

export function drawRedwoodForestFloor(c,bounds,tier){
 const l=Math.max(origin.x,Math.floor(bounds.left)),t=Math.max(origin.y,Math.floor(bounds.top));
 const r=Math.min(origin.x+width,Math.ceil(bounds.right)),b=Math.min(origin.y+height,Math.ceil(bounds.bottom));
 if(r<=l||b<=t)return;
 if(!railwayRasterReady(floor)){
  worker?.terminate();
  worker=null;
  floor=buildRedwoodFloor();
 }
 if(!railwayRasterReady(floor))return;
 c.save();c.globalAlpha*=tier?.92:1;c.imageSmoothingEnabled=false;
 drawRedwoodDepthImage(c,floor,origin.x,origin.y,floor.width*grainSize,floor.height*grainSize,tier);
 c.restore();
}
