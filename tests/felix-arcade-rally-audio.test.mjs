// Pure fake audio graph: no real AudioContext or audio output is created.
import test from 'node:test';import assert from 'node:assert/strict';
import {createRallyAudio,rallyAudioPreferences,rallyEngineTuning,RALLY_CUE_IDS,rallyCueBuffer} from '../src/felix-arcade-rally-audio.mjs';
class Param{constructor(){this.value=0;this.targets=[]}setTargetAtTime(value,t,rate){this.value=value;this.targets.push({value,t,rate})}}
class Node{constructor(ctx,kind){this.ctx=ctx;this.kind=kind;this.gain=new Param();this.frequency=new Param();this.Q=new Param();this.connections=[];this.started=0;this.stopped=0;this.disconnected=false;ctx.nodes.push(this)}connect(n){this.connections.push(n)}disconnect(){this.disconnected=true;this.connections=[]}start(){this.started++;}stop(){this.stopped++}}
class Context{constructor(){this.state='running';this.sampleRate=8000;this.currentTime=0;this.nodes=[];this.buffers=[];this.destination={};this.closed=0;}createGain(){return new Node(this,'gain')}createOscillator(){return new Node(this,'osc')}createBiquadFilter(){return new Node(this,'filter')}createBufferSource(){return new Node(this,'source')}createBuffer(ch,n,rate){const data=new Float32Array(n),b={rate,data,getChannelData:()=>data};this.buffers.push(b);return b;}resume(){this.state='running';return Promise.resolve()}close(){this.closed++;this.state='closed';return Promise.resolve()}}
function harness(){const c=new Context(),bus=c.createGain(),mixer={enabled:true,pageActive:true,settings:{master:.8,sfx:.7},ctx:c,buses:{sfx:bus},unlock(){return this.ctx.resume()}},doc=new EventTarget();doc.visibilityState='visible';doc.defaultView=new EventTarget();const canvas={ownerDocument:doc};const a=createRallyAudio({canvas,getMixer:()=>mixer,contextFactory(){throw Error('should use shared game mixer')}});return {a,c,bus,mixer,doc,canvas}}
const model=(countdown=0,speed=0,collisions=0,mode='playing',extra={})=>({countdown,speed,collisions,mode,selectedCar:'court-car-0',...extra});
const sources=c=>c.nodes.filter(n=>n.kind==='source'&&!n.loop);
test('original countdown emits low low low high exactly once; frequencies vary and route through existing SFX bus',()=>{
 const {a,c,bus}=harness();a.beginRace();
 for(const t of [3.15,3.1,2.1,2,1.1,1,.14,0,0])a.update(model(t));
 const cues=sources(c);assert.equal(cues.length,4);assert.equal(cues[0].buffer,cues[1].buffer);assert.equal(cues[1].buffer,cues[2].buffer);assert.notEqual(cues[2].buffer,cues[3].buffer);assert(cues[3].buffer.data.length>cues[0].buffer.data.length);
 for(const b of c.buffers){assert(b.data.every(Number.isFinite));assert(b.data.some(n=>Math.abs(n)>.15));assert(Math.max(...b.data.map(Math.abs))<=1);}
 assert(c.nodes.some(n=>n.connections.includes(bus)),'per-owner output connects actual mixer SFX');assert.equal(c.nodes.filter(n=>n.kind==='osc').length,2);a.dispose();
});
test('dynamic engine pitch follows speed and boost, vehicle timbres distinct; contact emits once per counter advance',()=>{
 const {a,c}=harness();a.beginRace();a.update(model(0));const body=c.nodes.find(n=>n.kind==='osc'),base=body.frequency.value;
 a.update(model(0,125));assert(body.frequency.value>base+30);const faster=body.frequency.value;
 a.update(model(0,125,0,'playing',{boost:1}));assert(body.frequency.value>faster);
 const heavy=rallyEngineTuning(model(0,100,0,'playing',{selectedCar:'rv'})),hover=rallyEngineTuning(model(0,100,0,'playing',{selectedCar:'hover-car'}));assert(hover.base>heavy.base&&hover.hover);
 a.update(model(0,100,1,'playing',{notice:'BUMP'}));a.update(model(0,100,1));assert.equal(a.inspect().events.bump,1);assert.equal(a.inspect().events.slip,1);
 a.update(model(0,90,2,'playing',{notice:'BARRIER'}));assert.equal(a.inspect().events.barrier,1);assert.notEqual(sources(c).at(-2).buffer,sources(c).at(-1).buffer);a.dispose();
});
test('pause, finish, mute and hidden cleanup every voice; resumed/loaded counts do not replay; actual mixer stays untouched',()=>{
 const {a,c,bus,mixer,doc}=harness();a.beginRace();a.update(model(3.15));assert(a.inspect().active);const body=c.nodes.find(n=>n.kind==='osc');
 a.update(model(2.9,0,7,'paused'));assert(!a.inspect().active&&body.stopped===1&&c.nodes.filter(n=>n.kind==='source'&&n.loop).every(n=>n.stopped===1));assert.equal(bus.disconnected,false);
 a.unlock();a.update(model(2.9,0,7));assert(a.inspect().active);assert.equal(sources(c).length,1);
 mixer.enabled=false;a.update(model(2,30,8));assert(!a.inspect().active);mixer.enabled=true;a.update(model(2,30,8));assert(a.inspect().active);assert.equal(sources(c).length,1);
 doc.visibilityState='hidden';doc.dispatchEvent(new Event('visibilitychange'));assert(!a.inspect().active);
 doc.visibilityState='visible';doc.dispatchEvent(new Event('visibilitychange'));a.update(model(0,70,8));assert(a.inspect().active);
 a.update(model(0,0,8,'won'));assert(!a.inspect().active&&a.inspect().loops===0&&a.inspect().events.won===1);a.update(model(0,0,8,'won'));assert.equal(a.inspect().events.won,1);assert(a.dispose());assert(!a.dispose());assert.equal(c.closed,0);assert.equal(mixer.settings.master,.8);assert.equal(mixer.settings.sfx,.7);
});
test('two owners share one fallback context, per-owner gains rebalance, last disposal closes context; no context or mute is safe',()=>{
 let made=0;const c=new Context(),factory=()=>{made++;return c;};
 const options={enabled:true,getMixer:()=>null,preferences:()=>({enabled:true,master:.6,sfx:.5}),contextFactory:factory};
 const a=createRallyAudio(options),b=createRallyAudio(options);a.beginRace();b.beginRace();a.update(model(3.15));b.update(model(3.15));assert.equal(made,1);assert(a.inspect().active&&b.inspect().active);assert(c.nodes.filter(n=>n.kind==='gain').some(n=>n.gain.value===.5));a.dispose();assert.equal(c.closed,0);assert(b.inspect().active);b.dispose();assert.equal(c.closed,1);
 const mute=createRallyAudio({...options,preferences:()=>({enabled:false,master:.6,sfx:.5})});mute.beginRace();mute.update(model(3));assert(!mute.inspect().active);assert.equal(made,1);mute.dispose();
 const missing=createRallyAudio({...options,contextFactory:()=>null});missing.beginRace();assert.doesNotThrow(()=>missing.update(model(3)));assert(!missing.inspect().active);missing.dispose();
 const settings=rallyAudioPreferences({getItem:key=>key==='wildbound-sound'?'off':JSON.stringify({master:.34,sfx:.52})});assert.deepEqual(settings,{enabled:false,master:.34,sfx:.52});
});

