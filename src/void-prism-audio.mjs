import {expeditionReality,expeditionRoom} from './expedition-player-layers.mjs';
import {TWILIGHT_PYRAMID_CHAMBER as center,TWILIGHT_PYRAMID_ROOM} from './twilight-pyramid-layout.mjs';

// Non-musical crystal resonance: one soft high fundamental and a pair of
// very quiet, fixed inharmonic partials. No recorded asset or melody.
export const VOID_PRISM_TONE_RADIUS=146;
export const VOID_PRISM_TONE_GAIN=.039;
export const VOID_PRISM_PARTIALS=Object.freeze([
 Object.freeze({frequency:1050,gain:.78}),
 Object.freeze({frequency:1053,gain:.14}),
 Object.freeze({frequency:1721,gain:.065})
]);
export function voidPrismToneAt(game,listeners=game.players||[]){
 let nearest=null,distance=VOID_PRISM_TONE_RADIUS;
 if(game.phase!=='play'||!game.trainTest?.design?.wildLands)return {gain:0,pan:0};
 for(const p of listeners){
  if(!(p.hp>0)||p.room||p.nothingDesktop||!expeditionReality(game,p)||expeditionRoom(game,p)!==TWILIGHT_PYRAMID_ROOM)continue;
  const d=Math.hypot(p.x-center.x,p.y-center.y);
  if(d<distance){distance=d;nearest=p;}
 }
 if(!nearest)return {gain:0,pan:0};
 const u=1-distance/VOID_PRISM_TONE_RADIUS;
 // Smoothstep, exactly zero outside the circle; distance is measured from
 // each listener in the actual partitioned room, not just the active camera.
 return {gain:VOID_PRISM_TONE_GAIN*u*u*(3-2*u),pan:Math.max(-.65,Math.min(.65,(center.x-nearest.x)/VOID_PRISM_TONE_RADIUS)),listenerId:nearest.id};
}
export function createVoidPrismResonance(ctx,bus){
 const gain=ctx.createGain(),pan=ctx.createStereoPanner();
 gain.gain.value=0;pan.pan.value=0;gain.connect(pan);pan.connect(bus);
 const voices=VOID_PRISM_PARTIALS.map(({frequency,gain:level})=>{
  const oscillator=ctx.createOscillator(),trim=ctx.createGain();
  oscillator.type='sine';oscillator.frequency.value=frequency;trim.gain.value=level;
  oscillator.connect(trim);trim.connect(gain);oscillator.start();
  return {oscillator,trim};
 });
 const graph={gain,pan,voices};
 return graph;
}
function disconnect(graph){
 for(const {oscillator,trim} of graph.voices){oscillator.disconnect();trim.disconnect();}
 graph.gain.disconnect();graph.pan.disconnect();
}
function stop(graph,at){for(const {oscillator} of graph.voices)try{oscillator.stop(at);}catch{}}
export function releaseVoidPrismTone(audio,immediate=false){
 const graph=audio.voidPrismTone;
 if(immediate&&audio.retiredVoidPrismTone){
  stop(audio.retiredVoidPrismTone,audio.ctx?.currentTime||0);
  disconnect(audio.retiredVoidPrismTone);audio.retiredVoidPrismTone=null;
 }
 if(!graph)return;
 audio.voidPrismTone=null;
 const t=audio.ctx?.currentTime||0;
 if(immediate){stop(graph,t);disconnect(graph);return;}
 if(audio.retiredVoidPrismTone){stop(audio.retiredVoidPrismTone,t);disconnect(audio.retiredVoidPrismTone);}
 audio.retiredVoidPrismTone=graph;
 const param=graph.gain.gain;
 if(param.cancelAndHoldAtTime)param.cancelAndHoldAtTime(t);else param.cancelScheduledValues(t);
 param.setTargetAtTime(0,t,.035);
 graph.voices[0].oscillator.onended=()=>{disconnect(graph);if(audio.retiredVoidPrismTone===graph)audio.retiredVoidPrismTone=null;};
 stop(graph,t+.16);
}
export function updateVoidPrismTone(audio,game,active){
 if(!active||!audio.enabled||audio.pageActive===false||!audio.settings.master||!audio.settings.ambience||!audio.ctx||audio.ctx.state!=='running'||!audio.buses?.ambience){
  releaseVoidPrismTone(audio);return;
 }
 const target=voidPrismToneAt(game,audio.listeners||game.players||[]);
 if(!target.gain){releaseVoidPrismTone(audio);return;}
 const graph=audio.voidPrismTone??=createVoidPrismResonance(audio.ctx,audio.buses.ambience);
 const t=audio.ctx.currentTime;
 // Throttle parameter writes while stationary, without restarting the source.
 if(target.gain!==graph.targetGain){graph.targetGain=target.gain;graph.gain.gain.setTargetAtTime(target.gain,t,.1);}
 if(target.pan!==graph.targetPan){graph.targetPan=target.pan;graph.pan.pan.setTargetAtTime(target.pan,t,.12);}
}
