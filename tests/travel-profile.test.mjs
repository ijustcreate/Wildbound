import test from 'node:test';
import assert from 'node:assert/strict';
import {travelProfile} from '../src/travel-profile.mjs';
import {propWorldForView} from '../src/scenery-batches.mjs';
import {breakableInView} from '../src/structure-destruction.mjs';
import costs from '../scripts/travel-costs.cjs';

test('Redwood floor is prepared only on approach and shared across cameras',async t=>{
 const {prepareRedwoodFloor,drawRedwoodForestFloor}=await import('../src/redwood-forest-floor-art.mjs');
 const jobs=[];
 for(const key of ['OffscreenCanvas','Worker']){
  const original=Object.getOwnPropertyDescriptor(globalThis,key);
  t.after(()=>original?Object.defineProperty(globalThis,key,original):delete globalThis[key]);
 }
 globalThis.OffscreenCanvas=class {};
 globalThis.Worker=class {
  constructor(){jobs.push(this);}
  terminate(){this.done=true;}
 };
 const far={left:0,top:0,right:900,bottom:500};
 const near={left:14000,top:4000,right:14900,bottom:4500};
 prepareRedwoodFloor(far);
 assert.equal(jobs.length,0);
 prepareRedwoodFloor(near);
 prepareRedwoodFloor(near);
 assert.equal(jobs.length,1);
 const bitmap={width:656,height:605};
 jobs[0].onmessage({data:bitmap});
 assert.equal(jobs[0].done,true);
 const images=[];
 const c={save(){},restore(){},globalAlpha:1,drawImage(source){images.push(source);}};
 drawRedwoodForestFloor(c,far,0);
 drawRedwoodForestFloor(c,near,0);
 drawRedwoodForestFloor(c,near,0);
 assert.deepEqual(images,[bitmap,bitmap]);
});

test('travel summary skips the interval anchor and counts absent masks as zero',()=>{
 const rows=costs.summarize({travelMode:'train',samples:[
  {maskMs:100},{subjectSetupMs:1,maskMs:4},{subjectSetupMs:1}
 ]});
 assert.deepEqual(rows.maskMs,{mean:2,median:2,p95:4,worst:4});
});

test('station culling keeps padded edges, damage, large art and detached debris',()=>{
 const view={left:0,top:0,right:100,bottom:80};
 const asset={x:110,y:128,w:60,h:20};
 const prior=globalThis.document;
 globalThis.document={};
 try{
  assert.ok(breakableInView(asset,view));
  for(const outside of [{x:-72,y:5},{x:112,y:5},{x:5,y:-40},{x:5,y:132}]){
   const b={...asset,...outside};
   assert.equal(breakableInView(b,view),false);
   for(const extra of [{sectionDamage:{}},{debris:[{}]},{w:10000,h:10000}]){
    assert.ok(breakableInView({...b,...extra},view));
   }
  }
  assert.ok(breakableInView({...asset,y:200,artTopPad:125},view));
 }finally{
  if(prior===undefined)delete globalThis.document;
  else globalThis.document=prior;
 }
});

test('split view props reuse only the current biome and camera snapshot',()=>{
 const game={time:7,scenery:['west'],environment:'snow'};
 const west=propWorldForView(game);
 const jungle=west('jungle');
 assert.equal(jungle,west('jungle'));
 assert.equal(jungle.generatedEnvironment,'temple');
 assert.equal(jungle.environment,'jungle');
 assert.equal(west('forest').generatedEnvironment,'forest');
 assert.equal(game.environment,'snow');
 game.time++;
 game.scenery=['east'];
 const east=propWorldForView(game)('jungle');
 assert.equal(jungle.time,7);
 assert.deepEqual(jungle.scenery,['west']);
 assert.deepEqual(east.scenery,['east']);
 assert.equal(east.time,8);
});

test('rider painting, mask setup, compositing and train interiors have exclusive times',()=>{
 let time=0;
 const costs={},player={id:1};
 const clock=travelProfile(costs,[player],()=>time);
 clock.subject({player});
 time=2;
 const previous=clock.switchTo('maskMs');
 time=3;
 clock.switchTo(previous);
 time=8;
 clock.switchTo('maskMs');
 time=11;
 clock.switchTo(previous);
 time=12;
 clock.subject({car:{}});
 time=16;
 clock.switchTo('npcMs');
 time=20;
 clock.switchTo('trainBodyMs');
 time=22;
 clock.subject({player:{trainStudent:true}});
 time=25;
 clock.subject({tree:{}});
 time=27;
 clock.subject({sceneryBatch:{}});
 time=31;
 clock.switchTo(null);
 assert.deepEqual(costs,{playersMs:8,maskMs:4,trainBodyMs:6,npcMs:7,
  npcSubjects:1,sceneryDraws:2,sceneryMs:6});
});
