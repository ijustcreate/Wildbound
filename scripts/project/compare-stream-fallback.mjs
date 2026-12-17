// Seeded simulation replay. Stall the worker, then force the ordinary failure
// branch. No drawing or wall-clock deadline is simulated, so this cannot prove FPS.
import {strict as assert} from 'node:assert';
import {createHash} from 'node:crypto';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
const root=fileURLToPath(new URL('../../',import.meta.url));
async function load(version){
 const folder=version==='source'?root:resolve(root,'dist',version,'Wildbound-win32-x64/resources/app');
 const use=file=>import(pathToFileURL(resolve(folder,'src',file+'.mjs')));
 const {Game}=await use('core');
 const {enterWildLands}=await use('wild-lands');
 const {TWILIGHT_EDGE:edge}=await use('wildbound-twilight-edge');
 const {railwayStarting,railwayStream}=await use('railway-stream');
 return {Game,enterWildLands,edge,railwayStarting,railwayStream,version};
}
function scenario({Game,enterWildLands,edge,railwayStarting,railwayStream,version},trace){
 let seed=273;
 const random=Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const g=new Game(random,{deferWorld:true});
 g.seed=273;g.onSound=g.persist=()=>{};
 g.addPlayer('keyboard','Walker');g.addPlayer('benchmark','Ranger');
 assert.ok(enterWildLands(g).ok);
 // Nonpersistent expeditions clone the lobby players on entry.
 const [p,q]=g.players;
 let diameter=0;
 for(const [x,y] of edge)for(const [u,v] of edge){
  const distance=Math.hypot(u-x,v-y);
  if(distance<=diameter||y>v)continue;
  diameter=distance;
  Object.assign(p,{x:x+20,y:y+20});
  Object.assign(q,{x:u+Math.sign(x-u)*20,y:v+Math.sign(y-v)*20});
 }
 const t=g.trainTest,s=railwayStream(t);
 g.sky={elapsed:100};
 for(const a of [p,q]){
  delete a.trainRide;Object.assign(a,{ui:null,swimming:false});
  s.ready.set('region:surface:'+Math.floor(a.x/1600)+':'+Math.floor(a.y/1600),true);
 }
 assert.equal(railwayStarting(t,true),false);
 const causes={};
 if(trace)t.wildNativeWorlds=new class extends Map{
  set(key,value){
   const frames=new Error().stack;
   const cause=frames.includes('diagon-critters.mjs')?'patrol':frames.includes('fixedPlacement')?'enemy':'other';
   causes[cause]=(causes[cause]||0)+1;
   return super.set(key,value);
  }
 };
 const pose=a=>[a.id,a.kind,a.x,a.y,a.faceX,a.faceY,a.hp,a.state,a.attack,a.moving];
 const digest=createHash('sha256'),times=[];
 let queued,peakRecords=0,recordTick=null,minDistance=Infinity;
 for(let i=0;i<320;i++){
  if(i===120){
   queued=s.queue.size;
   s.failed=true;
   assert.equal(railwayStream(t),null);
   assert.ok(t.streamDisabled);
  }
  const y=i%120<60?1:-1,n=t.wildNativeWorlds?.size??0;
  const inputs={keyboard:{x:0,y,walkX:0,walkY:y},benchmark:{x:0,y:-y,walkX:0,walkY:-y}};
  const start=performance.now();
  g.update(1/60,inputs);
  const ms=performance.now()-start;
  if(i>=120)times.push(ms);
  const change=(t.wildNativeWorlds?.size??0)-n;
  if(change>peakRecords){peakRecords=change;recordTick=i;}
  minDistance=Math.min(minDistance,Math.hypot(p.x-q.x,p.y-q.y));
  digest.update(JSON.stringify([seed,t.distance,g.players.map(pose),g.enemies.map(pose)]));
 }
 assert.ok(minDistance>24000);
 const round=n=>+n.toFixed(2);
 const retry=round(times[1]);
 times.sort((a,b)=>a-b);
 return {version,queued,peakRecords,recordTick,records:t.wildNativeWorlds.size,
  retryMs:retry,median:round(times[99]),p95:round(times[189]),peak:round(times.at(-1)),
  total:round(times.reduce((a,b)=>a+b,0)),minDistance:Math.round(minDistance),
  hash:digest.digest('hex'),...causes};
}
const [before='alphav0.86',after='source',count='3']=process.argv.slice(2);
const builds=[await load(before),await load(after)];
const oldWorker=globalThis.Worker,oldRandom=Math.random;
globalThis.Worker=class{postMessage(){}terminate(){}};
try{
 for(let i=0;i<=Number(count);i++){
  const pair=builds.map(b=>scenario(b,i===0));
  console.log(JSON.stringify({trace:i===0,pair}));
  assert.equal(pair[0].hash,pair[1].hash,'Replay diverged');
  builds.reverse();
 }
}finally{
 Math.random=oldRandom;
 if(oldWorker===undefined)delete globalThis.Worker;else globalThis.Worker=oldWorker;
}
