import {onCourt,offCourt,court} from './maple-court.mjs';
import {radarHouseScope,revealRadarInterior} from './radar-house-interior.mjs';
import {WILD_HOMESTEAD as home,WILDS_OVERLOOK} from './overlook-maze-layout.mjs';

const CELL=112;
const discoveryPaths=new WeakMap();
// Runtime-only stamps track the actual mutable discovery dictionaries, not
// the size of a nonexistent exploration Set. No save fields or per-draw scans.
const discoveryStamps=new WeakMap(),emptyStamp=Object.freeze({id:0,revision:0});
let nextDiscoveryId=0;
function discoveryStamp(cells){
 if(!cells)return emptyStamp;
 let stamp=discoveryStamps.get(cells);
 if(!stamp){stamp={id:++nextDiscoveryId,revision:0};discoveryStamps.set(cells,stamp);}
 return stamp;
}
export function finalMapDiscovery(t){
 return discoveryStamp(onCourt(t)?t?.finalGame?.courtCells:t?.finalGame?.cells);
}
const yard={left:home.x-512,top:home.y-688,right:home.x+512,bottom:home.y+720};
export {yard as homesteadWard};
export const firstHunt={id:'final-first-hunt',name:'Three Knocks at the Treeline',site:'well',mode:'defeat',actors:['wolf','wolf','wolf','wolf'],
 steps:['Defeat three wolves and the Fern Glade Alpha','Find your way back to the house'],verse:'Survive the pack where shadows roam.\nThen find your own way back home.'};
