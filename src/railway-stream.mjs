// Native ground and scenery preparation belongs off the animation thread. A
// single prioritized worker keeps ahead of the camera without unbounded work.
import {railwayWorkBudget,railwayArrival,railwaySpeculative} from './railway-stream-budget.mjs';
import {wildHomesteadSource} from './wild-homestead-layout.mjs';
import {wildLandsTop} from './wild-north-geography.mjs';
import {HOLLOWDEEP_BOUNDS} from './hollowdeep-gallery.mjs';
import {hollowdeepWorkerAvailable} from './hollowdeep-floor-stream.mjs';
const JOB_TIMEOUT=15000;
const COLD_WORKER_TIMEOUT=45000;
export const RAILWAY_READY_BUDGET=128*1024*1024;

function readyBytes(value){
 const image=value.ground||value;
 return (image.width||0)*(image.height||0)*4+(value.data?.byteLength||0);
}
function trimReadyAssets(stream,keep){
 if(stream.readyBytes<=RAILWAY_READY_BUDGET)return;
 for(const [key,value] of stream.ready){
  if(key===keep||stream.pinned.has(key)||stream.baseline.has(key))continue;
  const bytes=readyBytes(value);
  if(!bytes)continue;
  (value.ground||value).close?.();
  stream.ready.delete(key);
  stream.readyBytes-=bytes;
  if(stream.readyBytes<=RAILWAY_READY_BUDGET)break;
 }
}

export function railwayRegionInterior(cx,cy){
 return {left:cx*1600+220,top:cy*1600+220,right:(cx+1)*1600-221,bottom:(cy+1)*1600-221};
}

function disableRailwayStream(t,reason,now=performance.now()){
 const s=t.terrainStream;
 // Preserve a small postmortem even after the worker and its images are gone.
 t.streamStop={reason,job:s?.active??null,elapsedMs:s?.activeAt==null?null:Math.round(now-s.activeAt),
  startupMs:s?.startupAt==null?null:Math.round(now-s.startupAt),replied:!!s?.hasWorkerReply,
  queued:s?.queue.size??0,ready:s?.ready.size??0};
 stopRailwayStream(t);
 t.streamDisabled=true;
}

