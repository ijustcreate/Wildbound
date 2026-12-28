// Original nonmusical Rally foley only. Shared GameAudio SFX bus and
// reference-counted fallback preserve the player's actual mixer settings.
let mixer=null,fallback=null;
const live=new Set(),buffers=new WeakMap();
const clamp=(n,lo=0,hi=1)=>Math.max(lo,Math.min(hi,Number(n)||0));
const safe=f=>{try{return f()}catch{return null}};
const now=c=>Number(c?.currentTime)||0;
const param=(p,value,c,rate=.06)=>{if(!p)return;try{p.setTargetAtTime(value,now(c),rate)}catch{p.value=value}};
const disconnect=n=>safe(()=>n?.disconnect?.()),stop=n=>safe(()=>n?.stop?.());
export function bindRallyAudioMixer(audio){mixer=audio||null;}
export function rallyAudioPreferences(storage){
 const defaults={enabled:true,master:.8,sfx:.8};
 try{storage??=globalThis.localStorage;const m=JSON.parse(storage?.getItem('wildbound-mixer')||'{}');return {enabled:storage?.getItem('wildbound-sound')!=='off',master:m.master===undefined?.8:clamp(m.master),sfx:m.sfx===undefined?.8:clamp(m.sfx)};}catch{return defaults;}
}
// Individual motor families: idle frequency, RPM sweep, filter, overtone.
const CARS=Object.freeze({
 'court-car-0':[48,114,260,.25,'triangle'],'court-car-1':[47,116,280,.27,'triangle'],
 'court-car-2':[53,122,310,.26,'triangle'],'court-car-3':[49,108,280,.23,'triangle'],
 'court-car-4':[51,117,300,.26,'triangle'],
 pickup:[39,84,220,.34,'triangle'],'pickup-red':[41,89,250,.32,'triangle'],
 'time-machine':[57,138,360,.28,'triangle'],rv:[34,75,195,.35,'triangle'],
 'maple-sundae':[40,80,220,.31,'triangle'],'mystery-machine':[43,93,235,.27,'triangle'],
 'hover-car':[68,126,390,.15,'sine'],
});
export function rallyEngineTuning(state={}){
 const id=state.selectedCar||'',speed=clamp(Math.abs(Number(state.speed)||0)/210),throttle=clamp(state.throttle),brake=clamp(state.brake),
   boost=Number(state.boost)>0,reverse=!!state.reversing,drift=clamp(Math.abs(Number(state.drift)||0)/28);
 const [idle,sweep,filterBase,detail,bodyType]=CARS[id]||CARS['court-car-0'],hover=bodyType==='sine';
 const load=clamp(.72*speed+.30*throttle+.09*throttle*(1-speed)+(boost?.17:0));
 const surface=state.offroad?'offroad':state.surface||'road';
 const rough={road:[1,900],offroad:[2.2,1000],gravel:[1.9,1700],mud:[1.5,430],water:[1.65,1850],ice:[.75,2150],leaves:[1.3,1300]}[surface]||[1,900];
 const riding=speed>.018?Math.min(1,speed*1.4):0;
 const skid=clamp(Math.max(drift*.82,brake*.74*speed,Math.abs(Number(state.steering)||0)*speed*(surface==='ice'?.55:.18)));
 return {base:idle+sweep*load*(reverse?.77:1),filter:filterBase+load*(hover?520:850)+(state.offroad?70:0),
   hum:(.027+load*.036+throttle*.012)*(state.countdown>.15?.65:1),detail:detail*(.86+throttle*.24),hover,bodyType,
   road:riding*(hover?.010:.020)*rough[0],roadFilter:rough[1]+400*speed,
   skid:riding*skid*(hover?.02:.062),skidFilter:surface==='ice'?2800:surface==='mud'?600:surface==='water'?2050:1700+speed*850,surface,load};
}
export const RALLY_CUE_IDS=Object.freeze(['low','go','bump','barrier','tree','boost','slip','gate','lap','miss','won','lost','water-spray','mud-spray']);
const CUES=Object.freeze({
 low:[.12,370,370,.16,0,3],go:[.20,780,780,.19,0,3],
 bump:[.15,119,46,.14,.60,2],barrier:[.24,160,54,.17,.76,2],tree:[.27,98,35,.18,.87,2],
 boost:[.31,170,980,.19,.67,3],slip:[.23,280,810,.16,.55,3],
 gate:[.105,940,760,.13,.14,1],lap:[.23,660,1040,.20,.16,3],miss:[.15,210,95,.14,.35,1],
 won:[.45,530,970,.21,.28,4],lost:[.36,280,77,.18,.38,4],
 'water-spray':[.24,0,0,.16,1,1],'mud-spray':[.33,0,0,.17,1,1]
});
const cacheFor=ctx=>{let cache=buffers.get(ctx);if(!cache){cache=new Map();buffers.set(ctx,cache);}return cache;};
export function rallyCueBuffer(ctx,kind){
 const def=CUES[kind];if(!def)throw Error('Unknown Rally sound cue');const cache=cacheFor(ctx);if(cache.has(kind))return cache.get(kind);
 const [duration,from,to,,rough]=def,rate=ctx.sampleRate||44100,buffer=ctx.createBuffer(1,Math.ceil(rate*duration),rate),data=buffer.getChannelData(0);
 let seed=0x8933cb23,low=0,mid=0,phase=0;
 for(let i=0;i<data.length;i++){
  const t=i/rate,q=t/duration,fade=Math.min(1,t/.004,Math.max(0,(duration-t)/.025));
  seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;const noise=(seed>>>0)/2147483648-1;low+=.16*(noise-low);mid+=.39*(noise-mid);
  let hz=from+(to-from)*(kind==='boost'||kind==='slip'?q*q:1-Math.exp(-4*q));phase+=TAU*hz/rate;
  let shape=.62*Math.sin(phase)+.15*Math.sin(phase*2.01),texture=.64*low+.25*(mid-low)+.11*noise;
  const decay=kind==='boost'||kind==='slip'?(Math.sin(Math.PI*q)*.75+.22):Math.exp(-q*(kind==='won'||kind==='lost'?2.1:2.7));
  if(kind==='tree'||kind==='barrier')texture*=.7+.3*Math.sin(q*37)**2;
  if(kind==='boost'||kind==='slip')texture=.70*(mid-low)+.30*noise;
  if(kind==='water-spray'){
   // Wet pavement hiss with several bright, airy droplet transients. No notes.
   const droplets=Math.exp(-90*(q-.10)**2)+.53*Math.exp(-130*(q-.36)**2)+.32*Math.exp(-170*(q-.68)**2);
   data[i]=clamp(fade*(.61*(noise-mid)+.26*(mid-low)+.10*low)*droplets*1.5,-1,1);
  }else if(kind==='mud-spray'){
   // Dull sticky clumps in three rounded low-frequency noise impacts.
   const clumps=Math.exp(-120*(q-.15)**2)+.62*Math.exp(-130*(q-.42)**2)+.34*Math.exp(-100*(q-.72)**2);
   data[i]=clamp(fade*(low*.91+(mid-low)*.15+noise*.04)*clumps*1.7,-1,1);
  }else data[i]=clamp(fade*decay*((1-rough)*shape+rough*texture*1.35),-1,1);
 }
 cache.set(kind,buffer);return buffer;
}
const TAU=Math.PI*2;
function roadNoise(ctx){
 const cache=cacheFor(ctx);if(cache.has('road-loop'))return cache.get('road-loop');
 const rate=ctx.sampleRate||44100,duration=1.3,b=ctx.createBuffer(1,Math.ceil(rate*duration),rate),data=b.getChannelData(0);let seed=0x63ba1e11,low=0;
 for(let i=0;i<data.length;i++){seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;const n=(seed>>>0)/2147483648-1;low+=.17*(n-low);const t=i/rate,fade=Math.min(1,t/.018,(duration-t)/.018);data[i]=fade*(n*.63+low*.37);}
 cache.set('road-loop',b);return b;
}
function updateMix(){const share=1/Math.max(1,live.size);for(const g of live)param(g.master.gain,share,g.ctx,.035);}
function fallbackContext(make){
 if(fallback&&fallback.ctx.state!=='closed')return fallback;
 const ctx=safe(make);if(!ctx)return null;const gain=safe(()=>ctx.createGain());if(!gain){safe(()=>ctx.close?.());return null;}
 gain.gain.value=0;gain.connect(ctx.destination);fallback={ctx,gain,refs:0};return fallback;
}
function releaseFallback(hub){if(!hub)return;hub.refs=Math.max(0,hub.refs-1);if(!hub.refs){disconnect(hub.gain);safe(()=>hub.ctx.close?.()?.catch?.(()=>{}));if(fallback===hub)fallback=null;}}
const counters=model=>({collisions:Math.max(0,Number(model?.collisions)||0),pads:Math.max(0,Number(model?.padBoosts)||0),
 gates:Math.max(0,Number(model?.gatePasses)||0),misses:Math.max(0,Number(model?.gateMisses)||0),lap:Math.max(0,Number(model?.lap)||0),boost:Number(model?.boost)>0,wet:!model?.offroad&&Math.abs(Number(model?.speed)||0)>23&&['water','mud'].includes(model?.surface)?model.surface:null});
