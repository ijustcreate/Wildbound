import test from 'node:test';
import assert from 'node:assert/strict';
import {worldUpdates} from '../src/railway-world-updates.mjs';
test('worker sends each new terrain record once, then only its delayed collision update',()=>{
 const updates=worldUpdates();
 const records=Array.from({length:250},(_,i)=>({cx:i,cy:0,biome:'ice',props:[{id:i}],world:{seed:i,terrain:['snow'],scenery:['local only']}}));
 records.forEach((r,i)=>updates.created('surface:ice:ice:'+i+':0',r));
 const first=updates.drain();
 assert.equal(first.length,250);
 assert.equal(first[0][1].world.scenery,undefined);
 assert.deepEqual(updates.drain(),[]);
 const r=records[11];
 r.accepted=[];r.prepared={cells:new Map()};
 updates.prepared(r);
 const second=updates.drain();
 assert.equal(second.length,1);
 assert.equal(second[0][0],first[11][0]);
 assert.equal(second[0][1].props,r.accepted);
 assert.equal(second[0][1].prepared,r.prepared);
 assert.deepEqual(updates.drain(),[]);
});
test('terrain and collision completed in the same job share a single payload',()=>{
 const updates=worldUpdates(),r={world:{seed:42},props:[]};
 updates.created('surface:house:forest:2:4',r);
 r.prepared={cells:new Map()};updates.prepared(r);
 const payload=updates.drain();
 assert.equal(payload.length,1);
 assert.equal(payload[0][1].prepared,r.prepared);
});
test('visible props share a dispatch without duplicating active keys or displacing terrain',()=>setup((t,s)=>{
 s.request('region','start',{},220);
 for(let i=0;i<8;i++)s.request('prop','p'+i,{size:200,height:200},i===0?85:170);
 s.request('prop','p0',{},170);
 s.request('floor','now',{},180);
 const reply=key=>s.worker.onmessage({data:{key}});
 reply('start');assert.equal(s.active,'now');
 reply('now');
 const {kind,jobs}=s.worker.messages.at(-1);
 assert.equal(kind,'props');
 assert.deepEqual(jobs.map(j=>j.key),['p0','p1','p2','p3','p4','p5']);
 s.request('prop','p4',{},170);assert.equal(s.queue.size,2);
 s.request('floor','urgent',{},220);
 const count=s.worker.messages.length;
 for(const job of jobs){
   assert.equal(s.active,job.key);assert.equal(s.worker.messages.length,count);
   reply(job.key);assert.equal(s.ready.get(job.key),true);
 }
 assert.equal(s.active,'urgent');
 reply('urgent');reply('p6');reply('p7');
 assert.equal(s.busy,false);assert.equal(s.active,null);assert.equal(s.queue.size,0);
}));
test('large props, wind frames and equal-priority barriers bound a batch',()=>setup((t,s)=>{
 s.request('region','start',{},220);
 for(const key of ['a','b'])s.request('prop',key,{size:600,height:600},170);
 s.request('water','river',{},170);
 s.request('prop','wind',{size:30,height:30,family:'tree'},170);
 s.request('prop','tree',{size:30,height:30},170);
 for(const key of ['start','a','b','river','wind','tree']){
   assert.equal(s.worker.messages.at(-1).key,key);
   s.worker.onmessage({data:{key}});
 }
 assert.equal(s.busy,false);
}));

