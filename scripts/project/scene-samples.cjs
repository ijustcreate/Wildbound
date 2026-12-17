// Attribute the sampled interval to each distinct stack frame and to the
// immediate callers beneath drawTrainScene. Inclusive times can overlap.
// Like slow-frames.cjs, the renderer origin approximates profiler start.
const fs=require('node:fs');
function aggregate(report,profile){
 const {origin,timestamps,frames}=report;
 if(report.error||!Number.isFinite(origin)||!(frames>0)||timestamps?.length!==frames+1||
   !timestamps.every((t,i)=>Number.isFinite(t)&&(!i||t>timestamps[i-1]))||
   !profile.samples?.length||profile.samples.length!==profile.timeDeltas?.length)
  throw Error('Missing profile clock or invalid interval');
 const nodes=new Map(),parents=new Map();
 for(const {id,callFrame:f,children} of profile.nodes){
  nodes.set(id,{name:f.functionName,label:(f.functionName||'(anonymous)')+' '+f.url.split('/').at(-1)+':'+(f.lineNumber+1)});
  for(const c of children||[])parents.set(c,id);
 }
 const direct=new Map(),self=new Map(),inclusive=new Map();
 let time=origin,covered=0;
 for(const [i,id] of profile.samples.entries()){
  const prev=time;
  time+=profile.timeDeltas[i]/1000;
  const ms=Math.min(time,timestamps.at(-1))-Math.max(prev,timestamps[0]);
  if(!(ms>0))continue;
  covered+=ms;
  const add=(map,key)=>map.set(key,(map.get(key)||0)+ms);
  const seen=new Set(),ancestry=new Set();
  let child;
  for(let n=id;n!=null;n=parents.get(n)){
   if(!nodes.has(n)||ancestry.has(n))throw Error('Invalid stack');
   ancestry.add(n);
   const {label,name}=nodes.get(n);
   if(n===id)add(self,label);
   if(name==='drawTrainScene')add(direct,child||'(scene itself)');
   if(!seen.has(label)){add(inclusive,label);seen.add(label);}
   child=label;
  }
 }
 if(!covered)throw Error('No gameplay samples');
 const top=map=>[...map].sort((a,b)=>b[1]-a[1]).slice(0,24)
  .map(([fn,ms])=>({fn,msPerInterval:+(ms/frames).toFixed(2)}));
 return {covered,elapsed:timestamps.at(-1)-timestamps[0],direct:top(direct),self:top(self),inclusive:top(inclusive)};
}
module.exports=aggregate;
if(require.main===module)for(const file of process.argv.slice(2)){
 const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
 const r=read(file),{covered,elapsed,...tables}=aggregate(r,read(file+'.cpuprofile'));
 console.log(file,r.diagnosticHidden?'Hidden diagnostic':'Renderer profile',{covered,elapsed});
 for(const [name,rows] of Object.entries(tables)){console.log(name);console.table(rows);}
}
