// Five short, original stair-footstep contacts. One bounded reusable PCM
// buffer avoids timers, multiple voices, asset fetches, and stray portal tones.
export const STAIR_STEP_CUE={up:'stairsUp',down:'stairsDown'};
export function stairStepOnsets(direction){
 return direction==='down'?[.014,.128,.24,.35,.474]:[.014,.15,.29,.426,.574];
}
export function synthesizeStairSteps(ctx,direction='up'){
 const onsets=stairStepOnsets(direction),rate=ctx.sampleRate,down=direction==='down';
 const length=onsets.at(-1)+.10,b=ctx.createBuffer(1,Math.ceil(length*rate),rate),out=b.getChannelData(0);
 let seed=down?0x91b7cc87:0x40eeda99;
 const noise=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1;};
 for(const [step,start] of onsets.entries()){
  let low=0,previous=0,peakScale=(down?.97:.86)*[.91,1,.92,.96,.88][step];
  const n=Math.ceil(.092*rate),offset=Math.round(start*rate);
  for(let i=0;i<n&&offset+i<out.length;i++){
   const t=i/rate,r=noise();low+=(r-low)*.085;
   const crispy=r-previous;previous=r;
   const attack=Math.min(1,t/.004),heel=Math.exp(-t/(down?.017:.015)),toe=Math.exp(-Math.abs(t-.023)/.009);
   // Dull sole impact, dry stone grit, tiny toe contact; resonance dies
   // within one tap, with no pitched note or sustained whistle.
   const body=(Math.sin(2*Math.PI*(down?105:123)*t)*Math.exp(-t/.009)+low*.8)*.43;
   const grit=(r*.22+crispy*.115)*heel;
   out[offset+i]+=peakScale*attack*(body*heel+grit+low*.31*toe)*Math.max(0,1-t/.092);
  }
 }
 let peak=0;for(const x of out)peak=Math.max(peak,Math.abs(x));
 const scale=peak>0?Math.min(1,.74/peak):1;for(let i=0;i<out.length;i++)out[i]*=scale;
 return b;
}
export function hogwartsStairCue(port){
 // A ladder/trapdoor or magical passage is not an ordinary staircase.
 if(!['steps','spiral'].includes(port?.style)&&!['loft-up','loft-return'].includes(port?.id))return 'portal';
 return /(^|-)down$/.test(port.id)||port.id==='loft-return'||/^descend|^climb down/i.test(port.label||'')?'stairsDown':'stairsUp';
}
