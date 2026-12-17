import test from 'node:test';
import assert from 'node:assert/strict';
import {FixedClock} from '../src/performance.mjs';
import {beats,beatFrame,beatTime,sampleBreeze,GaitSamples} from '../src/pixel-beats.mjs';
import {captureMotion,frameLoad,presentedActor} from '../src/simulation-cadence.mjs';

test('all pixel beats are stable on 60 Hz boundaries and staggered within one period',()=>{
 for(const hz of Object.values(beats)){
  const frames=new Set();
  for(let i=0;i<60;i++){
   frames.add(beatFrame(i/60,hz));
   const t=beatTime(i/60,hz,7);
   assert.ok(t<=i/60+1e-8&&i/60-t<1/hz);
  }
  assert.equal(frames.size,hz);
 }
 assert.notEqual(beatFrame(.1,6,0),beatFrame(.1,6,8));
});
test('stationary shrubs reuse wind until their beat or an input changes',()=>{
 const a={};let calls=0;
 const draw=(time,x=0,strength=1)=>sampleBreeze(a,time,6,x,0,strength,()=>++calls);
 for(let i=0;i<60;i++)draw(i/60);
 assert.equal(calls,6);
 draw(.99,1);draw(.99,1,3);assert.equal(calls,8);
});
test('walking holds only the pose across presentation copies, actions are immediate',()=>{
 const gait=new GaitSamples(),a={id:1,x:2,step:1};
 gait.sample(a,'walk',0);
 const b={...a,x:5,step:2};
 assert.deepEqual(gait.sample(b,'walk',.05),{...b,step:1});
 assert.equal(gait.sample(b,'walk',.09),b);
 assert.equal(gait.sample(b,'attack',.1),b);
});
test('play advances in real time under sustained slow draws with bounded integration',()=>{
 for(const fps of [3,5,10,15,20,24,30,60,120]){
  const clock=new FixedClock();let seconds=0,last=0;
  for(let i=0;i<fps*10;i++)clock.advancePlay(1/fps,(dt,final)=>{
   assert.ok(dt<=.05000001);seconds+=dt;if(final)last++;
  });
  assert.ok(Math.abs(seconds-10)<1e-7);assert.equal(last,Math.min(60,fps)*10);
 }
 const clock=new FixedClock();
 assert.equal(clock.advancePlay(5,()=>{}),10);assert.equal(clock.dropped,4.5);
});
test('overloaded play shows current positions immediately',()=>{
 const a={x:1,y:1,hp:10},g={players:[a],enemies:[]};
 frameLoad(g,.1);captureMotion(g);a.x++;captureMotion(g,.05);
 assert.equal(presentedActor(g,a),a);
});

test('a brief hitch is recovered gradually and a pause clears debt',()=>{
 const clock=new FixedClock();let elapsed=0;
 const update=dt=>{elapsed+=dt;};
 clock.advancePlay(.7,update);
 assert.ok(Math.abs(clock.pending-.2)<1e-7);
 for(let i=0;i<4;i++)clock.advancePlay(.1,update);
 assert.ok(Math.abs(elapsed-1.1)<1e-7);
 clock.advancePlay(.7,update);clock.reset();
 assert.equal(clock.pending,0);
});
