const test=require('node:test');
const assert=require('node:assert/strict');
const {encodeStockRig}=require('../scripts/project/prepare-stock-rig.cjs');
test('stock joint encoding preserves signed zero and floating point coordinates',()=>{
  const rig={points:[0,-0,1/3,Number.MIN_VALUE],name:'The "left" hand'};
  const copy=JSON.parse(encodeStockRig(rig));
  assert.deepEqual(copy,rig);
  assert.equal(Math.atan2(copy.points[1],-1),-Math.PI);
});
test('generation rejects shared mutable state and lossy JSON',()=>{
  const shared={};
  for(const rig of [[shared,shared],{x:undefined},{x:Infinity},[NaN],new Map()]){
    assert.throws(()=>encodeStockRig(rig));
  }
});