const countdownMark=model=>Math.max(0,Math.ceil((Number(model?.countdown)||0)-.15-1e-6));
export function createRallyAudio({canvas=null,getMixer=()=>mixer,preferences=rallyAudioPreferences,contextFactory=null,enabled=!!canvas}={}){
 const doc=canvas?.ownerDocument,win=doc?.defaultView;
 const make=contextFactory||(()=>{const C=globalThis.AudioContext||globalThis.webkitAudioContext;return C?new C():null});
 let graph=null,hub=null,disposed=false,armed=false,mark=null,last=counters(null),previousMode='title',isVisible=true,state=null,unlocking=false,events={},lastTune=null,serial=0;
 const listenerAbort=typeof AbortController==='function'?new AbortController():null,eventOptions=listenerAbort?{signal:listenerAbort.signal,capture:true}:true;
 function mixerState(){const actual=getMixer?.();if(actual)return {actual,allowed:!!actual.enabled&&actual.pageActive!==false&&!!actual.settings?.master&&!!actual.settings?.sfx};const p=preferences();return {actual:null,allowed:!!p?.enabled&&!!p.master&&!!p.sfx,volume:clamp(p.master)*clamp(p.sfx)};}
 function visible(){return isVisible&&doc?.visibilityState!=='hidden';}
 function endVoice(g,v){if(!g.voices.delete(v))return;v.source.onended=null;stop(v.source);disconnect(v.source);disconnect(v.gain);}
 function shut(){
  const g=graph;if(!g)return;graph=null;live.delete(g);for(const v of [...g.voices])endVoice(g,v);
  for(const o of g.loops)stop(o);for(const node of g.nodes)disconnect(node);updateMix();
 }
 function unlock(){
  if(!enabled||disposed)return false;armed=true;const s=mixerState();if(!s.allowed||!visible())return false;
  if(s.actual){if(!s.actual.ctx||s.actual.ctx.state!=='running')safe(()=>s.actual.unlock?.());return !!s.actual.ctx;}
  if(!hub){hub=fallbackContext(make);if(hub)hub.refs++;}if(!hub)return false;
  param(hub.gain.gain,s.volume,hub.ctx,.025);
  if(hub.ctx.state!=='running'&&hub.ctx.state!=='closed'&&!unlocking){unlocking=true;safe(()=>Promise.resolve(hub.ctx.resume?.()).catch(()=>{}).finally(()=>unlocking=false));}return true;
 }
 function output(s){
  if(s.actual)return s.actual.ctx&&s.actual.buses?.sfx?{ctx:s.actual.ctx,destination:s.actual.buses.sfx}:null;
  if(hub){param(hub.gain.gain,s.volume,hub.ctx,.04);return {ctx:hub.ctx,destination:hub.gain};}return null;
 }
 function build(out,tuning,resultOnly=false){
  let g=null;try{
   const ctx=out.ctx,master=ctx.createGain();master.gain.value=0;master.connect(out.destination);
   g={ctx,master,loops:[],nodes:[master],voices:new Set(),destination:out.destination,resultOnly};
   if(!resultOnly){
    const engine=ctx.createGain(),filter=ctx.createBiquadFilter(),body=ctx.createOscillator(),detail=ctx.createOscillator(),detailGain=ctx.createGain(),
      noise=ctx.createBufferSource(),road=ctx.createGain(),skid=ctx.createGain(),roadFilter=ctx.createBiquadFilter(),skidFilter=ctx.createBiquadFilter();
    engine.gain.value=road.gain.value=skid.gain.value=0;
    filter.type='lowpass';filter.frequency.value=tuning.filter;filter.Q.value=.5;
    body.type=tuning.bodyType;detail.type=tuning.hover?'sine':'sawtooth';detailGain.gain.value=tuning.detail;body.frequency.value=tuning.base;detail.frequency.value=tuning.base*2.01;
    body.connect(filter);detail.connect(detailGain);detailGain.connect(filter);filter.connect(engine);engine.connect(master);
    noise.buffer=roadNoise(ctx);noise.loop=true;roadFilter.type='lowpass';roadFilter.frequency.value=tuning.roadFilter;roadFilter.Q.value=.6;
    skidFilter.type='bandpass';skidFilter.frequency.value=tuning.skidFilter;skidFilter.Q.value=.65;
    noise.connect(roadFilter);noise.connect(skidFilter);roadFilter.connect(road);skidFilter.connect(skid);road.connect(master);skid.connect(master);
    Object.assign(g,{engine,filter,body,detail,detailGain,noise,road,roadFilter,skid,skidFilter});
    g.loops.push(body,detail,noise);g.nodes.push(body,detail,detailGain,filter,engine,noise,road,roadFilter,skid,skidFilter);
    for(const o of g.loops)o.start();
   }
   live.add(g);updateMix();return g;
  }catch{if(g){for(const o of g.loops)stop(o);for(const n of g.nodes)disconnect(n);live.delete(g);updateMix();}return null}
 }
 function play(g,kind){
  const def=CUES[kind];if(!def)return false;
  if(g.voices.size>=6){const weakest=[...g.voices].sort((a,b)=>a.priority-b.priority||a.serial-b.serial)[0];if(!weakest||weakest.priority>def[5])return false;endVoice(g,weakest);}
  let source=null,gain=null,voice=null;try{
   source=g.ctx.createBufferSource();gain=g.ctx.createGain();source.buffer=rallyCueBuffer(g.ctx,kind);gain.gain.value=def[3];
   source.connect(gain);gain.connect(g.master);voice={source,gain,kind,priority:def[5],serial:++serial};g.voices.add(voice);
   source.onended=()=>{g.voices.delete(voice);disconnect(source);disconnect(gain);if(g.resultOnly&&graph===g&&!g.voices.size)shut()};
   source.start();events[kind]=(events[kind]||0)+1;return true;
  }catch{if(voice)g.voices.delete(voice);stop(source);disconnect(source);disconnect(gain);return false;}
 }
 function beginRace(){shut();mark=null;last=counters(null);previousMode='title';events={};lastTune=null;armed=true;unlock();}
 function update(model){
  if(disposed||!enabled||!model)return;
  state=model;const currentMark=countdownMark(model),next=counters(model),prior=previousMode;previousMode=model.mode;
  const s=mixerState();
  if(!visible()||!s.allowed){shut();mark=currentMark;last=next;return;}
  if(model.mode==='won'||model.mode==='lost'){
   if(prior==='playing'&&armed){shut();const out=output(s);if(out?.ctx.state==='running'){graph=build(out,null,true);if(graph&&!play(graph,model.mode))shut();}}
   else if(graph&&!graph.resultOnly)shut();mark=currentMark;last=next;return;
  }
  if(model.mode!=='playing'){shut();mark=currentMark;last=next;return;}
  if(!armed){mark=currentMark;last=next;return;}
  const out=output(s);if(!out||out.ctx.state!=='running'){shut();last=next;return;}
  const tune=rallyEngineTuning(model);lastTune=tune;
  if(graph&&(graph.resultOnly||graph.ctx!==out.ctx||graph.destination!==out.destination))shut();
  if(!graph)graph=build(out,tune);if(!graph){last=next;return;}
  const g=graph;param(g.body.frequency,tune.base,g.ctx,.10);param(g.detail.frequency,tune.base*2.01,g.ctx,.10);param(g.detailGain.gain,tune.detail,g.ctx,.10);
  param(g.filter.frequency,tune.filter,g.ctx,.10);param(g.engine.gain,tune.hum,g.ctx,.08);param(g.road.gain,tune.road,g.ctx,.09);
  param(g.roadFilter.frequency,tune.roadFilter,g.ctx,.09);param(g.skid.gain,tune.skid,g.ctx,.045);param(g.skidFilter.frequency,tune.skidFilter,g.ctx,.045);
  if(mark!==currentMark){if(currentMark>0||Number(model.countdown)>0||mark>0)play(g,currentMark===0?'go':'low');mark=currentMark;}
  if(prior==='playing'){
   if(next.collisions>last.collisions){const notice=String(model.notice||'');play(g,notice.includes('TREE')?'tree':/FENCE|BARRIER|BRIDGE/.test(notice)?'barrier':'bump');}
   if(next.pads>last.pads)play(g,'boost');else if(next.boost&&!last.boost)play(g,'slip');
   if(next.wet&&next.wet!==last.wet)play(g,next.wet==='water'?'water-spray':'mud-spray');
   if(next.lap>last.lap)play(g,'lap');else if(next.gates>last.gates)play(g,'gate');else if(next.misses>last.misses)play(g,'miss');
  }
  last=next;
 }
 function hidden(){isVisible=false;shut();if(state){mark=countdownMark(state);last=counters(state);}}
 function visibility(){if(doc?.visibilityState==='hidden')hidden();else isVisible=true;}
 function gesture(){if(disposed)return;isVisible=true;if(armed&&state?.mode==='playing')unlock();}
 const listeners=[[doc,'visibilitychange',visibility],[doc,'pointerdown',gesture],[doc,'keydown',gesture],[win,'pagehide',hidden],[win,'blur',hidden],[win,'focus',()=>isVisible=true]];
 if(enabled)for(const [target,type,fn] of listeners)safe(()=>target?.addEventListener?.(type,fn,eventOptions));
 function dispose(){if(disposed)return false;disposed=true;shut();listenerAbort?.abort();if(!listenerAbort)for(const [target,type,fn] of listeners)safe(()=>target?.removeEventListener?.(type,fn,true));releaseFallback(hub);hub=null;return true;}
 return Object.freeze({beginRace,unlock,update,dispose,inspect:()=>({active:!!graph&&!graph.resultOnly,loops:graph?.loops.length||0,voices:graph?.voices.size||0,resultOnly:!!graph?.resultOnly,disposed,armed,mark,lastCollisions:last.collisions,context:graph?.ctx?.state||null,events:{...events},tuning:lastTune?{...lastTune}:null})});
}
