const test=require('node:test');
const assert=require('node:assert/strict');
const inspect=require('../scripts/project/hidden-diagnostic.cjs');
const analyze=require('./summarize-gameplay.cjs');
const budget=require('../scripts/project/frame-budget.cjs');
const aggregate=require('../scripts/project/scene-samples.cjs');
test('profile costs exclude setup and teardown and count recursion once',()=>{
 const node=(id,functionName,children=[])=>({id,children,callFrame:{functionName,url:'scene.mjs',lineNumber:3}});
 const profile={nodes:[node(1,'drawTrainScene',[2]),node(2,'paint',[3]),node(3,'paint')],
  samples:[1,3,1],timeDeltas:[5000,13000,9000]};
 const report={origin:100,frames:2,timestamps:[110,115,120]};
 const result=aggregate(report,profile);
 assert.equal(result.covered,10);
 assert.deepEqual(result.direct.map(v=>v.msPerInterval),[4,1]);
 assert.deepEqual(result.inclusive.map(v=>v.msPerInterval),[5,4]);
 assert.throws(()=>aggregate({...report,origin:500},profile),/No gameplay samples/);
});
const report={diagnosticHidden:true,offscreen:true,unfocused:2,muted:true,screen:'play',errors:[],
 frames:1,canvas:[1762,938],shadows:true,positions:[[1,1],[40,1]],
 samples:[{end:20},{end:1020,sim:4,draw:16,subjects:9,terrain:2,'ground-stations-track':3,mapMs:1}]};
test('hidden measurements preserve the scheduling gap and never count as a foreground result',()=>{
 const result=inspect(report);
 assert.equal(result.stages.at(-1).median,980);
 assert.equal(result.unfocused,2);
 assert.equal(result.fps,undefined);
 assert.throws(()=>analyze({...report,unfocused:0}),/Hidden diagnostic/);
});
test('hidden diagnostics reject the wrong window, dimensions and broken frame records',()=>{
 for(const change of [{diagnosticHidden:false},{muted:false},{errors:['exception']},{canvas:[800,600]},{frames:2},{positions:[[1,1]]}]){
  assert.throws(()=>inspect({...report,...change}));
 }
});
test('camera-only draws remain in the totals alongside simulation frames',()=>{
 const [first,sample]=report.samples;
 const result=inspect({...report,frames:2,samples:[first,{...sample,ticks:0,sim:0},{...sample,ticks:4,end:1200,draw:80}]});
 assert.deepEqual(result.phases.map(p=>[p.phase,p.frames,p.ticks,p.draw]),[['updated',1,4,80],['no update',1,0,16]]);
 assert.equal(result.stages.find(s=>s.stage==='draw').peak,80);
});
test('foreground budget keeps zero-tick frames and counts residual misses per interval',()=>{
 const frames=[0,20,50,90].map((end,i)=>({end,draw:17,subjects:i===2?15:5,sim:i===2?0:2,ticks:i===2?0:1}));
 const data={frames:3,muted:true,screen:'play',errors:[],samples:frames};
 const result=budget(data);
 assert.equal(result.updated.frames,2);
 assert.equal(result.withoutUpdate.frames,1);
 assert.equal(result.all.noUpdate,1);
 assert.equal(result.all.late,3);
 assert.equal(result.all.betweenCallbacks,null);
 frames.forEach(s=>Object.assign(s,{start:s.end-s.draw,callbackStart:s.end-s.draw-s.sim-.25,callbackEnd:s.end+.5}));
 const {all}=budget(data);
 assert.equal(all.beforeDraw,.25);
 assert.equal(all.afterDraw,.5);
 assert.equal(all.betweenCallbacks,all.gap-.75);
 assert.equal(result.all.lateWithoutSubjects,1);
 assert.equal(result.all.maxRecordGrowth,null);
 frames.forEach((f,i)=>{f.memory={records:[4,4,6,5][i]};});
 assert.equal(budget(data).all.maxRecordGrowth,2);
 assert.equal(budget(data).all.growthFrames,1);
 assert.equal(budget(data).updated.maxRecordGrowth,0);
 assert.throws(()=>budget({...data,diagnosticHidden:true}));
});
test('train comparisons weight the same distance and reject foreground or interrupted runs',()=>{
 const coverage=require('../scripts/project/compare-train-dispatch.cjs');
 const r={diagnosticHidden:true,offscreen:true,muted:true,shadows:true,canvas:[1762,938],
   ride:{travel:4010,start:0,aboard:true,seats:[{car:0},{car:4}],cars:5},propLimit:1,screen:'play',errors:[],
   samples:[0,500,1000,4010].map(railTravel=>({railTravel,groundReady:true,props:railTravel<=1000?8:0}))};
 assert.equal(coverage(r,1).readyPercent,75);
 assert.equal(coverage(r,1).meanPending,2);
 assert.throws(()=>coverage({...r,diagnosticHidden:false},1));
 assert.throws(()=>coverage(r,6));
 r.samples[1].streamStop={reason:'timeout'};
 assert.throws(()=>coverage(r,1));
});

test('partial desktop summaries keep failed and hidden scenes out of FPS results',t=>{
 const status=require('../scripts/project/desktop-status.cjs');
 const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-status-'));
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const version='alphav0.98',dir=path.join(root,version,'Wildbound-win32-x64');
 fs.mkdirSync(path.join(dir,'test-output'),{recursive:true});
 const write=(file,data)=>fs.writeFileSync(path.join(dir,file),JSON.stringify(data));
 write('wildbound-build.json',{version});
 write('test-output/gameplay-fps-near.json',{error:'timeout',lastProgress:{warm:2,draws:58,propsPending:65}});
 write('test-output/gameplay-fps-train.json',{version,diagnosticHidden:true});
 const rows=status(version,true,root);
 assert.equal(rows.length,7);
 assert.equal(rows[0].props,65);
 assert.equal(rows[1].error,'Missing report');
 assert.match(rows[2].error,/Hidden diagnostic/);
 assert.ok(rows.every(row=>row.error&&!('fps' in row)));
});
test('a failed renderer preserves progress without producing an acceptance result',async t=>{
 const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
 const {EventEmitter}=require('node:events');
 const testOutput=fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-frame-diagnostic-'));
 t.after(()=>fs.rmSync(testOutput,{recursive:true,force:true}));
 const webContents=new EventEmitter();
 webContents.focus=()=>{};
 const progress={warm:17,measured:0,queue:3};
 webContents.executeJavaScript=async()=>{
  webContents.emit('console-message',{message:'wildbound-benchmark-progress '+JSON.stringify(progress)});
  webContents.emit('console-message',{message:'wildbound-benchmark-progress bad'});
  throw Error('test interruption');
 };
 let code;
 const app={exit:value=>{code=value;}};
 const window={webContents,setSize(){},isMinimized:()=>false,show(){},focus(){}};
 await require('../scripts/gameplay-fps.cjs')({window,app,testOutput});
 const failure=JSON.parse(fs.readFileSync(path.join(testOutput,'gameplay-fps.json'),'utf8'));
 assert.equal(code,1);
 assert.deepEqual(failure.lastProgress,progress);
 assert.throws(()=>analyze(failure),/test interruption/);
});
