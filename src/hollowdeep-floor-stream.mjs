// Dedicated bounded cave raster worker: only native topology and rock material,
// never blocked behind surface regions, grass, train or prop baking.
import {CAVE_DETAIL_SIZE,caveChunkGrid} from './hollowdeep-floor-painter.mjs';
const states=new WeakMap(),MAX=32,TIMEOUT=3500;
const clock=()=>globalThis.performance?.now?.()??Date.now();
export function hollowdeepWorkerAvailable(t){
 const old=states.get(t);if(old&&old.design!==t.design){close(old);for(const image of old.ready.values())image.close?.();states.delete(t);}
 return !t.prepareWorkerRegions&&typeof Worker!=='undefined'&&typeof OffscreenCanvas!=='undefined'&&!states.get(t)?.failed;
}
function close(s){s.worker?.terminate();s.worker=null;clearTimeout(s.idle);clearTimeout(s.deadline);s.active=null;s.pending.clear();}
function fail(s){s.failed=true;close(s);}
function pump(s){
 if(!s.worker||s.active||!s.pending.size)return;
 const [key,job]=s.pending.entries().next().value;s.pending.delete(key);s.active=key;s.activeAt=clock();
 s.deadline=setTimeout(()=>fail(s),TIMEOUT);
 try{s.worker.postMessage({key,x:job.x,y:job.y,grid:job.grid},[job.grid.buffer]);}catch{fail(s);}
}
function create(t){
 const s={design:t.design,worker:null,ready:new Map(),pending:new Map(),active:null,failed:false,activeAt:0,idle:null,deadline:null};
 states.set(t,s);return s;
}
function ensure(s){
 if(s.worker)return true;if(s.failed)return false;
 try{s.worker=new Worker(new URL('./hollowdeep-floor-worker.mjs',import.meta.url),{type:'module'});}
 catch{fail(s);return false;}
 s.worker.onmessage=({data})=>{if(data.error||data.key!==s.active||!data.bitmap){data.bitmap?.close?.();fail(s);return;}clearTimeout(s.deadline);s.active=null;
  if(s.ready.size>=MAX){const old=s.ready.keys().next().value;s.ready.get(old)?.close?.();s.ready.delete(old);}
  s.ready.set(data.key,data.bitmap);pump(s);if(!s.active&&!s.pending.size){clearTimeout(s.idle);s.idle=setTimeout(()=>{if(!s.active&&!s.pending.size)close(s);},5000);}
 };
 s.worker.onerror=()=>fail(s);return true;
}
export function requestHollowdeepDetail(t,x,y,span,kindAt){
 if(span!==CAVE_DETAIL_SIZE||!hollowdeepWorkerAvailable(t))return null;
 const s=states.get(t)||create(t),key=x+':'+y;
 if(s.ready.has(key)){const image=s.ready.get(key);s.ready.delete(key);s.ready.set(key,image);return image;}
 if(!ensure(s))return null;
 if(s.active!==key&&!s.pending.has(key)){clearTimeout(s.idle);s.pending.set(key,{x,y,grid:caveChunkGrid(x,y,kindAt)});while(s.pending.size>MAX)s.pending.delete(s.pending.keys().next().value);pump(s);}
 return null;
}
export function hollowdeepWorkerStats(t){const s=states.get(t);return s?{ready:s.ready.size,pending:s.pending.size,active:s.active,failed:s.failed,age:s.active?clock()-s.activeAt:0}:null;}
