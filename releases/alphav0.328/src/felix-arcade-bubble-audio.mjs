// Original Bubble Burrow foley; no sampled recordings. A small cached mono
// buffer per event keeps the mixer cheap even when multiple bubbles pop.
const TAU=Math.PI*2, clamp=x=>Math.max(0,Math.min(1,x));
const cues={
 start:[.24,[[0,310,520,.11,.55],[.105,620,820,.12,.5]],.04],
 jump:[.115,[[0,220,540,.11,.85]],.07],
 drop:[.12,[[0,430,100,.11,.6]],.26],
 shot:[.115,[[0,480,810,.075,.64],[.032,760,400,.076,.28]],.18],
 trap:[.18,[[0,220,610,.10,.72],[.08,555,370,.095,.43]],.095],
 armor:[.125,[[0,720,250,.11,.66],[.010,1120,500,.072,.2]],.38],
 pop:[.092,[[0,245,91,.071,.56],[.008,810,180,.062,.20]],.72],
 chain:[.26,[[0,520,545,.083,.55],[.066,660,710,.082,.49],[.132,920,1100,.118,.49]],.045],
 escape:[.145,[[0,470,115,.14,.6],[.028,220,100,.098,.22]],.37],
 bounce:[.102,[[0,168,510,.096,.77],[.018,440,720,.071,.25]],.04],
 fireball:[.15,[[0,180,105,.135,.36]],.65],
 hit:[.18,[[0,165,61,.17,.60]],.55],
 relic:[.25,[[0,610,635,.105,.57],[.073,780,805,.1,.45],[.147,1030,1060,.10,.38]],.035],
 fruit:[.14,[[0,590,735,.071,.55],[.06,875,1080,.075,.44]],.025],
 'stage-clear':[.49,[[0,440,440,.12,.52],[.085,554,554,.13,.47],[.17,659,659,.15,.46],[.255,784,784,.20,.43],[.33,698,698,.14,.30]],.018],
 timeout:[.25,[[0,360,330,.095,.61],[.115,270,185,.128,.47]],.13],
 win:[.57,[[0,587,587,.14,.47],[.10,740,740,.14,.48],[.20,880,880,.15,.45],[.30,1175,1175,.24,.45],[.32,740,740,.20,.2]],.015],
 lose:[.36,[[0,440,345,.12,.57],[.10,320,200,.13,.5],[.215,180,72,.14,.43]],.13],
 step:[.045,[[0,180,110,.04,.2]],.62],
 'extra-life':[.25,[[0,488,533,.09,.58],[.07,730,795,.10,.45],[.15,980,1110,.10,.43]],.035],
};
export function bubbleSoundBuffer(ctx,id) {
 const recipe=cues[id?.replace(/^bubble-burrow:/,'')];if(!recipe)return null;
 const [duration,notes,noiseMix]=recipe,rate=ctx.sampleRate||44100;
 const buffer=ctx.createBuffer(1,Math.ceil(duration*rate),rate),samples=buffer.getChannelData(0);
 let seed=0x61f3a92e,slow=0,fast=0,peak=0;
 const lowCoef=1-Math.exp(-TAU*460/rate),highCoef=1-Math.exp(-TAU*5100/rate);
 const phases=notes.map(()=>0),noiseDecay=id.endsWith(':pop')?.016:id.endsWith(':step')?.012:.045;
 for(let i=0;i<samples.length;i++){
  const t=i/rate;seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;
  const random=(seed>>>0)/2147483648-1;slow+=lowCoef*(random-slow);fast+=highCoef*(random-fast);
  let pitched=0;for(let n=0;n<notes.length;n++){
   const [at,from,to,d,amp]=notes[n],u=t-at;
   if(u<0||u>=d)continue;
   const q=u/d;phases[n]+=TAU*(from*Math.pow(to/from,q))/rate;
   const p=phases[n],env=clamp(u/.0035)*clamp((d-u)/.015)*Math.exp(-q*1.8);
   pitched+=amp*env*(Math.sin(p)+.16*Math.sin(p*2.03)+.07*Math.sin(p*3.11));
  }
  const transient=clamp(t/.002)*Math.exp(-t/noiseDecay),grain=(fast-slow)*.85+slow*.57+(random-fast)*.15;
  const fade=clamp((duration-t)/.016);
  samples[i]=fade*(pitched*(1-noiseMix*.50)+grain*noiseMix*transient);
  peak=Math.max(peak,Math.abs(samples[i]));
 }
 const gain=.65/Math.max(.001,peak);for(let i=0;i<samples.length;i++)samples[i]*=gain;
 return buffer;
}
