import {graveFlights,wispAt} from './cemetery-night.mjs';
import {wildLandsGround,wildLandsSurfaceAt} from './wild-lands-world.mjs';
import {onCourt} from './maple-court.mjs';
import {daylight} from './night-cycle.mjs';

const SIZE=800,BUCKET=256,STEP=128,MAX_WISPS=5;
const clamp=n=>Math.max(0,Math.min(1,n)),smooth=n=>{n=clamp(n);return n*n*(3-2*n)};
const routesByTrain=new WeakMap(),fieldsByView=new WeakMap(),shadeSamples=new WeakMap();
const hash=(x,y)=>{let n=Math.imul(x|0,374761393)^Math.imul(y|0,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296};
export function forestNightStrength(dark){return smooth((dark-.55)/.45)}
export function woodlandGround(d,x,y){
 return wildLandsGround(d,x,y)==='forest'&&wildLandsSurfaceAt(d,x,y)==='grass';
}
function surfaceDesign(t){return t.design.activeRoom?{...t.design,activeRoom:null}:t.design}
export function forestNightActive(t){return !!(t?.design?.wildLands&&!t.design.activeRoom&&!onCourt(t)&&!t.activeTwilightReality&&!t.wildLandsOverview&&!t.preparing)}
function isTree(p){return p&&!p.graveyard&&!p.depleted&&!p.fallen&&!p.falling&&!p.destroyed&&/^(tree|pine|birch|oak|redwood|maple|forest_tree|giant_tree)/.test(p.kind)&&(!p._biome||p._biome==='forest')}
function treeGround(p){return p.rootY??p.y}
// Build one deliberately sparse flight between three nearby trunks. Query loaded
// collision cells only; no region generation, all-world scan, or new creatures.
export function forestWispRoutes(t,cx,cy){
 const left=cx*SIZE,top=cy*SIZE,trees=[],seen=new Set(),d=t.design;
 for(let by=Math.floor(top/BUCKET);by<=Math.floor((top+SIZE-1)/BUCKET);by++)
  for(let bx=Math.floor(left/BUCKET);bx<=Math.floor((left+SIZE-1)/BUCKET);bx++)
   for(const p of t.nativeCollision?.get(bx+':'+by)||[]){
    const y=treeGround(p);
    if(!isTree(p)||seen.has(p.id)||p.x<left||p.x>=left+SIZE||y<top||y>=top+SIZE||!woodlandGround(d,p.x,y))continue;
    seen.add(p.id);trees.push(p);
   }
 if(trees.length<2)return [];
 const midX=left+SIZE*(.3+.4*hash(cx,cy)),midY=top+SIZE*(.3+.4*hash(cy,cx+7));
 trees.sort((a,b)=>Math.hypot(a.x-midX,treeGround(a)-midY)-Math.hypot(b.x-midX,treeGround(b)-midY)||String(a.id).localeCompare(String(b.id)));
 const chosen=[trees[0]],anchor=chosen[0];
 for(const tree of trees.slice(1)){
  const distance=Math.hypot(tree.x-anchor.x,treeGround(tree)-treeGround(anchor));
  if(distance<55||distance>290||chosen.some(p=>Math.hypot(p.x-tree.x,treeGround(p)-treeGround(tree))<55))continue;
  // Avoid tree-to-tree paths that cross a river, beach or another biome.
  if(chosen.some(p=>[.25,.5,.75].some(f=>!woodlandGround(d,p.x+(tree.x-p.x)*f,treeGround(p)+(treeGround(tree)-treeGround(p))*f))))continue;
  chosen.push(tree);if(chosen.length===3)break;
 }
 if(chosen.length<2)return [];
 const markers=chosen.map(p=>({id:'woodland:'+p.id,kind:'gravestone',x:p.x,y:Math.max(top,Math.min(top+SIZE-1,treeGround(p))),source:p}));
 return graveFlights(markers).map(route=>({...route,id:'woodland:'+route.id}));
}
function routeCurrent(route){return !route.idle&&route.stops.every(({p})=>isTree(p.source)&&p.x===p.source.x&&p.y===treeGround(p.source))}
// Re-anchor the same wisp rather than regenerate a new phase/ID and teleport.
// One bounded scan only when a host dies (or an idle wisp's retry is due).
function retargetWisp(t,route,time){
 const from=wispAt(route,time),trees=[],seen=new Set(),radius=330;
 for(let by=Math.floor((from.ground-radius)/BUCKET);by<=Math.floor((from.ground+radius)/BUCKET);by++)for(let bx=Math.floor((from.x-radius)/BUCKET);bx<=Math.floor((from.x+radius)/BUCKET);bx++)for(const p of t.nativeCollision?.get(bx+':'+by)||[]){
  const y=treeGround(p);if(seen.has(p.id)||!isTree(p)||Math.hypot(p.x-from.x,y-from.ground)>radius||!woodlandGround(t.design,p.x,y))continue;
  if([.25,.5,.75].some(u=>!woodlandGround(t.design,from.x+(p.x-from.x)*u,from.ground+(y-from.ground)*u)))continue;
  seen.add(p.id);trees.push(p);
 }
 trees.sort((a,b)=>Math.hypot(a.x-from.x,treeGround(a)-from.ground)-Math.hypot(b.x-from.x,treeGround(b)-from.ground)||String(a.id).localeCompare(String(b.id)));
 const chosen=[];for(const p of trees){if(chosen.every(q=>Math.hypot(p.x-q.x,treeGround(p)-treeGround(q))>=55&&Math.hypot(p.x-q.x,treeGround(p)-treeGround(q))<=290&&[.25,.5,.75].every(u=>woodlandGround(t.design,p.x+(q.x-p.x)*u,treeGround(p)+(treeGround(q)-treeGround(p))*u))))chosen.push(p);if(chosen.length===3)break;}
 if(!chosen.length){if(route.idle){route.retry=time+4;return route;}const idle={...route,idle:{...from,at:time},stops:[],retry:time+4};delete idle.transfer;return idle;}
 const points=chosen.map(p=>({id:'woodland:'+p.id,kind:'gravestone',x:p.x,y:treeGround(p),source:p}));let period=0;
 const stops=points.map((p,i)=>{const next=points[(i+1)%points.length],turns=1+(hash(p.x,p.y)>.5?1:0),orbit=3.6*turns,travel=points.length===1?0:Math.max(1.8,Math.hypot(p.x-next.x,p.y-next.y)/78);const start=period;period+=orbit+travel;return {p,next,turns,orbit,travel,start};});
 const end=time+Math.max(.85,Math.min(4,Math.hypot(from.x-(points[0].x+30),from.ground-points[0].y)/65)),next={id:route.id,phase:route.phase,sign:route.sign,stops,period,offset:-end};
 const to=wispAt(next,end),history=Array.from({length:33},(_,i)=>wispAt(route,time-1+i/32));next.transfer={start:time,end,from,to,history};return next;
}
function cacheFor(t){
 let cache=routesByTrain.get(t);
 if(!cache){cache={buckets:t.nativeCollision,cells:new Map()};routesByTrain.set(t,cache)}
 else if(cache.buckets!==t.nativeCollision){
  // Streamed collision bucket replacement must not reset an existing wisp.
  // Refresh only cached stops from the handful of neighboring loaded cells.
  cache.buckets=t.nativeCollision;
  for(const entry of cache.cells.values())for(const route of entry.routes)for(const {p} of route.stops){
   let found=null;for(let y=Math.floor((p.y-110)/BUCKET);y<=Math.floor((p.y+110)/BUCKET)&&!found;y++)for(let x=Math.floor(p.x/BUCKET)-1;x<=Math.floor(p.x/BUCKET)+1&&!found;x++)found=t.nativeCollision.get(x+':'+y)?.find(a=>a.id===p.source?.id&&a.x===p.x&&treeGround(a)===p.y);
   p.source=found||null;
  }
 }
 return cache.cells;
}
export function prepareForestNightWisps(t,bounds,time,dark,subjects,halos=null){
 const alpha=forestNightStrength(dark);
 if(!alpha||!forestNightActive(t)||!t.nativeCollision)return 0;
 const cells=cacheFor(t),visible=[];
 for(let cy=Math.floor((bounds.top-120)/SIZE);cy<=Math.floor((bounds.bottom+140)/SIZE);cy++)
  for(let cx=Math.floor((bounds.left-120)/SIZE);cx<=Math.floor((bounds.right+120)/SIZE);cx++){
   const key=cx+':'+cy;let entry=cells.get(key);
   if(!entry||!entry.routes.length&&(time<entry.at||time-entry.at>=2)){
    entry={at:time,routes:forestWispRoutes(t,cx,cy)};cells.set(key,entry);
    if(cells.size>128)cells.delete(cells.keys().next().value);
   }
   entry.routes=entry.routes.map(route=>!routeCurrent(route)&&(!route.idle||time>=route.retry)?retargetWisp(t,route,time):route);
   for(const route of entry.routes){
    if(route.transfer&&time>=route.transfer.end+1)delete route.transfer;
    const head=wispAt(route,time);
    if(head.x<bounds.left-100||head.x>bounds.right+100||head.y<bounds.top-100||head.y>bounds.bottom+100)continue;
    visible.push({head,route});
   }
  }
 const mx=(bounds.left+bounds.right)/2,my=(bounds.top+bounds.bottom)/2;
 visible.sort((a,b)=>Math.hypot(a.head.x-mx,a.head.y-my)-Math.hypot(b.head.x-mx,b.head.y-my));
 for(const {head,route} of visible.slice(0,MAX_WISPS)){
  subjects.push({depth:head.ground,wisp:{route,t:time,alpha}});
  if(halos)halos.push({x:head.x,y:head.y,alpha});
 }
 return Math.min(visible.length,MAX_WISPS);
}
// Low-resolution world-anchored tint, regenerated only when the camera leaves
// the cached margin. Existing veil cuts lights out after drawing this tint.
function shadeSample(d,x,y){
 let cache=shadeSamples.get(d);if(!cache){cache=new Map();shadeSamples.set(d,cache)}
 const key=x+':'+y;if(cache.has(key))return cache.get(key);
 let value=0;
 for(const [dx,dy] of [[0,0],[-48,0],[48,0],[0,-48],[0,48]])if(woodlandGround(d,x+dx,y+dy))value++;
 value/=5;if(cache.size>=4096)cache.clear();cache.set(key,value);return value;
}
export function forestNightField(view,d,bounds){
 let f=fieldsByView.get(view);
 if(f&&f.d===d&&bounds.left>=f.x+STEP&&bounds.top>=f.y+STEP&&bounds.right<=f.x+f.width-STEP&&bounds.bottom<=f.y+f.height-STEP)return f;
 const x=(Math.floor(bounds.left/STEP)-2)*STEP,y=(Math.floor(bounds.top/STEP)-2)*STEP;
 const cols=Math.ceil((bounds.right-x)/STEP)+2,rows=Math.ceil((bounds.bottom-y)/STEP)+2;
 // Normally 10-22 pixels across; reject overview-scale buffers entirely.
 if(cols*rows>1024)return null;
 const canvas=f?.canvas||document.createElement('canvas');canvas.width=cols;canvas.height=rows;
 const pen=canvas.getContext('2d'),im=pen.createImageData(cols,rows);let count=0;
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  const k=(j*cols+i)*4,v=shadeSample(d,x+(i+.5)*STEP,y+(j+.5)*STEP);
  im.data[k]=4;im.data[k+1]=8;im.data[k+2]=24;im.data[k+3]=Math.round(255*v);if(v)count++;
 }
 if(count)pen.putImageData(im,0,0);
 f={d,canvas,x,y,width:cols*STEP,height:rows*STEP,count};fieldsByView.set(view,f);return f;
}
export function paintForestNightShade(c,field,dark){
 if(!field?.count||dark<=0)return;
 c.save();c.globalAlpha*=.28*forestNightStrength(dark);c.imageSmoothingEnabled=true;
 c.drawImage(field.canvas,field.x,field.y,field.width,field.height);c.restore();
}
export function forestHowlListener(g,p){
 const t=g?.trainTest;
 return !!(t?.design?.wildLands&&!t.wildLandsOverview&&!t.preparing&&!onCourt(t)&&!p.room&&!p.wildLandsRoom&&!p.twilightReality&&!p.northernAquarium&&!p.northernTunnel&&!p.swimming&&p.hp>0&&daylight(g)<.08&&woodlandGround(surfaceDesign(t),p.x,p.y));
}
// One sparse, world-scoped clock, not a separate timer for every player/tree.
export function nextForestHowl(state,g,listeners,now,active){
 if(!active||!g?.trainTest?.design?.wildLands||daylight(g)>=.08){state.next=null;state.scan=0;return null;}
 if(now<(state.scan??0))return null;
 state.scan=now+.5;
 const p=listeners.find(p=>forestHowlListener(g,p));
 if(!p){state.next=null;return null;}
 if(state.next==null){state.next=now+9+6*hash(g.seed||0,Math.round(now));return null;}
 if(now<state.next)return null;
 state.count=(state.count||0)+1;
 state.next=now+22+16*hash(g.seed||0,state.count);
 const angle=hash(state.count,p.id||0)*Math.PI*2,radius=220+hash(state.count,23)*90;
 return {x:p.x+Math.cos(angle)*radius,y:p.y+Math.sin(angle)*radius};
}
