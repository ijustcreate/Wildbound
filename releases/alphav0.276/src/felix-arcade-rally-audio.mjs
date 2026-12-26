// Rally-only synthesized effects. No sample files or music. The real game
// injects its existing GameAudio instance; isolated cabinet fixtures may use
// a single reference-counted fallback context with the same persisted mixer.
let mixer=null,fallback=null;
const live=new Set();
const clamp=(n,lo=0,hi=1)=>Math.max(lo,Math.min(hi,Number(n)||0));
const safe=(f)=>{try{return f()}catch{return null}};
const now=c=>Number(c?.currentTime)||0;
const param=(p,value,c,rate=.06)=>{if(!p)return;try{p.setTargetAtTime(value,now(c),rate)}catch{p.value=value}};
const disconnect=n=>safe(()=>n?.disconnect?.());
const stop=n=>safe(()=>n?.stop?.());
export function bindRallyAudioMixer(audio){mixer=audio||null;}
export function rallyAudioPreferences(storage){
 const defaults={enabled:true,master:.8,sfx:.8};
 try{storage??=globalThis.localStorage;const m=JSON.parse(storage?.getItem('wildbound-mixer')||'{}');return {enabled:storage?.getItem('wildbound-sound')!=='off',master:m.master===undefined?.8:clamp(m.master),sfx:m.sfx===undefined?.8:clamp(m.sfx)};}catch{return defaults;}
}
export function rallyEngineTuning(state={}){
 const id=state.selectedCar||'',speed=clamp(Math.abs(Number(state.speed)||0)/210);
 const heavy=/pickup|rv|sundae/.test(id),hover=id==='hover-car';
 const load=clamp(speed+(state.boost>0?.18:0));
 return {base:(hover?68:heavy?37:48)+load*(hover?92:heavy?70:105),
  filter: (hover?400:240)+load*(hover?450:heavy?720:960)+(state.offroad?60:0),
  hum:.026+load*.028,detail:hover?.15:heavy?.32:.25,hover};
}
function updateMix(){
 const share=1/Math.max(1,live.size);
 for(const g of live)param(g.master.gain,share,g.ctx,.035);
}
function createCue(ctx,kind){
 const rate=ctx.sampleRate||44100,duration=kind==='low'?.12:kind==='go'?.20:kind==='barrier'?.24:.15;
 const buffer=ctx.createBuffer(1,Math.ceil(rate*duration),rate),data=buffer.getChannelData(0);let seed=0x8933cb23,low=0;
 for(let i=0;i<data.length;i++){
  const t=i/rate,fade=Math.min(1,t/.005,(duration-t)/.025);
  if(kind==='low'||kind==='go'){
   const hz=kind==='low'?370:780,phase=2*Math.PI*hz*t;
   data[i]=fade*Math.exp(-t*(kind==='low'?14:9))*(.63*Math.sin(phase)+.21*Math.sin(phase*2));
  }else{
   seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;const n=((seed>>>0)/4294967296)*2-1;
   low=low*.72+n*.28;
   const thump=Math.sin(2*Math.PI*(82*t+38*(1-Math.exp(-18*t))/18));
   data[i]=fade*(.50*thump*Math.exp(-24*t)+.42*low*Math.exp(-14*t)+.11*n*Math.exp(-36*t));
  }
 }
 return buffer;
}
function fallbackContext(make){
 if(fallback&&fallback.ctx.state!=='closed')return fallback;
 const ctx=safe(make);if(!ctx)return null;
 const gain=safe(()=>ctx.createGain());if(!gain){safe(()=>ctx.close?.());return null;}
 gain.gain.value=0;gain.connect(ctx.destination);
 fallback={ctx,gain,refs:0};return fallback;
}
function releaseFallback(hub){
 if(!hub)return;hub.refs=Math.max(0,hub.refs-1);if(!hub.refs){disconnect(hub.gain);safe(()=>hub.ctx.close?.()?.catch?.(()=>{}));if(fallback===hub)fallback=null;}
}
export function createRallyAudio({canvas=null,getMixer=()=>mixer,preferences=rallyAudioPreferences,contextFactory=null,enabled=!!canvas}={}){
 const doc=canvas?.ownerDocument,win=doc?.defaultView;
 const make=contextFactory||(()=>{const C=globalThis.AudioContext||globalThis.webkitAudioContext;return C?new C():null});
 let graph=null,hub=null,disposed=false,armed=false,mark=null,lastCollisions=0,previousMode='title',isVisible=true,state=null,unlocking=false;
 const listenerAbort=typeof AbortController==='function'?new AbortController():null;
 const eventOptions=listenerAbort?{signal:listenerAbort.signal,capture:true}:true;
 function mixerState(){const actual=getMixer?.();if(actual)return {actual,allowed:!!actual.enabled&&actual.pageActive!==false&&!!actual.settings?.master&&!!actual.settings?.sfx};const p=preferences();return {actual:null,allowed:!!p?.enabled&&!!p.master&&!!p.sfx,volume:clamp(p.master)*clamp(p.sfx)};}
 function visible(){return isVisible&&doc?.visibilityState!=='hidden';}
 function endVoice(g,v){if(!g.voices.delete(v))return;v.source.onended=null;stop(v.source);disconnect(v.source);disconnect(v.gain);}
 function shut(){
  const g=graph;if(!g)return;graph=null;live.delete(g);
  for(const v of [...g.voices])endVoice(g,v);
  for(const o of g.osc)stop(o);for(const node of g.nodes)disconnect(node);
  updateMix();
 }
 function unlock(){
  if(!enabled||disposed)return false;armed=true;const s=mixerState();if(!s.allowed||!visible())return false;
  if(s.actual){if(!s.actual.ctx||s.actual.ctx.state!=='running')safe(()=>s.actual.unlock?.());return !!s.actual.ctx;}
  if(!hub){hub=fallbackContext(make);if(hub)hub.refs++;}
  if(!hub)return false;
  param(hub.gain.gain,s.volume,hub.ctx,.025);
  if(hub.ctx.state!=='running'&&hub.ctx.state!=='closed'&&!unlocking){unlocking=true;safe(()=>Promise.resolve(hub.ctx.resume?.()).catch(()=>{}).finally(()=>unlocking=false));}
  return true;
 }
 function output(s){
  if(s.actual)return s.actual.ctx&&s.actual.buses?.sfx?{ctx:s.actual.ctx,destination:s.actual.buses.sfx}:null;
  if(hub){param(hub.gain.gain,s.volume,hub.ctx,.04);return {ctx:hub.ctx,destination:hub.gain};}
  return null;
 }
 function build(out,tuning){
  let g=null;
  try{
   const ctx=out.ctx,master=ctx.createGain(),engine=ctx.createGain(),filter=ctx.createBiquadFilter(),body=ctx.createOscillator(),detail=ctx.createOscillator(),detailGain=ctx.createGain();
   master.gain.value=0;engine.gain.value=0;filter.type='lowpass';filter.frequency.value=tuning.filter;filter.Q.value=.5;
   body.type=tuning.hover?'sine':'triangle';detail.type=tuning.hover?'sine':'sawtooth';
   detailGain.gain.value=tuning.detail;body.frequency.value=tuning.base;detail.frequency.value=tuning.base*2.01;
   body.connect(filter);detail.connect(detailGain);detailGain.connect(filter);filter.connect(engine);engine.connect(master);master.connect(out.destination);
   g={ctx,master,engine,filter,body,detail,detailGain,osc:[body,detail],nodes:[body,detail,detailGain,filter,engine,master],voices:new Set(),cues:new Map(),destination:out.destination};
   body.start();detail.start();live.add(g);updateMix();return g;
  }catch{if(g){for(const o of g.osc)stop(o);for(const n of g.nodes)disconnect(n);live.delete(g);updateMix();}return null}
 }
 function play(g,kind){
  if(g.voices.size>=5)return false;let source=null,gain=null,voice=null;
  try{if(!g.cues.has(kind))g.cues.set(kind,createCue(g.ctx,kind));
   source=g.ctx.createBufferSource();gain=g.ctx.createGain();source.buffer=g.cues.get(kind);gain.gain.value=kind==='low'?.16:kind==='go'?.19:kind==='barrier'?.14:.105;
   source.connect(gain);gain.connect(g.master);voice={source,gain};g.voices.add(voice);
   source.onended=()=>{g.voices.delete(voice);disconnect(source);disconnect(gain)};
   source.start();return true;
  }catch{if(voice)g.voices.delete(voice);stop(source);disconnect(source);disconnect(gain);return false;}
 }
 function beginRace(){shut();mark=null;lastCollisions=0;previousMode='title';armed=true;unlock();}
 function update(model){
  if(disposed||!enabled||!model)return;
  state=model;const currentMark=Math.max(0,Math.ceil((Number(model.countdown)||0)-.15-1e-6)),collisions=Math.max(0,Number(model.collisions)||0),prior=previousMode;previousMode=model.mode;
  const s=mixerState();
  if(model.mode!=='playing'||!visible()||!s.allowed){
   shut();mark=currentMark;lastCollisions=collisions;return;
  }
  if(!armed){mark=currentMark;lastCollisions=collisions;return;}
  const out=output(s);
  if(!out||out.ctx.state!=='running'){shut();lastCollisions=collisions;return;}
  const tune=rallyEngineTuning(model);
  if(graph&&(graph.ctx!==out.ctx||graph.destination!==out.destination))shut();
  if(!graph)graph=build(out,tune);
  if(!graph)return;
  const g=graph;param(g.body.frequency,tune.base,g.ctx,.10);param(g.detail.frequency,tune.base*2.01,g.ctx,.10);param(g.detailGain.gain,tune.detail,g.ctx,.10);param(g.filter.frequency,tune.filter,g.ctx,.10);param(g.engine.gain,tune.hum,g.ctx,.08);
  // The exact visual 3, 2, 1, GO boundaries. A resumed or restored run does
  // not replay old countdown notes or collision history.
  if(mark!==currentMark){if(currentMark>0||Number(model.countdown)>0||mark>0)play(g,currentMark===0?'go':'low');mark=currentMark;}
  if(prior==='playing'&&collisions>lastCollisions)play(g,String(model.notice||'').includes('BARRIER')?'barrier':'bump');
  lastCollisions=collisions;
 }
 function hidden(){isVisible=false;shut();if(state){mark=Math.max(0,Math.ceil((Number(state.countdown)||0)-.15-1e-6));lastCollisions=Number(state.collisions)||0;}}
 function visibility(){if(doc?.visibilityState==='hidden')hidden();else isVisible=true;}
 function gesture(){if(disposed)return;isVisible=true;if(armed&&state?.mode==='playing')unlock();}
 const events=[[doc,'visibilitychange',visibility],[doc,'pointerdown',gesture],[doc,'keydown',gesture],[win,'pagehide',hidden],[win,'blur',hidden],[win,'focus',()=>isVisible=true]];
 if(enabled)for(const [target,type,fn] of events)safe(()=>target?.addEventListener?.(type,fn,eventOptions));
 function dispose(){if(disposed)return false;disposed=true;shut();listenerAbort?.abort();if(!listenerAbort)for(const [target,type,fn] of events)safe(()=>target?.removeEventListener?.(type,fn,true));releaseFallback(hub);hub=null;return true;}
 return Object.freeze({beginRace,unlock,update,dispose,inspect:()=>({active:!!graph,voices:graph?.voices.size||0,disposed,armed,mark,lastCollisions,context:graph?.ctx?.state||null})});
}
