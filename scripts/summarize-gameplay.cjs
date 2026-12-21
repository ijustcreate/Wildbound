// Compare captures from scripts/gameplay-fps.cjs without running another game.
const fs=require('node:fs');
const round=x=>Math.round(x*100)/100;
const mean=values=>values.reduce((sum,v)=>sum+v,0)/values.length;
function summary(report){
 const {samples,muted,diagnosticHidden,unfocused,errors}=report;
 if(!muted||(!diagnosticHidden&&unfocused)||errors?.length||!(samples?.length>=4))
  throw Error(report.failure||report.error||'Incomplete, unfocused or unmuted capture');
 if((report.scenario?.split||report.scenario?.regional)&&samples.some(s=>s.views!==2))
  throw Error('The distant pair did not retain both views for the full sample');
 if(samples.some((s,i)=>!s.memory||!Number.isFinite(s.end)||(i&&s.end<=samples[i-1].end)))
  throw Error('Missing memory snapshot or invalid frame order');
 const costs=['sim','setup','props','terrain','ground-stations-track','subjects','effects-hud'];
 const intervals=samples.slice(1).map((s,i)=>({
  ...s,ms:s.end-samples[i].end,
  added:(s.memory.records??0)-(samples[i].memory.records??0),
 }));
 function segment(rows){
  const byTime=rows.map(r=>r.ms).sort((a,b)=>a-b);
  const values=k=>rows.map(s=>s[k]).filter(Number.isFinite);
  const avg=k=>values(k).length?round(mean(values(k))):null;
  return {
   intervals:rows.length,fps:round(1000/mean(byTime)),p95:round(byTime[Math.ceil(byTime.length*.95)-1]),
   worst:round(byTime.at(-1)),mapMs:avg('mapMs'),drawMs:avg('draw'),simMs:avg('sim'),
   records:rows.at(-1).memory.records??0,readyMiB:round((rows.at(-1).memory.readyBytes||0)/1048576),
   explored:rows.at(-1).memory.explored,heapMiB:round(rows.at(-1).memory.heap/1048576)||null,
  };
 }
 const third=Math.floor(intervals.length/3);
 const rankedMs=costs.map(k=>[k,round(mean(intervals.map(s=>s[k]??0)))])
  .sort((a,b)=>b[1]-a[1]);
 return {
  version:report.version,canvas:report.canvas,minViews:report.minViews,hidden:!!diagnosticHidden,
  rankedMs,thirds:[segment(intervals.slice(0,third)),segment(intervals.slice(third,third*2)),segment(intervals.slice(third*2))],
  recordGrowth:intervals.filter(s=>s.added>0).length,
  slowest:intervals.reduce((a,b)=>a.ms>b.ms?a:b).memory.streamJob,
 };
}
module.exports={summary};
if(require.main===module)for(const file of process.argv.slice(2)){
 try{console.log(JSON.stringify({file,...summary(JSON.parse(fs.readFileSync(file,'utf8')))},null,2));}
 catch(error){console.error(file,error.message);process.exitCode=1;}
}
