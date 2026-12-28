import test from 'node:test';
import assert from 'node:assert/strict';
import {SKY_SKIN_CUES,skySkinCue,skySkinSoundBuffer} from '../src/felix-arcade-sky-audio.mjs';
import {createSkySquadronGame} from '../src/felix-arcade-sky-squadron.mjs';
import {createSkyEffects,bindArcadeEffectsMixer} from '../src/felix-arcade-audio.mjs';
const fakeBuffer=(channels,n)=>{const a=new Float32Array(n);return {getChannelData:()=>a}};
test('each paired original sky cue has a distinct bounded texture and exact semantic mapping',()=>{
 const ctx={sampleRate:24000,createBuffer:fakeBuffer};
 for(const id of Object.keys(SKY_SKIN_CUES).filter(k=>k.startsWith('sky-plane-'))){
  const event='sky-'+id.slice('sky-plane-'.length),other=skySkinCue(event,'dragons');
  assert.equal(skySkinCue(event,'planes'),id);assert.ok(other);
  const a=skySkinSoundBuffer(ctx,id).getChannelData(0),b=skySkinSoundBuffer(ctx,other).getChannelData(0);
  assert.ok(a.length<=24000*.7&&b.length<=24000*.7);assert.ok(a.every(v=>Number.isFinite(v)&&Math.abs(v)<=.70));assert.ok(b.every(v=>Number.isFinite(v)&&Math.abs(v)<=.70));
  assert.equal(Math.abs(a[0]),0);assert.equal(Math.abs(b[0]),0);assert.notDeepEqual(a,b);
 }
 assert.equal(skySkinCue('unknown','planes'),null);
});
test('actual game events carry selected theme through launch, fire, flight, pause and dispose',()=>{
 for(const theme of ['planes','dragons']){
  const calls=[],g=createSkySquadronGame({visualTheme:theme,onSound:(...a)=>calls.push(a)});
  g.start();for(let i=0;i<125;i++)g.update(1/60,{fire:true});g.setPaused(true);g.dispose();
  for(const id of ['sky-launch','sky-fire','sky-flight','sky-stop'])assert.ok(calls.some(c=>c[0]===id&&c[1]===theme),theme+' '+id);
  assert.ok(calls.every(c=>c[1]===theme));
 }
});
test('actual mixer dispatch preserves rate limits, stop, mute, and switches textures',()=>{
 const sources=[],node=()=>({connect(){},disconnect(){},gain:{value:0}});
 const ctx={currentTime:0,state:'running',sampleRate:24000,createBuffer:fakeBuffer,createGain:node,createBufferSource(){const n={...node(),start(){sources.push(this)},stop(){this.stopped=true}};return n}};
 const audio={ctx,enabled:true,pageActive:true,settings:{master:1,sfx:1},buses:{sfx:node()}};bindArcadeEffectsMixer(audio);
 const play=createSkyEffects();assert.ok(play('sky-fire','planes'));assert.equal(play('sky-fire','planes'),false);ctx.currentTime=.2;assert.ok(play('sky-fire','dragons'));assert.ok(sources[0].stopped);assert.notDeepEqual(sources[0].buffer.getChannelData(0),sources[1].buffer.getChannelData(0));
 audio.settings.sfx=0;ctx.currentTime=.4;assert.equal(play('sky-fire','dragons'),false);assert.ok(play('sky-stop','dragons'));assert.ok(sources[1].stopped);
});
