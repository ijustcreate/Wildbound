const {scenes}=require('./desktop-report.cjs');
const analyze=require('../../tests/summarize-gameplay.cjs');
const fs=require('node:fs');
function budget(r){
 const report=analyze(r);
 const frames=r.samples.slice(1).map((s,i)=>{
  const prev=r.samples[i];
  // A terrain worker delivery between draws can change world counts even
  // when every wrapped game.update saw zero new records.
  const growth=s.memory?.records-prev.memory?.records;
  // An end-to-end draw interval starts with the *previous* callback's
  // remaining work. The gap between callbacks may include browser work.
  const tail=prev.callbackEnd-prev.end,between=s.callbackStart-prev.callbackEnd;
  const lead=s.start-s.callbackStart-s.sim;
  return {...s,tail,between,lead,ms:s.end-prev.end,recordGrowth:Number.isFinite(growth)?Math.max(0,growth):null};
 });
 const round=n=>+n.toFixed(2);
 const summarise=a=>{
  const mean=k=>a.reduce((n,s)=>n+(s[k]||0),0)/a.length;
  const ms=mean('ms'),subjects=mean('subjects');
  // A median can hide entire camera pans or catch-up bursts. Keep every
  // interval and ask how many would still miss even with free subject draws.
  const remaining=a.filter(s=>s.ms-(s.subjects||0)>1000/60).length;
  const growth=a.map(s=>s.recordGrowth).filter(Number.isFinite);
  const callback=a.every(s=>Number.isFinite(s.tail+s.between+s.lead)&&s.tail>=0&&s.between>=0);
  return {fps:round(1000/ms),ms:round(ms),p95:round(a.map(s=>s.ms).sort((a,b)=>a-b)[Math.ceil(a.length*.95)-1]),
   maxRecordGrowth:growth.length?Math.max(...growth):null,
   growthFrames:growth.length?growth.filter(n=>n>0).length:null,
   frames:a.length,late:a.filter(s=>s.ms>1000/60).length,
   noUpdate:a.filter(s=>s.ticks===0).length,lateWithoutSubjects:remaining,
   draw:round(mean('draw')),actors:round(subjects),ground:round(mean('ground-stations-track')),
   map:a[0].mapCalls===undefined?null:round(mean('mapMs')),sim:round(mean('sim')),ticks:round(mean('ticks')),
   mapPeak:a[0].mapCalls===undefined?null:round(Math.max(...a.map(s=>s.mapMs||0))),
   perTick:mean('ticks')?round(mean('sim')/mean('ticks')):null,gap:round(ms-mean('draw')-mean('sim')),
   beforeDraw:callback?round(mean('lead')):null,afterDraw:callback?round(mean('tail')):null,
   betweenCallbacks:callback?round(mean('between')):null,
   halfSubjectsMs:round(ms-subjects/2),zeroSubjectsMs:round(ms-subjects),end:a.at(-1).memory};
 };
 const updated=frames.filter(s=>s.ticks>0),still=frames.filter(s=>s.ticks===0);
 return {all:summarise(frames),updated:updated.length?summarise(updated):null,withoutUpdate:still.length?summarise(still):null,
  thirds:[0,1,2].map(i=>summarise(frames.slice(Math.floor(i*report.frames/3),Math.floor((i+1)*report.frames/3))))};
}
if(require.main===module)for(const file of process.argv.slice(2)){
 const rows=[];
 for(const [scene,path] of file.endsWith('.json')?[[file,file]]:scenes.map(([name,id])=>[name,file+'/test-output/gameplay-fps-'+id+'.json'])){
  const result=budget(JSON.parse(fs.readFileSync(path,'utf8')));
  const show=k=>result.thirds.map(v=>v[k]).join('/');
  const {end,...all}=result.all;
  rows.push({scene,...all,fps3:show('fps'),draw3:show('draw'),sim3:show('sim')});
 }
 console.table(rows);
}
module.exports=budget;
