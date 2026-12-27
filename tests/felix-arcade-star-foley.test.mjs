import test from 'node:test';
import assert from 'node:assert/strict';
import {createStarRunnerGame} from '../src/felix-arcade-star-runner.mjs';
import {STAR_SOUND_IDS,bindArcadeEffectsMixer,playStarEffect,stopStarEffects,playDuelEffect} from '../src/felix-arcade-audio.mjs';
const tick=(g,n=1,input={})=>{for(let i=0;i<n;i++)g.update(1/60,input)};
function fixture(){
 const events=[],g=createStarRunnerGame({seed:86,onSound:id=>events.push(id)});g.start();
 const template=g.exportSave().enemies[0];
 const reset=({stage=1,id='moth',hp=1,phase='formation',...extra}={})=>{
  const d=g.exportSave(),e=structuredClone(template);d.stage=stage;
  Object.assign(e,{id,row:id==='crown'||id==='captor'?-1:1,col:3,phase,age:0,cast:999,x:179,y:83,hp,maxHp:hp,warning:.001,heading:0,...extra});
  d.enemies=[e];d.phase='fleet';d.p.inv=999;d.diveClock=d.shotClock=999;d.bolts=[];d.hostiles=[];
  assert(g.importSave(d));tick(g);return g.exportSave();
 };
 return {g,events,reset};
}
test('ordinary successful fire and pulse produce real simulation cues, never idle/render or blocked reload',()=>{
 const {g,events}=fixture();assert.deepEqual(events,['star-stage']);g.draw();g.draw();tick(g,30);assert.equal(events.length,1);
 tick(g,1,{fire:true,secondary:true});assert(events.includes('star-fire'));assert(events.includes('star-pulse'));
 const before=events.slice();tick(g,3,{fire:true,secondary:true});assert.deepEqual(events,before);
 tick(g,45,{fire:true});assert.equal(events.filter(id=>id==='star-fire').length,g.getState().shots);
 g.setPaused();const paused=events.slice();tick(g,60,{fire:true,secondary:true});assert.deepEqual(events,paused);
});
test('real damage, native warning, dive and enemy firing emit separate sounds and clear starts next stage',()=>{
 const {g,events,reset}=fixture();
 let d=reset({id:'crystal',hp:2});const a=d.enemies[0];
 d.bolts=[{x:a.x,y:a.y+5,vx:0,vy:-252}];assert(g.importSave(d));tick(g,2);
 assert(events.includes('star-hit'));assert.equal(g.getState().remaining,1);
 d=g.exportSave();d.bolts=[{x:a.x,y:a.y+5,vx:0,vy:-252}];assert(g.importSave(d));tick(g,2);
 assert(events.includes('star-explosion'));assert(events.includes('star-stage-clear'));
 d=g.exportSave();d.phaseTimer=.001;assert(g.importSave(d));tick(g);assert.equal(g.getState().stage,2);
 assert.equal(events.filter(i=>i==='star-stage').length,2);
 d=reset();d.diveClock=.001;d.shotClock=.001;assert(g.importSave(d));tick(g);assert(events.includes('star-warning'));
 // Formation firing is separate from the next attack; go directly via a warning state to dive.
 d=reset({phase:'warning',warning:.001});tick(g,60);assert(events.includes('star-dive'));assert(events.includes('star-enemy-fire'));
 assert(events.every(i=>STAR_SOUND_IDS.includes(i)));
});
test('ordinary respawn, boss death and bonus formation / clearance have actual cues',()=>{
 const {g,events,reset}=fixture();
 let d=reset();d.p.inv=0;d.hostiles=[{x:d.p.x,y:d.p.y-4,vx:0,vy:150,color:'#ffab8b'}];assert(g.importSave(d));tick(g,3);
 assert(events.includes('star-player-hit'));tick(g,45);assert(events.includes('star-respawn'));
 d=reset({stage:6,id:'crown'});let a=d.enemies[0];d.bolts=[{x:a.x,y:a.y+5,vx:0,vy:-252}];assert(g.importSave(d));tick(g,2);assert(events.includes('star-boss-explosion'));
 d=reset({stage:4});a=d.enemies[0];d.p.bonusGroupKills[a.row]=7;d.bolts=[{x:a.x,y:a.y+5,vx:0,vy:-252}];assert(g.importSave(d));tick(g,2);assert(events.includes('star-bonus-formation'));assert(events.includes('star-bonus-clear'));
});
test('Star mix uses existing SFX bus, respects volume/mute, voice cap and explicit stop without stopping other cabinet',()=>{
 const sources=[],gains=[],dest={};const node=()=>({connect(x){this.connected=x},disconnect(){this.connected=null}});
 const ctx={state:'running',currentTime:0,sampleRate:48000,createBuffer(c,n){let a=new Float32Array(n);return{getChannelData:()=>a}},
  createBufferSource(){const s={...node(),start(){this.started=true},stop(){this.stopped=true}};sources.push(s);return s},
  createGain(){const n={...node(),gain:{value:0}};gains.push(n);return n}};
 const audio={enabled:true,pageActive:true,settings:{master:.8,sfx:.8},buses:{sfx:dest},ctx};
 bindArcadeEffectsMixer(audio);assert(playDuelEffect('duel-punch'));assert(playStarEffect('star-fire'));assert(!playStarEffect('star-fire'));
 assert(gains.some(x=>x.gain.value>=.20&&x.connected===dest));ctx.currentTime=.2;
 for(const id of STAR_SOUND_IDS)playStarEffect(id);
 assert(sources.filter(s=>s.started&&!s.stopped).length<=8);stopStarEffects();
 assert(sources[0].started&&!sources[0].stopped);assert(sources.slice(1).every(s=>s.stopped));
 audio.settings.sfx=0;assert(!playStarEffect('star-fire'));audio.settings.sfx=.8;audio.pageActive=false;assert(!playStarEffect('star-stage'));
 audio.pageActive=true;audio.settings.master=0;assert(!playStarEffect('star-pulse'));assert(!playStarEffect('not-star'));
});
