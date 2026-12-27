// Original short animal foley, not music. Two throat pulses from a rasping
// low formant and filtered noise with smooth envelopes; deterministic buffer.
export function synthesizeBullywugCroak(ctx){
 const sr=ctx.sampleRate||44100,length=Math.round(sr*.73),buffer=ctx.createBuffer(1,length,sr),data=buffer.getChannelData(0);let seed=0x37ac42b9,noise=0,phase=0;
 for(let i=0;i<length;i++){const t=i/sr;seed=(Math.imul(seed,1664525)+1013904223)>>>0;noise=noise*.94+(seed/4294967296*2-1)*.06;
  const part=t<.33?t:t-.37;if(part<0||part>.31){data[i]=0;continue;}
  const env=Math.min(1,part/.035)*Math.max(0,1-part/.31)**.65;const wobble=Math.sin(t*2*Math.PI*24);const hz=83+35*Math.exp(-part*12)+wobble*5;phase+=2*Math.PI*hz/sr;
  const throat=Math.tanh((Math.sin(phase)+.39*Math.sin(phase*2+1)+.15*Math.sin(phase*3))*1.4),rasp=.48+.52*Math.max(0,Math.sin(phase*1.03));data[i]=env*(throat*.58+noise*rasp*.42)*(t<.33?.62:.49);
 }
 return buffer;
}
