// A voiced, descending three-part cackle with a low detuned layer.
export function synthesizeSkullLaugh(ctx){
 const rate=ctx.sampleRate,duration=1.65,buffer=ctx.createBuffer(1,Math.ceil(rate*duration),rate);
 const out=buffer.getChannelData(0);
 for(let i=0;i<out.length;i++){
  const t=i/rate;let v=0;
  for(let n=0;n<4;n++){
   const u=t-n*.29;if(u<0||u>.42)continue;
   const env=Math.min(1,u/.018)*Math.exp(-u*7)*Math.min(1,(.42-u)/.07);
   const phase=2*Math.PI*((145-n*9)*u-48*u*u+1.7*Math.sin(2*Math.PI*8*u));
   let voice=0;
   for(let h=1;h<=14;h++){
    const form=Math.exp(-(((h*125-720)/430)**2))+.55*Math.exp(-(((h*125-1150)/350)**2));
    voice+=Math.sin(phase*h)*form/h;
   }
   v+=env*(voice*.65+Math.sin(phase*.5)*.18);
  }
  out[i]=Math.tanh(v)*.7;
 }
 return buffer;
}
