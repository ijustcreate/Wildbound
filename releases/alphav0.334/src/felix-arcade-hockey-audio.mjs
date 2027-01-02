// Original non-musical air-bearing puck slide. A single quiet SFX-bus voice
// follows the actual puck speed, not striker input or music.
const clamp=x=>Math.max(0,Math.min(1,Number(x)||0));
const safe=f=>{try{return f()}catch{return null}};
export function hockeySlideBuffer(c){
 const rate=c.sampleRate||44100,N=Math.round(rate*1.6),b=c.createBuffer(1,N,rate),a=b.getChannelData(0);
 let seed=0x4772b31d,slow=0,fast=0;for(let i=0;i<N;i++){
  seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;const n=(seed>>>0)/2147483648-1;
  slow+=.035*(n-slow);fast+=.32*(n-fast);
  const taper=Math.min(1,i/(rate*.018),(N-i-1)/(rate*.018));
  a[i]=taper*(fast-slow)*.75;
 }return b;
}
export function hockeySlideLevel(state){return state?.mode==='playing'&&!(state.serve>0)?clamp((Math.hypot(state.puck?.vx||0,state.puck?.vy||0)-25)/600):0;}
export class HockeySlide{
 constructor(audio){this.audio=audio;this.graph=null;this.context=null;this.buffer=null;}
 release(){const g=this.graph;this.graph=null;if(g){safe(()=>g.source.stop());for(const n of [g.source,g.filter,g.gain])safe(()=>n.disconnect());}}
 update(state){const a=this.audio,c=a?.ctx,k=hockeySlideLevel(state);
  if(!a?.enabled||a.pageActive===false||!a.settings?.master||!a.settings?.sfx||!a.buses?.sfx||!c||c.state!=='running'||!state||state.mode!=='playing'){this.release();return;}
  if(c!==this.context){this.release();this.context=c;this.buffer=null;}
  if(!this.graph&&k>.015){let source,filter,gain;try{
   source=c.createBufferSource();filter=c.createBiquadFilter();gain=c.createGain();this.buffer??=hockeySlideBuffer(c);source.buffer=this.buffer;source.loop=true;filter.type='lowpass';gain.gain.value=0;
   source.connect(filter);filter.connect(gain);gain.connect(a.buses.sfx);source.start();this.graph={source,filter,gain};
  }catch{for(const n of [source,filter,gain])safe(()=>n?.disconnect());return;}}
  if(this.graph){const {filter,gain}=this.graph;gain.gain.setTargetAtTime(k*.095,c.currentTime,.07);filter.frequency.setTargetAtTime(720+1800*k,c.currentTime,.10);}
 }
}
