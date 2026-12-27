// Original one-shot foley; no notes, melodies, external recordings or loops.
// [seconds, resonance start/end (Hz), noise blend, peak gain, texture]
export const GHOST_CUES=Object.freeze({
 'maze-dot-a':[.045,940,620,.84,.045,'tick'],
 'maze-dot-b':[.052,790,430,.9,.045,'tick'],
 'maze-ward':[.3,280,1200,.91,.105,'swell'],
 'maze-spirit':[.16,680,180,.84,.12,'thud'],
 'maze-fruit':[.095,1100,340,.81,.10,'tick'],
 'maze-caught':[.32,230,76,.84,.16,'ugh'],
 'maze-clear':[.39,170,980,.94,.11,'swell'],
 'maze-menu':[.065,480,240,.85,.07,'tick'],
 'maze-portal':[.22,280,1100,.94,.095,'wind']
});
export const GHOST_SOUND_IDS=Object.freeze(Object.keys(GHOST_CUES));
export function ghostSoundBuffer(ctx,id){
 const recipe=GHOST_CUES[id];if(!recipe)return null;
 const [duration,start,end,noise,,kind]=recipe,rate=ctx.sampleRate||44100,b=ctx.createBuffer(1,Math.ceil(duration*rate),rate),a=b.getChannelData(0);
 let seed=0x6a2bd4e1^id.length,low=0,slow=0,phase=0;
 for(let i=0;i<a.length;i++){
  const t=i/rate,q=t/duration;seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;const n=(seed>>>0)/2147483648-1;
  const hz=start*Math.pow(end/start,q);low+=(n-low)*Math.min(.5,hz/rate*6.283);slow+=(low-slow)*.011;phase+=6.283*hz/rate;
  const attack=Math.min(1,t/(kind==='swell'||kind==='wind'?.038:.004)),release=Math.min(1,(duration-t)/.022);
  const env=attack*release*(kind==='swell'?Math.sin(Math.PI*q)**.8:kind==='wind'?Math.sin(Math.PI*q):Math.exp(-q*(kind==='ugh'?2.3:5.2)));
  const filtered=kind==='ugh'?low*2.6+Math.sin(phase)*.18:kind==='thud'?low*2.2+n*.15:kind==='wind'?(low-slow)*2.4:kind==='swell'?(low-slow)*2.2+n*.13:n*.38+(low-slow)*1.35;
  a[i]=Math.max(-.95,Math.min(.95,env*(noise*filtered+(1-noise)*Math.sin(phase))));
 }
 return b;
}