export function revealFinalGround(state,x,y){
 revealCells(state.cells,x,y,!state.opened);
}
function revealCells(cells,x,y,limitToYard){
 const cx=Math.floor(x/CELL),cy=Math.floor(y/CELL);let changed=false;
 for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){
  if(Math.abs(i)+Math.abs(j)>2)continue;
  if(limitToYard&&((cx+i+1)*CELL<yard.left||(cx+i)*CELL>yard.right||(cy+j+1)*CELL<yard.top||(cy+j)*CELL>yard.bottom))continue;
  const key=(cx+i)+','+(cy+j);
  if(!cells[key]){
   cells[key]=true;changed=true;
   discoveryPaths.get(cells)?.rect((cx+i)*CELL,(cy+j)*CELL,CELL,CELL);
  }
 }
 if(changed)discoveryStamp(cells).revision++;
}
const ripple=(along,phase)=>8*Math.sin(along*.022+phase)+5*Math.sin(along*.059+phase);
export function wardPressure(x,y){
 const left=yard.left+ripple(y,0),right=yard.right+ripple(y,2);
 const top=yard.top+ripple(x,1),bottom=yard.bottom+ripple(x,4);
 return {x:Math.max(0,left+8-x)-Math.max(0,x-right+8),y:Math.max(0,top+8-y)-Math.max(0,y-bottom+8)};
}
export function wardBlocks(t,x,y,r=0){
 if(!t.finalGame||t.finalGame.opened||t.design?.activeRoom)return false;
 if(onCourt(t))return offCourt(x,y,r);
 const p=wardPressure(x,y);
 return Math.hypot(p.x,p.y)>Math.max(0,24-r);
}
export function finalGroundExplored(t,x,y){
 const cells=onCourt(t)?t.finalGame.courtCells:t.finalGame.cells;
 return !wardBlocks(t,x,y)&&!!cells?.[Math.floor(x/CELL)+','+Math.floor(y/CELL)];
}
export function updateFinalExploration(g,dt=.016,inputs={}){
 const t=g.trainTest,s=t.finalGame;if(!s||t.design.activeRoom)return;
 for(const p of g.players){
  if(p.spectator||p.disconnected||p.hp<=0||p.room)continue;
  if(wardBlocks(t,p.x,p.y,8)){
   const last=s.last[p.id]||home;
   Object.assign(p,{x:last.x,y:last.y,trainRide:null,vehicleId:null,moving:false});
  }
  const interior=radarHouseScope(g,p);if(interior)revealRadarInterior(g,p,interior);
  if(onCourt(t)){
   s.last[p.id]={x:p.x,y:p.y};
   // The two maps overlap in world space. Only outdoor steps uncover the court.
   if(!interior&&!g.house?.floors?.some(f=>p.x>=f.x&&p.x<f.x+f.w&&p.y>=f.y&&p.y<f.y+f.h)){
    const cell=Math.floor(p.x/CELL)+','+Math.floor(p.y/CELL);
    if(s.lastCourtCell?.[p.id]!==cell){
     revealCells(s.courtCells??={},p.x,p.y,false);
     (s.lastCourtCell??={})[p.id]=cell;
    }
   }
   continue;
  }
  if(!s.opened&&!p.vehicleId&&!p.trainRide){
   const pressure=wardPressure(p.x,p.y),input=inputs[p.device]||{};
   const spring=1-Math.exp(-dt*10);
   for(const axis of ['x','y']){
    const push=pressure[axis];
    if(!push)continue;
    const pressing=(input[axis]||0)*push<0;
    const delta=push*(pressing?spring*.45:spring);
    const x=p.x+(axis==='x'?delta:0),y=p.y+(axis==='y'?delta:0);
    if(!g.blocked?.(x,y,8,false,true,false,0,p.jumpHeight||0,false,p))p[axis]+=delta;
   }
  }
  s.last[p.id]={x:p.x,y:p.y};
  const cell=Math.floor(p.x/CELL)+','+Math.floor(p.y/CELL);
  if(!s.cells[cell]||s.lastCell?.[p.id]!==cell){
   revealFinalGround(s,p.x,p.y);(s.lastCell??={})[p.id]=cell;
  }
 }
}
function discoveryPath(cells){
 let mask=discoveryPaths.get(cells);
 if(!mask){
  mask=new Path2D();
  for(const key of Object.keys(cells)){
   const [x,y]=key.split(',').map(Number);
   mask.rect(x*CELL,y*CELL,CELL,CELL);
  }
  discoveryPaths.set(cells,mask);
 }
 return mask;
}
// Round only exposed corners within the previously explored cell union.
const courtVisualPaths=new WeakMap();
function courtVisualPath(cells){
 const revision=discoveryStamp(cells).revision,old=courtVisualPaths.get(cells);
 if(old?.revision===revision)return old.mask;
 const mask=new Path2D(),has=(x,y)=>!!cells[x+','+y],r=38;
 for(const key of Object.keys(cells)){
  if(!cells[key])continue;
  const [x,y]=key.split(',').map(Number),l=x*CELL,t=y*CELL,h=l+CELL,b=t+CELL;
  const tl=!has(x-1,y)&&!has(x,y-1)?r:0,tr=!has(x+1,y)&&!has(x,y-1)?r:0;
  const bl=!has(x-1,y)&&!has(x,y+1)?r:0,br=!has(x+1,y)&&!has(x,y+1)?r:0;
  mask.moveTo(l+tl,t);mask.lineTo(h-tr,t);mask.quadraticCurveTo(h,t,h,t+tr);
  mask.lineTo(h,b-br);mask.quadraticCurveTo(h,b,h-br,b);mask.lineTo(l+bl,b);
  mask.quadraticCurveTo(l,b,l,b-bl);mask.lineTo(l,t+tl);mask.quadraticCurveTo(l,t,l+tl,t);mask.closePath();
 }
 courtVisualPaths.set(cells,{revision,mask});return mask;
}
export function clipCourtMap(c,g){
 const cells=g.trainTest.finalGame.courtCells;
 const mask=cells?new Path2D(courtVisualPath(cells)):new Path2D();
 for(const f of g.house?.floors||[])mask.rect(f.x-16,f.y-58,f.w+32,f.h+58);
 c.clip(mask);
}
export function clipExplored(c,s,mapX,mapY){
 const mask=discoveryPath(s.cells);
 const original=c.getTransform(),x=mapX(0),y=mapY(0);
 c.translate(x,y);c.scale((mapX(CELL)-x)/CELL,(mapY(CELL)-y)/CELL);
 if(!s.opened){
  c.beginPath();c.rect(yard.left,yard.top,yard.right-yard.left,yard.bottom-yard.top);c.clip();
 }
 c.clip(mask);c.setTransform(original);
}
// Build the clear opening in world-aligned pixel steps. Nested silhouettes
// give the ward a moving penumbra while keeping the distant landscape opaque.
function wardOpening(path,region,inset,time){
 const {left,right,top,bottom}=region,step=8;
 const wave=(along,phase)=>step*Math.round((ripple(along,phase)+4*Math.sin(time+along*.034+phase))/step);
 let previousY;
 function stepTo(x,y){
  if(previousY===undefined)path.moveTo(x,y);
  else{path.lineTo(x,previousY);path.lineTo(x,y);}
  previousY=y;
 }
 for(let x=left+40;x<=right-40;x+=step)stepTo(x,top+inset+wave(x,1));
 for(let y=top+40;y<=bottom-40;y+=step)stepTo(right-inset+wave(y,2),y);
 for(let x=right-40;x>=left+40;x-=step)stepTo(x,bottom-inset+wave(x,4));
 for(let y=bottom-40;y>=top+40;y-=step)stepTo(left+inset+wave(y,0),y);
 path.closePath();
}
// Both starting wards share the original uneven fog silhouette. The Court's
// larger perimeter is cached at eight animation samples/sec; its edge only
// moves in eight-world-pixel steps, so no continuous per-frame tessellation
// of the whole neighborhood is needed. Keep the small house ward unchanged.
const courtMistPaths=new Map();
let courtMistFrame=-1;
function mistOpening(c,region,inset,time){
 if(region!==court&&!region.mapleVisual){wardOpening(c,region,inset,time);return null;}
 const frame=Math.floor(time*8);
 if(frame!==courtMistFrame){courtMistFrame=frame;courtMistPaths.clear();}
 const key=region.top+':'+inset;let path=courtMistPaths.get(key);
 if(!path){path=new Path2D();wardOpening(path,region,inset,frame/8);courtMistPaths.set(key,path);}
 return path;
}
// Map visual extent begins just above the first southern hedge row; do
// not move the actual court collision or maze. Walking north progressively
// opens the lip. The existing discovery dictionary remains untouched.
const mapleInitialTop=Math.max(court.top,Math.floor(WILDS_OVERLOOK.southOpening.y-50));
const northCourtRegions=new Map();
export function mapleVisualNorth(t){
 const s=t.finalGame;if(!s||!onCourt(t))return court.top;
 const explored=s.courtCells||{},northCell=Math.floor(mapleInitialTop/CELL);
 // Discovery reaching farther north is respected, including restored saves.
 // The first ring of normal reveal around the house does not expand the lip.
 let top=mapleInitialTop;
 for(const k in explored){if(!explored[k])continue;const y=Number(k.slice(k.indexOf(',')+1));if(y<northCell)top=Math.min(top,(y+1)*CELL);}
 for(const p of Object.values(s.last||{}))if(Number.isFinite(p?.y))top=Math.min(top,p.y-96);
 return Math.max(court.top,Math.min(mapleInitialTop,Math.floor(top/8)*8));
}
const mistRegion=t=>{
 if(!onCourt(t))return yard;
 const top=mapleVisualNorth(t);if(top===court.top)return court;
 let region=northCourtRegions.get(top);if(!region){region={...court,top,mapleVisual:true};northCourtRegions.set(top,region);}
 return region;
};
function mistRing(c,bounds,region,inset,time){
 const {left,top,right,bottom}=bounds;
 const x=Math.min(left,region.left-64),y=Math.min(top,region.top-64);
 const w=Math.max(right,region.right+64)-x,h=Math.max(bottom,region.bottom+64)-y;
 // A native cached Path2D avoids thousands of JS canvas commands per large
 // Maple contour. Copy just the contour and add the viewport's outer ring.
 if(region===court||region.mapleVisual){
  const path=new Path2D(mistOpening(c,region,inset,time));
  path.rect(x,y,w,h);return path;
 }
 c.beginPath();c.rect(x,y,w,h);mistOpening(c,region,inset,time);return null;
}
// Treat the far lip of either ward as a standing curtain. Ground depth
// determines which side of the fog an actor belongs on; the other three
// borders still obscure the foreground.
export function northernMistDepth(t,bounds){
 if(!t.finalGame||t.finalGame.opened||t.design.activeRoom)return null;
 const r=mistRegion(t);
 return bounds.top<r.top+52&&bounds.bottom>r.top-128&&bounds.left<r.right&&bounds.right>r.left?r.top:null;
}
// At a north-only Maple camera, the sorted curtain covers every visible
// fog pixel. Skip the empty foreground pass (including its texture tiles).
function emptyCourtForeground(bounds,pass,region){
 return (region===court||region.mapleVisual)&&pass==='foreground'&&bounds.left>=region.left+48&&
  bounds.right<=region.right-48&&bounds.bottom<region.bottom-48;
}
function clipMistPass(c,{left,top,right,bottom},pass,region){
 if(pass!=='all'){
  c.beginPath();
  if(pass==='foreground')c.rect(left,top,right-left,bottom-top);
  const x=Math.max(left,region.left+32),y=(region===court||region.mapleVisual)?top:Math.max(top,region.top-128);
  const w=Math.min(right,region.right-32)-x,h=Math.min(bottom,region.top+52)-y;
  if(w>0&&h>0)c.rect(x,y,w,h);
  c.clip('evenodd');
 }
}
export function drawHouseMist(c,t,bounds,pass='all'){
 if(!t.finalGame||t.finalGame.opened||t.design.activeRoom)return;
 const {left,top,right,bottom}=bounds,region=mistRegion(t);
 if(emptyCourtForeground(bounds,pass,region)||left>region.left+48&&right<region.right-48&&top>region.top+48&&bottom<region.bottom-48)return;
 c.save();
 clipMistPass(c,bounds,pass,region);
 if(right<region.left-64||left>region.right+64||bottom<region.top-64||top>region.bottom+64){
  c.fillStyle='#121522';c.fillRect(left,top,right-left,bottom-top);c.restore();return;
 }
 for(const [inset,color] of [[24,'#34304548'],[12,'#27263d85'],[0,'#202032cc'],[-12,'#121522']]){
  const ring=mistRing(c,bounds,region,inset,t.time*.9);
  c.fillStyle=color;
  if(ring)c.fill(ring,'evenodd');else c.fill('evenodd');
 }
 c.restore();
}

