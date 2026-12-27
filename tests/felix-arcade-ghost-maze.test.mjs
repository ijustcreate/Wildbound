import test from 'node:test';import assert from 'node:assert/strict';
import {createGhostMazeGame,GHOST_MAZES,MAZE_COLS as W,MAZE_ROWS as H,MAZE_DIRS,mazeNeighbor,mazeDirections,mazeGhostTarget,mazeRetreatTarget} from '../src/felix-arcade-ghost-maze.mjs';
const idx=(x,y)=>y*W+x,dir=d=>MAZE_DIRS[d]||{},step=(g,n=1,d=-1)=>{for(let i=0;i<n;i++)g.update(1/60,dir(d));};
const actor=(cell,dir=-1)=>({cell,dir,next:-1,progress:0,force:false});
const playing=(seed=3)=>{const g=createGhostMazeGame({seed});g.start();const s=g.exportSave();s.freeze=0;s.transition='';return {g,s};};
test('three distinct original connected loopy layouts, pen inaccessible to player and wrap tunnel reciprocal',()=>{
 assert.equal(GHOST_MAZES.length,3);assert.equal(new Set(GHOST_MAZES.map(m=>m.cells)).size,3);
 for(const m of GHOST_MAZES){const q=[idx(13,15)],seen=new Set(q);for(let i=0;i<q.length;i++)for(const d of mazeDirections(m,q[i])){const b=mazeNeighbor(m,q[i],d);assert.equal(mazeNeighbor(m,b,(d+2)%4),q[i]);if(!seen.has(b)){seen.add(b);q.push(b);}}
  assert.equal(q.length,m.pelletCells.length+1);assert(m.pelletCells.every(i=>seen.has(i)));assert(q.every(i=>mazeDirections(m,i).length>=2));assert.equal(m.powers.length,4);assert(m.powers.every(i=>m.pelletCells.includes(i)));assert.equal(mazeNeighbor(m,idx(13,7),2),-1);assert.equal(mazeNeighbor(m,idx(13,7),2,true),idx(13,8));
  assert.equal(mazeNeighbor(m,idx(0,9),1),idx(W-1,9));assert.equal(mazeNeighbor(m,idx(W-1,9),3),idx(0,9));
 }
});
test('direct, ambush, vector and retreat targets are distinct; scatter corners differ',()=>{
 const p={x:9,y:10,dir:3},red={x:4,y:7};
 assert.deepEqual(mazeGhostTarget(0,p,red),{x:9,y:10});
 assert.deepEqual(mazeGhostTarget(1,p,red),{x:13,y:10});
 assert.deepEqual(mazeGhostTarget(2,p,red),{x:18,y:13});
 assert.deepEqual(mazeRetreatTarget(p,{x:10,y:10}),{x:1,y:19});
 assert.deepEqual(mazeRetreatTarget(p,{x:0,y:0}),{x:9,y:10});
 assert.equal(new Set([0,1,2,3].map(i=>JSON.stringify(mazeGhostTarget(i,p,red,{phase:'scatter'})))).size,4);
});
test('title/start, continuous cardinal movement, buffered turn and tunnel passage; pause/resume and dispose',()=>{
 const g=createGhostMazeGame({highScore:123});assert.equal(g.getState().mode,'title');assert(g.start());const a=g.inspect();step(g,60,1);let b=g.inspect();assert(b.p.x<a.p.x);assert.equal(b.p.y,a.p.y);
 g.setPaused();const frozen=g.inspect();step(g,60,3);assert.deepEqual(g.inspect(),frozen);assert(g.setPaused(false));
 const save=g.exportSave();save.freeze=0;save.transition='';save.p=actor(idx(0,9),1);save.queued=1;assert(g.importSave(save));step(g,12,1);assert(g.inspect().p.x>24,'wrap physically crosses the opposite mouth');assert(g.getState().score>0);
 const m=g.inspect().maze,intersect=m.pelletCells.find(i=>mazeDirections(m,i).length>=3),dirs=mazeDirections(m,intersect);const d=dirs[0],turn=dirs.find(v=>v!==d&&v!==(d+2)%4);
 const next=mazeNeighbor(m,intersect,d),back=(d+2)%4,s=g.exportSave();s.p={...actor(next,back),next:intersect,progress:.85};s.queued=turn;assert(g.importSave(s));step(g,5,turn);assert.equal(g.inspect().p.dir,turn,'buffered turn happens at center, never diagonally through walls');assert(g.dispose());assert(!g.start());
});
test('enter energizer before touching ghost: frightened, score, return and recovered ghost cannot be farmed',()=>{
 const {g,s}=playing(),m=g.inspect().maze,power=m.powers[0],out=mazeDirections(m,power)[0],from=mazeNeighbor(m,power,out),d=(out+2)%4;
 s.p={...actor(from,d),next:power,progress:.49};s.queued=d;
 s.ghosts[0]={...s.ghosts[0],...actor(power,out),mode:'chase'};s.score=9950;
 assert(g.importSave(s));step(g,1,d);const a=g.inspect();assert(a.state.frightened>7);assert.equal(a.state.lives,4);assert.equal(a.state.score,10200);assert.equal(a.ghosts[0].mode,'return');assert(a.ghosts[0].recovered);assert.equal(a.state.ghostChain,1);
 const v=g.exportSave();v.p=actor(idx(1,1),0);v.queued=0;v.ghosts[0]={...v.ghosts[0],...actor(idx(13,7),2),mode:'return'};v.lifeTime=0;v.lifePellets=0;
 assert(g.importSave(v));let seen=new Set();for(let i=0;i<220;i++){step(g,1,0);seen.add(g.inspect().ghosts[0].mode);}assert(seen.has('pen')&&seen.has('release')&&seen.has('chase'));assert(g.inspect().ghosts[0].recovered);assert(g.getState().frightened>0);
});
test('timed release, chase/scatter clock pauses under ward and switches at calibrated phase',()=>{
 const {g,s}=playing();s.p=actor(idx(1,1),0);s.queued=0;s.ghosts[0]={...s.ghosts[0],...actor(idx(25,19),3)};
 s.phaseClock=6.95;assert(g.importSave(s));step(g,6,0);assert.equal(g.getState().phase,'chase');const v=g.exportSave();v.fright=1;v.phaseClock=2;
 assert(g.importSave(v));step(g,30,0);assert.equal(g.inspect().phaseClock,2);assert(g.getState().frightened<.6);
 const a=g.exportSave();a.lifeTime=4.1;a.fright=0;assert(g.importSave(a));step(g,1,0);assert.equal(g.inspect().ghosts[1].mode,'release');
});
test('collision takes life and preserves cleared dots after respawn; last life creates real terminal score',()=>{
 const {g,s}=playing(),spot=idx(1,1);s.p=actor(spot,0);s.queued=0;s.pellets=s.pellets.filter(i=>i!==spot);s.ghosts[0]={...s.ghosts[0],...actor(spot,0),mode:'chase'};
 assert(g.importSave(s));step(g,1,0);assert.equal(g.getState().lives,2);assert.equal(g.inspect().transition,'death');const count=g.getState().pelletsRemaining;step(g,60,0);assert.equal(g.getState().pelletsRemaining,count);assert.equal(g.inspect().p.cell,idx(13,15));
 const final={...s,lives:1,score:700};assert(g.importSave(final));step(g,1,0);assert.equal(g.getState().mode,'playing');assert.equal(g.inspect().transition,'death');step(g,60,0);assert.equal(g.getState().mode,'lost');assert.equal(g.getState().highScore,700);assert.equal(g.exportSave(),null);
});
test('new loot milestones, fruit score and strict checkpoint validation with deterministic continuation',()=>{
 const {g,s}=playing(),m=g.inspect().maze,n=Math.floor(m.pelletCells.length*.32),dot=m.pelletCells.find(i=>!m.powers.includes(i)&&i!==idx(13,15)),out=mazeDirections(m,dot)[0],from=mazeNeighbor(m,dot,out),d=(out+2)%4;
 s.p={...actor(from,d),next:dot,progress:.49};s.queued=d;s.pellets=m.pelletCells.filter(i=>i===dot||m.pelletCells.indexOf(i)>=n);assert(s.pellets.includes(dot));
 assert(g.importSave(s));step(g,1,d);assert(g.inspect().fruit);const saved=g.exportSave(),b=createGhostMazeGame();assert(b.importSave(saved));assert.deepEqual(b.getState(),g.getState());
 for(let i=0;i<90;i++){const input=dir(i%4);g.update(1/60,input);b.update(1/60,input);}assert.deepEqual(b.inspect(),g.inspect());
 const invalid={...saved,pellets:[-1]};const before=b.inspect();assert(!b.importSave(invalid));assert.deepEqual(b.inspect(),before);
});
/** Observation-only route pilot: danger estimates from visible ghost cells,
 * Dijkstra route over actual maze corridors, no injected pellet or damage.
 */
