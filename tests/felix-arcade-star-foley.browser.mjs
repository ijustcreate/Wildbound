// Actual cabinet host and real WebAudio graph, isolated fixture only.
export async function checkStarFoleyNative(qa,{capture=async()=>{},checks=[]}={}){
 const {createStarRunnerGame}=await import('../src/felix-arcade-star-runner.mjs');
 const {GameAudio}=await import('../src/audio.mjs');
 const {bindArcadeEffectsMixer,STAR_SOUND_IDS,starSoundBuffer,playStarEffect}=await import('../src/felix-arcade-audio.mjs');
 const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 const ok=(name,value,detail=null)=>{checks.push({name,ok:!!value,detail});if(!value)throw Error(name+': '+JSON.stringify(detail));};
 const a=new GameAudio();a.enabled=true;a.unlock();await a.ctx.resume();bindArcadeEffectsMixer(a);
 const c=a.ctx,frames=new Map(STAR_SOUND_IDS.map(id=>[starSoundBuffer(c,id).length,id])),events=[];
 const original=c.createBufferSource.bind(c);
 c.createBufferSource=()=>{const n=original(),start=n.start.bind(n);n.start=(...args)=>{const id=frames.get(n.buffer.length);if(id)events.push(id);return start(...args)};return n;};
 const g=createStarRunnerGame();g.start();const base=g.exportSave();
 const write=d=>{if(qa.isOpen())qa.close();ok('write isolated checkpoint',qa.write('star-runner',qa.hero,d,'AAA'));
  ok('native cabinet opens',qa.open('star-runner'));qa.dialog().querySelectorAll('.cab-front-choice')[1].click();qa.dialog().querySelector('.cab-profile-use').click();ok('native Continue restores AAA',qa.mode()==='playing');};
 const input=(code,type)=>qa.dialog().dispatchEvent(new KeyboardEvent(type,{code,key:code.slice(3),bubbles:true,cancelable:true}));
 try{
  ok('all buffers uniquely identified in actual running context',frames.size===STAR_SOUND_IDS.length&&c.state==='running');
  ok('native cabinet opens',qa.open('star-runner'));qa.click('.cab-start');ok('actual New Game starts',qa.mode()==='playing');
  input('KeyZ','keydown');qa.advance(10);input('KeyZ','keyup');await pause(140);input('KeyX','keydown');qa.advance(2);input('KeyX','keyup');
  ok('real player start, fire and pulse start audio buffers',['star-stage','star-fire','star-pulse'].every(id=>events.includes(id)),events);
  const d=structuredClone(base);d.stage=6;d.phase='fleet';d.diveClock=d.shotClock=999;d.p.inv=999;d.enemies=[];
  for(const [i,id] of ['moth','hornet','crystal','sentinel','captor','crown'].entries()){
   const e=structuredClone(base.enemies[2]),cmd=i>=4;Object.assign(e,{id,uid:i+1,phase:'formation',row:cmd?-1:2,col:cmd?(i===4?1:4):i+1,x:cmd?(i===4?148:192):127+i*26,y:cmd?42:100,age:0,cast:999,heading:0,hp:1,maxHp:1});d.enemies.push(e);
  }
  write(d);qa.advance(1);
  const nativeFrames=[];for(let i=0;i<20;i++){qa.advance(6);const canvas=qa.dialog().querySelector('canvas');nativeFrames.push(canvas.toDataURL());if([0,4,9,14,19].includes(i))await capture('formation-'+i);}
  ok('actual native canvas animates while retaining six settled ships',new Set(nativeFrames).size>5);
  qa.close();const saved=qa.save('star-runner',qa.hero,'AAA');
  ok('all settled slots remain fixed',saved.enemies.every(e=>e.phase==='formation'&&e.heading===0)&&saved.enemies.length===6);
  const h=structuredClone(base),e=h.enemies.find(x=>x.id==='moth');
  Object.assign(e,{id:'crystal',row:1,col:3,phase:'formation',age:0,cast:999,heading:0,x:179,y:83,hp:2,maxHp:2});
  h.enemies=[e];h.phase='fleet';h.diveClock=h.shotClock=999;h.p.inv=999;h.bolts=[{x:179,y:88,vx:0,vy:-252}];write(h);qa.advance(3);await capture('armor-hit');await pause(120);
  qa.close();const damaged=qa.save('star-runner',qa.hero,'AAA'),target=damaged.enemies[0];
  damaged.bolts=[{x:target.x,y:target.y+5,vx:0,vy:-252}];write(damaged);qa.advance(3);await capture('destroy-clear');
  ok('actual bolt hit, explosion and stage clear start real audio buffers',['star-hit','star-explosion','star-stage-clear'].every(id=>events.includes(id)),events);
  a.settings.sfx=0;const prior=events.length;ok('global SFX mute prevents a new buffer',!playStarEffect('star-fire')&&events.length===prior);
  return {checks,events};
 }finally{qa.close();await c.close();}
}
