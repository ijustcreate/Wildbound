import test from 'node:test';
import assert from 'node:assert/strict';
import {createEmberVanguardGame} from '../src/felix-arcade-ember-vanguard.mjs';
import {EMBER_FOLEY,emberFoleyBuffer,createEmberEffects} from '../src/felix-arcade-ember-audio.mjs';
const tick=(g,n,v={})=>{while(n--)g.update(1/60,v)};
test('all five actual weapon releases and real jump/land produce distinct foley, without altering deterministic simulation',()=>{
 for(const w of ['pulse','rapid','scatter','flare','beam']){
  const cues=[],a=createEmberVanguardGame({onSound:id=>cues.push(id)}),b=createEmberVanguardGame({onSound:()=>{throw Error('audio unavailable')}});
  a.start();b.start();const s=a.exportSave();s.player.weapon=w;s.enemies=[];s.pods=[];a.importSave(s);b.importSave(s);a.setPaused(false);b.setPaused(false);
  for(const [n,v] of [[18,{fire:true}],[1,{secondary:true}],[70,{}]]){tick(a,n,v);tick(b,n,v);}
  assert.ok(cues.includes('fire'+w[0].toUpperCase()+w.slice(1)));assert.ok(cues.includes('jump')&&cues.includes('land'));assert.deepEqual(a.inspect(),b.inspect());a.setPaused(true);assert.equal(cues.at(-1),'stop');a.dispose();
 }
});
test('original bounded foley buffers are distinct and mixer respects mute, throttle, voice cap and stop',()=>{
 let sources=[],destination={},ctx={currentTime:1,sampleRate:16000,state:'running',createBuffer:(channels,n)=>{const a=new Float32Array(n);return {getChannelData:()=>a}},createBufferSource:()=>{const s={connect(){},disconnect(){},start(){sources.push(s)},stop(){this.stopped=true}};return s},createGain:()=>({gain:{},connect(){},disconnect(){}})};
 const a={ctx,enabled:true,pageActive:true,settings:{master:1,sfx:1},buses:{sfx:destination}},play=createEmberEffects(()=>a);
 const signatures=new Set();for(const id of Object.keys(EMBER_FOLEY)){const data=emberFoleyBuffer(ctx,id).getChannelData(0);assert.ok(data.every(v=>Number.isFinite(v)&&Math.abs(v)<=1));assert.ok(data.some(v=>Math.abs(v)>.02));if(id.startsWith('fire')&&id!=='fire')signatures.add(JSON.stringify([...data.slice(13,70)]));}assert.equal(signatures.size,5);
 assert.ok(play('firePulse'));assert.equal(play('firePulse'),false);for(const id of ['hit','fireRapid','fireFlare','jump','land','ward'])assert.ok(play(id));assert.equal(play('enemy'),false);assert.ok(play('hurt'));assert.equal(sources.filter(s=>!s.stopped).length,7);
 assert.equal(play('unknown'),false);assert.ok(play('stop'));assert.equal(sources.filter(s=>!s.stopped).length,0);a.settings.sfx=0;assert.equal(play('fireBeam'),false);
});
