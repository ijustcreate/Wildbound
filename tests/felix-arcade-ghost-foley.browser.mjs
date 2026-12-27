// Real arcade host, isolated profile and actual AudioBufferSourceNode starts.
export async function checkGhostFoleyNative(qa){
 const {createGhostMazeGame,MAZE_COLS:W}=await import('../src/felix-arcade-ghost-maze.mjs');
 const {GameAudio}=await import('../src/audio.mjs');
 const {bindArcadeEffectsMixer,createGhostEffects}=await import('../src/felix-arcade-audio.mjs');
 const {GHOST_SOUND_IDS,ghostSoundBuffer}=await import('../src/felix-arcade-ghost-audio.mjs');
 const checks=[],ok=(name,value,detail)=>{checks.push({name,ok:!!value,detail});if(!value)throw Error(name+': '+JSON.stringify(detail));};
 const a=new GameAudio();a.enabled=true;a.unlock();await a.ctx.resume();bindArcadeEffectsMixer(a);
 const c=a.ctx,frames=new Map(GHOST_SOUND_IDS.map(id=>[ghostSoundBuffer(c,id).length,id])),events=[];
 const original=c.createBufferSource.bind(c);c.createBufferSource=()=>{const n=original(),start=n.start.bind(n);n.start=(...args)=>{const id=frames.get(n.buffer.length);if(id)events.push(id);return start(...args)};return n;};
 const g=createGhostMazeGame();g.start();const base=g.exportSave();const actor=(cell,dir=-1)=>({cell,dir,next:-1,progress:0,force:false}),idx=(x,y)=>y*W+x;
 const save=(d)=>{if(qa.isOpen())qa.close();ok('write isolated saved fixture',qa.write('ghost-maze',qa.hero,d,'AAA'));ok('actual Ghost Maze cabinet opens',qa.open('ghost-maze'));qa.dialog().querySelectorAll('.cab-front-choice')[1].click();qa.dialog().querySelector('.cab-profile-use').click();ok('native Continue restores AAA',qa.mode()==='playing');};
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 try{
  ok('all ghost buffer lengths uniquely identified',frames.size===GHOST_SOUND_IDS.length&&c.state==='running');
  const d=structuredClone(base);d.freeze=0;d.transition='';d.p=actor(idx(13,15),1);d.queued=1;
  save(d);qa.advance(60);await wait(140);ok('real coin pickup and footsteps play WebAudio',['maze-dot','maze-step'].every(prefix=>events.some(id=>id.startsWith(prefix))),events);
  const near=structuredClone(base);near.freeze=0;near.transition='';near.fright=0;near.p=actor(idx(13,15));near.queued=-1;const m=g.inspect().maze;
  const close=m.pelletCells.find(cell=>Math.hypot(cell%W-13,Math.floor(cell/W)-15)===1);
  ok('valid neighboring corridor',Number.isInteger(close));near.ghosts[0]={...near.ghosts[0],...actor(close,0),mode:'chase'};
  save(near);qa.advance(1);ok('real nearby ghost breath plays actual WebAudio',events.includes('maze-haunt-close'),events);
  const count=events.filter(id=>id.startsWith('maze-haunt')).length;qa.advance(10);ok('proximity cue is rate limited',events.filter(id=>id.startsWith('maze-haunt')).length===count);
  a.settings.sfx=0;const mutedCount=events.length;ok('global SFX mute blocks new sounds',!createGhostEffects()('maze-haunt-near')&&events.length===mutedCount);
  return {checks,events};
 }finally{qa.close();await c.close();}
}
