import test from 'node:test';
import assert from 'node:assert/strict';
import {idleResidentTime} from '../src/resident-presentation.mjs';
test('normal play and active conversations keep original animation time',()=>{
 assert.equal(idleResidentTime(5.12,'talia',false),5.12);
 assert.equal(idleResidentTime(-1,'talia',true),-1);
});
test('only idle pose time is sampled, no future or negative sampling',()=>{
 const times=Array.from({length:70},(_,i)=>i/60);
 const sampled=times.map(t=>idleResidentTime(t,'talia',true));
 assert.ok(sampled.every((t,i)=>t>=0&&t<=times[i]+1e-9&&times[i]-t<=.5+1e-9));
 assert.ok(sampled.every((t,i)=>!i||t>=sampled[i-1]));
 assert.ok(new Set(sampled).size<=4);
});
test('different residents refresh at different moments',()=>{
 const cast=['talia','archer','ventress','daka','talzin','merrin','aktropaw','klothow','lakesis'];
 assert.equal(new Set(cast.map(id=>idleResidentTime(8,id,true))).size,cast.length);
 for(let ms=0;ms<500;ms++){
  const start=8+ms/1000;
  const changed=dt=>cast.filter(id=>idleResidentTime(start,id,true)!==idleResidentTime(start+dt,id,true)).length;
  assert.ok(changed(.033)<=1);
  assert.ok(changed(.080)<=2);
  assert.equal(changed(.5),cast.length);
 }
});
