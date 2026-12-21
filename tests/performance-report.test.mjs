import test from 'node:test';
import assert from 'node:assert/strict';
import report from '../scripts/performance-report.cjs';
test('frame tails use nearest rank and suppress undersampled 0.1% lows',()=>{
 const s=report.stats([...Array(99).fill(10),100]);
 assert.equal(s.low,10);assert.equal(s.pointOne,null);
 assert.equal(s.p99,10);assert.deepEqual(s.over,[1,1,0]);
 assert.equal(report.stats([...Array(999).fill(10),200]).pointOne,5);
 assert.throws(()=>report.stats([]));assert.throws(()=>report.stats([NaN]));
});
test('comparison flags p95 spikes despite an unchanged median and rejects mismatched scenes',()=>{
 function run(peak,players=1){return {hardware:{cpu:'same'},areas:[{name:'fixture',players,frames:10,distance:20,
 samples:{update:Array(10).fill(1),draw:[...Array(9).fill(10),peak]},coldDraw:90,actorMsPerFrame:2}]}}
 assert.equal(report.compare([run(10)],[run(11)])[0].regression,true);
 assert.equal(report.compare([run(10)],[run(10)])[0].regression,false);
 assert.throws(()=>report.compare([run(10)],[run(11,2)]));
});
