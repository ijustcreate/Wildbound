// Original short metallic coin impacts, not a melody or a sampled recording.
export function synthesizeGoldPickup(ctx){
 const rate=ctx.sampleRate||44100,b=ctx.createBuffer(1,Math.ceil(rate*.30),rate),a=b.getChannelData(0);
 const strikes=[[0,1],[.047,.78],[.092,.66],[.136,.45]];
 let seed=12391;
 for(let i=0;i<a.length;i++){
  let v=0,t=i/rate;
  seed=(1664525*seed+1013904223)>>>0;const noise=seed/4294967296-.5;
  for(const [at,gain] of strikes){
   const w=t-at;if(w<0)continue;
   const env=Math.min(1,w/.0014)*Math.exp(-w*33)*gain;
   v+=env*(.21*Math.sin(2*Math.PI*2287*w)+.15*Math.sin(2*Math.PI*3511*w)+.10*Math.sin(2*Math.PI*5273*w)+.22*noise*Math.exp(-w*130));
  }
  a[i]=Math.max(-1,Math.min(1,v));
 }
 return b;
}