function pilot(s){
 const m=s.maze,p=s.p,start=p.next>=0?p.next:p.cell,valid=mazeDirections(m,start),ghosts=s.ghosts.filter(g=>g.mode==='chase');
 const maps=ghosts.map(g=>{const from=g.next>=0?g.next:g.cell,ds=new Int16Array(W*H).fill(99),q=[from];ds[from]=0;for(let j=0;j<q.length;j++)for(const d of mazeDirections(m,q[j])){const c=mazeNeighbor(m,q[j],d);if(ds[c]===99){ds[c]=ds[q[j]]+1;q.push(c)}}return ds;});
 const threat=b=>maps.length?Math.min(...maps.map(d=>d[b])):99,back=(p.dir+2)%4;
 if(p.next>=0&&threat(p.next)<2&&threat(p.cell)>threat(p.next)+.5&&p.progress<.8)return dir(back);
 const pellets=new Set(s.pellets),cost=new Float64Array(W*H).fill(Infinity),first=new Int8Array(W*H).fill(-1),open=[start];cost[start]=0;let best=null;
 while(open.length){let at=0;for(let i=1;i<open.length;i++)if(cost[open[i]]<cost[open[at]])at=i;const a=open.splice(at,1)[0];
  if(a!==start&&pellets.has(a)){const discount=m.powers.includes(a)?(threat(start)<12?.10:.45):1,value=cost[a]*discount;if(!best||value<best.value)best={value,dir:first[a]};}
  for(const d of mazeDirections(m,a)){if(a===start&&p.next>=0&&d===back&&valid.length>1)continue;const b=mazeNeighbor(m,a,d),danger=threat(b),weight=1+(danger<9?Math.pow(9-danger,2)*.65:0)+(danger<3?60:0),nc=cost[a]+weight;
    if(nc<cost[b]){cost[b]=nc;first[b]=a===start?d:first[a];if(!open.includes(b))open.push(b);}}
 }
 return dir(best?.dir??p.dir);
}
test('real direction-only observation pilot clears every dot, progresses into original second maze with all core behaviors',()=>{
 const g=createGhostMazeGame({seed:2});g.start();let input={},key='',seen=new Set(),fright=false,scat=false,chase=false,fruit=false;
 for(let i=0;i<60*250;i++){const s=g.inspect(),k=[s.p.cell,s.p.next,s.p.progress>.5,s.freeze>0].join('/');if(k!==key){key=k;input=pilot(s)}for(const ghost of s.ghosts)seen.add(ghost.mode);fright||=s.state.frightened>0;scat||=s.state.phase==='scatter';chase||=s.state.phase==='chase';fruit||=!!s.fruit;
 if(s.state.level>1||s.state.mode==='lost')break;g.update(1/60,input);}
 const end=g.getState();assert.equal(end.level,2,JSON.stringify(end));assert(end.lives>0&&end.score>=2940);assert.equal(end.layoutId,GHOST_MAZES[1].id);assert(fright&&scat&&chase&&fruit);assert(seen.has('return')&&seen.has('release'));
});
