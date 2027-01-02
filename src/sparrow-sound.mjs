// Short sparrow calls and feather rustles, generated once per mixer sample rate.
const phrases=[
 [[0,.091,3180,4690,3610,1],[.126,.067,3560,4220,2950,.62]],
 [[0,.115,2850,4400,3220,.94]],
 [[0,.061,3860,4750,3960,.74],[.104,.105,3100,4480,2780,1],[.31,.062,3630,4290,3460,.46]],
];
export function sparrowSound(ctx,key){
 const rate=ctx.sampleRate,wing=key==='sparrow-wings';
 const buffer=ctx.createBuffer(1,Math.ceil(rate*(wing ? .78 : .41)),rate);
 const data=buffer.getChannelData(0);
 let seed=15371;
 function noise(){
  seed=seed*16807%2147483647;
  return seed/1073741823.5-1;
 }
 if(!wing){
  for(const [at,length,start,crest,end,level] of phrases[Number(key.at(-1))]){
   let phase=0;
   for(let i=0;i<rate*length;i++){
    const t=i/rate,u=t/length;
    const hz=u<.36?start+(crest-start)*Math.sin(u/.36*Math.PI/2):crest+(end-crest)*((u-.36)/.64)**1.35;
    phase+=2*Math.PI*(hz+82*Math.sin(2*Math.PI*37*t)+noise()*28)/rate;
    const envelope=Math.sin(Math.PI*u)**.72*(1-u*.38);
    data[Math.round(at*rate)+i]=level*envelope*(.62*Math.sin(phase)+.10*Math.sin(2*phase)+.034*noise());
   }
  }
 }else{
  // Staggered downstrokes match the five birds' takeoff delays. A short
  // brighter upstroke follows each rush of air and fades as they climb.
  const pole=hz=>1-Math.exp(-2*Math.PI*hz/rate);
  const low=pole(280),mid=pole(1580),high=pole(6200);
  for(let bird=0;bird<5;bird++){
   let bass=0,body=0,air=0;
   for(let i=0;i<rate*.55;i++){
    const t=i/rate,u=t*(5.4+bird*.17)%1,n=noise();
    bass+=low*(n-bass);body+=mid*(n-body);air+=high*(n-air);
    const down=Math.exp(-(((u-.23)/.157)**2)),up=Math.exp(-(((u-.72)/.122)**2));
    const env=Math.min(1,t/.012)*(1-t/.55)**1.4;
    data[Math.round(bird*.052*rate)+i]+=env*((body-bass)*(.93*down+.29*up)+(air-body)*(.23*down+.19*up));
   }
  }
  let peak=0;
  for(const value of data)peak=Math.max(peak,Math.abs(value));
  for(let i=0;i<data.length;i++)data[i]*=.87/peak;
 }
 return buffer;
}

const calls=['sparrowChirp','sparrowPip','sparrowTrill'];
export function chirp(g,flock,point,dt){
 flock.callIn=(flock.callIn??(.7+Math.random()*2.2))-dt;
 if(flock.callIn>0)return;
 flock.callIn=3.4+Math.random()*5;
 flock.note=flock.note==null?Math.floor(Math.random()*3):(flock.note+1+Math.floor(Math.random()*2))%3;
 g.onSound?.(calls[flock.note],point);
}
export function flutter(g,flock,point){
 flock.callIn=2+Math.random()*3;
 g.onSound?.('sparrowWings',point);
}