export function railwayStream(t){
 if(t.streamDisabled||typeof Worker==='undefined'){delete t.preparing;return null;}
 const previous=t.terrainStream;
 if(previous?.design===t.design){
  if(!previous.failed)return previous;
  disableRailwayStream(t,'worker-error');return null;
 }
 if(previous)stopRailwayStream(t);
 let worker;
 try{worker=new Worker(new URL('./railway-stream-worker.mjs',import.meta.url),{type:'module'});}
 catch(error){console.warn('Railway terrain worker unavailable:',error.message);disableRailwayStream(t,'unavailable');return null;}
 delete t.streamStop;
 const s={design:t.design,queue:new Map(),ready:new Map(),busy:false,errors:[],serial:0,readyBytes:0,pinned:new Set(),baseline:new Set(),baseGrass:new Map(),generation:0};
 s.worker=worker;
 // One worker, one painter at a time. Let it continue a short run of
 // visible props while the main thread is busy drawing the current frame.
 const following=[];
 s.queueEpoch=0;s.nextSpecAt=0;
 // Index replaceable animation jobs by family. Requesting the next pose
 // no longer scans every terrain, prop and prefetch job in the queue.
 const queuedFamily=new Map();
 s.dropQueued=key=>{
  const family=s.queue.get(key)?.args.family;
  if(family&&queuedFamily.get(family)===key)queuedFamily.delete(family);
  const removed=s.queue.delete(key);if(removed)s.queueEpoch++;return removed;
 };
 s.request=(kind,key,args={},priority=0)=>{
  if(s.ready.has(key)){
   const value=s.ready.get(key);
   // Forecasting a tile is not evidence that either camera used it.
   if(!args.prefetch){s.ready.delete(key);s.ready.set(key,value);}
   return value;
  }
  const previous=s.queue.get(key);
  if(previous){
   if(priority>previous.priority||!args.prefetch&&previous.args.prefetch)s.queueEpoch++;
   previous.priority=Math.max(priority,previous.priority);
   previous.seen=performance.now();
   if(!args.prefetch&&previous.args.prefetch)previous.args.prefetch=false;
  }else if(s.active!==key&&!following.includes(key)){
   if(args.family){const old=queuedFamily.get(args.family);if(old!==undefined)s.dropQueued(old);queuedFamily.set(args.family,key);}
   s.queue.set(key,{kind,key,args,priority,serial:s.serial++,seen:performance.now()});s.queueEpoch++;
  }
  if(!s.planning)s.pump();
  return null;
 };
 s.pump=()=>{
  if(s.busy||s.failed||!s.queue.size)return;
  const now=performance.now(),budget=railwayWorkBudget(t,now),holdSpec=budget.level>0&&now<s.nextSpecAt;
  // While cooling off, an unchanged speculative-only queue needs no repeat
  // scan on every render request. Any new/promoted visible job bypasses it.
  if(holdSpec&&s.specOnlyEpoch===s.queueEpoch)return;
  let next;
  for(const [key,job]of s.queue){
   if(now-job.seen>800&&job.priority<200&&!s.baseline.has(key)){s.dropQueued(key);continue;}
   if(holdSpec&&railwaySpeculative(s,job))continue;
   if(!next||job.priority>next.priority||job.priority===next.priority&&job.serial<next.serial)next=job;
  }
  if(!next){if(holdSpec)s.specOnlyEpoch=s.queueEpoch;return;}
  s.activeSpeculative=!!railwaySpeculative(s,next);
  s.dropQueued(next.key);s.active=next.key;s.activeAt=now;s.busy=true;
  const visible=job=>job.kind==='prop'&&job.priority===170&&!job.args.family&&!job.args.prefetch;
  if(!visible(next)||s.singlePropDispatch)return worker.postMessage(next);
  // Cap both latency for newly arriving terrain and transient bitmap
  // storage. Keep Map insertion order for equal-priority promoted jobs.
  let pixels=next.args.size*next.args.height;
  const jobs=[next];
  for(const job of s.queue.values()){
   if(job.priority!==next.priority)continue;
   if(!visible(job))break;
   pixels+=job.args.size*job.args.height;
   if(!(pixels<=budget.batchPixels))break;
   jobs.push(job);following.push(job.key);s.dropQueued(job.key);
   if(jobs.length===budget.batch)break;
  }
  worker.postMessage(jobs.length>1?{kind:'props',jobs}:next);
 };
 worker.onmessage=({data})=>{
  s.hasWorkerReply=true;s.busy=false;
  if(s.activeSpeculative){s.nextSpecAt=performance.now()+railwayWorkBudget(t).specGap;s.activeSpeculative=false;}
  if(data.error){
   s.errors.push(data.error);console.error('Railway terrain worker:',data.error);s.failed=true;
   return;
  }
  s.active=following.shift()??null;
  if(s.active!==null){s.busy=true;s.activeAt=performance.now();}
  for(const item of data.baseGrass||[]){
   s.baseGrass.delete(item.key);s.baseGrass.set(item.key,item.data);
   if(s.baseGrass.size>256)s.baseGrass.delete(s.baseGrass.keys().next().value);
  }
  if(data.railField)t.meadowRailField=data.railField;
  if(data.worlds?.length){
   s.generation++;t.wildNativeWorlds??=new Map();
   for(const [key,value] of data.worlds){
    const existing=t.wildNativeWorlds.get(key);
    if(existing&&!value.prepared)continue;
    // Terrain may have arrived first. Preserve any live prop identities if the
    // main thread has already accepted and indexed that earlier record.
    const record=existing?.accepted?existing:value;
    t.wildNativeWorlds.set(key,record);
    if(value.prepared){
     (s.regionActivation??=new Map()).set(key,record);
     const cell=key.slice(0,key.indexOf(':'))+':'+value.cx+':'+value.cy;
     const byCell=s.sceneryByCell??=new Map();
     if(!byCell.has(cell))byCell.set(cell,new Map());
     byCell.get(cell).set(key,record);
    }
   }
  }
  if(data.forest?.length){
   t.forestChunks??=new Map();
   for(const [key,value] of data.forest)if(!t.forestChunks.has(key))t.forestChunks.set(key,value);
  }
  const previous=s.ready.get(data.key),value=data.value||data.bitmap||true;
  if(previous&&previous!==value){
   s.readyBytes-=readyBytes(previous);
   (previous.ground||previous).close?.();
   s.ready.delete(data.key);
  }
  s.ready.set(data.key,value);
  if(previous!==value)s.readyBytes+=readyBytes(value);
  trimReadyAssets(s,data.key);
  s.pump();
 };
 worker.onerror=e=>{s.errors.push(e.message);s.failed=true;s.busy=false;console.error('Railway terrain worker:',e.message);};
 const home=wildHomesteadSource(t.design);
 t.preparing=true;worker.postMessage({kind:'init',design:home?{...t.design,wildHomesteadSource:home}:t.design});t.terrainStream=s;return s;
}
export function stopRailwayStream(t){
 const stream=t?.terrainStream;
 if(stream){clearTimeout(stream.localStartupTimer);stream.worker.terminate();for(const v of stream.ready.values())(v.ground||v)?.close?.();}
 if(t){delete t.terrainStream;delete t.preparing;}
}
export function railwayStarting(t,groundReady,now=performance.now()){
 const stream=t.terrainStream;
 if(!t.preparing||!stream)return false;
 stream.startupAt??=now;
 if(stream.failed||now-stream.startupAt>(t.design.wildLands?COLD_WORKER_TIMEOUT:JOB_TIMEOUT)){
  // The synchronous renderer can supply the same terrain and collision data.
  disableRailwayStream(t,stream.failed?'worker-error':'startup-timeout',now);return false;
 }
 const collisionReady=[...(stream.views?.values()||[])].every(plan=>
  [...(plan.startupRegions||[])].every(key=>stream.ready.has(key)));
 if(groundReady&&collisionReady){
  t.preparing=false;stream.startedAt=now;return false;
 }
 return true;
}
function regionRequest(t,s,x,y,priority,wanted){
 const cx=Math.floor(x/1600),cy=Math.floor(y/1600),room=t.design.activeRoom||null;
 // Adjacent ray samples usually hit the same cell. Remember the key only.
 // A room transition, removal or new worker must still check actual readiness.
 let last=s.lastRegion;
 if(!last||last.cx!==cx||last.cy!==cy||last.room!==room){
  last=s.lastRegion={cx,cy,room,key:`region:${room||'surface'}:${cx}:${cy}`};
 }
 const key=last.key;
 if(wanted)wanted.add(key);
 // A completed region is a zero-byte flag, never a candidate for eviction.
 // Image entries and pending requests still use the normal LRU and priorities.
 if(s.ready.get(key)!==true)s.request('region',key,{cx,cy,room,prefetch:!!wanted},priority);
 return key;
}
export function streamRegion(t,x,y,priority=10){
 const s=railwayStream(t);
 return !s||s.ready.has(regionRequest(t,s,x,y,priority));
}
export function streamImage(t,kind,key,args,priority=5){return railwayStream(t)?.request(kind,key,{...args,room:t.design.activeRoom||null},priority);}

