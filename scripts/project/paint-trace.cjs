// Read an Electron content trace from scripts/paint-lab.cjs --trace.
// Attribute durations to the union of the marked windows. Native event
// families nest, so their totals must never be added as separate costs.
const fs=require('node:fs');
function analyzePaintTrace(events){
 const starts=new Map(),ranges=[];
 for(const e of events.filter(e=>e.name?.startsWith('Wildbound.paint.')).sort((a,b)=>a.ts-b.ts)){
   const [, , label,renderer,frame]=e.name.split('.');
   if(+frame<0)continue;
   const key=renderer+':'+frame;
   if(label==='start')starts.set(key,{renderer,frame,start:e.ts});
   const r=starts.get(key);
   if(!r)continue;
   if(label==='submitted')r.submit=e.ts;
   if(label==='end'&&r.submit>=r.start&&e.ts>=r.submit)ranges.push({...r,end:e.ts});
 }
 if(!ranges.length)throw Error('No complete measured paint ranges');
 const spans=events.filter(e=>e.ph==='X'&&e.dur>0).sort((a,b)=>a.ts-b.ts);
 const groups=new Map(),stats=[];
 for(const range of ranges){
   const {renderer,frame,start,submit,end}=range;
   stats.push({renderer,frame,submissionMs:(submit-start)/1000,readbackMs:(end-submit)/1000});
   for(const phase of ['submit','readback']){
     const [a,b]=phase==='submit'?[start,submit]:[submit,end];
     for(const e of spans){
       if(e.ts>=b)break;
       if(e.ts+e.dur<=a)continue;
       const name=e.name,key=[renderer,phase,e.pid,e.tid,name].join('|');
       let g=groups.get(key);
       if(!g)groups.set(key,g={renderer,phase,pid:e.pid,tid:e.tid,name,calls:0,us:0,until:0});
       const left=Math.max(g.until,a,e.ts),right=Math.min(b,e.ts+e.dur);
       g.us+=Math.max(0,right-left);
       g.until=Math.max(g.until,right);
       g.calls+=+(e.ts>=a);
     }
   }
 }
 const native=[...groups.values()].sort((a,b)=>b.us-a.us).map(({us,until,...g})=>({...g,ms:us/1000}));
 return {stats,native};
}
if(require.main===module){
 const file=process.argv[2],trace=JSON.parse(fs.readFileSync(file,'utf8'));
 const result=analyzePaintTrace(trace.traceEvents||trace);
 fs.writeFileSync(file+'.summary.json',JSON.stringify(result,null,2));
 console.table(result.stats);
 for(const phase of ['submit','readback'])console.table(result.native.filter(r=>r.phase===phase).slice(0,15));
}
module.exports=analyzePaintTrace;
