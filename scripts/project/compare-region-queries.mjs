// Isolate the repeated ready-cell check used by visibility rays and movement.
// Use the real scheduler with the same completed region flags as the worker.
import {strict as assert} from 'node:assert';
import {performance} from 'node:perf_hooks';
const versions=process.argv.slice(2);
if(versions.length!==2)throw Error('Pass two numbered builds or one build and source');
const original=globalThis.Worker;
globalThis.Worker=class{postMessage(){}terminate(){}};
try{
 const cases=[];
 for(const version of versions){
  const base=version==='source'?'../../':'../../dist/'+version+'/Wildbound-win32-x64/resources/app/';
  const {railwayStream,streamRegion,stopRailwayStream}=await import(base+'src/railway-stream.mjs');
  const t={design:{width:16000,height:9600,wildLands:true},viewZoom:1};
  const s=railwayStream(t);
  for(let i=0;i<4;i++)s.ready.set('region:surface:'+i+':0',true);
  for(let i=0;i<128;i++)s.ready.set('image:'+i,{width:256,height:256});
  const times=[];
  cases.push({version,times,close:()=>stopRailwayStream(t),run(){
   let ready=0;
   const start=performance.now();
   for(let i=0;i<200000;i++)if(streamRegion(t,i*4%6400,800,100))ready++;
   const end=performance.now();
   assert.equal(ready,200000);
   assert.equal(s.queue.size,0);
   times.push(end-start);
  }});
 }
 for(let i=0;i<13;i++){
  for(const c of cases)c.run();
  cases.reverse();
 }
 for(const c of cases.reverse()){
  const times=c.times.slice(2).sort((a,b)=>a-b);
  console.log(c.version,'200000 probes in ms',JSON.stringify({median:times[5],worst:times.at(-1)}));
  c.close();
 }
}finally{if(original===undefined)delete globalThis.Worker;else globalThis.Worker=original;}
