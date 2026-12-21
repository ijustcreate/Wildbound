import test from 'node:test';
import assert from 'node:assert/strict';
import {summary} from '../scripts/summarize-gameplay.cjs';

function fixture(){
 return {muted:true,scenario:{regional:true},samples:[0,20,40,80,120,200,280].map((end,i)=>({
  end,views:2,subjects:12,terrain:4,sim:3,draw:16,mapMs:i,
  memory:{records:Math.floor(i/3),readyBytes:i*1048576,heap:20*1048576},
 }))};
}
test('frame summary separates thirds and attributes growth to the arriving frame',()=>{
 const result=summary(fixture());
 assert.deepEqual(result.thirds.map(t=>t.fps),[50,25,12.5]);
 assert.deepEqual(result.thirds.map(t=>t.readyMiB),[2,4,6]);
 assert.deepEqual(result.thirds.map(t=>t.mapMs),[1.5,3.5,5.5]);
 assert.equal(result.recordGrowth,2);
 assert.deepEqual(result.rankedMs.slice(0,3),[['subjects',12],['terrain',4],['sim',3]]);
});
test('reject incomplete, mixed-view and unfocused foreground samples',()=>{
 const report=fixture();
 assert.throws(()=>summary({...report,unfocused:1}),/unfocused/);
 assert.throws(()=>summary({...report,errors:['renderer']}),/Incomplete/);
 assert.throws(()=>summary({...report,samples:[]}),/Incomplete/);
 report.samples[4].views=1;
 assert.throws(()=>summary(report),/both views/);
});
