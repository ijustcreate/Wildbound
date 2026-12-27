import test from 'node:test';import assert from 'node:assert/strict';
import {createGhostMazeGame,GHOST_MAZES,LEGACY_GHOST_OPENING,GHOST_PROFILES,CINDER_PALETTE,cinderPigment,mazeDirections,mazeNeighbor,MAZE_COLS as W,MAZE_ROWS as H} from '../src/felix-arcade-ghost-maze.mjs';
import {drawGhostGardenTerrain} from '../src/felix-arcade-ghost-garden-art.mjs';
const idx=(x,y)=>y*W+x;
test('original symmetric garden opening has meaningful loops, all 293 dots accessible, actual pen and reciprocal warp',()=>{
 const m=GHOST_MAZES[0];assert.notEqual(m.id,LEGACY_GHOST_OPENING.id);assert.equal(m.cells.length,W*H);assert.equal(m.pelletCells.length,293);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++)assert.equal(m.cells[idx(x,y)],m.cells[idx(W-1-x,y)]);
 const walk=[idx(13,15)],seen=new Set(walk);let edges=0;for(let i=0;i<walk.length;i++){const a=walk[i],dirs=mazeDirections(m,a);assert(dirs.length>=2);edges+=dirs.length;for(const d of dirs){const n=mazeNeighbor(m,a,d);if(!seen.has(n)){seen.add(n);walk.push(n);}}}
 assert.equal(walk.length,294);assert(m.pelletCells.every(i=>seen.has(i)));assert(edges/2-walk.length+1>25);assert(m.powers.every(i=>seen.has(i)));
 assert.equal(mazeNeighbor(m,idx(13,7),2),-1);assert.equal(mazeNeighbor(m,idx(13,7),2,true),idx(13,8));assert.equal(mazeNeighbor(m,idx(0,9),1),idx(26,9));
 for(const profile of GHOST_PROFILES){let q=[profile.home],visited=new Set(q);for(let j=0;j<q.length;j++)for(const d of mazeDirections(m,q[j],true)){const n=mazeNeighbor(m,q[j],d,true);if(!visited.has(n)){visited.add(n);q.push(n);}}assert(visited.has(idx(13,7)));}
});
test('legacy untagged run retains exact old corridor layout, remaining dots and actor position; next level uses modern stage order',()=>{
 const g=createGhostMazeGame({seed:17});g.start();const s=g.exportSave();assert.equal(s.layoutId,GHOST_MAZES[0].id);s.pellets=LEGACY_GHOST_OPENING.pelletCells.slice(1);s.score=10;delete s.layoutId;
 assert(g.importSave(s));assert.equal(g.getState().layoutId,LEGACY_GHOST_OPENING.id);assert.equal(g.getState().pelletsRemaining,s.pellets.length);assert.equal(g.inspect().p.cell,s.p.cell);
 const h=createGhostMazeGame();assert(h.importSave(g.exportSave()));assert.deepEqual(h.inspect(),g.inspect());const next=g.exportSave();next.pellets=[];next.freeze=.01;next.transition='clear';assert(g.importSave(next));g.update(.04,{});assert.equal(g.getState().level,2);assert.equal(g.getState().layoutId,GHOST_MAZES[1].id);
 const before=g.inspect(),bad={...g.exportSave(),layoutId:99};assert(!g.importSave(bad));assert.deepEqual(g.inspect(),before);
});
test('garden terrain native drawing bounded, only cached static geometry; original role IDs and clear educational colors',()=>{
 const calls=[],c={fillRect(...a){calls.push([this.fillStyle,...a])}};const m=GHOST_MAZES[0],before=m.cells;
 drawGhostGardenTerrain(c,m,{W,H,T:10,OX:57,OY:3,tunnelY:9});
 assert(calls.length<5000&&calls.length>500);assert(calls.every(a=>a.slice(1).every(Number.isInteger)&&a[3]>0&&a[4]>0));assert.equal(m.cells,before);assert(calls.some(a=>a[0]==='#426f46')&&calls.some(a=>a[0]==='#574e40'));
 const roles=GHOST_PROFILES.map(g=>g.role);assert.deepEqual(roles,['DIRECT','AMBUSH','VECTOR','RETREAT']);assert.equal(GHOST_PROFILES[2].label,'INTERCEPT');assert(GHOST_PROFILES[2].description.includes('opposite side of Cinder'));
 assert.deepEqual(GHOST_PROFILES.map(g=>g.color),['#e34651','#f0a4ca','#75dce6','#efad67']);
});

test('Cinder native mint atlas tones map to four distinct deep-red/crimson pigments, not yellow',()=>{
 const native=[[52,42,61],[116,156,134],[186,217,185],[237,255,229]];assert.deepEqual(native.map(rgb=>cinderPigment(...rgb)),CINDER_PALETTE);
 for(const [r,g,b] of CINDER_PALETTE){assert(r>g*1.7&&r>b*1.7);assert(Math.abs(g-b)<20);}
});
