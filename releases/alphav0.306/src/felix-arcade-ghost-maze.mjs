import {drawArcadeTitleArt} from './felix-arcade-title-art.mjs';
// Ghost Maze - original Wildbound crypt chase. Original maze generation,
// native Alpine explorer and ghost atlas. Gameplay reference: official
// Bandai Namco character descriptions (no imported layout, imagery or audio).
import {drawArcadeSprite,loadArcadeSpriteAtlas} from './felix-arcade-sprite-art.mjs';
import {createGhostOpeningMaze} from './felix-arcade-ghost-opening-map.mjs';
import {drawGhostGardenTerrain,ghostHedgeCaps,ghostHedgeRustle,drawGhostHedgeCap,drawGhostHedgeCapLight,GHOST_HEDGE_CAP_MARGIN} from './felix-arcade-ghost-garden-art.mjs';
import {ghostLocalLightColor,prepareGhostGardenLights,drawGhostGardenTerrainLights,drawGhostGardenCapLights} from './felix-arcade-ghost-local-light.mjs';
import {drawMazeGoldAxe,mazeAxePose,drawMazeSwingAxe} from './felix-arcade-ghost-axe-art.mjs';
export const GHOST_MAZE_WIDTH=384,GHOST_MAZE_HEIGHT=216,MAZE_COLS=27,MAZE_ROWS=21;
const W=MAZE_COLS,H=MAZE_ROWS,T=10,OX=57,OY=3,N=W*H,HOME=10*W+13,GATE=8*W+13,EXIT=7*W+13,START=15*W+13,TUNNEL_Y=9;
export const MAZE_NEUTRAL=-1;
export const MAZE_DIRS=Object.freeze([{x:0,y:-1},{x:-1,y:0},{x:0,y:1},{x:1,y:0}].map(Object.freeze));
const opposite=d=>d<0?-1:(d+2)%4,idx=(x,y)=>y*W+x,coord=c=>({x:c%W,y:Math.floor(c/W)}),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function rng(seed){let n=Number(seed)>>>0;const next=()=>{n=(n+0x6d2b79f5)>>>0;let z=n;z=Math.imul(z^z>>>15,z|1);z^=z+Math.imul(z^z>>>7,z|61);return ((z^z>>>14)>>>0)/4294967296};next.state=()=>n;return next;}
const penArea=(x,y)=>x>=10&&x<=16&&y>=8&&y<=12;
const POWER_CELLS=Object.freeze([idx(1,1),idx(W-2,1),idx(1,H-2),idx(W-2,H-2)]);
function buildMaze(seed){
 const r=rng(seed), cells=Array(N).fill('#'),nodes=[],degree=new Map(),edges=[];
 for(let y=1;y<H-1;y+=2)for(let x=1;x<W-1;x+=2)if(!penArea(x,y)){const i=idx(x,y);nodes.push(i);degree.set(i,0);cells[i]='.';}
 const set=new Set(nodes);
 for(const a of nodes){const {x,y}=coord(a);for(const d of [2,3]){const v=MAZE_DIRS[d],b=idx(x+v.x*2,y+v.y*2),m=idx(x+v.x,y+v.y);
   if(x+v.x*2<W-1&&y+v.y*2<H-1&&set.has(b)&&!penArea(x+v.x,y+v.y))edges.push({a,b,m,key:r()});}}
 // Kruskal spanning tree guarantees connected corridors. Collapse remaining
 // links into loops, then remove every dead end which has an available edge.
 const parents=new Map(nodes.map(n=>[n,n]));
 const find=n=>{while(parents.get(n)!==n){parents.set(n,parents.get(parents.get(n)));n=parents.get(n);}return n};
 const add=e=>{if(cells[e.m]==='.')return;cells[e.m]='.';degree.set(e.a,degree.get(e.a)+1);degree.set(e.b,degree.get(e.b)+1);};
 edges.sort((a,b)=>a.key-b.key);
 for(const e of edges){const a=find(e.a),b=find(e.b);if(a!==b){parents.set(a,b);add(e)}}
 for(const a of nodes){if(degree.get(a)>=2)continue;for(const e of edges){if((e.a===a||e.b===a)&&cells[e.m]!=='#')continue;if(e.a===a||e.b===a){add(e);break;}}}
 for(const e of edges)if(cells[e.m]==='#'&&r()<.27)add(e);
 // Two original side portals form a single wrap tunnel. Central ghost pen is
 // separate from player paths: only returning/releasing ghosts use its gate.
 cells[idx(0,TUNNEL_Y)]='.';cells[idx(W-1,TUNNEL_Y)]='.';
 for(let y=9;y<=11;y++)for(let x=11;x<=15;x++)cells[idx(x,y)]='P';
 cells[GATE]='G';cells[EXIT]='.';
 return Object.freeze({id:seed,cells:cells.join(''),powers:POWER_CELLS,pelletCells:Object.freeze(cells.flatMap((v,i)=>v==='.'&&i!==START?[i]:[]))});
}
export const LEGACY_GHOST_OPENING=buildMaze(0x46a913);
export const GHOST_MAZES=Object.freeze([createGhostOpeningMaze(),buildMaze(0x80ee23),buildMaze(0x3be71f)]);
export function mazeNeighbor(maze,cell,dir,allowPen=false){
 if(!maze||!Number.isInteger(cell)||cell<0||cell>=N||!Number.isInteger(dir)||dir<0||dir>3)return -1;
 let {x,y}=coord(cell);const d=MAZE_DIRS[dir];x+=d.x;y+=d.y;
 if(y===TUNNEL_Y){if(x<0)x=W-1;else if(x>=W)x=0;}
 if(x<0||x>=W||y<0||y>=H)return -1;
 const next=idx(x,y),v=maze.cells[next];return v==='.'||allowPen&&['G','P'].includes(v)?next:-1;
}
export function mazeDirections(maze,cell,allowPen=false){return [0,1,2,3].filter(d=>mazeNeighbor(maze,cell,d,allowPen)>=0);}
function distanceMap(maze,target,allowPen=false){
 const q=[target],d=new Int16Array(N).fill(-1);d[target]=0;
 for(let n=0;n<q.length;n++){const c=q[n];for(let a=0;a<4;a++){const v=mazeNeighbor(maze,c,a,allowPen);if(v>=0&&d[v]===-1){d[v]=d[c]+1;q.push(v)}}}return d;
}
const PATH_MAPS=new WeakMap([...GHOST_MAZES,LEGACY_GHOST_OPENING].map(m=>[m,{home:distanceMap(m,HOME,true),exit:distanceMap(m,EXIT,true)}]));
export const GHOST_PROFILES=Object.freeze([
 {id:'ember',name:'CINDER',role:'DIRECT',color:'#e34651',description:'Chases your present position.',corner:{x:25,y:1},release:0,pellets:0,home:HOME},
 {id:'velvet',name:'VELVET',role:'AMBUSH',color:'#f0a4ca',hue:295,description:'Aims four tiles ahead of your facing direction.',corner:{x:1,y:1},release:4,pellets:15,home:idx(11,10)},
 {id:'mist',name:'MIST',role:'VECTOR',label:'INTERCEPT',color:'#75dce6',hue:145,description:'Anticipates where you are headed and tries to intercept from the opposite side of Cinder.',corner:{x:25,y:19},release:9,pellets:32,home:idx(15,10)},
 {id:'marigold',name:'MARIGOLD',role:'RETREAT',color:'#efad67',hue:0,description:'Chases at a distance, but retreats toward its corner when close.',corner:{x:1,y:19},release:14,pellets:55,home:idx(13,11)},
].map(Object.freeze));
export function mazeGhostTarget(i,player,direct,{phase='chase'}={}){
 const profile=GHOST_PROFILES[i]||GHOST_PROFILES[0],v=MAZE_DIRS[player.dir]||MAZE_DIRS[3];
 if(phase==='scatter')return {...profile.corner};
 if(i===1)return {x:player.x+v.x*4,y:player.y+v.y*4};
 if(i===2){const pivot={x:player.x+v.x*2,y:player.y+v.y*2};return {x:2*pivot.x-direct.x,y:2*pivot.y-direct.y};}
 return {x:player.x,y:player.y};
}
export function mazeRetreatTarget(player,ghost){return Math.hypot(player.x-ghost.x,player.y-ghost.y)<8?{...GHOST_PROFILES[3].corner}:{x:player.x,y:player.y};}
function position(a){const p=coord(a.cell),d=MAZE_DIRS[a.dir];if(a.next>=0&&d){p.x+=d.x*a.progress;p.y+=d.y*a.progress;}p.x=(p.x+W)%W;p.dir=a.dir;return p;}
function reverse(a){if(a.dir<0)return;if(a.next>=0){[a.cell,a.next]=[a.next,a.cell];a.progress=1-a.progress;a.dir=opposite(a.dir);}else{a.dir=opposite(a.dir);a.force=true;}}
function actor(cell,dir=-1){return {cell,dir,next:-1,progress:0,force:false};}
function moveActor(a,maze,dt,speed,choose,arrive,allowPen=false){
 let distance=dt*speed,n=0;
 while(distance>1e-8&&n++<5){
   if(a.next<0){const dir=choose(a),next=mazeNeighbor(maze,a.cell,dir,allowPen);if(next<0)return;a.dir=dir;a.next=next;a.progress=0;}
   const travel=Math.min(1-a.progress,distance);a.progress+=travel;distance-=travel;
   if(a.progress>=1-1e-8){a.cell=a.next;a.next=-1;a.progress=0;if(arrive?.(a)===false)return;}
 }
}
const inputDirection=(input={})=>{const x=Number(input.x)||0,y=Number(input.y)||0;if(!Number.isFinite(x)||!Number.isFinite(y))return -1;if(Math.max(Math.abs(x),Math.abs(y))<.32)return -1;return Math.abs(x)>Math.abs(y)?x<0?1:3:y<0?0:2;};
const phaseSchedule=level=>[7,20,7,20,level>1?3:5,20,3,1e9];
const phaseName=i=>i%2?'chase':'scatter';
const wrapDistance=(a,b)=>{let dx=Math.abs(a.x-b.x);if(Math.abs(a.y-TUNNEL_Y)<.7&&Math.abs(b.y-TUNNEL_Y)<.7)dx=Math.min(dx,W-dx);return Math.hypot(dx,a.y-b.y);};
const nativeDirs=[4,2,0,6],maxLives=5;
// Use an indexed, four-tone palette for Cinder: the shared mint atlas + CSS
// sepia/hue-rotate clipped its brightest body into yellow. Keep exact alpha
// and native silhouette; each 32px direction/frame is recolored only once.
const cinderFrames=new WeakMap();
export const CINDER_PALETTE=Object.freeze([[79,29,44],[166,42,55],[226,65,76],[255,139,136]].map(Object.freeze));
export function cinderPigment(r,g,b){const l=(r*54+g*183+b*19)/256;return CINDER_PALETTE[l<90?0:l<183?1:l<230?2:3];}
function drawCinderSprite(c,atlas,{x,y,direction,frame,scale}){
 if(!atlas)return false;
 let frames=cinderFrames.get(atlas);if(!frames)cinderFrames.set(atlas,frames=new Map());
 const key=direction+':'+frame;let image=frames.get(key);
 if(!image){try{
  image=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(32,32):c.canvas?.ownerDocument?.createElement('canvas');if(!image)return false;
  image.width=image.height=32;const pen=image.getContext('2d',{willReadFrequently:true});if(!pen||!drawArcadeSprite(pen,atlas,{id:'ghost',x:16,y:27,direction,frame,action:'walk'}))return false;
  const pixels=pen.getImageData(0,0,32,32);for(let i=0;i<pixels.data.length;i+=4){if(!pixels.data[i+3])continue;const rgb=cinderPigment(...pixels.data.subarray(i,i+3));pixels.data.set(rgb,i);}
  pen.putImageData(pixels,0,0);frames.set(key,image);
 }catch{return false;}}
 const size=Math.max(1,Math.round(32*scale));c.save();c.imageSmoothingEnabled=false;c.drawImage(image,Math.round(x-16*scale),Math.round(y-27*scale),size,size);c.restore();return true;
}
export function createGhostMazeGame({canvas=null,seed=0x46a913,highScore=0,onStateChange=null,onSound=null,assets=null}={}){
 let c=canvas?.getContext?.('2d')||null;if(canvas){canvas.width=384;canvas.height=216;}
 let atlas=assets?.atlas||assets?.sprites||null,disposed=false,terrainCache=null,terrainId=null,hedgeRaster=null,hedgeRasterId=null;
 const assetsReady=canvas&&!atlas?loadArcadeSpriteAtlas().then(a=>{if(!disposed)atlas=a;}):Promise.resolve(atlas);
 const baseSeed=Number(seed)||0x46a913;
 let random=rng(baseSeed),mode='title',maze=GHOST_MAZES[0],level=1,score=0,high=Math.max(0,Number(highScore)||0),lives=3,extraLife=false,pellets=new Set(maze.pelletCells),p=actor(START,1),ghosts=[],queued=-1,phaseIndex=0,phaseClock=0,fright=0,chain=0,lifeTime=0,lifePellets=0,totalTime=0,freeze=0,transition='',fruit=null,fruitMilestones=[],popups=[],portalFx=[],sig='',tallHedges=false,hedgeHeld=false,stepDistance=0,stepSerial=0,hauntClock=0,footprints=[];
 function sound(id){try{onSound?.(id)}catch{}}
 function state(){return {title:'GHOST MAZE',mode,score,highScore:Math.max(high,score),level,lives,totalPellets:maze.pelletCells.length,pelletsRemaining:pellets.size,frightened:fright,ghostChain:chain,phase:phaseName(phaseIndex),notice:transition==='clear'?'MAZE CLEARED':transition==='death'?'SPIRIT CAUGHT':transition==='ready'?'READY':'',layoutId:maze.id,tallHedges,holdLabel:tallHedges?"HEDGES TALL":"HEDGES LOW",resultTitle:mode==="lost"?"THE CRYPT WINS":null,resultAction:mode==="lost"?"TRY AGAIN":null};}
 function emit(force=false){const s=state(),key=[s.mode,s.score,s.level,s.lives,s.pelletsRemaining,s.phase,s.notice,Math.ceil(s.frightened*2),s.tallHedges].join('|');if(force||key!==sig){sig=key;onStateChange?.(s);}}
 function addScore(v){score+=v;high=Math.max(high,score);if(score>=10000&&!extraLife){extraLife=true;lives=Math.min(maxLives,lives+1);}}
 function resetActors(){stepDistance=0;hauntClock=0;footprints=[];p=actor(START,1);queued=-1;phaseIndex=0;phaseClock=0;fright=0;chain=0;lifeTime=0;lifePellets=0;
   ghosts=GHOST_PROFILES.map((profile,i)=>({...actor(i===0?EXIT:profile.home,i===0?1:0),id:profile.id,index:i,mode:i===0?'chase':'pen',wait:0,recovered:false}));}
 function setupLevel(){portalFx=[];maze=GHOST_MAZES[(level-1)%GHOST_MAZES.length];pellets=new Set(maze.pelletCells);fruit=null;fruitMilestones=[];popups=[];resetActors();freeze=.85;transition='ready';}
 function start(newSeed=baseSeed){if(disposed)return false;random=rng(newSeed);level=1;score=0;lives=3;extraLife=false;totalTime=0;mode='playing';setupLevel();sound('maze-menu');emit(true);return true;}
 function restart(){return start(baseSeed)}
 function continueRun(){if(disposed||mode!=='lost')return false;lives=3;mode='playing';resetActors();freeze=.85;transition='ready';fruit=null;sound('maze-menu');emit(true);return true;}
 function setPaused(v=true){if(disposed)return false;if(v&&mode==='playing'){mode='paused';sound('maze-stop');emit(true);return true}if(!v&&mode==='paused'){mode='playing';sound('maze-menu');emit(true);return true}return false;}
 function release(g){g.mode='release';g.wait=0;g.force=false;}
 function frightened(){fright=Math.max(1.75,7.8-(level-1)*.75);chain=0;
  for(const g of ghosts){g.recovered=false;if(g.mode==='chase'||g.mode==='frightened'){g.mode='frightened';reverse(g);}}
 }
 function collectCell(cell){
  if(pellets.delete(cell)){lifePellets++;const isPower=maze.powers.includes(cell);addScore(isPower?50:10);if(isPower){frightened();sound('maze-ward');}else sound(lifePellets%2?'maze-dot-a':'maze-dot-b');
    const eaten=maze.pelletCells.length-pellets.size;
    for(const n of [Math.floor(maze.pelletCells.length*.32),Math.floor(maze.pelletCells.length*.68)])if(eaten>=n&&!fruitMilestones.includes(n)){fruitMilestones.push(n);fruit={cell:START,time:8,value:Math.min(1500,100+level*100)};}
  }
  if(fruit&&fruit.cell===cell){addScore(fruit.value);popups.push({cell,value:fruit.value,t:.9});fruit=null;sound('maze-fruit');}
  if(!pellets.size){freeze=1.05;transition='clear';sound('maze-clear');emit(true);return false;}return true;
 }
 function playerChoose(a){const dirs=mazeDirections(maze,a.cell);if(queued>=0&&dirs.includes(queued)){a.force=false;return queued}if(dirs.includes(a.dir))return a.dir;return -1;}
 function chooseGhost(g){
  const allowed=g.mode==='release'||g.mode==='return';
  let dirs=mazeDirections(maze,g.cell,allowed);
  if(!dirs.length)return -1;
  if(allowed){const maps=PATH_MAPS.get(maze),dm=g.mode==='return'?maps.home:maps.exit;return dirs.reduce((best,d)=>dm[mazeNeighbor(maze,g.cell,d,true)]<dm[mazeNeighbor(maze,g.cell,best,true)]?d:best,dirs[0]);}
  if(g.force&&dirs.includes(g.dir)){g.force=false;return g.dir}g.force=false;
  if(dirs.length>1)dirs=dirs.filter(d=>d!==opposite(g.dir));
  if(g.mode==='frightened')return dirs[Math.floor(random()*dirs.length)];
  const player=position(p),direct=position(ghosts[0]),here=position(g),phase=phaseName(phaseIndex);
  const target=g.index===3&&phase==='chase'?mazeRetreatTarget(player,here):mazeGhostTarget(g.index,player,direct,{phase});
  const metric=d=>{const q=coord(mazeNeighbor(maze,g.cell,d));return (q.x-target.x)**2+(q.y-target.y)**2;};
  return dirs.reduce((best,d)=>metric(d)<metric(best)?d:best,dirs[0]);
 }
 function arrivedGhost(g){
  if(g.mode==='return'&&g.cell===HOME){g.mode='pen';g.wait=1.4;g.dir=0;return false;}
  if(g.mode==='release'&&g.cell===EXIT){g.mode=fright>0&&!g.recovered?'frightened':'chase';g.dir=0;return false;}
  return true;
 }
 function die(){if(transition)return;lives--;fright=0;chain=0;fruit=null;freeze=.82;transition='death';sound('maze-caught');emit(true);}
 function checkCollision(){
  const pp=position(p);
  for(const g of ghosts){if(['pen','release','return'].includes(g.mode)||wrapDistance(pp,position(g))>.62)continue;
    if(g.mode==='frightened'){const value=200*2**Math.min(3,chain);chain=Math.min(4,chain+1);addScore(value);popups.push({cell:g.cell,value,t:1});g.mode='return';g.recovered=true;g.force=false;sound('maze-spirit');}
    else {die();return false;}
  }return true;
 }
 function step(dt,input){
  totalTime+=dt;
  const d=inputDirection(input);if(d>=0){queued=d;if(p.next>=0&&d===opposite(p.dir))reverse(p);}
  popups=popups.filter(a=>(a.t-=dt)>0);portalFx=portalFx.filter(a=>(a.t-=dt)>0);footprints=footprints.filter(a=>(a.t-=dt)>0);
  if(freeze>0){freeze=Math.max(0,freeze-dt);if(freeze<=0){const t=transition;transition='';if(t==='death'){if(lives<=0){mode='lost';return;}const next=queued;resetActors();queued=next;freeze=.55;transition='ready';}else if(t==='clear'){level++;setupLevel();}}return;}
  lifeTime+=dt;
  if(fruit&&(fruit.time-=dt)<=0)fruit=null;
  if(fright>0){fright=Math.max(0,fright-dt);if(fright===0)for(const g of ghosts)if(g.mode==='frightened')g.mode='chase';}
  else {phaseClock+=dt;const schedule=phaseSchedule(level);if(phaseClock>=schedule[phaseIndex]&&phaseIndex<schedule.length-1){phaseClock-=schedule[phaseIndex++];for(const g of ghosts)if(g.mode==='chase')reverse(g);}}
  const playerSpeed=6.35+Math.min(.7,(level-1)*.12);
  const before=position(p);moveActor(p,maze,dt,playerSpeed,playerChoose,a=>collectCell(a.cell),false);const after=position(p);
  const moved=wrapDistance(before,after),wrapped=Math.abs(before.x-after.x)>W/2;
  if(wrapped)stepDistance=0;
  else if(moved>0&&moved<2){stepDistance+=moved;if(stepDistance>=.9){stepDistance-=.9;const cue=['maze-step-a','maze-step-c','maze-step-b','maze-step-a','maze-step-b'][Math.floor(stepSerial/2)%5],v=MAZE_DIRS[p.dir]||MAZE_DIRS[2],side=stepSerial++%2?1:-1;if(side===-1)sound(cue);
    const x=OX+after.x*T+T/2-v.x*3-v.y*side,y=OY+after.y*T+T/2+1-v.y*3+v.x*side,tx=Math.floor((x-OX)/T),ty=Math.floor((y-OY)/T);
    if(tx>=0&&tx<W&&ty>=0&&ty<H&&maze.cells[idx(tx,ty)]==='.'){footprints.push({x,y,t:.72,dir:p.dir});if(footprints.length>12)footprints.shift();}
  }}
  if(Math.abs(before.x-after.x)>W/2&&Math.abs(after.y-TUNNEL_Y)<.01){const side=before.x<after.x?'left':'right';if(!portalFx.some(f=>f.t>.36&&f.side===side)){portalFx.push({side,t:.46});if(portalFx.length>4)portalFx.shift();sound('maze-portal');}}
  if(p.next>=0&&p.progress>=.5&&!transition)collectCell(p.next);
  if(transition)return;
  for(const g of ghosts){
    const profile=GHOST_PROFILES[g.index];
    if(g.mode==='pen'){if(g.wait>0){g.wait=Math.max(0,g.wait-dt);if(g.wait===0)release(g);}else if(lifeTime>=profile.release||lifePellets>=profile.pellets)release(g);continue;}
    const pos=position(g),slowTunnel=Math.abs(pos.y-TUNNEL_Y)<.1&&(pos.x<3||pos.x>W-4),speed=g.mode==='return'?10.4:g.mode==='release'?4.2:g.mode==='frightened'?3.7:Math.min(6.85,5.25+(level-1)*.245+(g.index===0?.18:0));
    moveActor(g,maze,dt,speed*(slowTunnel&&g.mode!=='return'?.61:1),chooseGhost,arrivedGhost,g.mode==='return'||g.mode==='release');
  }
  checkCollision();
  // A ghost breath is a single local cue, not a drone or another soundtrack.
  // Listen for the nearest threatening ghost only. Distance bands also set
  // the interval, so four nearby ghosts never cause four overlapping cues.
  if(!transition&&(hauntClock-=dt)<=0){
   const here=position(p);let nearest=Infinity;
   for(const g of ghosts)if(g.mode==='chase')nearest=Math.min(nearest,wrapDistance(here,position(g)));
   if(nearest<=1.7){sound('maze-haunt-close');hauntClock=.85;}
   else if(nearest<=3){sound('maze-haunt-near');hauntClock=1.22;}
   else if(nearest<=4.6){sound('maze-haunt-far');hauntClock=1.7;}
   else hauntClock=.14;
  }
 }
 let titleTime=0;
 function update(dt,input={}){if(mode==='title'){titleTime=(titleTime+Math.max(0,Math.min(.05,Number(dt)||0)))%600;return state();}if(disposed||mode!=='playing')return state();if(input.secondary&&!hedgeHeld){tallHedges=!tallHedges;emit(true);}hedgeHeld=!!input.secondary;let t=clamp(Number(dt)||0,0,.14);while(t>1e-7&&mode==='playing'){const h=Math.min(t,1/120);step(h,input);t-=h;}emit();return state();}
 function rect(x,y,w,h,fill){c.fillStyle=fill;c.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));}
 function text(value,x,y,color='#e3ddbb',size=8,align='left'){c.fillStyle=color;c.font='bold '+size+'px monospace';c.textAlign=align;c.textBaseline='top';c.fillText(String(value),Math.round(x),Math.round(y));}
 function box(x,y,w,h,fill='#1a3037',edge='#637f78'){rect(x,y,w,h,edge);rect(x+1,y+1,w-2,h-2,fill);}
 function pixelShape(shape,palette,x,y){for(let j=0;j<shape.length;j++)for(let i=0;i<shape[j].length;i++){const col=palette[shape[j][i]];if(col)rect(x+i,y+j,1,1,col);}}
 function terrain(){drawGhostGardenTerrain(c,maze,{W,H,T,OX,OY,tunnelY:TUNNEL_Y});}
 function board(){
  if(terrainId!==maze.id){terrainCache=null;terrainId=maze.id;
    try{const stage=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(384,216):canvas?.ownerDocument?.createElement('canvas');if(stage){stage.width=384;stage.height=216;const target=stage.getContext('2d');if(target){const old=c;c=target;try{terrain()}finally{c=old;}terrainCache=stage;}}}catch{terrainCache=null;}
  }
  if(terrainCache)c.drawImage(terrainCache,0,0);else terrain();
  for(const i of pellets){const {x,y}=coord(i),xx=OX+x*T+Math.floor(T/2)-1,yy=OY+y*T+Math.floor(T/2)-1;
   if(maze.powers.includes(i))drawMazeGoldAxe(c,xx+1,yy+1);
   else {const bob=Math.round(Math.sin(totalTime*2.7+i*.73)*.72),py=yy+bob;rect(xx-1,py-1,4,4,'#d0b67522');rect(xx,py,2,2,'#d0b675');rect(xx,py,1,1,'#f7df9f');}
  }
  if(fruit){const {x,y}=coord(fruit.cell),xx=OX+x*T+1,yy=OY+y*T+1;pixelShape(['..ll...','.lL....','..pppp.','.pPppp.','.pPppp.','..ppp..','...p...'],{l:'#75a660',L:'#c4dda0',p:'#a270ae',P:'#e0b0da'},xx,yy);}
 }
 function screenPos(a){const q=position(a);return {x:OX+q.x*T+T/2,y:OY+q.y*T+T/2};}
 function lanternAnchor(direction,x,feetY){
  const offset=[[2,-9],[-4,-6],[-3,-3],[4,-6]][direction<0?1:direction];
  return {x:x+offset[0],y:feetY+offset[1]};
 }
 function drawPlayerLanternLight(){
  if(fright>0||transition==='death')return;
  const at=screenPos(p),q=position(p),lamp=lanternAnchor(p.dir,at.x,at.y+1),wax=.88+.12*Math.sin(totalTime*3.6);
  c.save();
  c.globalAlpha=.075*wax;rect(lamp.x-6,lamp.y-3,13,7,'#f5ca6d');rect(lamp.x-4,lamp.y-5,9,11,'#f5ca6d');
  c.globalAlpha=.11*wax;rect(lamp.x-3,lamp.y-2,7,5,'#ffe1a4');
  for(let y=Math.max(0,Math.floor(q.y)-1);y<=Math.min(H-1,Math.ceil(q.y)+1);y++)for(let x=Math.max(0,Math.floor(q.x)-1);x<=Math.min(W-1,Math.ceil(q.x)+1);x++){
   if(maze.cells[idx(x,y)]!=='#')continue;const xx=OX+x*T,yy=OY+y*T,d=Math.hypot(xx+T/2-lamp.x,yy+T/2-lamp.y);if(d>13)continue;
   const px=clamp(Math.round(lamp.x-xx),1,T-3),py=clamp(Math.round(lamp.y-yy),1,T-3);c.globalAlpha=.18*wax*(1-d/14);rect(xx+px-1,yy+py-1,3,3,'#f3ca78');
  }
  c.restore();
 }
 function playerDraw(){const q=screenPos(p),feetY=q.y+1,drawAt=x=>{
   const falling=transition==='death';if(falling){const u=clamp((.82-freeze)/.34,0,1),fall=u*u*(3-2*u);c.save();c.globalAlpha*=clamp((freeze-.04)/.30,0,1);c.translate(x,feetY+Math.sin(Math.PI*u)*1.5);c.rotate((p.dir===1?-1:1)*Math.PI*.48*fall);c.translate(-x,-feetY);}
   rect(x-4,feetY,9,2,'#53452c');rect(x-3,feetY,7,1,'#e8c47d');
   const powered=fright>0&&!falling,axePhase=((totalTime*2.25)%1+1)%1,axePose=mazeAxePose(p.dir,axePhase);
   const wield=powered&&axePose.attack,drawn=atlas&&drawArcadeSprite(c,atlas,{id:'hero',x,y:feetY,direction:nativeDirs[p.dir<0?1:p.dir],action:wield?'attack':p.next>=0?'walk':'idle',frame:wield?axePose.frame:Math.floor(totalTime*9)%4,scale:.78});

   if(!drawn)pixelShape(['..hhh..','.hHHHh.','..ffF..','.ggggg.','.gGGg..','..ttt..','.tt.tt.'],{h:'#4f3840',H:'#b46d47',f:'#c2906c',F:'#ffdb9d',g:'#4e886c',G:'#99ca83',t:'#8e684c'},x-3,feetY-6);
   if(powered)drawMazeSwingAxe(c,x,feetY,p.dir,axePhase);else {const lamp=lanternAnchor(p.dir,x,feetY);rect(lamp.x-1,lamp.y-1,3,4,'#533d32');rect(lamp.x,lamp.y,2,3,'#efb968');rect(lamp.x,lamp.y,1,2,'#fff4bd');}if(falling)c.restore();
  };drawAt(q.x);if(q.x<OX+5)drawAt(q.x+W*T);if(q.x>OX+W*T-5)drawAt(q.x-W*T);}
 function ghostDraw(g){
  const q=screenPos(g),profile=GHOST_PROFILES[g.index],weak=g.mode==='frightened',returning=g.mode==='return',flashing=weak&&fright<2&&Math.floor(totalTime*7)%2===0;
  const color=weak?(flashing?'#ecf2e2':'#829fd0'):profile.color;
  const drawAt=x=>{
   if(returning){pixelShape(['ww.ww','wb.wb'],{w:'#dce9e9',b:'#5187b6'},x-2,q.y-1);return;}
   rect(x-4,q.y+4,9,1,color);rect(x-3,q.y+5,7,1,color);
   const pose={x,y:q.y+6,direction:nativeDirs[g.dir<0?2:g.dir],action:'walk',frame:Math.floor(totalTime*7+g.index)%4,scale:.78};
   if(!weak&&g.index===0){if(drawCinderSprite(c,atlas,pose))return;}
   else if(atlas){c.save();c.filter=weak?(flashing?'grayscale(1) brightness(1.6)':'sepia(1) saturate(2) hue-rotate(170deg)'):'sepia(1) saturate(2.2) hue-rotate('+profile.hue+'deg)';
    const drawn=drawArcadeSprite(c,atlas,{id:'ghost',...pose});c.restore();if(drawn)return;
   }
   pixelShape(['..cc...','.cccc..','.cwcw..','cccccc.','.cccc..','..cc.c.','...c...'],{c:color,w:'#eff6d0'},x-3,q.y-4);
  };drawAt(q.x);if(q.x<OX+5)drawAt(q.x+W*T);if(q.x>OX+W*T-5)drawAt(q.x-W*T);
 }
 function drawHUD(){
  const x=3,w=48,r=333;
  box(x,5,w,59);text('SCORE',x+4,9,'#a8c9ab',7);text(score,x+4,20,'#f6d698',score>999999?7:10);text('BEST',x+4,38,'#a8c9ab',7);text(Math.max(high,score),x+4,49,'#f3d9a0',8);
  box(x,69,w,57);text('LV '+level,x+4,74,'#c5daaa',8);for(let i=0,n=Math.max(3,lives,extraLife?4:3);i<n;i++){const cx=x+5+(i+.5)*(38/n);c.save();c.globalAlpha*=i<lives?1:.23;const drawn=atlas&&drawArcadeSprite(c,atlas,{id:'hero',x:cx,y:103,direction:0,action:'idle',frame:0,scale:.4});if(!drawn)pixelShape(['.hh.','.ff.','gggg','.gg.','.tt.','t..t'],{h:'#b46d47',f:'#efcf9d',g:'#75a96a',t:'#aa8551'},cx-2,94);c.restore();}text('DOTS '+pellets.size,x+4,108,'#e3d499',7);
  box(x,132,w,79);text('GOLD',x+w/2,137,'#d6e6af',7,'center');drawMazeGoldAxe(c,x+w/2,150);text('AXES',x+w/2,157,'#abc9b4',7,'center');
  text('CHASE',x+w/2,170,'#a6c6c6',7,'center');text('GHOSTS',x+w/2,178,'#a6c6c6',7,'center');text('TUNNELS',x+w/2,198,'#8ac4ca',7,'center');
  box(r,5,w,121);
  for(let i=0;i<4;i++){const profile=GHOST_PROFILES[i],g=ghosts[i];rect(r+4,12+i*28,4,4,profile.color);text(profile.name,r+10,10+i*28,'#d8dfcd',7);text(g?.mode==='return'?'RETURN':g?.mode==='pen'?'REST':g?.mode==='frightened'?'FLEE':g?.mode==='release'?'EXIT':(profile.label||profile.role),r+4,22+i*28,'#9db4b8',7);if(i===2&&g?.mode==='chase')text('AIM AHEAD',r+4,30+i*28,'#8bb4be',6);}
  box(r,132,w,79);text(fright>0?'AXE':phaseName(phaseIndex).toUpperCase(),r+w/2,141,'#d7e6c4',8,'center');
  rect(r+5,154,w-10,4,'#2c4353');if(fright>0)rect(r+5,154,(w-10)*clamp(fright/7.8,0,1),4,'#9dd0e9');
  text('CLEAR',r+w/2,169,'#cdbf9e',8,'center');text('THE DOTS',r+w/2,181,'#cdbf9e',7,'center');text(tallHedges?'TALL':'LOW',r+w/2,193,'#a4bfbe',7,'center');text('HEDGES X',r+w/2,202,'#a4bfbe',6,'center');
 }
 function drawFootprints(){for(const f of footprints){c.save();c.globalAlpha=.42*Math.min(1,f.t/.45);rect(f.x,f.y,1,2,'#302a2b');rect(f.x-1,f.y,1,1,'#a68d65');c.restore();}}
 function drawPortalAmbient(){
  const y=OY+TUNNEL_Y*T+T/2;
  for(const sign of [1,-1]){
    const edge=sign===1?OX:OX+W*T-1;c.save();
    c.globalAlpha=.24+.08*Math.sin(totalTime*4);rect(edge+sign, y-4,3,9,'#b577e5');
    c.globalAlpha=.68;for(let i=0;i<5;i++){const phase=(totalTime*.51+i*.2)%1,xx=edge+sign*Math.round(1+phase*4),yy=y-4+Math.round((i*3+phase*3)%9);rect(xx,yy,1,1,i%2?'#ad7bda':'#e7c6ff');}
    c.restore();
  }
 }
 function drawGhostGate(){
  // Gate is purely visual: wall admission remains in mazeNeighbor.
  if(!ghosts.some(g=>['release','return'].includes(g.mode)&&(g.cell===GATE||g.next===GATE||g.cell===EXIT||g.next===EXIT)))return;
  const q=coord(GATE),x=OX+q.x*T,y=OY+q.y*T;
  rect(x,y,T,T,'#382943');rect(x+1,y+2,1,6,'#a480c3');rect(x+T-2,y+2,1,6,'#a480c3');
  rect(x+1,y+4,2,1,'#d2b2e6');rect(x+T-3,y+4,2,1,'#d2b2e6');
  rect(x+4,y+1,2,1,'#8666ac');
 }
 function drawGhostLights(){
  // Ghost light is a bounded material pass, not a translucent square over
  // the board and not a filter on the spirit sprite. Frightened color and
  // near-expiry flashing agree with the actor's existing visual state.
  const lights=prepareGhostGardenLights(maze,{W,H,T,OX,OY},ghosts.map(g=>{
   const at=screenPos(g),flashing=g.mode==='frightened'&&fright<2&&Math.floor(totalTime*7)%2===0;
   return {x:at.x,y:at.y+1,color:ghostLocalLightColor(GHOST_PROFILES[g.index].color,g.mode,flashing),strength:.94+.06*Math.sin(totalTime*4+g.index*2)};
  }));
  drawGhostGardenTerrainLights(c,lights,{W,H,T,OX,OY});return lights;
 }
 function drawPortalFx(){const y=OY+TUNNEL_Y*T+T/2;for(const f of portalFx){const q=1-f.t/.46;c.save();c.globalAlpha=Math.min(1,f.t/.28);for(const side of ['left','right']){const edge=side==='left'?OX:OX+W*T-1,sign=side==='left'?1:-1,entry=side===f.side;const span=Math.round(2+q*6),offset=Math.round(1+q*7);rect(edge+sign*offset-1,y-span,2,span*2+1,entry?'#9f75d7':'#c49af0');for(let i=0;i<5;i++){const k=(i-2),x=edge+sign*Math.round(2+q*(6+i%2*3));rect(x,y+Math.round(k*(1+q*2)),1,1,i%2?'#ad77e4':'#e4c9f6');}}c.restore();}}
 function drawHedgeForeground(ghostLights){
  if(!tallHedges)return;
  const caps=ghostHedgeCaps(maze,{W,H,T,OX,OY});
  if(hedgeRasterId!==maze.id){hedgeRasterId=maze.id;hedgeRaster=null;try{const stage=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(384,216):canvas?.ownerDocument?.createElement('canvas');if(stage){stage.width=384;stage.height=216;const pen=stage.getContext('2d');if(pen){for(const cap of caps)drawGhostHedgeCap(pen,cap);hedgeRaster=stage;}}}catch{}}
  const here=position(p),active=[];if(p.next>=0)for(const cap of caps){const shift=ghostHedgeRustle(cap,here,totalTime,true);if(shift)active.push({cap,shift});}
  if(!hedgeRaster){for(const cap of caps)drawGhostHedgeCap(c,cap,ghostHedgeRustle(cap,here,totalTime,p.next>=0));}
  else if(active.length){c.save();c.beginPath();c.rect(OX,OY,W*T,H*T);for(const {cap} of active)c.rect(cap.xx,cap.yy-GHOST_HEDGE_CAP_MARGIN.top,T,GHOST_HEDGE_CAP_MARGIN.top+GHOST_HEDGE_CAP_MARGIN.bottom);c.clip('evenodd');c.drawImage(hedgeRaster,0,0);c.restore();for(const {cap,shift} of active)drawGhostHedgeCap(c,cap,shift);}
  else c.drawImage(hedgeRaster,0,0);
  // Reapply the same light on the actual raised leaf lip after it covers
  // actors. Preserve the ordinary lantern's independent little leaf accent.
  drawGhostGardenCapLights(c,ghostLights,caps,active,{W,H,T,OX,OY});
  if(!fright&&transition!=='death'){
   const at=screenPos(p),light={...lanternAnchor(p.dir,at.x,at.y+1),color:'#f3ca78',strength:.13*(.88+.12*Math.sin(totalTime*3.6))};
   for(const cap of caps){const d=Math.hypot(cap.xx+T/2-light.x,cap.yy-light.y);if(d<13)drawGhostHedgeCapLight(c,cap,light.x,light.y,light.color,light.strength*(1-d/14));}
  }
 }
 function draw(){
  if(disposed||!c)return false;c.imageSmoothingEnabled=false;if(mode==='title'){drawArcadeTitleArt(c,'ghost-maze',titleTime,atlas);return true;}board();
  c.save();c.beginPath();c.rect(OX,OY,W*T,H*T);c.clip();
  drawFootprints();drawPortalAmbient();drawGhostGate();const ghostLights=drawGhostLights();drawPlayerLanternLight();for(const g of ghosts)ghostDraw(g);
  drawPortalFx();playerDraw();drawHedgeForeground(ghostLights);
  for(const f of popups){const q=coord(f.cell);text('+'+f.value,OX+q.x*T+4,OY+q.y*T-4-(1-f.t)*8,'#f6da91',8,'center');}
  c.restore();drawHUD();
  if(transition&&transition!=='death'&&mode==='playing'){box(124,101,136,22,'#182b32','#b49a78');text(state().notice,192,108,'#f3d9a0',9,'center');}
  if(mode!=='playing'){
   rect(OX,OY,W*T,H*T,'rgba(8,18,27,.6)');box(78,55,228,99,'#1d343b','#9bac80');
   text(mode==='title'?'GHOST MAZE':mode==='paused'?'PAUSED':'THE CRYPT WINS',192,66,'#f3d9a0',17,'center');
   text(mode==='title'?'CLEAR THE DOTS - AVOID THE SPIRITS':mode==='paused'?'YOUR RUN IS SAVED':'SCORE '+score,192,95,'#c6dcbb',8,'center');
   text(mode==='title'?'GOLD AXES DRIVE THE GHOSTS AWAY':'BEST '+Math.max(high,score),192,109,'#9abfc2',8,'center');
   box(116,128,152,17,'#25403c','#a8ae81');text(mode==='paused'?'START TO RESUME':mode==='title'?'PRESS START':'TRY AGAIN',192,132,'#f5d596',10,'center');
  }return true;
 }
 function exportSave(){if(disposed||mode==='title'||mode==='lost'||lives<=0)return null;return JSON.parse(JSON.stringify({version:1,game:'ghost-maze',layoutId:maze.id,mode,level,score,high,lives,extraLife,p,ghosts,queued,phaseIndex,phaseClock,fright,chain,lifeTime,lifePellets,totalTime,freeze,transition,fruit,fruitMilestones,tallHedges,pellets:[...pellets],rng:random.state()}));}
 function importSave(raw){
   if(disposed||!raw||raw.version!==1||raw.game!=='ghost-maze'||!['playing','paused'].includes(raw.mode))return false;let s;try{s=JSON.parse(JSON.stringify(raw));}catch{return false;}
   const finite=(n,a,b)=>Number.isFinite(n)&&n>=a&&n<=b,integer=(n,a,b)=>Number.isInteger(n)&&finite(n,a,b);
   if(!integer(s.level,1,9999)||!integer(s.score,0,1e12)||!integer(s.high,0,1e12)||!integer(s.lives,1,maxLives)||typeof s.extraLife!=='boolean'||!integer(s.queued,-1,3)||!integer(s.phaseIndex,0,7)||!finite(s.phaseClock,0,1e9)||!finite(s.fright,0,8)||!integer(s.chain,0,4)||!finite(s.lifeTime,0,1e9)||!integer(s.lifePellets,0,N)||!finite(s.totalTime,0,1e9)||!finite(s.freeze,0,2)||!['','ready','death','clear'].includes(s.transition)||!integer(s.rng,0,4294967295))return false;
   const index=(s.level-1)%3,expected=GHOST_MAZES[index];
   const nextMaze=s.layoutId===undefined?(index===0?LEGACY_GHOST_OPENING:expected):s.layoutId===expected.id?expected:index===0&&s.layoutId===LEGACY_GHOST_OPENING.id?LEGACY_GHOST_OPENING:null;
   if(!nextMaze||s.tallHedges!==undefined&&typeof s.tallHedges!=='boolean')return false;const legal=new Set(nextMaze.pelletCells);
   if(!Array.isArray(s.pellets)||s.pellets.length>legal.size||new Set(s.pellets).size!==s.pellets.length||s.pellets.some(i=>!legal.has(i)))return false;
   const aOK=(a,allow)=>a&&integer(a.cell,0,N-1)&&['.',...(allow?['P','G']:[])].includes(nextMaze.cells[a.cell])&&integer(a.dir,-1,3)&&integer(a.next,-1,N-1)&&finite(a.progress,0,1)&&typeof a.force==='boolean'&&(a.next<0?a.progress===0:mazeNeighbor(nextMaze,a.cell,a.dir,allow)===a.next);
   if(!aOK(s.p,false)||!Array.isArray(s.ghosts)||s.ghosts.length!==4||s.ghosts.some((g,i)=>g.index!==i||g.id!==GHOST_PROFILES[i].id||!['chase','frightened','return','release','pen'].includes(g.mode)||!finite(g.wait,0,2)||typeof g.recovered!=='boolean'||!aOK(g,['return','release','pen'].includes(g.mode))))return false;
   if(s.fruit!==null&&(!s.fruit||s.fruit.cell!==START||!finite(s.fruit.time,0,8)||!integer(s.fruit.value,100,1500)))return false;
   const milestones=[Math.floor(nextMaze.pelletCells.length*.32),Math.floor(nextMaze.pelletCells.length*.68)];
   if(!Array.isArray(s.fruitMilestones)||s.fruitMilestones.length>2||new Set(s.fruitMilestones).size!==s.fruitMilestones.length||s.fruitMilestones.some(n=>!milestones.includes(n)))return false;
   ({mode,level,score,lives,extraLife,p,ghosts,queued,phaseIndex,phaseClock,fright,chain,lifeTime,lifePellets,totalTime,freeze,transition,fruit,fruitMilestones}=s);maze=nextMaze;tallHedges=s.tallHedges===true;hedgeHeld=false;stepDistance=0;hauntClock=0;footprints=[];pellets=new Set(s.pellets);random=rng(s.rng);high=Math.max(high,s.high,score);popups=[];portalFx=[];footprints=[];emit(true);return true;
 }
 function dispose(){if(disposed)return false;sound('maze-stop');disposed=true;c=atlas=terrainCache=hedgeRaster=null;pellets.clear();ghosts=[];popups=[];return true;}
 resetActors();emit(true);
 return Object.freeze({getState:state,start,restart,continueRun,setPaused,update,draw,dispose,assetsReady,exportSave,importSave,inspectVisuals:()=>({footprints:footprints.map(f=>({...f})),deathAlpha:transition==='death'?clamp((freeze-.04)/.30,0,1):1,tallHedges}),inspect:()=>({state:state(),maze,p:{...p,...position(p)},ghosts:ghosts.map(g=>({...g,...position(g)})),pellets:[...pellets],queued,phaseIndex,phaseClock,lifeTime,lifePellets,totalTime,freeze,transition,fruit:fruit?{...fruit}:null,fruitMilestones:[...fruitMilestones],portalFx:portalFx.map(f=>({...f}))})});
}
