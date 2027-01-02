import * as arcadeAudio from './felix-arcade-audio.mjs';
// Original one-shot Foley only: boot/wood, mineral clicks, steel, air,
// resonating magic, falling masonry. No melody, loops or third-party samples.
const cues=Object.freeze({
 entry:[.23,180,100,.50,.19,.20],deploy:[.105,140,80,.65,.14,.11],
 gather:[.16,1250,830,.22,.45,.15],deny:[.075,210,135,.30,.20,.08],
 clash:[.115,960,440,.56,.35,.12],arrow:[.15,550,220,.67,.18,.10],
 magic:[.24,880,260,.30,.53,.14],keep:[.20,90,54,.84,.20,.15],
 enemyDown:[.14,220,65,.73,.20,.11],boss:[.40,82,46,.70,.30,.18],
 bossDown:[.39,160,45,.84,.28,.18],clear:[.27,600,380,.40,.43,.15],lost:[.35,115,35,.80,.22,.14]
});
export const FRONTIER_SOUND_IDS=Object.freeze(Object.keys(cues));
export function frontierSoundBuffer(ctx,id){
 const q=cues[id];if(!q)return null;
 const [duration,f0,f1,noiseMix,ringMix]=q,rate=ctx.sampleRate||44100,n=Math.max(2,Math.round(rate*duration)),buf=ctx.createBuffer(1,n,rate),a=buf.getChannelData(0);
 let seed=0x7c9e381a+FRONTIER_SOUND_IDS.indexOf(id)*9013,low=0,phase=0;
 for(let i=0;i<n;i++){
  const t=i/rate,u=i/(n-1);seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;const noise=(seed>>>0)/2147483648-1;
  low=low*.84+noise*.16;phase+=2*Math.PI*(f0+(f1-f0)*u)/rate;
  const env=Math.min(1,t*260)*Math.pow(Math.max(0,1-u),2.3);
  const gritty=(id==='keep'||id==='boss'||id==='bossDown'||id==='lost')?low*2.1:noise-low*.65;
  const ring=Math.sin(phase)+.42*Math.sin(phase*2.73+.4)+.23*Math.sin(phase*4.31);
  a[i]=Math.max(-.9,Math.min(.9,env*(gritty*noiseMix+ring*ringMix*.53)));
 }
 return buf;
}
const safe=f=>{try{return f()}catch{return null}};
export function createFrontierEffects(getMixer=()=>arcadeAudio.getArcadeEffectsMixer?.()){
 let context=null;const voices=new Set(),buffs=new Map(),last=new Map();
 const release=(v,stop=true)=>{if(!voices.delete(v))return;v.source.onended=null;if(stop)safe(()=>v.source.stop());safe(()=>v.source.disconnect());safe(()=>v.gain.disconnect());};
 const stop=()=>{for(const v of [...voices])release(v);};
 return id=>{
  if(id==='stop'){stop();return true;}
  const audio=getMixer(),c=audio?.ctx,q=cues[id];
  if(!q||!audio?.enabled||audio.pageActive===false||!audio.settings?.master||!audio.settings?.sfx||!c||c.state!=='running'||!audio.buses?.sfx){if(voices.size)stop();return false;}
  if(c!==context){stop();buffs.clear();last.clear();context=c;}
  const now=c.currentTime,cool=id==='clash'?.13:id==='keep'?.14:id==='arrow'?.12:id==='gather'?.10:.16;
  if(now-(last.get(id)??-Infinity)<cool)return false;
  if(voices.size>=6){if(!['boss','bossDown','entry','clear','lost'].includes(id))return false;release(voices.values().next().value);}
  let source,gain,v;
  try{if(!buffs.has(id))buffs.set(id,frontierSoundBuffer(c,id));source=c.createBufferSource();gain=c.createGain();source.buffer=buffs.get(id);gain.gain.value=q[5];source.connect(gain);gain.connect(audio.buses.sfx);v={source,gain};voices.add(v);source.onended=()=>release(v,false);source.start();last.set(id,now);return true}
  catch{if(v)release(v);else{safe(()=>source?.disconnect());safe(()=>gain?.disconnect());}return false;}
 };
}