test('real state counters distinguish pads, slip, gate, lap, missed gate and result without replay; bounded priorities',()=>{
 const {a,c}=harness();a.beginRace();a.update(model(0,40));
 const next=(extra={})=>model(0,100,0,'playing',extra);
 a.update(next({throttle:1,padBoosts:1,boost:1}));a.update(next({padBoosts:1,boost:1}));
 a.update(next({padBoosts:1,boost:1,gatePasses:1}));
 a.update(next({padBoosts:1,boost:1,gatePasses:2,lap:1}));
 a.update(next({padBoosts:1,boost:1,gatePasses:2,lap:1,gateMisses:1}));
 a.update(next({padBoosts:2,boost:1,gatePasses:2,lap:1,gateMisses:1}));
 assert.deepEqual(a.inspect().events,{boost:2,gate:1,lap:1,miss:1});
 for(let k=1;k<=20;k++)a.update(model(0,100,k,'playing',{notice:'TREE',padBoosts:2,boost:1,gatePasses:2,lap:1,gateMisses:1}));
 assert(a.inspect().voices<=6);assert(a.inspect().events.tree>0);
 a.update(model(0,0,20,'lost',{gatePasses:2,lap:1,gateMisses:1,padBoosts:2}));
 assert.equal(a.inspect().loops,0);assert.equal(a.inspect().events.lost,1);assert(a.inspect().resultOnly);
 const result=sources(c).at(-1);result.onended();assert(!a.inspect().resultOnly);a.dispose();
});
test('all race cues and road/tire tuning are original bounded finite signals with real input-dependent variation',()=>{
 const c=new Context();for(const id of RALLY_CUE_IDS){const b=rallyCueBuffer(c,id),d=b.data;assert(d.every(Number.isFinite)&&Math.max(...d.map(Math.abs))<=1&&d.some(x=>Math.abs(x)>.04));assert.equal(rallyCueBuffer(c,id),b);}
 const idle=rallyEngineTuning(model(0,0)),rev=rallyEngineTuning(model(3,0,0,'playing',{throttle:1}));
 assert.equal(idle.road,0);assert(rev.base>idle.base+25);
 const road=rallyEngineTuning(model(0,100,0,'playing',{throttle:1})),gravel=rallyEngineTuning(model(0,100,0,'playing',{throttle:1,surface:'gravel',brake:1,drift:24}));
 assert(gravel.road>road.road&&gravel.skid>road.skid+.015&&gravel.roadFilter>road.roadFilter);
 const mud=rallyEngineTuning(model(0,100,0,'playing',{surface:'mud',drift:20}));assert(mud.skidFilter<gravel.skidFilter);
 const rv=rallyEngineTuning(model(0,110,0,'playing',{selectedCar:'rv',throttle:1})),coupe=rallyEngineTuning(model(0,110,0,'playing',{selectedCar:'time-machine',throttle:1}));assert(rv.base<coupe.base&&rv.filter<coupe.filter);
});

test('wet and muddy tire contact cues are different original noise, emitted only entering a moving hazard',()=>{
 const {a,c}=harness();a.beginRace();a.update(model(0,70,0,'playing',{surface:'road'}));
 a.update(model(0,70,0,'playing',{surface:'water'}));a.update(model(0,70,0,'playing',{surface:'water'}));assert.equal(a.inspect().events['water-spray'],1);
 a.update(model(0,70,0,'playing',{surface:'road'}));a.update(model(0,70,0,'playing',{surface:'mud'}));a.update(model(0,70,0,'playing',{surface:'mud'}));assert.equal(a.inspect().events['mud-spray'],1);
 a.update(model(0,0,0,'playing',{surface:'road'}));a.update(model(0,0,0,'playing',{surface:'water'}));assert.equal(a.inspect().events['water-spray'],1);
 const wet=rallyCueBuffer(c,'water-spray').data,mud=rallyCueBuffer(c,'mud-spray').data,rough=d=>d.reduce((sum,x,i)=>sum+(i?Math.abs(x-d[i-1]):0),0)/d.length;
 assert(rough(wet)>rough(mud)*1.4);assert.notEqual(wet.length,mud.length);assert(a.inspect().voices<=6);a.dispose();
});
