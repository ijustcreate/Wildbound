const test=require('node:test'),assert=require('node:assert/strict');
const analyze=require('../scripts/project/paint-trace.cjs');
test('native durations clip at submission, merge nested spans and exclude warm-up',()=>{
 const markers=(k,base)=>['start','submitted','end'].map((state,i)=>({name:'Wildbound.paint.'+state+'.0.'+k,ts:base+i*1000}));
 const native=(ts,dur,tid=4)=>({pid:2,tid,ph:'X',name:'copy',ts,dur});
 const {stats,native:rows}=analyze([...markers(-1,0),native(0,500),...markers(0,5000),
   native(4600,1800),native(5200,180),native(6600,750),native(5900,200,3)].reverse());
 assert.deepEqual(stats,[{renderer:'0',frame:'0',submissionMs:1,readbackMs:1}]);
 const span=(tid,phase)=>rows.find(g=>g.tid===tid&&g.phase===phase);
 assert.equal(span(4,'submit').ms,1);
 assert.equal(span(4,'readback').ms,.8);
 assert.equal(span(3,'submit').ms,.1);
 assert.equal(span(3,'readback').ms,.1);
 assert.equal(span(3,'readback').calls,0);
 assert.throws(()=>analyze(markers(-1,0)),/No complete/);
});
