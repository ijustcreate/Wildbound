// Compare the full stock player data, independent editable copies and the
// time to service successive requests within one boot. No gameplay FPS claim.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const [base='alphav0.89',trial='source']=process.argv.slice(2);
const modules=[];
for(const version of [base,trial]){
 const path=version==='source'?'../../':'../../dist/'+version+'/Wildbound-win32-x64/resources/app/';
 const motion=await import(path+'src/player-motion.mjs');
 modules.push({version,motion,times:[]});
}
// Strict deep comparisons below also verify values JSON cannot distinguish.
// V8's binary serializer can produce different bytes for equivalent arrays.
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
let expected;
for(let i=0;i<8;i++){
 for(const {motion,times} of modules){
  const start=performance.now();
  const rig=motion.defaultNativePlayerMotion();
  times.push(+(performance.now()-start).toFixed(2));
  expected??=rig;
  assert.deepEqual(rig,expected);
  if(rig!==expected){
   rig.joints.head.position[0]=1e5;
   rig.clips.idle.keys[0].joints.head[1]=-1e5;
   rig.clips.idle.keys.length=0;
   delete rig.clips.run;
  }
 }
 modules.reverse();
}
const render=modules.map(({motion,times,version})=>{
 const first=times[0],median=times.slice(1).sort((a,b)=>a-b)[3];
 motion.replacePlayerMotion(structuredClone(expected));
 const start=performance.now();
 const model=motion.playerModelFor({kind:'player'});
 const projectionMs=performance.now()-start;
 console.log({version,first,median,times,projectionMs,hash:hash(model)});
 return model;
});
assert.deepEqual(render[0],render[1]);
assert.equal(hash(render[0]),hash(render[1]));
console.log('Stock rig JSON bytes',Buffer.byteLength(JSON.stringify(expected)),'hash',hash(expected));
