export function synthesizePoolBoard(context){
 const rate=context.sampleRate;
 const buffer=context.createBuffer(1,Math.ceil(rate*.42),rate);
 const samples=buffer.getChannelData(0);
 for(let i=0;i<samples.length;i++){
  const time=i/rate;
  const phase=2*Math.PI*(102*time+132*(1-Math.exp(-14*time))/14);
  const taper=Math.min(1,time*410,(.42-time)*34);
  const spring=(Math.sin(phase)+.29*Math.sin(phase*2.13)+.12*Math.sin(phase*3.27))*Math.exp(-11*time);
  const tap=Math.sin(time*2*Math.PI*306)*Math.exp(-100*time);
  samples[i]=(.6*spring+.17*tap)*taper;
 }
 return buffer;
}