function primeWildLandsStart(t,s){
 if(!t.design.wildLands||typeof window==='undefined'||s.localStartupPending)return;
 s.localStartupAttempted??=new Set();
 const pending=[...s.views.values()].flatMap(plan=>[...(plan.startupRegions||[])]);
 const key=pending.find(region=>!s.ready.has(region)&&!s.localStartupAttempted.has(region));
 if(!key)return;
 s.localStartupAttempted.add(key);
 s.localStartupPending=true;
 // Give the streamed view time to display its backdrop, then prepare only the
 // party's collision region with the module graph already loaded by the game.
 s.localStartupTimer=setTimeout(async()=>{
  try{
   const {nativeWildProps}=await import('./wild-native-biomes.mjs');
   const [,room,x,y]=key.split(':');
   if(t.terrainStream!==s||!t.preparing||s.ready.has(key)||room!==(t.design.activeRoom||'surface'))return;
   const local={
    design:t.design,route:t.route,otherRoutes:t.otherRoutes,viewZoom:1,streamDisabled:true,
    wildNativeWorlds:t.wildNativeWorlds??=new Map(),nativeKinds:t.nativeKinds??=new Map(),
   };
   nativeWildProps(local,railwayRegionInterior(Number(x),Number(y)));
   s.ready.set(key,true);
  }catch(error){console.warn('Local railway startup:',error.message);}
  finally{s.localStartupPending=false;}
 },24);
}

