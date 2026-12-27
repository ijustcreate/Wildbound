import test from 'node:test';
import assert from 'node:assert/strict';
import {ArcadeMusic,ARCADE_MUSIC_MIX,ARCADE_MUSIC_PROFILES,arcadeTrackFile,retroTransfer,MidnightSfx,midnightSoundBuffer,MIDNIGHT_SOUND_IDS} from '../src/felix-arcade-audio.mjs';
import {existsSync} from 'node:fs';
import {MUSIC_TRACKS} from '../src/music.mjs';
function fixture(){
 const param=()=>({value:0,setTargetAtTime(v){this.value=v}});
 const node=()=>({gain:param(),frequency:param(),Q:param(),connected:null,connect(n){this.connected=n},disconnect(){this.connected=null}});
 const c={state:'running',currentTime:0,sampleRate:48000,createMediaElementSource:node,createBiquadFilter:node,createWaveShaper:node,createGain:node,
 createBuffer(c,n){let v=new Float32Array(n);return {getChannelData:()=>v}},createBufferSource(){return {...node(),start(){this.started=true},stop(){this.stopped=true}}}};
 const audio={ctx:c,master:node(),buses:{sfx:node()},enabled:true,pageActive:true,settings:{master:.8,sfx:.8}};
 const media=[];const createMedia=file=>{let m={file,paused:true,play(){this.paused=false;return Promise.resolve()},pause(){this.paused=true},removeAttribute(){this.removed=true},load(){}};media.push(m);return m};
 return {audio,c,media,createMedia};
}
const settle=()=>new Promise(resolve=>queueMicrotask(resolve));
async function frames(m,opts,n=80){let result;for(let i=0;i<n;i++){result=m.update({enabled:true,volume:.5,...opts},.025);await settle()}return result;}
test('all cabinet IDs have unique profiles and only bundled tracks',()=>{
 assert.equal(Object.keys(ARCADE_MUSIC_PROFILES).length,14);
 const ids=new Set(MUSIC_TRACKS.map(t=>t.id));
 assert.equal(new Set(Object.values(ARCADE_MUSIC_PROFILES).map(p=>JSON.stringify(p))).size,14);
 for(const p of Object.values(ARCADE_MUSIC_PROFILES)){assert(ids.has(p.track)||p.track==='air-hockey-groove'||p.track==='crystal-stack-glassworks');assert(existsSync(new URL('../'+arcadeTrackFile(p),import.meta.url)));assert(p.high<p.low);const curve=retroTransfer(p);assert(curve.every(x=>Number.isFinite(x)&&Math.abs(x)<=.85));assert.equal(curve[2048],0);}
});
test('single cabinet track crossfades back to world, releases old source and respects pause and preview',async()=>{
 const f=fixture(),m=new ArcadeMusic(f);
 assert.equal(m.update({volume:.5},.1),1);
 assert.equal(await frames(m,{id:'midnight-hunt'}),0);
 assert.equal(m.inspect().voiceCount,1);assert.equal(f.media.length,1);
 const playGain=m.voice.gain.gain.value;assert.equal(ARCADE_MUSIC_MIX,.38);assert(Math.abs(playGain-.5*ARCADE_MUSIC_MIX)<.001);assert(playGain<.5*.74*.53);
 await frames(m,{id:'midnight-hunt',mode:'paused'},3);assert(m.voice.gain.gain.value<playGain*.3);
 await frames(m,{id:'midnight-hunt',preview:true},3);assert.equal(m.voice.gain.gain.value,0);
 const share=await frames(m,{id:'crystal-stack'});assert(share<.01);assert(f.media[0].paused);assert(f.media[0].removed);assert.equal(m.inspect().voiceCount,1);
 assert.equal(await frames(m,{}),1);assert.equal(m.inspect().voiceCount,0);assert(f.media.every(v=>v.paused));
});
test('mute, hidden and volume zero release existing playback',async()=>{
 const f=fixture(),m=new ArcadeMusic(f);await frames(m,{id:'air-hockey'});assert.equal(m.update({id:'air-hockey',volume:.5,active:false},.1),1);assert(m.inspect().voiceCount===0);
 await frames(m,{id:'air-hockey'});assert.equal(m.update({id:'air-hockey',volume:0},.1),1);f.audio.settings.master=0;assert.equal(m.update({id:'air-hockey',volume:.5},.1),1);assert(f.media.every(v=>v.paused));
});
test('delayed/rejected media start never steals world audio or revives closed voice',async()=>{
 const f=fixture();let resolve;const createMedia=file=>({file,paused:true,play(){this.paused=false;return new Promise(r=>resolve=r)},pause(){this.paused=true},removeAttribute(){},load(){}});const m=new ArcadeMusic({audio:f.audio,createMedia});
 assert.equal(await frames(m,{id:'air-hockey'},5),1);const v=m.voice.media;m.suspend();resolve();await settle();assert(v.paused);assert.equal(m.inspect().voiceCount,0);
});
test('all original cues bounded, finite, rate limited, priority and volume settings respected',()=>{
 const f=fixture(),s=new MidnightSfx(f.audio);
 for(const id of MIDNIGHT_SOUND_IDS){const b=midnightSoundBuffer(f.c,id).getChannelData(0);assert(b.length<=48000*.7);assert(b.every(x=>Number.isFinite(x)&&Math.abs(x)<=1));assert.equal(Math.abs(b[0]),0);}
 assert(s.play('enemy-hit'));assert(!s.play('enemy-hit'));f.c.currentTime=.15;assert(s.play('enemy-hit'));
 for(const id of ['wand','sword','magic','pickup','enemy-shot','enemy-death','boss-arrive','hurt'])s.play(id);
 assert(s.voices.size<=7);s.stop();assert.equal(s.voices.size,0);
 f.audio.settings.sfx=0;assert(!s.play('boss-hit'));f.audio.settings.sfx=.8;f.audio.pageActive=false;assert(!s.play('boss-hit'));
 assert(!s.play('invalid'));
});
test('unsupported media graph fails once until explicit retry, preserves world music',async()=>{
 const f=fixture();let attempts=0;f.c.createMediaElementSource=()=>{attempts++;throw Error('unsupported')};const m=new ArcadeMusic(f);
 assert.equal(await frames(m,{id:'midnight-hunt'},20),1);assert.equal(attempts,1);assert(f.media[0].paused&&f.media[0].removed);
 m.retry();assert.equal(await frames(m,{id:'midnight-hunt'},20),1);assert.equal(attempts,2);
});
