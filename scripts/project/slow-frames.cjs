// Offline only. Inspect archived profiles and reports without running the game.
const fs=require('node:fs');
const analyze=require('../../tests/summarize-gameplay.cjs');
function slowest(report,count=5){
 analyze(report);
 const frames=report.samples.slice(1).map((s,i)=>{
  const frame=s.end-report.samples[i].end;
  const mem=s.memory??{};
  const location=report.scenario?.train?s.railTravel:report.scenario?.home?s.routeTicks:undefined;
  const locationKey=report.scenario?.train?'trainTravel':'routeTick';
  const row={frame:i+1,[locationKey]:location,ms:frame,views:s.views,ticks:s.ticks,simulation:s.sim,
   draw:s.draw,subjects:s.subjects,ground:s['ground-stations-track'],terrain:s.terrain,map:s.mapMs,
   gap:frame-s.sim-s.draw,mobs:mem.enemies,effects:mem.effects,cells:mem.explored,queued:mem.queue};
  return row;
 });
 return frames.sort((a,b)=>b.ms-a.ms).slice(0,count).map(row=>Object.fromEntries(
   Object.entries(row).filter(([,n])=>Number.isFinite(n)).map(([k,n])=>[k,+n.toFixed(2)])));
}
function profileCosts(r,p){
 analyze(r);
 if(!Number.isFinite(r.origin)||!p.samples?.length||p.samples.length!==p.timeDeltas?.length)
  throw Error('Missing profile clock or sample data');
 // Approximate alignment. Profiler.start precedes the renderer clock query.
 const nodes=new Map(p.nodes.map(n=>[n.id,n.callFrame]));
 const self=new Map();
 let elapsed=0,total=0;
 for(const [i,id] of p.samples.entries()){
  const dt=p.timeDeltas[i]/1000;
  elapsed+=dt;
  const t=r.origin+elapsed;
  if(t<r.timestamps[0]||t>r.timestamps.at(-1))continue;
  const f=nodes.get(id);
  const key=(f.functionName||'(anonymous)')+' '+f.url.split('/').at(-1)+':'+(f.lineNumber+1);
  self.set(key,(self.get(key)||0)+dt);total+=dt;
 }
 if(!total)throw Error('CPU profile and gameplay intervals do not overlap');
 return Array.from(self,([fn,ms])=>({fn,ms:+ms.toFixed(1),share:+(ms/total*100).toFixed(2)}))
  .sort((a,b)=>b.ms-a.ms);
}
if(require.main===module){
 const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
 for(const file of process.argv.slice(2)){
  const report=read(file);
  console.log(file);
  console.table(slowest(report));
  if(fs.existsSync(file+'.cpuprofile'))console.table(profileCosts(report,read(file+'.cpuprofile')).slice(0,15));
 }
}
module.exports={slowest,profileCosts};