test('two visible water tiles survive pressure and predictions cannot promote old assets',()=>setup((t,s)=>{
  t.preparing=false;
  for(const x of [512,8192])prepareRailwayView(t,{left:x,top:512,right:x+400,bottom:912},[],x);
  const keys=['water:surface:512:512','water:surface:8192:512'];
  for(const key of keys)assert.ok(s.pinned.has(key));
  const reply=(key,mb)=>s.worker.onmessage({data:{key,value:{data:{byteLength:mb*1024*1024}}}});
  for(const key of keys)reply(key,1);
  reply('forecast',60);
  reply('recent',60);
  s.request('floor','forecast',{prefetch:true});
  reply('incoming',8);
  assert.ok(keys.every(k=>s.ready.has(k)));
  assert.ok(!s.ready.has('forecast')&&s.ready.has('recent'));
  assert.ok(s.readyBytes<=RAILWAY_READY_BUDGET);
}));
import {RAILWAY_READY_BUDGET,railwayStream,stopRailwayStream,prepareRailwayView,railwayStarting,streamRegion} from '../src/railway-stream.mjs';
test('ready region checks skip queue churn without caching readiness or crossing rooms',()=>setup((t,s)=>{
 const key='region:surface:0:0';
 let calls=0;
 const request=s.request;
 s.request=(...args)=>{calls++;return request(...args);};
 assert.equal(streamRegion(t,110,22),false);
 s.worker.onmessage({data:{key}});
 for(let i=0;i<1000;i++)assert.equal(streamRegion(t,i,22),true);
 assert.equal(calls,1);
 s.ready.delete(key);
 assert.equal(streamRegion(t,110,22),false);
 t.design.activeRoom='cottage';
 assert.equal(streamRegion(t,110,22,8),false);
 assert.equal(streamRegion(t,110,22,100),false);
 assert.equal(s.queue.get('region:cottage:0:0').priority,100);
 assert.equal(streamRegion(t,110,-1),false);
 assert.ok(s.queue.has('region:cottage:0:-1'));
}));
function setup(fn){const original=globalThis.Worker;class FakeWorker{messages=[];postMessage(message){this.messages.push(message);}terminate(){this.terminated=true;}}globalThis.Worker=FakeWorker;const t={design:{width:16000,height:9600,wildLands:true},viewZoom:1.35};try{const s=railwayStream(t);return fn(t,s);}finally{stopRailwayStream(t);if(original===undefined)delete globalThis.Worker;else globalThis.Worker=original;}}
test('a visible request promotes an already queued look-ahead job',()=>setup((t,s)=>{s.request('region','busy',{},220);s.request('floor','ahead',{},5);s.request('prop','wind',{},20);s.request('floor','ahead',{},180);assert.equal(s.queue.get('ahead').priority,180);assert.equal(s.queue.size,2);s.worker.onmessage({data:{key:'busy'}});assert.equal(s.active,'ahead');}));
test('stale views do not keep old background jobs ahead of the current camera',()=>setup((t,s)=>{s.request('region','busy',{},220);s.request('prop','old-tree',{},140);s.queue.get('old-tree').seen-=2000;s.request('floor','current',{},180);s.worker.onmessage({data:{key:'busy'}});assert.equal(s.active,'current');assert.ok(!s.queue.has('old-tree'));}));
test('startup waits for the active party collision regions and playable ground, then ignores distant jobs',()=>setup((t,s)=>{
 const bounds={left:600,top:600,right:1000,bottom:1000};
 prepareRailwayView(t,bounds,[{x:800,y:800},{x:2480,y:800}]);
 s.request('floor','ahead',{},105);
 assert.ok(railwayStarting(t,false,0));
 assert.ok(railwayStarting(t,true,50));
 s.worker.onmessage({data:{key:'region:surface:0:0'}});
 assert.ok(railwayStarting(t,true,60));
 s.worker.onmessage({data:{key:'region:surface:1:0'}});
 assert.ok(railwayStarting(t,false,70));
 assert.equal(railwayStarting(t,true,80),false);
 assert.equal(t.preparing,false);
 assert.equal(s.active,'ahead');
}));
test('startup uses native fallback if a terrain worker stalls',()=>setup((t,s)=>{assert.ok(railwayStarting(t,false,0));assert.equal(railwayStarting(t,false,15001),false);assert.equal(t.streamDisabled,true);assert.equal(s.worker.terminated,true); }));
test('startup omits forecasts and admits at most two background world tiles after play starts',()=>setup((t,s)=>{
 const bounds={left:6000,top:3000,right:7400,bottom:4000},players=[{x:6500,y:3500}];
 prepareRailwayView(t,bounds,players);
 assert.equal(s.active,'region:surface:4:2');
 assert.equal(s.queue.size,0);
 assert.equal(s.baseline.size,0);
 s.worker.onmessage({data:{key:s.active}});
 assert.equal(railwayStarting(t,true),false);
 prepareRailwayView(t,bounds,players);
 assert.equal(s.baseline.size,0);
 assert.ok([...s.queue.values()].some(j=>j.kind==='floor'&&!j.args.far&&j.args.x>7400));
 s.startedAt-=1000;s.views.get('shared').nextPlan=0;
 prepareRailwayView(t,bounds,players);
 assert.equal(s.baseline.size,40);
 const admitted=[...s.queue.values()].filter(j=>s.baseline.has(j.key));
 assert.equal(admitted.length,2);
 assert.ok(admitted.every(j=>j.priority===40));
}));
test('immutable collision data does not replace an already harvested runtime record',()=>setup((t,s)=>{const existing={props:[{depleted:true}]};t.wildNativeWorlds=new Map([['region',existing]]);s.worker.onmessage({data:{key:'new',worlds:[['region',{props:[{depleted:false}]}]]}});assert.equal(t.wildNativeWorlds.get('region'),existing);}));
test('leaving a world terminates preparation and releases owned image bitmaps',()=>setup((t,s)=>{let closed=0;s.ready.set('image',{width:8,height:8,close(){closed++;}});stopRailwayStream(t);assert.equal(closed,1);assert.equal(s.worker.terminated,true);assert.equal(t.preparing,undefined);}));

