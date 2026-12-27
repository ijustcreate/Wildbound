import test from 'node:test';import assert from 'node:assert/strict';
import {createGhostMazeGame,MAZE_COLS as W,MAZE_DIRS,mazeDirections,mazeNeighbor} from '../src/felix-arcade-ghost-maze.mjs';
import {GHOST_SOUND_IDS,ghostSoundBuffer} from '../src/felix-arcade-ghost-audio.mjs';
import {bindArcadeEffectsMixer,createGhostEffects} from '../src/felix-arcade-audio.mjs';
const idx=(x,y)=>y*W+x,actor=(cell,dir=-1)=>({cell,dir,next:-1,progress:0,force:false});
const step=(g,n,d)=>{for(let i=0;i<n;i++)g.update(1/60,MAZE_DIRS[d]||{});};
const fixture=()=>{const sounds=[],g=createGhostMazeGame({onSound:id=>sounds.push(id)});g.start();const s=g.exportSave();s.freeze=0;s.transition='';return {sounds,g,s};};
test('paired purple portal effects on actual left/right wrap, one cue each and bounded lifetime',()=>{
 const {g,s,sounds}=fixture();
 for(const [x,d,side] of [[0,1,'left'],[W-1,3,'right']]){
  s.p=actor(idx(x,9),d);s.queued=d;assert(g.importSave(s));const n=sounds.filter(i=>i==='maze-portal').length;
  step(g,12,d);assert.equal(g.inspect().portalFx.length,1);assert.equal(g.inspect().portalFx[0].side,side);assert.equal(sounds.filter(i=>i==='maze-portal').length,n+1);
  step(g,35,d);assert.equal(g.inspect().portalFx.length,0);
 }
});
test('real ward then catch, fruit, last pellet and delayed death all emit single cue',()=>{
 const {g,s,sounds}=fixture(),m=g.inspect().maze;
 const approach=(cell)=>{const out=mazeDirections(m,cell)[0],from=mazeNeighbor(m,cell,out),d=(out+2)%4;return {out,d,p:{...actor(from,d),next:cell,progress:.49}};};
 const power=m.powers[0],a=approach(power);s.p=a.p;s.queued=a.d;s.ghosts[0]={...s.ghosts[0],...actor(power,a.out),mode:'chase'};assert(g.importSave(s));step(g,1,a.d);assert(sounds.includes('maze-ward'));assert(sounds.includes('maze-spirit'));
 const fresh=fixture().s,fruit=idx(13,15),b=approach(fruit);fresh.p=b.p;fresh.queued=b.d;fresh.fruit={cell:fruit,time:8,value:200};assert(g.importSave(fresh));step(g,1,b.d);assert(sounds.includes('maze-fruit'));
 const dot=m.pelletCells.find(i=>!m.powers.includes(i)),c=approach(dot);fresh.p=c.p;fresh.queued=c.d;fresh.pellets=[dot];fresh.fruit=null;assert(g.importSave(fresh));step(g,1,c.d);assert(sounds.includes('maze-clear'));assert(sounds.some(i=>i.startsWith('maze-dot')));
 const last=fixture().s,spot=idx(1,1);last.p=actor(spot,0);last.queued=0;last.ghosts[0]={...last.ghosts[0],...actor(spot,0),mode:'chase'};last.lives=1;
 assert(g.importSave(last));step(g,1,0);assert.equal(g.getState().mode,'playing');assert.equal(g.inspect().transition,'death');assert.equal(g.getState().lives,0);assert.equal(g.exportSave(),null);step(g,20,0);assert.equal(g.getState().mode,'playing');step(g,40,0);assert.equal(g.getState().mode,'lost');assert.equal(sounds.filter(i=>i==='maze-caught').length,1);
});
test('original buffers finite, distinct, at most .4s; per-owner pause, dedupe and mute preserve existing bus',()=>{
 let active=0;const ctx={sampleRate:8000,currentTime:0,state:'running',createBuffer(_,n){const a=new Float32Array(n);return {getChannelData:()=>a}},createBufferSource(){return {connect(){},disconnect(){},start(){active++},stop(){active--}}},createGain(){return {gain:{value:0},connect(){},disconnect(){}}}};
 const arrays=GHOST_SOUND_IDS.map(id=>ghostSoundBuffer(ctx,id).getChannelData());assert(arrays.every(a=>a.length<=3200&&a.every(Number.isFinite)&&a.some(v=>v!==0)));assert.equal(new Set(arrays.map(a=>a.slice(0,64).join())).size,GHOST_SOUND_IDS.length);
 const audio={ctx,enabled:true,pageActive:true,settings:{master:1,sfx:1},buses:{sfx:{}}};bindArcadeEffectsMixer(audio);const a=createGhostEffects(),b=createGhostEffects();assert(a('maze-dot-a'));assert(!a('maze-dot-a'));assert(b('maze-dot-a'));assert.equal(active,2);a('maze-stop');assert.equal(active,1);audio.settings.sfx=0;assert(!b('maze-ward'));b('maze-stop');assert.equal(active,0);
});

test('ghost breath responds to the nearest threat distance, not every ghost or repeated frame',()=>{
 const make=distance=>{const {g,s,sounds}=fixture();s.p=actor(idx(13,15));s.queued=-1;const m=g.inspect().maze;const target=m.pelletCells.find(cell=>distance(Math.hypot(cell%W-13,Math.floor(cell/W)-15)));assert(Number.isInteger(target));s.ghosts[0]={...s.ghosts[0],...actor(target,0),mode:'chase'};assert(g.importSave(s));return {g,sounds};};
 for(const [predicate,id] of [[d=>d===1,'maze-haunt-close'],[d=>d>=2&&d<=2.8,'maze-haunt-near'],[d=>d>=3.8&&d<=4.3,'maze-haunt-far']]){const {g,sounds}=make(predicate);step(g,1,-1);assert(sounds.includes(id));step(g,10,-1);assert.equal(sounds.filter(i=>i.startsWith('maze-haunt')).length,1);}
 const {g,sounds}=make(d=>d<.1?false:d>9);step(g,1,-1);assert(!sounds.some(i=>i.startsWith('maze-haunt')));g.setPaused();step(g,100,-1);assert(!sounds.some(i=>i.startsWith('maze-haunt')));
});
test('coin and footstep one-shots are audible but bounded; ghost proximity bands increase gain',async()=>{
 const {GHOST_CUES}=await import('../src/felix-arcade-ghost-audio.mjs');
 assert(GHOST_CUES['maze-dot-a'][4]>=.09);assert(GHOST_CUES['maze-step-a'][4]>=.06);
 assert(GHOST_CUES['maze-haunt-far'][4]<GHOST_CUES['maze-haunt-near'][4]&&GHOST_CUES['maze-haunt-near'][4]<GHOST_CUES['maze-haunt-close'][4]);
 const {g,s,sounds}=fixture();s.p=actor(idx(13,15),1);s.queued=1;assert(g.importSave(s));step(g,60,1);assert(sounds.some(id=>id.startsWith('maze-dot')));const foot=sounds.filter(id=>id.startsWith('maze-step'));assert(foot.length>=2&&foot.length<=4);
});
