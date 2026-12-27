import test from 'node:test';
import assert from 'node:assert/strict';
import {FrogAmbience,FROG_SOUND_IDS,midnightSoundBuffer,frogSplashBuffer,frogRiverBuffer,MidnightSfx} from '../src/felix-arcade-audio.mjs';
const param=()=>({value:0,setTargetAtTime(v){this.value=v}});
const node=()=>({gain:param(),frequency:param(),Q:param(),connect(n){this.output=n},disconnect(){this.output=null}});
function fixture(){
 const c={state:'running',currentTime:0,sampleRate:48000,createGain:node,createBiquadFilter:node,createBuffer(ch,n){const data=new Float32Array(n);return {getChannelData:()=>data}},createBufferSource(){return {...node(),start(){this.started=true},stop(t){this.stopped=t??true}}}};
 return {ctx:c,enabled:true,pageActive:true,settings:{master:.8,ambience:.5,sfx:.8},buses:{sfx:node(),ambience:node()}};
}
test('Frog car, splash, arrival, victory and loss are short deterministic original effect buffers',()=>{
 const a=fixture();
 for(const id of FROG_SOUND_IDS){const b=midnightSoundBuffer(a.ctx,id).getChannelData(0);assert(b.length<=48000*.55&&b.length>4800);assert(b.every(v=>Number.isFinite(v)&&Math.abs(v)<=1));assert.deepEqual(b,midnightSoundBuffer(a.ctx,id).getChannelData(0));}
 const b=frogRiverBuffer(a.ctx).getChannelData(0);assert.equal(b.length,Math.round(2.8*a.ctx.sampleRate));assert(b.every(v=>Number.isFinite(v)&&Math.abs(v)<1));assert(Math.abs(b.at(-1)-b[Math.round(.14*a.ctx.sampleRate)])<.2);
});
test('one river loop follows level, fades to zero and releases independently on end',()=>{
 const a=fixture(),river=new FrogAmbience(a);river.update(0);assert.equal(river.inspect().voiceCount,0);river.update(.17);const graph=river.graph;assert(graph.source.loop&&graph.source.started);assert(Math.abs(graph.gain.gain.value-.17*.18)<1e-8);
 river.update(.9);assert.equal(river.graph,graph);assert(graph.gain.gain.value>.15);river.update(0);assert.equal(graph.gain.gain.value,0);assert.equal(graph.source.stopped,.42);
 graph.source.onended();assert.equal(river.inspect().voiceCount,0);
 river.update(.5);const again=river.graph;river.update(0);river.update(.6);assert.notEqual(river.graph,again);assert.equal(river.inspect().voiceCount,1);a.settings.ambience=0;river.update(.7);assert.equal(river.inspect().voiceCount,0);
});
test('Frog event cooldown limits car while critical victory cue remains available',()=>{
 const a=fixture(),s=new MidnightSfx(a);assert(s.play('car-near'));a.ctx.currentTime=.3;assert(!s.play('car-near'));a.ctx.currentTime=.65;assert(s.play('car-near'));assert(s.play('splash'));assert(s.play('home-arrive'));assert(s.play('frog-win'));s.stop();assert.equal(s.voices.size,0);a.enabled=false;assert(!s.play('frog-win'));
});
test('stationary river proximity refreshes callback for unmute; leaving shore emits exact zero',async()=>{
 const {createFrogCrossingGame}=await import('../src/felix-arcade-frog-crossing.mjs');
 const levels=[],g=createFrogCrossingGame({onAmbience:x=>levels.push(x)});g.start();
 const save=g.exportSave();save.row=save.fromRow=5;save.x=save.fromX=169;assert(g.importSave(save));
 for(let i=0;i<150;i++)g.update(1/60,{});const before=levels.length;for(let i=0;i<36;i++)g.update(1/60,{});
 assert(levels.length>before+1);assert(levels.at(-1)>.55);
 g.setPaused(true);assert.equal(levels.at(-1),0);g.dispose();
});


test('watery splash has broadband non-tonal impact, staggered droplet tail, stable peak and no click',()=>{
 for(const rate of [44100,48000]){const a=fixture();a.ctx.sampleRate=rate;const data=frogSplashBuffer(a.ctx).getChannelData(0),old=midnightSoundBuffer(a.ctx,'splash').getChannelData(0);assert.deepEqual(data,old);assert.equal(data.length,Math.ceil(.34*rate));assert.equal(data[0],0);assert(Math.abs(data.at(-1))<.002);let peak=0,energy=0,tail=0,low=0,lp=0;const k=1-Math.exp(-2*Math.PI*240/rate);for(let i=0;i<data.length;i++){const v=data[i];lp+=k*(v-lp);low+=lp*lp;peak=Math.max(peak,Math.abs(v));energy+=v*v;if(i>rate*.16)tail+=v*v;}assert(peak>.63&&peak<.65);assert(tail/energy>.045);assert(low/energy<.12);assert(Math.sqrt(energy/data.length)>.055);}
});
