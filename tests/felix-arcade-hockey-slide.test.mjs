import test from 'node:test';import assert from 'node:assert/strict';
import {HockeySlide,hockeySlideBuffer,hockeySlideLevel} from '../src/felix-arcade-hockey-audio.mjs';
import {createFelixAirHockeyEngine as make} from '../src/felix-arcade-air-hockey.mjs';
test('original slide is bounded, decays with speed, one SFX voice, stops on pause/mute',()=>{
 const param=()=>({value:0,setTargetAtTime(v){this.value=v}});let started=0,stopped=0;
 const node=()=>({gain:param(),frequency:param(),connect(){},disconnect(){}});
 const ctx={sampleRate:32000,state:'running',currentTime:0,createBuffer(_,n){const a=new Float32Array(n);return {getChannelData:()=>a}},createBufferSource(){return {...node(),start(){started++},stop(){stopped++}}},createBiquadFilter:node,createGain:node};
 const audio={ctx,enabled:true,settings:{master:.8,sfx:.8},buses:{sfx:node()}};
 const s={mode:'playing',serve:0,puck:{vx:500,vy:0}},a=hockeySlideBuffer(ctx).getChannelData(0);assert(a.every(x=>Number.isFinite(x)&&Math.abs(x)<1));assert.equal(Math.abs(a[0]),0);assert.equal(Math.abs(a.at(-1)),0);
 const voice=new HockeySlide(audio);voice.update(s);assert(started===1);const gain=voice.graph.gain.gain.value;assert(gain>0);s.puck.vx=100;voice.update(s);assert(started===1&&voice.graph.gain.gain.value<gain);s.serve=1;voice.update(s);assert.equal(voice.graph.gain.gain.value,0);assert.equal(hockeySlideLevel(s),0);voice.update({...s,mode:'paused'});assert(stopped===1&&!voice.graph);s.serve=0;voice.update(s);audio.settings.sfx=0;voice.update(s);assert(stopped===2);
});
test('both skaters leave curved-mark records while moving, marks capped and fade; mallets do not',()=>{
 const e=make();e.start('duo');e.setAppearance('skaters');e.setVector(0,1,0);e.setVector(1,-1,0);
 for(let i=0;i<20;i++)e.tick(1/60);const marks=e.getSkateMarks();assert(marks.some(m=>m.x<320)&&marks.some(m=>m.x>320));assert(marks.length<=128);assert(marks.every(m=>Math.abs(Math.hypot(m.nx,m.ny)-1)<.001));
 e.clearControls();for(let i=0;i<90;i++)e.tick(1/60);assert.equal(marks.length,0);
 e.setAppearance('mallets');e.setVector(0,-1,0);for(let i=0;i<20;i++)e.tick(1/60);assert.equal(marks.length,0);
});
