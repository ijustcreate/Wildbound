// Hidden windows have different presentation and scheduling costs. Never
// convert these intervals to FPS or mix them into the desktop acceptance run.
const fs=require('node:fs');
function inspect(r,profile){
 if(r.error)throw Error(r.error);
 if(!r.diagnosticHidden||!r.muted||r.screen!=='play'||r.errors?.length||
    r.positions?.length!==2||!r.shadows||r.canvas?.join('x')!=='1762x938'||
    r.samples?.length!==r.frames+1||!r.frames)throw Error('Incomplete two-player diagnostic');
 const frames=r.samples.slice(1);
 const summary=(key,values)=>{
  if(values.some(v=>!Number.isFinite(v)))throw Error('Missing '+key);
  values.sort((a,b)=>a-b);
  const at=q=>+values[Math.ceil(q*values.length)-1].toFixed(2);
  return {stage:key,median:at(.5),p95:at(.95),peak:at(1)};
 };
 const stages=['sim','draw','subjects','terrain','ground-stations-track','mapMs'].map(k=>summary(k,frames.map(f=>f[k])));
 stages.push(summary('gap',frames.map((f,i)=>f.end-r.samples[i].end-f.draw-f.sim)));
 // A boss entrance can move the camera while the fixed simulation clock
 // stands still. Preserve all intervals above and break down both costs.
 const phases=[];
 if(frames.every(f=>Number.isInteger(f.ticks)&&f.ticks>=0)){
  for(const active of [true,false]){
   const group=frames.filter(f=>(f.ticks>0)===active);
   if(!group.length)continue;
   const median=k=>summary(k,group.map(f=>f[k])).median;
   phases.push({phase:active?'updated':'no update',frames:group.length,
    ticks:group.reduce((n,f)=>n+f.ticks,0),draw:median('draw'),subjects:median('subjects'),
    map:median('mapMs'),sim:median('sim')});
  }
 }
 const actors=Object.entries(r.actors||{}).map(([actor,d])=>({actor,calls:d.calls,misses:d.idleMiss,hits:d.idleHits,poseHits:d.poseHits,
   shadowCalls:d.shadowCalls,shadowMs:d.shadowMs==null?undefined:+d.shadowMs.toFixed(1),ms:+d.ms.toFixed(1)})).sort((a,b)=>b.ms-a.ms);
 const hotspots=new Map();
 for(const n of profile?.nodes||[]){
  const f=n.callFrame;
  if(!f.url.includes('/src/')||!n.hitCount)continue;
  const key=f.url.split('/').at(-1)+' / '+f.functionName;
  hotspots.set(key,(hotspots.get(key)||0)+n.hitCount);
 }
 return {build:r.version,offscreen:r.offscreen??false,frames:r.frames,unfocused:r.unfocused,
  travel:r.travel,separation:r.maxDistance,streamStop:r.final?.streamStop??frames.find(f=>f.streamStop)?.streamStop,
  stages,phases,actors,hotspots:[...hotspots].sort((a,b)=>b[1]-a[1]).slice(0,12)};
}
module.exports=inspect;
if(require.main===module)for(const file of process.argv.slice(2)){
 const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
 const profile=file+'.cpuprofile';
 const {stages,phases,actors,hotspots,...context}=inspect(read(file),fs.existsSync(profile)?read(profile):null);
 console.log(file,'Hidden diagnostic, milliseconds only',context);
 console.table(stages);
 if(phases.length)console.table(phases);
 if(actors.length)console.table(actors.slice(0,14));
 if(hotspots.length)console.table(hotspots.map(([painter,selfSamples])=>({painter,selfSamples})));
}
