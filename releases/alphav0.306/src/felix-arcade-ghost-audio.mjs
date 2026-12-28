// Original one-shot foley; no notes, melodies, external recordings or loops.
// [seconds, resonance start/end (Hz), noise blend, peak gain, texture]
export const GHOST_CUES=Object.freeze({
 'maze-dot-a':[.092,1420,1320,.24,.105,'coin'],
 'maze-dot-b':[.096,1530,1415,.24,.105,'coin'],
 'maze-ward':[.3,280,1200,.91,.105,'swell'],
 'maze-spirit':[.16,680,180,.84,.12,'thud'],
 'maze-fruit':[.095,1100,340,.81,.10,'tick'],
 'maze-caught':[.32,230,76,.84,.16,'ugh'],
 'maze-clear':[.39,170,980,.94,.11,'swell'],
 'maze-menu':[.065,480,240,.85,.07,'tick'],
 'maze-portal':[.4,340,2250,.68,.09,'portal'],
 'maze-step-a':[.084,190,112,.94,.072,'step'],
 'maze-step-b':[.091,220,125,.92,.073,'step'],
 'maze-step-c':[.079,174,118,.95,.069,'step'],
 'maze-haunt-far':[.245,228,154,.94,.058,'haunt'],
 'maze-haunt-near':[.288,213,136,.94,.103,'haunt'],
 'maze-haunt-close':[.337,198,116,.94,.16,'haunt']
});
export const GHOST_SOUND_IDS=Object.freeze(Object.keys(GHOST_CUES));
export function ghostSoundBuffer(ctx,id){
 const recipe=GHOST_CUES[id];if(!recipe)return null;
 const [duration,start,end,noise,,kind]=recipe,rate=ctx.sampleRate||44100,b=ctx.createBuffer(1,Math.ceil(duration*rate),rate),a=b.getChannelData(0);
 let seed=0x6a2bd4e1^id.length,low=0,slow=0,phase=0;
 for(let i=0;i<a.length;i++){
  const t=i/rate,q=t/duration;seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;const n=(seed>>>0)/2147483648-1;
  const hz=start*Math.pow(end/start,q);low+=(n-low)*Math.min(.5,hz/rate*6.283);slow+=(low-slow)*.011;phase+=6.283*hz/rate;
  if(kind==='portal'){const swell=Math.sin(Math.PI*q)**1.25,tail=Math.min(1,(duration-t)/.085),breath=(low-slow)*1.35,glints=(n-low)*.13*(.5+.5*Math.sin(phase*.37)**2);a[i]=Math.max(-.8,Math.min(.8,swell*tail*(breath+glints+.16*Math.sin(phase)*Math.sin(Math.PI*q))));continue;}
  // A short inharmonic metal strike with a muted edge transient: a single
  // coin pickup, not a musical phrase. Keep the attack and ending silent.
  if(kind==='coin'){const env=Math.min(1,t/.0025)*Math.min(1,(duration-t)/.017),ring=Math.exp(-q*4.2),tick=Math.exp(-q*23);a[i]=Math.max(-.88,Math.min(.88,env*(ring*(.55*Math.sin(phase)+.23*Math.sin(phase*1.47)+.11*Math.sin(phase*2.13))+.28*tick*(n-low))));continue;}
  // Hollow wind with a low formant and a soft breath envelope. Three distance
  // recipes are deliberately quieter and shorter further away.
  if(kind==='haunt'){const env=Math.sin(Math.PI*q)**1.5*Math.min(1,(duration-t)/.026);a[i]=Math.max(-.8,Math.min(.8,env*((low-slow)*2.4+(n-low)*.06+Math.sin(phase)*.12*(.7+.3*Math.sin(Math.PI*q)))));continue;}
  if(kind==='pebble'||kind==='step'){const envelope=Math.min(1,t/(kind==='step'?.006:.009))*Math.min(1,(duration-t)/.018)*Math.exp(-q*3.5); const texture=kind==='step'?low*2.3+(low-slow)*.42:(low-slow)*1.2+Math.sin(phase)*.16;a[i]=Math.max(-.8,Math.min(.8,envelope*texture));continue;}
  const attack=Math.min(1,t/(kind==='swell'||kind==='wind'?.038:.004)),release=Math.min(1,(duration-t)/.022);
  const env=attack*release*(kind==='swell'?Math.sin(Math.PI*q)**.8:kind==='wind'?Math.sin(Math.PI*q):Math.exp(-q*(kind==='ugh'?2.3:5.2)));
  const filtered=kind==='ugh'?low*2.6+Math.sin(phase)*.18:kind==='thud'?low*2.2+n*.15:kind==='wind'?(low-slow)*2.4:kind==='swell'?(low-slow)*2.2+n*.13:n*.38+(low-slow)*1.35;
  a[i]=Math.max(-.95,Math.min(.95,env*(noise*filtered+(1-noise)*Math.sin(phase))));
 }
 return b;
}