test('split views retain independent predictions and prefetch both distant cameras without the gap',()=>setup((t,s)=>{railwayStarting(t,true);const a={left:300,top:300,right:700,bottom:700},b={left:14300,top:7500,right:14700,bottom:7900};prepareRailwayView(t,a,[],'one');prepareRailwayView(t,b,[],'two');assert.equal(s.views.size,2);assert.equal(s.views.get('one').lastView.vx,0);assert.equal(s.views.get('two').lastView.vx,0);const near=[...s.queue.values()].filter(j=>j.kind==='floor'&&!j.args.far);assert.ok(near.some(j=>j.args.x<2000));assert.ok(near.some(j=>j.args.x>13000));assert.ok(!near.some(j=>j.args.x>5000&&j.args.x<10000));for(const v of s.views.values())for(const key of v.pinned)assert.ok(s.pinned.has(key));}));
test('obsolete split views release queued prefetch and pinning after departure',()=>setup((t,s)=>{railwayStarting(t,true);prepareRailwayView(t,{left:300,top:300,right:700,bottom:700},[],'left');prepareRailwayView(t,{left:14300,top:7500,right:14700,bottom:7900},[],'right');s.views.get('right').seen-=2000;s.views.get('left').nextPlan=0;prepareRailwayView(t,{left:300,top:300,right:700,bottom:700},[],'left');assert.equal(s.views.size,1);assert.ok(![...s.queue.values()].some(j=>j.args.prefetch&&!j.args.far&&j.args.x>13000));}));

test('worker failure after entering play switches to synchronous collision',()=>setup((t,s)=>{
 railwayStarting(t,true);
 s.failed=true;
 assert.equal(railwayStream(t),null);
 assert.equal(t.streamStop.reason,'worker-error');
 assert.equal(t.streamDisabled,true);
 assert.equal(t.preparing,undefined);
 assert.equal(s.worker.terminated,true);
}));

test('a playable locally primed view gives the cold worker time for its first reply only',()=>setup((t,s)=>{
 const bounds={left:600,top:600,right:1000,bottom:1000},players=[{x:800,y:800}];
 prepareRailwayView(t,bounds,players);
 const region=s.active;
 s.ready.set(region,true); // The renderer primed a safe local region while the worker was still starting.
 assert.equal(railwayStarting(t,true),false);
 s.activeAt=performance.now()-19000;
 prepareRailwayView(t,bounds,players);
 assert.equal(railwayStream(t),s);
 assert.equal(s.worker.terminated,undefined);
 s.worker.onmessage({data:{key:region}});
 s.activeAt=performance.now()-16000;
 prepareRailwayView(t,bounds,players);
 assert.equal(t.streamDisabled,true);
 assert.equal(t.streamStop.reason,'job-timeout');
 assert.equal(t.streamStop.replied,true);
}));

test('a locally playable view still falls back if the worker never replies',()=>setup((t,s)=>{
 const bounds={left:600,top:600,right:1000,bottom:1000};
 prepareRailwayView(t,bounds,[{x:800,y:800}]);
 s.ready.set(s.active,true);
 assert.equal(railwayStarting(t,true),false);
 s.activeAt=performance.now()-31000;
 prepareRailwayView(t,bounds,[]);
 assert.equal(t.streamDisabled,true);
 assert.equal(t.streamStop.reason,'cold-timeout');
 assert.equal(t.streamStop.job,s.active);
 assert.ok(t.streamStop.elapsedMs>=31000);
 assert.equal(t.streamStop.replied,false);
 assert.equal(s.worker.terminated,true);
}));

