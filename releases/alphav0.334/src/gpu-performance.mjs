// Optional, non-blocking GPU elapsed-query instrumentation for WebGL passes.
// The Canvas2D compositor and driver queue do not expose equivalent timers.
// Do not substitute CPU submit time for GPU elapsed time.
const CAP=240,MAX_PENDING=3,MAX_CONTEXTS=16;
const states=new Map(),results=new Map();
let enabled=false;
export const gpuProfilingEnabled=()=>enabled;
function remove(state,q){try{state.api?.remove(q);}catch{}}
function abandon(state){
 if(state.active){try{state.api?.end();}catch{}remove(state,state.active.query);state.active=null;}
 for(const token of state.pending)remove(state,token.query);
 state.pending.length=0;
}
export function resetGpuProfiling(){for(const s of states.values())abandon(s);states.clear();results.clear();}
export function setGpuProfilingEnabled(value){
 const next=!!value;if(next===enabled)return;
 resetGpuProfiling();enabled=next;
}
function row(name){
 let r=results.get(name);
 if(!r){r={status:'waiting',data:new Float64Array(CAP),count:0,next:0,dropped:0,disjoint:0};results.set(name,r);}
 return r;
}
function apiFor(gl){
 // WebGL2 has core query methods; WebGL1 uses the EXT methods.
 if(typeof gl.createQuery==='function'){
  const ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');if(!ext)return null;
  return {ext,create:()=>gl.createQuery(),begin:q=>gl.beginQuery(ext.TIME_ELAPSED_EXT,q),end:()=>gl.endQuery(ext.TIME_ELAPSED_EXT),
   ready:q=>gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE),result:q=>gl.getQueryParameter(q,gl.QUERY_RESULT),remove:q=>gl.deleteQuery(q)};
 }
 const ext=gl.getExtension('EXT_disjoint_timer_query');if(!ext)return null;
 return {ext,create:()=>ext.createQueryEXT(),begin:q=>ext.beginQueryEXT(ext.TIME_ELAPSED_EXT,q),end:()=>ext.endQueryEXT(ext.TIME_ELAPSED_EXT),
  ready:q=>ext.getQueryObjectEXT(q,ext.QUERY_RESULT_AVAILABLE_EXT),result:q=>ext.getQueryObjectEXT(q,ext.QUERY_RESULT_EXT),remove:q=>ext.deleteQueryEXT(q)};
}
function stateFor(gl){
 let s=states.get(gl);if(s)return s;
 // A profiler is opt-in. Never allocate a query or request an extension when off.
 let api=null;try{api=apiFor(gl);}catch{}
 if(states.size>=MAX_CONTEXTS){const [old,stale]=states.entries().next().value;abandon(stale);states.delete(old);}
 s={gl,api,pending:[],active:null};states.set(gl,s);return s;
}
function record(name,ns){
 const r=row(name),ms=ns/1e6;if(!Number.isFinite(ms)||ms<0){r.dropped++;return;}
 r.data[r.next]=ms;r.next=(r.next+1)%CAP;r.count=Math.min(CAP,r.count+1);r.status='available';
}
function poll(state){
 const {gl,api,pending}=state;if(!api||!pending.length)return;
 try{
  if(gl.isContextLost?.()||gl.getParameter(api.ext.GPU_DISJOINT_EXT)){
   for(const q of pending){row(q.name).disjoint++;remove(state,q.query);}pending.length=0;return;
  }
  // Never request QUERY_RESULT until QUERY_RESULT_AVAILABLE says it is ready.
  while(pending.length&&api.ready(pending[0].query)){
   const q=pending.shift();const ns=api.result(q.query);remove(state,q.query);record(q.name,ns);
  }
 }catch{for(const q of pending){row(q.name).dropped++;remove(state,q.query);}pending.length=0;}
}
export function beginGpuPass(gl,name){
 if(!enabled||!gl)return null;
 const r=row(name),s=stateFor(gl);
 if(!s.api){r.status='unsupported';return null;}
 if(gl.isContextLost?.()){r.status='context lost';abandon(s);states.delete(gl);return null;}
 poll(s);
 if(s.active||s.pending.length>=MAX_PENDING){r.dropped++;return null;}
 try{
  const query=s.api.create();if(!query){r.dropped++;return null;}
  try{s.api.begin(query);}catch{remove(s,query);r.dropped++;return null;}
  const token={name,state:s,query};s.active=token;if(r.status!=='available')r.status='waiting';return token;
 }catch{r.dropped++;return null;}
}
export function endGpuPass(token){
 if(!token)return;const s=token.state;
 if(s.active!==token)return;
 s.active=null;
 try{s.api.end();s.pending.push(token);}catch{row(token.name).dropped++;remove(s,token.query);}
}
export function gpuProfilingStats(){
 if(!enabled)return [];
 for(const [gl,s] of states){if(gl.isContextLost?.()){abandon(s);states.delete(gl);}else poll(s);}
 return [...results].map(([pass,r])=>{
  const sorted=Array.from(r.data.subarray(0,r.count)).sort((a,b)=>a-b),at=p=>sorted[Math.ceil(sorted.length*p)-1];
  return {pass,status:r.status,count:r.count,mean:r.count?sorted.reduce((a,b)=>a+b,0)/r.count:null,
   median:at(.5)??null,p95:at(.95)??null,p99:at(.99)??null,max:sorted.at(-1)??null,dropped:r.dropped,disjoint:r.disjoint};
 });
}