function warmBaseline(t,s,now){
 if(!t.design.wildLands||t.design.activeRoom||now-s.startedAt<750)return;
 const columns=Math.ceil(t.design.width/2048),rows=Math.ceil(t.design.height/2048);
 if(!s.baseline.size)for(let y=0;y<rows;y++)for(let x=0;x<columns;x++)s.baseline.add(`floor:surface:2048:${x}:${y}`);
 let pending=Number(s.baseline.has(s.active));
 for(const key of s.queue.keys())if(s.baseline.has(key))pending++;
 // Baseline work fills spare capacity instead of posting forty jobs on entry.
 for(const key of s.baseline){
  if(pending>=2)break;
  if(s.ready.has(key)||s.queue.has(key)||s.active===key)continue;
  const [, , , x, y]=key.split(':');
  s.request('floor',key,{x:x*2048,y:y*2048,span:2048,far:true,room:null,seed:t.grassSeed||42},40);
  pending++;
 }
}

export function prepareRailwayView(t,bounds,players=[],viewId='shared'){
 const s=railwayStream(t);if(!s)return;const now=performance.now();s.views??=new Map();
 // Local collision can make The Wild Lands playable while the new Worker is
 // still loading its own module graph. Regular jobs keep the shorter deadline.
 const timeout=t.design.wildLands&&!s.hasWorkerReply?COLD_WORKER_TIMEOUT:JOB_TIMEOUT;
 if(s.busy&&now-s.activeAt>timeout){disableRailwayStream(t,timeout===COLD_WORKER_TIMEOUT?'cold-timeout':'job-timeout',now);return;}
 const room=t.design.activeRoom||null;
 if(room!==s.viewRoom){
  s.viewRoom=room;s.views.clear();s.pinned.clear();
  for(const [key,job] of s.queue)if((job.args.room||null)!==room)s.dropQueued(key);
 }
 for(const [id,view]of s.views)if(now-view.seen>1000)s.views.delete(id);
 let plan=s.views.get(viewId);if(!plan){plan={seen:now,pinned:new Set(),wanted:new Set()};s.views.set(viewId,plan);}plan.seen=now;
 if(t.preparing){
  plan.startupRegions=new Set(players.map(p=>regionRequest(t,s,p.x,p.y,220)));
  s.prepareNearPoses=false;
  primeWildLandsStart(t,s);
  return;
 }
 if(t.wildLandsOverview)return;
 const last=plan.lastView,dt=last?Math.max(.016,(now-last.time)/1000):.016,budget=railwayWorkBudget(t,now);
 const cx=(bounds.left+bounds.right)/2,cy=(bounds.top+bounds.bottom)/2,width=bounds.right-bounds.left,height=bounds.bottom-bounds.top,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const jumped=!!last&&Math.hypot(cx-last.x,cy-last.y)>Math.max(320,width*.85);
 const cameraVX=last&&!jumped?clamp((cx-last.x)/dt,-850,850):0,cameraVY=last&&!jumped?clamp((cy-last.y)/dt,-850,850):0;
 // Player movement gives the worker a head start when a smoothed camera
 // has not moved yet. Ignore teleports and velocities from other views.
 plan.motion??=new Map();let px=0,py=0,fastest=0;
 for(const p of players){
  let old=plan.motion.get(p.id);
  if(old&&!jumped){const dx=p.x-old.x,dy=p.y-old.y,dist=Math.hypot(dx,dy),speed=dist/dt;
   if(p.x>=bounds.left-200&&p.x<=bounds.right+200&&p.y>=bounds.top-200&&p.y<=bounds.bottom+200&&dist<Math.max(80,dt*1200)&&speed>fastest){fastest=speed;px=clamp(dx/dt,-850,850);py=clamp(dy/dt,-850,850);}
   old.x=p.x;old.y=p.y;
  }else plan.motion.set(p.id,{x:p.x,y:p.y});
 }
 if(plan.motion.size>players.length)for(const id of plan.motion.keys())if(!players.some(p=>p.id===id))plan.motion.delete(id);
 const usePlayer=fastest>35&&Math.hypot(cameraVX,cameraVY)<fastest*.65;
 const ax=usePlayer?cameraVX*.35+px*.65:cameraVX,ay=usePlayer?cameraVY*.35+py*.65:cameraVY;
 const vx=last&&!jumped?(last.vx||0)*.65+ax*.35:0,vy=last&&!jumped?(last.vy||0)*.65+ay*.35:0,widthRate=last&&!jumped?(width-last.width)/dt:0;
 if(jumped)plan.nextPlan=0;
 s.lastView=plan.lastView={x:cx,y:cy,width,vx,vy,time:now};
 if(plan.nextPlan>now)return;plan.nextPlan=now+(Math.hypot(vx,vy)>200?Math.min(150,budget.planMs):budget.planMs);plan.pinned.clear();
 const cavern=room==='caverns',far=(t.viewZoom||1)<.3,margin=cavern?384:far?2048:budget.shoulder,lookX=vx*(cavern?1:3),lookY=vy*(cavern?1:3);
 const top=wildLandsTop(t.design);
 const area={left:Math.max(0,bounds.left-margin+Math.min(0,lookX)),right:Math.min(t.design.width,bounds.right+margin+Math.max(0,lookX)),top:Math.max(top,bounds.top-margin+Math.min(0,lookY)),bottom:Math.min(t.design.height,bounds.bottom+margin+Math.max(0,lookY))};
 if(cavern){const b=HOLLOWDEEP_BOUNDS;area.left=Math.max(area.left,b.left-96);area.right=Math.min(area.right,b.right+96);area.top=Math.max(area.top,b.top-96);area.bottom=Math.min(area.bottom,b.bottom+96);}
 s.prepareNearPoses=!cavern&&far&&(t.viewZoom||1)>.2&&widthRate< -30;
 const wanted=plan.wanted=new Set();
 const tileRanks=plan.tileRanks=new Map();
 const rank=(key,priority)=>tileRanks.set(key,Math.max(priority,tileRanks.get(key)||0));
 const inView=(x,y,size)=>x<bounds.right&&x+size>bounds.left&&y<bounds.bottom&&y+size>bounds.top;
 const includes=(x,y,size,px,py)=>px>=x&&py>=y&&px<x+size&&py<y+size;
 function floor(size,isFar,forecast,priority,visiblePriority=priority){
  for(let row=Math.floor(forecast.top/size);row<=Math.floor((forecast.bottom-.1)/size);row++){
   for(let col=Math.floor(forecast.left/size);col<=Math.floor((forecast.right-.1)/size);col++){
    const x=col*size,y=row*size,visible=inView(x,y,size);
    const focus=visible&&visiblePriority>priority&&
      (includes(x,y,size,cx,cy)||players.some(p=>includes(x,y,size,p.x,p.y)));
    // A floor also supplies four grass meshes. Prefer the next strip in
    // the direction of travel over speculative grass and distant regions.
    const approaching=!visible&&!isFar&&visiblePriority>priority&&railwayArrival(bounds,x,y,size,vx,vy,2.5)!==Infinity;
    const tilePriority=visible&&visiblePriority>priority?(focus?visiblePriority:visiblePriority-10):approaching?168:priority;
    const key=`floor:${room||'surface'}:${size}:${col}:${row}`;
    rank(key,tilePriority);
    wanted.add(key);
    if(visible)plan.pinned.add(key);
    s.request('floor',key,{x,y,span:size,far:isFar,seed:t.grassSeed||42,room,prefetch:true},tilePriority);
    if(!isFar&&!room){
     const waterKey=`water:surface:${x}:${y}`;
     wanted.add(waterKey);
     if(visible)plan.pinned.add(waterKey);
     const waterPriority=visible&&visiblePriority>priority?175:approaching?166:95;
     rank(waterKey,waterPriority);
     s.request('water',waterKey,{x,y,room:null,prefetch:true},waterPriority);
    }
   }
  }
 }
 s.planning=true;
 try{
  // Publish the entire view before choosing the next job. Current collision
  // and visible floor then win even if the worker was idle mid-plan.
  for(const p of players)regionRequest(t,s,p.x,p.y,220,wanted);
  for(const p of players)for(const dy of [-1600,0,1600])for(const dx of [-1600,0,1600]){
   const x=p.x+dx,y=p.y+dy;
   if(!cavern&&(dx||dy)&&x>=0&&y>=top&&x<t.design.width&&y<t.design.height)regionRequest(t,s,x,y,130,wanted);
  }
  for(let row=Math.floor(area.top/1600);row<=Math.floor((area.bottom-.1)/1600);row++){
   for(let col=Math.floor(area.left/1600);col<=Math.floor((area.right-.1)/1600);col++){
    const x=col*1600,y=row*1600;
    regionRequest(t,s,x+800,y+800,inView(x,y,1600)?185:railwayArrival(bounds,x,y,1600,vx,vy,2.5)!==Infinity?178:120,wanted);
   }
  }
  if(t.design.wildLands){
   if(!cavern||far||typeof OffscreenCanvas!=='undefined'&&!hollowdeepWorkerAvailable(t))floor(far?2048:512,far,area,105,190);
   if(s.prepareNearPoses){
    const nearArea={left:Math.max(0,cx-3600+Math.min(0,lookX)),right:Math.min(t.design.width,cx+3600+Math.max(0,lookX)),top:Math.max(top,cy-2400+Math.min(0,lookY)),bottom:Math.min(t.design.height,cy+2400+Math.max(0,lookY))};
    s.nearForecast=nearArea;floor(512,false,nearArea,115);
   }
   if(!cavern&&!far&&widthRate>2000)floor(2048,true,{left:0,top:0,right:t.design.width,bottom:t.design.height},100);
  }else{
   for(let row=Math.max(0,Math.floor(bounds.top/1600));row<=Math.min(Math.ceil(t.design.height/1600)-1,Math.floor(bounds.bottom/1600));row++){
    for(let col=Math.max(0,Math.floor(bounds.left/1600));col<=Math.min(Math.ceil(t.design.width/1600)-1,Math.floor(bounds.right/1600));col++){
     const key=`forest:${col}:${row}:800`;
     plan.pinned.add(key);wanted.add(key);
     s.request('forest',key,{x:col*1600,y:row*1600,span:1600,size:800,room,prefetch:true},180);
    }
   }
  }
  if(!budget.level)warmBaseline(t,s,now);
  // Retain every viewport's work without requesting the space between them.
  s.pinned.clear();
  const allWanted=new Set();
  for(const view of s.views.values()){
   for(const key of view.pinned)s.pinned.add(key);
   for(const key of view.wanted)allWanted.add(key);
  }
  for(const [key,job] of s.queue){
   // Recompute across cameras. A former visible request otherwise keeps
   // its peak priority forever while forecasts keep refreshing its age.
   if(job.kind==='floor'||job.kind==='water'){
    let priority=0;
    for(const view of s.views.values())priority=Math.max(priority,view.tileRanks?.get(key)||0);
    if(priority){
     job.priority=priority;
     job.args.prefetch=!s.pinned.has(key);
    }else if(s.baseline.has(key)){
     job.priority=40;
     job.args.prefetch=false;
    }else if(!allWanted.has(key))s.dropQueued(key);
   }else if(job.args.prefetch&&job.kind!=='prop'&&!allWanted.has(key))s.dropQueued(key);
   // Scenery poses are keyed by native asset/phase, not terrain tile keys.
   // Their own bounded age and promotion policy owns retirement; a terrain
   // planning pass must not cancel every pending predicted tree pose.
  }
  trimReadyAssets(s);s.queueEpoch++;
 }finally{
  s.planning=false;s.pump();
 }
 s.forecast=area;
}