test('a stream plan serves the current floor before adjacent region lookahead',()=>setup((t,s)=>{
 railwayStarting(t,true);
 const p={x:6450,y:3250},bounds={left:6200,top:3000,right:6700,bottom:3500};
 s.ready.set('region:surface:4:2',true);
 prepareRailwayView(t,bounds,[p]);
 assert.match(s.active,/^floor:surface:512:/);
 const center=s.active;
 s.worker.onmessage({data:{key:center}});
 assert.match(s.active,/^region:surface:/);
 assert.ok(!s.queue.has(center));
 assert.ok([...s.queue.values()].some(j=>j.kind==='region'&&j.priority===130));
 assert.ok([...s.queue.values()].some(j=>j.kind==='water'&&j.priority===175));
 assert.ok(s.pinned.size>0);
 assert.ok(s.pinned.size<[...s.queue.values()].filter(j=>j.kind==='floor').length);
}));

test('terrain follows the leading edge without demoting another train camera',()=>setup((t,s)=>{
 railwayStarting(t,true);
 s.request('region','busy',{},220);
 const left={left:5150,right:5500,top:3100,bottom:3400};
 const right={...left,left:5660,right:6010};
 const key='floor:surface:512:10:6';
 const water='water:surface:5120:3072';
 prepareRailwayView(t,left,[],'tail');
 prepareRailwayView(t,left,[],'engine');
 s.request('floor',key,{},180);
 const move=id=>{
  const plan=s.views.get(id);
  plan.nextPlan=0;
  plan.lastView.time=performance.now()-250;
  prepareRailwayView(t,right,[],id);
 };
 move('engine');
 assert.equal(s.queue.get(key).priority,190);
 assert.equal(s.queue.get(water).priority,175);
 move('tail');
 assert.equal(s.queue.get(key).priority,105);
 assert.equal(s.queue.get(water).priority,95);
 assert.equal(s.queue.get(key).args.prefetch,true);
 assert.equal(s.queue.get('floor:surface:512:12:6').priority,168);
 assert.equal(s.queue.get('floor:surface:512:11:6').priority,190);
}));

test('closing in from the far view prepares closer scenery',()=>setup((t,s)=>{
 railwayStarting(t,true);t.viewZoom=.24;
 prepareRailwayView(t,{left:3000,top:2000,right:8700,bottom:5600});
 const view=s.views.get('shared');
 view.lastView.time-=100;view.nextPlan=0;
 prepareRailwayView(t,{left:3400,top:2250,right:8300,bottom:5350});
 assert.equal(s.prepareNearPoses,true);
 assert.ok([...s.queue.values()].some(j=>j.kind==='floor'&&!j.args.far&&j.priority===115));
}));

test('geometry-only stream entries consume cache budget and can be evicted',()=>setup((t,s)=>{
 const mb=1024*1024;
 s.pinned.add('visible');
 s.baseline.add('baseline');
 const reply=(key,value)=>s.worker.onmessage({data:{key,value}});
 reply('baseline',{width:4096,height:2048});
 reply('visible',{data:{byteLength:50*mb}});
 reply('old-grass',{data:{byteLength:45*mb}});
 assert.equal(s.readyBytes,127*mb);
 reply('current-grass',{data:{byteLength:8*mb}});
 assert.ok(s.readyBytes<=RAILWAY_READY_BUDGET);
 assert.ok(!s.ready.has('old-grass'));
 assert.ok(['baseline','visible','current-grass'].every(key=>s.ready.has(key)));
}));


test('Hollowdeep camera plans only the authored cave regions and no surface baseline or distant wall tiles',()=>setup((t,s)=>{
 t.preparing=false;t.design.activeRoom='caverns';t.viewZoom=1;
 prepareRailwayView(t,{left:7560,top:5080,right:8500,bottom:5800},[{x:8000,y:5450}], 'cave');
 const jobs=[...s.queue.values(),s.worker.messages.at(-1)].filter(j=>j?.args);
 const regions=jobs.filter(j=>j.kind==='region');assert.ok(regions.length>0&&regions.length<=4);
 assert.ok(regions.every(j=>[4,5].includes(j.args.cx)&&[2,3].includes(j.args.cy)));
 const floor=jobs.filter(j=>j.kind==='floor');assert.ok(floor.length>0&&floor.every(j=>j.args.room==='caverns'&&j.args.x+j.args.span>6434&&j.args.x<9566&&j.args.y+j.args.span>3834&&j.args.y<5966));
 assert.equal(s.baseline.size,0);assert.ok(jobs.every(j=>j.kind!=='water'));
}));
