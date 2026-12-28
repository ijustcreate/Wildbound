import test from 'node:test';
import assert from 'node:assert/strict';
import {createStarRunnerGame, STAR_RUNNER_STAGES} from '../src/felix-arcade-star-runner.mjs';
import {starSoundBuffer, STAR_SOUND_IDS, MIDNIGHT_SOUND_IDS} from '../src/felix-arcade-audio.mjs';
const tick=(g,n=1,input={})=>{for(let i=0;i<n;i++)g.update(1/60,input)};
const frozen=(a,b,captor=null)=>{
 for(const k of ['stage','stageAge','phase','phaseTimer','time','diveClock','shotClock','chainTimer','chain','score','kills','stageKills','stageHits','stageShots','prng'])assert.deepEqual(a[k],b[k],k);
 for(const k of ['bolts','hostiles'])assert.deepEqual(a[k],b[k],k);
 assert.deepEqual(a.enemies.filter(e=>e.uid!==captor),b.enemies.filter(e=>e.uid!==captor));
 for(const k of ['pulseCd','lastAction'])if(k==='pulseCd')assert.equal(a.p[k],b.p[k],k);
};
function beamFixture(lives=3,opts={}){
 const g=createStarRunnerGame(opts);g.start();const d=g.exportSave(),c=d.enemies.find(e=>e.id==='captor'),e=d.enemies.find(e=>!['captor','crown'].includes(e.id));
 Object.assign(c,{phase:'beam',age:.55,x:192,y:97,beamDwell:.267,cast:0});
 Object.assign(e,{phase:'dive',age:.25,sx:80,sy:66,aim:92,side:1,dur:2,fired:true,x:91,y:78});
 d.enemies=[c,e];d.lives=lives;d.p.inv=999;d.p.pulseCd=4;d.phase='fleet';d.shotClock=.9;d.diveClock=1.2;d.bolts=[{x:30,y:130,vx:0,vy:-252}];d.hostiles=[{x:270,y:166,vx:0,vy:80,color:'#f39b88'}];
 assert(g.importSave(d));tick(g);assert(g.inspect().player.capture);
 return {g,c,e};
}
test('capture holds all other entities, bolts, projectiles and clocks through lift, return and reserve launch; one life spent once',()=>{
 const sounds=[],{g,c}=beamFixture(3,{onSound:id=>sounds.push(id)});const before=g.exportSave();assert.equal(g.getState().sequence,'capture-lift');tick(g,40,{x:1,fire:true,secondary:true});
 frozen(before,g.exportSave(),c.uid);assert.equal(g.getState().lives,3);
 const lift=g.exportSave();const resumed=createStarRunnerGame({onSound:id=>sounds.push(id)});assert(resumed.importSave(lift));
 while(resumed.getState().sequence==='capture-lift')tick(resumed);
 const committed=resumed.exportSave();assert.equal(committed.lives,2);assert(committed.p.capture.spent);assert(committed.enemies.find(e=>e.uid===c.uid).captured);frozen(before,committed,c.uid);
 const savedAgain=createStarRunnerGame({onSound:id=>sounds.push(id)});assert(savedAgain.importSave(committed));
 const invalid=structuredClone(committed);invalid.p.capture.spent=false;assert.equal(savedAgain.importSave(invalid),false);
 let seen=new Set();for(let i=0;i<180&&savedAgain.getState().sequence;i++){seen.add(savedAgain.getState().sequence);tick(savedAgain,1,{x:-1,fire:true,secondary:true});}
 assert(seen.has('capture-return')&&seen.has('reserve-ready'));assert.equal(savedAgain.getState().sequence,null);const after=savedAgain.exportSave();frozen(before,after,c.uid);
 assert.equal(after.lives,2);assert.equal(after.p.x,192);assert.equal(after.p.respawn,0);assert.equal(after.enemies.find(e=>e.uid===c.uid).phase,'formation');
 assert.deepEqual(sounds,['star-stage','star-capture','star-capture-lock','star-reserve']);
 tick(savedAgain,1,{x:1});assert(savedAgain.getState().time>after.time&&savedAgain.inspect().player.x>192);
});
test('capture on the last reserve finishes once, no new ship or extra life',()=>{
 const {g}=beamFixture(1);for(let i=0;i<160&&g.getState().mode==='playing';i++)tick(g);
 assert.equal(g.getState().mode,'lost');assert.equal(g.getState().lives,0);assert.equal(g.inspect().player.capture,null);assert.equal(g.exportSave(),null);
});
test('legacy mid-lift checkpoint migrates and spends exactly one reserve',()=>{
 const {g}=beamFixture();const d=g.exportSave();d.p.capture.age=.8;delete d.p.capture.spent;delete d.p.capture.originX;delete d.p.capture.originY;
 const restored=createStarRunnerGame();assert(restored.importSave(d));for(let i=0;i<180&&restored.getState().sequence;i++)tick(restored);
 assert.equal(restored.getState().sequence,null);assert.equal(restored.getState().lives,2);
});
test('rescue centers player, pauses exact wave, links preserved paired fighter with no extra reserve and safe checkpoint',()=>{
 const cues=[],{g,c}=beamFixture();while(g.getState().sequence)tick(g);
 const d=g.exportSave(),captor=d.enemies.find(e=>e.uid===c.uid);
 Object.assign(captor,{phase:'dive',age:0,sx:192,sy:80,x:192,y:80,aim:192,side:1,dur:100,fired:true,hp:2,captured:true});d.p.x=74;d.p.inv=999;d.bolts=[{x:192,y:89,vx:0,vy:-252},{x:192,y:89,vx:0,vy:-252},{x:34,y:110,vx:0,vy:-252}];d.hostiles=[{x:270,y:174,vx:0,vy:85,color:'#f39b88'}];
 const b=createStarRunnerGame({onSound:id=>cues.push(id)});assert(b.importSave(d));tick(b);assert.equal(b.getState().sequence,'rescue-link');const initial=b.exportSave();assert.equal(initial.lives,d.lives);assert(initial.score>d.score);
 tick(b,24,{x:-1});const halfway=b.exportSave();frozen(initial,halfway);assert(halfway.p.x>initial.p.x&&halfway.p.x<=192);
 const restore=createStarRunnerGame({onSound:id=>cues.push(id)});assert(restore.importSave(halfway));while(restore.getState().sequence)tick(restore,1,{x:-1,fire:true});
 const after=restore.exportSave();frozen(initial,after);assert.equal(after.p.x,192);assert.equal(after.p.dual,true);assert.equal(after.lives,initial.lives);assert.deepEqual(cues,['star-hit','star-explosion','star-rescue','star-link']);assert(!after.fx.some(f=>f.sequence),'rescue explosion completes during presentation');
});
test('all nonbonus stages schedule distinct staggered cohorts, commander first, alternating approach edges, bonus formations unchanged',()=>{
 let maxEnd=0;const g=createStarRunnerGame();g.start();
 for(let stage=1;stage<=STAR_RUNNER_STAGES;stage++){
  if(stage>1){const d=g.exportSave();d.stage=stage-1;d.phase='clear';d.phaseTimer=.001;d.enemies=[];d.p.inv=999;assert(g.importSave(d));tick(g);}
  const d=g.exportSave();assert.equal(d.stage,stage);if(g.getState().bonus){assert.equal(d.enemies.length,40);for(let i=0;i<5;i++)assert.equal(d.enemies.filter(e=>e.row===i).length,8);continue;}
  const groups=new Map();for(const e of d.enemies){assert.equal(e.entryV,4);assert(Number.isInteger(e.entryGroup));const a=groups.get(e.entryGroup)||[];a.push(e);groups.set(e.entryGroup,a);}
  const ordered=[...groups.entries()].sort((a,b)=>a[0]-b[0]).map(([,a])=>a.sort((x,y)=>x.delay-y.delay));assert(ordered.length>1);assert(ordered[0].every(e=>e.id==='captor'||e.id==='crown'));
  let overlaps=0,previousSide=0;
  for(const [i,a] of ordered.entries()){
   assert(a.length<=8);assert(a.every(e=>[-1,1].includes(e.entrySide)&&e.entryPattern>=0&&e.entryPattern<=2));
   for(let j=1;j<a.length;j++)assert(a[j].delay-a[j-1].delay>=.159);
   if(i){assert(a.every(e=>e.entrySide===a[0].entrySide));if(previousSide===a[0].entrySide)assert(ordered.slice(i+1).every(q=>q[0].entrySide===previousSide),'alternation stops only once the opposite side is fully dispatched');previousSide=a[0].entrySide;
    const prior=ordered[i-1];assert(a[0].delay>=prior.at(-1).delay+.23);if(a[0].delay<Math.max(...prior.map(e=>e.delay+e.entryTime)))overlaps++;}
  }
  assert(overlaps>0);maxEnd=Math.max(maxEnd,...d.enemies.map(e=>e.delay+e.entryTime));
 }
 assert(maxEnd<12.5,'largest convoy remains compact '+maxEnd);
});
test('all original sci-fi foley buffers are bounded, distinct, non-silent and respect event isolation',()=>{
 const hashes=new Set();for(const rate of [44100,48000])for(const id of STAR_SOUND_IDS){
  const ctx={sampleRate:rate,createBuffer:(c,n)=>{const a=new Float32Array(n);return{getChannelData:()=>a}}};const a=starSoundBuffer(ctx,id).getChannelData();let peak=0,energy=0;for(const x of a){assert(Number.isFinite(x));peak=Math.max(peak,Math.abs(x));energy+=x*x;}
  assert(peak>.65&&peak<.70&&energy>0);assert.equal(Math.abs(a[0]),0);assert(Math.abs(a.at(-1))<.001);assert(!MIDNIGHT_SOUND_IDS.includes(id));hashes.add(Array.from(a.slice(0,64)).join(','));
 }assert.equal(hashes.size,STAR_SOUND_IDS.length*2);
});