// World-anchored, periodic noise tiles drift independently of the sun overlay.
let vapor;
function vaporTile(){
 if(vapor)return vapor;
 vapor=document.createElement('canvas');vapor.width=vapor.height=96;
 const pen=vapor.getContext('2d'),pixels=pen.createImageData(96,96);
 for(let y=0;y<96;y++)for(let x=0;x<96;x++){
  const u=x*Math.PI/48,v=y*Math.PI/48;
  const cloud=Math.sin(u+Math.sin(v*2))+Math.cos(v*2+Math.sin(u*3))+
   .55*Math.sin(u*4+v*3+Math.cos(v*5))+.25*Math.sin(u*11-v*7);
  pixels.data.set([112,121,164,Math.max(0,22+cloud*13)],(y*96+x)*4);
 }
 pen.putImageData(pixels,0,0);return vapor;
}
export function drawMistDepth(c,t,bounds,pass='all'){
 const {left,top,right,bottom}=bounds,region=mistRegion(t);
 if(!t.finalGame||t.finalGame.opened||t.design.activeRoom||t.wildLandsOverview||emptyCourtForeground(bounds,pass,region)||
   left>region.left+40&&right<region.right-40&&top>region.top+40&&bottom<region.bottom-40)return;
 c.save();clipMistPass(c,bounds,pass,region);c.imageSmoothingEnabled=false;
 const ring=mistRing(c,bounds,region,-4,t.time*.9);
 if(ring)c.clip(ring,'evenodd');else c.clip('evenodd');
 c.fillStyle='#10142587';c.fillRect(left,top,right-left,bottom-top);
 for(const [size,speed,opacity] of [[384,5,.84],[192,-3,.46]]){
  const ox=Math.floor(t.time*speed)%size,oy=Math.floor(t.time*speed*.4)%size;
  c.globalAlpha=opacity;
  for(let y=Math.floor((top-oy)/size)*size+oy;y<bottom;y+=size)
   for(let x=Math.floor((left-ox)/size)*size+ox;x<right;x+=size)c.drawImage(vaporTile(),x,y,size,size);
 }
 c.fillStyle='#b6c4ef';
 for(let j=Math.floor(top/58)-1;j<=bottom/58;j++)for(let i=Math.floor(left/58)-1;i<=right/58;i++){
  const seed=Math.imul(i*137+j*113,2654435761)>>>0;
  const phase=seed%83+t.time*.62;
  c.globalAlpha=.19+.16*Math.sin(phase);
  c.fillRect(Math.round(i*58+seed%53+7*Math.sin(phase)),Math.round(j*58+(seed>>>8)%57+9*Math.cos(phase*.7)),seed%3?1:2,1);
 }
 c.restore();
}
