export function synthesizeHolidayCarol(context){
 const rate=Math.min(context.sampleRate,24000),seconds=7.85;
 const buffer=context.createBuffer(1,Math.ceil(rate*seconds),rate);
 const data=buffer.getChannelData(0);
 // The two carolers hum a short, original phrase in thirds, closing in unison.
 const phrases=[
  [[0,62,.55],[.6,65,.55],[1.2,67,.8],[2.06,69,.57],[2.68,67,.54],[3.28,65,.82],[4.2,64,.58],[4.84,67,.52],[5.42,69,.58],[6.04,67,.57],[6.65,62,1.1]],
  [[.09,58,.52],[.66,62,.53],[1.32,64,.76],[2.15,65,.48],[2.77,64,.47],[3.37,62,.78],[4.28,60,.49],[4.93,64,.45],[5.51,65,.51],[6.15,64,.48],[6.71,62,1.04]],
 ];
 for(const [voice,phrase] of phrases.entries())for(const [start,note,length] of phrase){
  const hz=440*2**((note-69)/12)*(.999+voice*.003);
  for(let index=0;index<rate*length;index++){
   const t=index/rate,phase=2*Math.PI*hz*t+.22*Math.sin(t*(34+voice));
   const envy=Math.min(1,t/.09,(length-t)/.16)*(.83+.17*Math.sin(.8+Math.PI*t/length));
   const fundamental=Math.sin(phase),colors=.31*Math.sin(phase*2)+.14*Math.sin(phase*3)+.05*Math.sin(phase*5);
   data[Math.floor(start*rate)+index]+=(fundamental+colors)*envy*.22;
  }
 }
 return buffer;
}
