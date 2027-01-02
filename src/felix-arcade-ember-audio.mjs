import * as arcadeAudio from './felix-arcade-audio.mjs';
// Original nonmusical weapon, creature and environmental foley. Short noise and
// oscillator sweeps, no external samples or tunes. Each cue is cached per context.
export const EMBER_FOLEY=Object.freeze({
 entry:[.25,340,610,.25,.12],firePulse:[.10,720,240,.48,.105],fireRapid:[.068,540,180,.66,.075],
 fireScatter:[.14,285,80,.84,.13],fireFlare:[.22,245,48,.79,.13],fireBeam:[.14,1260,580,.24,.10],
 fire:[.10,720,240,.48,.105],shield:[.18,1390,880,.30,.11],hurt:[.19,140,48,.72,.14],
 hit:[.085,440,128,.72,.09],break:[.23,550,90,.90,.12],pickup:[.16,840,1290,.12,.10],
 jump:[.10,180,440,.50,.08],land:[.09,110,44,.86,.075],ward:[.22,210,70,.65,.11],
 enemy:[.15,340,96,.62,.09],boss:[.37,90,44,.58,.13],phase:[.28,180,650,.65,.13],
 warning:[.12,510,760,.18,.055],clear:[.30,440,680,.14,.11],won:[.36,560,800,.15,.12],
 lost:[.36,210,49,.52,.11],enemyDown:[.21,220,42,.83,.12]
});
export function emberFoleyBuffer(ctx,id){
 const cue=EMBER_FOLEY[id];if(!cue)return null;const [duration,f0,f1,mix]=cue,rate=ctx.sampleRate||44100,n=Math.max(1,Math.round(rate*duration)),b=ctx.createBuffer(1,n,rate),out=b.getChannelData(0);
 let seed=0x1245ba78,phase=0,prior=0;
 for(let i=0;i<n;i++){
  const t=i/n,f=f0*Math.pow(f1/f0,t);phase+=Math.PI*2*f/rate;
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;const noise=seed/2147483648-1;prior=prior*.51+noise*.49;
  const tone=Math.sin(phase)*.75+Math.sin(phase*2.017)*.18,env=Math.min(1,t*70)*Math.pow(1-t,1.7);
  out[i]=Math.max(-1,Math.min(1,(tone*(1-mix)+prior*mix*1.7)*env));
 }return b;
}
export function createEmberEffects(resolveMixer=()=>arcadeAudio.getArcadeEffectsMixer?.()){
 let context=null,cache=new Map(),last=new Map();const voices=new Set();
 const release=(v,stop=true)=>{if(!voices.delete(v))return;v.source.onended=null;try{if(stop)v.source.stop();}catch{}try{v.source.disconnect();v.gain.disconnect();}catch{}};
 const stop=()=>{for(const v of [...voices])release(v);};
 return id=>{
  if(id==='stop'){stop();return true;}const cue=EMBER_FOLEY[id];if(!cue)return false;
  const a=resolveMixer(),c=a?.ctx;if(!a?.enabled||a.pageActive===false||!a.settings?.master||!a.settings?.sfx||!c||c.state!=='running'||!a.buses?.sfx){stop();return false;}
  if(c!==context){stop();context=c;cache.clear();last.clear();}
  const now=c.currentTime,limit=id==='fireRapid'?.065:id==='hit'?.09:id==='warning'?.25:id==='enemy'?.13:.10;
  if(now-(last.get(id)??-Infinity)<limit)return false;
  if(voices.size>=7){if(!['hurt','shield','boss','phase','clear','won','lost'].includes(id))return false;release(voices.values().next().value);}
  let source,gain,v;
  try{if(!cache.has(id))cache.set(id,emberFoleyBuffer(c,id));source=c.createBufferSource();gain=c.createGain();source.buffer=cache.get(id);gain.gain.value=cue[4];source.connect(gain);gain.connect(a.buses.sfx);v={source,gain};voices.add(v);source.onended=()=>release(v,false);source.start();last.set(id,now);return true;}
  catch{if(v)release(v);else{try{source?.disconnect();gain?.disconnect();}catch{}}return false;}
 };
}
