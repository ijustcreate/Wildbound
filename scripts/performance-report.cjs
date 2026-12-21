// node scripts/performance-report.cjs [before-number after-number]
// Input labels bench-N-1 through bench-N-3 from verify-direct-areas.cjs.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
process.chdir(path.resolve(__dirname,'..'));
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const area='test-output/direct-areas/',out='docs/performance/';
const median=a=>{const s=a.slice().sort((a,b)=>a-b);return (s[(s.length-1)>>1]+s[s.length>>1])/2};
const stats=a=>{
 assert(a.length&&a.every(x=>Number.isFinite(x)&&x>=0));
 const s=a.slice().sort((a,b)=>a-b),n=s.length;
 const mean=a=>a.reduce((x,y)=>x+y)/a.length,tail=f=>1000/mean(s.slice(-Math.ceil(n*f)));
 return {median:median(s),mean:mean(s),p95:s[Math.ceil(.95*n)-1],p99:s[Math.ceil(.99*n)-1],worst:s.at(-1),
 over:[33,50,100].map(t=>s.filter(x=>x>t).length),fps:1000/mean(s),low:tail(.01),pointOne:n>=1000?tail(.001):null};
};
function batch(v){
 return [1,2,3].map(i=>{
  const r=read(area+'bench-'+v+'-'+i+'/report.json');
  assert.equal(r.version,'alphav0.'+v);
  assert(r.muted&&!r.errors.length&&!r.without&&!r.experiment&&r.areas.length===4);
  return r;
 });
}
function compare(a,b){
 return b[0].areas.map(({name})=>{
  let context;
  const results=[a,b].map(runs=>{
   const samples=runs.map(r=>{
    const {canvas,players,enemies,zoom,shadows,room,from,frames,distance,coldDraw,actorMsPerFrame,idleHits,idleCalls,samples,outlines}=r.areas.find(s=>s.name===name);
    const settings={canvas,players,enemies,zoom,shadows,room,from,frames,cpu:r.hardware.cpu,electron:r.hardware.electron};
    context??=settings;assert.deepEqual(settings,context);
    assert(distance>15&&frames===samples.draw.length&&frames===samples.update.length);
    return {coldDraw,actorMsPerFrame,idleHits,idleCalls,samples,outlines,distance};
   });
   const draw=stats(samples.flatMap(r=>r.samples.draw));
   return {draw,update:stats(samples.flatMap(r=>r.samples.update)),runs:samples,
    actors:median(samples.map(r=>r.actorMsPerFrame)),cold:Math.max(...samples.map(r=>r.coldDraw))};
  });
  const [before,after]=results,gain=100*(1-after.draw.median/before.draw.median);
  return {name,context,before,after,gain,regression:gain< -5||after.draw.p95>before.draw.p95*1.05};
 });
}
function main(){
 const [a=157,b=158]=process.argv.slice(2).map(Number);
 const first=batch(a),last=batch(b),scenes=compare(first,last);
 console.table(scenes.map(({name,before,after,gain,regression})=>({name,before:before.draw.median,after:after.draw.median,gain,regression})));
 if(scenes.some(s=>s.regression))process.exitCode=2;
 if(a!==157||b!==158)return;
 const variants=['direct','poses','cache'].map(k=>{
  const r=read(area+'isolate-'+k+'/report.json');
  assert(r.muted&&r.without===k&&!r.errors.length&&r.overrides.length===r.expectedOverrides.length);
  return Object.fromEntries(r.areas.map(s=>[s.name,s.draw.median]));
 });
 const latest=compare(last,batch(159));
 const files=[area+'alpha158/hogwarts-foreground-120.json',area+'original-158.json',area+'original-159.json',
  ...['158-1','159-2','158-2','158-3','159-3'].map(tag=>area+'walk-'+tag+'.json')];
 const walks=files.map(file=>{
  const r=read(file),intervals=r.timestamps.slice(1).map((t,i)=>t-r.timestamps[i]);
  assert(r.muted&&!r.unfocused&&!r.errors.length&&r.frames===intervals.length&&Math.abs(stats(intervals).fps-r.fps)<.001);
  assert(r.canvas.join('x')==='1762x938'&&r.shadows&&r.zoom===1&&r.travel>32&&file.includes(r.version.slice(-3)));
  const trace=r.samples.slice(1).map(s=>[s.sim,s.draw,s.memory.heap]);
  return {v:r.version.slice(-3),frames:r.frames,stats:stats(intervals),startup:r.startup,intervals,trace,
   sim:stats(trace.map(t=>t[0])).median,draw:stats(trace.map(t=>t[1])).median};
 });
 const profile=read(area+'profile/hogwarts.cpuprofile'),counts=new Map();
 for(const {callFrame:c,hitCount:h} of profile.nodes)if(c.url.includes('/src/')){
  const key=c.url.split('/').pop()+' · '+(c.functionName||'anonymous')+' L'+(c.lineNumber+1);
  counts.set(key,(counts.get(key)||0)+h);
 }
 const cpu=[...counts].sort((a,b)=>b[1]-a[1]).slice(0,5);
 const geometry=read('test-output/castle-checks.json');
 geometry.med=[0,1].map(i=>median(geometry.rows.map(pair=>pair[i])));
 const data={scenes,latest,walks,variants,cpu,geometry,hardware:last[0].hardware,gpu:last[0].gpu};
 const png=file=>'data:image/png;base64,'+fs.readFileSync(file).toString('base64');
 const images=Object.fromEntries(scenes.map(s=>[s.name,[157,158,159].map(v=>png(area+'bench-'+v+'-1/'+s.name+'.png'))]));
 images.walk=files.map((file,i)=>png(i?file.replace('.json','.png'):area+'alpha158/hogwarts.png'));
 fs.mkdirSync(out,{recursive:true});
 fs.writeFileSync(out+'index.html',fs.readFileSync('scripts/performance-report.html','utf8').replace('/*DATA*/',()=>JSON.stringify(data)).replace('/*IMAGES*/',()=>JSON.stringify(images)));
 console.log(walks.map(w=>w.stats),variants,cpu);
}
if(require.main===module)main();
module.exports={stats,compare};
