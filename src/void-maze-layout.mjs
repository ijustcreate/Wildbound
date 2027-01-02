import {expeditionRoom,expeditionPlayers} from './expedition-player-layers.mjs';

export const VOID_MAZE_ROOM='twilight-void-maze';
export const VOID_SISTER_ROOM='twilight-void-sister';
export const VOID_MAZE_SIZE=15,VOID_MAZE_CELL=124,VOID_MAZE_HALF_WALL=26,VOID_MAZE_GRACE=20;
const n=VOID_MAZE_SIZE,cell=VOID_MAZE_CELL,left=8000-n*cell/2,top=5100-n*cell/2;
export const VOID_MAZE_BOUNDS={left,top,right:left+n*cell,bottom:top+n*cell};
export const VOID_MAZE_ENTRY={x:8000,y:top+n*cell-25},VOID_MAZE_ARRIVAL={x:8000,y:top+n*cell-64};
export const VOID_MAZE_EXIT={x:8000,y:top+25},VOID_MAZE_FAR_ARRIVAL={x:8000,y:top+64};
export const VOID_PRISM_MAZE_DOOR={x:8000,y:4974},VOID_PRISM_MAZE_RETURN={x:8000,y:5005};
export const VOID_SISTER_RETURN={x:8000,y:5235},VOID_SISTER_ARRIVAL={x:8000,y:5180};
export const pyramidMazeRoom=room=>room===VOID_MAZE_ROOM||room===VOID_SISTER_ROOM;
const directions=[[0,-1,1,4],[1,0,2,8],[0,1,4,1],[-1,0,8,2]];
const center=(x,y)=>({x:left+(x+.5)*cell,y:top+(y+.5)*cell});
const cache=new Map();
const index=(x,y)=>y*n+x;
function random(seed){let s=seed>>>0;return()=>{s=(s+0x6D2B79F5)>>>0;let x=Math.imul(s^(s>>>15),s|1);x^=x+Math.imul(x^(x>>>7),x|61);return ((x^(x>>>14))>>>0)/4294967296;};}
export function makeVoidMaze(seed=1){
 seed=seed>>>0;
 if(cache.has(seed))return cache.get(seed);
 const roll=random(seed),mask=new Uint8Array(n*n),seen=new Set(),frontier=[];
 const start=index(n>>1,n-1),end=index(n>>1,0);
 // Connected wavefront collapse: choose a tile boundary among the frontier
 // possibilities, then propagate its reciprocal opening into its neighbor.
 // Exclusively connect unresolved neighbors: every tile remains reachable,
 // closed edges stay reciprocal, and no islands or accidental loops occur.
 function add(i){seen.add(i);const x=i%n,y=Math.floor(i/n);for(const [dx,dy,a,b] of directions){
  const xx=x+dx,yy=y+dy,j=index(xx,yy);
  if(xx>=0&&xx<n&&yy>=0&&yy<n&&!seen.has(j))frontier.push([i,j,a,b]);
 }}
 add(start);
 while(frontier.length){
  const k=Math.floor(roll()*frontier.length),[i,j,a,b]=frontier[k];frontier[k]=frontier[frontier.length-1];frontier.pop();
  if(seen.has(j))continue;
  mask[i]|=a;mask[j]|=b;add(j);
 }
 const walls=[],bones=[];
 function wall(x1,y1,x2,y2){walls.push({x1,y1,x2,y2});}
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=index(x,y),m=mask[i],wx=left+x*cell,wy=top+y*cell;
  if(!(m&1))wall(wx,wy,wx+cell,wy);
  if(!(m&8))wall(wx,wy,wx,wy+cell);
  if(x===n-1)wall(wx+cell,wy,wx+cell,wy+cell);
  if(y===n-1)wall(wx,wy+cell,wx+cell,wy+cell);
  if(i!==start&&i!==end&&(m&(m-1))===0&&roll()<.38)bones.push({...center(x,y),id:i,angle:roll()*Math.PI*2});
 }
 const result={seed,mask,walls,bones,start,end};
 cache.set(seed,result);if(cache.size>8)cache.delete(cache.keys().next().value);
 return result;
}
export const voidMazeSeed=(g,p)=>p?.voidMazeSeed??expeditionPlayers(g).find(q=>pyramidMazeRoom(expeditionRoom(g,q)))?.voidMazeSeed??1;
export function assignVoidMazeSeed(g,p,travellers){
 const existing=expeditionPlayers(g).find(q=>!travellers.includes(q)&&pyramidMazeRoom(expeditionRoom(g,q)));
 const last=p.voidMazeSeed??0;
 const candidate=existing?.voidMazeSeed??(((last+0x9e3779b9)^Math.floor((g.random?.()??Math.random())*4294967296))>>>0);
 const seed=existing?candidate:(candidate===last?(candidate+1)>>>0:candidate);
 for(const q of travellers)q.voidMazeSeed=seed;
 return seed;
}
export function voidMazeDistance(layout,x,y){
 let distance=Infinity;
 for(const w of layout.walls){
  const px=Math.max(w.x1,Math.min(w.x2,x)),py=Math.max(w.y1,Math.min(w.y2,y));
  distance=Math.min(distance,Math.hypot(x-px,y-py));
 }
 return distance;
}
export function voidMazeWarning(layout,x,y){
 const core=VOID_MAZE_HALF_WALL-VOID_MAZE_GRACE,warningRange=VOID_MAZE_HALF_WALL+25;
 return Math.max(0,Math.min(1,(warningRange-voidMazeDistance(layout,x,y))/(warningRange-core)));
}
export function voidMazeInvalid(layout,x,y){
 const b=VOID_MAZE_BOUNDS;
 return x<b.left||x>b.right||y<b.top||y>b.bottom||voidMazeDistance(layout,x,y)<=VOID_MAZE_HALF_WALL-VOID_MAZE_GRACE;
}
export function crossedVoidMazeWall(layout,x0,y0,x1,y1){
 const steps=Math.max(1,Math.ceil(Math.hypot(x1-x0,y1-y0)/4));
 for(let i=0;i<=steps;i++){const f=i/steps;if(voidMazeInvalid(layout,x0+(x1-x0)*f,y0+(y1-y0)*f))return true;}
 return false;
}
export function beginVoidMazeFade(g,p,x0=p.x,y0=p.y){
 if(expeditionRoom(g,p)!==VOID_MAZE_ROOM||p.voidMazeFade||p.hp<=0)return false;
 if(!crossedVoidMazeWall(makeVoidMaze(voidMazeSeed(g,p)),x0,y0,p.x,p.y))return false;
 p.voidMazeFade={age:0,returned:false};p.moving=p.walking=false;p.moveSpeed=0;return true;
}
export function advanceVoidMazeFade(g,p,dt){
 if(expeditionRoom(g,p)!==VOID_MAZE_ROOM){delete p.voidMazeFade;return false;}
 if(!p.voidMazeFade)return beginVoidMazeFade(g,p);
 const f=p.voidMazeFade;f.age+=dt;p.moving=p.walking=false;p.moveSpeed=0;p.attack=p.charge=0;
 if(f.age>=.42&&!f.returned){
  Object.assign(p,VOID_MAZE_ARRIVAL,{faceX:0,faceY:-1,jumpHeight:0,jumpVelocity:0,wingHover:false,groundHeight:0,trainGround:0,trainVisualLift:0,slideX:0,slideY:0,dashTime:0,dashRecovery:0});
  f.returned=true;
 }
 if(f.age>=.84){delete p.voidMazeFade;g.persist?.();}
 return true;
}
export const voidMazeAlpha=p=>!p.voidMazeFade?1:Math.max(0,Math.min(1,Math.abs(p.voidMazeFade.age-.42)/.42));
export function voidMazeHapticStrength(g,p){
 if(expeditionRoom(g,p)!==VOID_MAZE_ROOM||!(p.hp>0)||p.voidMazeFade)return 0;
 const distance=voidMazeDistance(makeVoidMaze(voidMazeSeed(g,p)),p.x,p.y);
 return Math.max(0,Math.min(1,(VOID_MAZE_HALF_WALL+5-distance)/(VOID_MAZE_GRACE+5)));
}
export function voidMazeAudioStrength(g,p){
 return expeditionRoom(g,p)===VOID_MAZE_ROOM&&p.hp>0?(p.voidMazeFade&&!p.voidMazeFade.returned?1:voidMazeWarning(makeVoidMaze(voidMazeSeed(g,p)),p.x,p.y)):null;
}
export function voidMazeSolution(layout){
 const route=new Map([[layout.start,-1]]),queue=[layout.start];
 for(const i of queue){
  if(i===layout.end)break;
  for(const [dx,dy,a] of directions)if(layout.mask[i]&a){const j=i+dx+dy*n;if(!route.has(j)){route.set(j,i);queue.push(j);}}
 }
 if(!route.has(layout.end))return [];
 const path=[];for(let i=layout.end;i!==-1;i=route.get(i))path.unshift(center(i%n,Math.floor(i/n)));
 return path;
}
