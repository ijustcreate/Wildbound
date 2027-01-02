// A grid is valid only within a synchronous movement pass. Preserve array
// order because steering stops after eight contacts and pushes are sequential.
const active=new WeakMap();
const strides=new WeakMap();
// Accumulate movement only. Damage, cooldowns and action timers keep
// their original timestep. A discontinuity discards stale travel.
export function approachDelta(g,e,dt){
 if(g.enemies?.length<24||!(dt>0&&dt<=1/30)||!Number.isFinite(g.time))return dt;
 let step=strides.get(e);
 if(!step||Math.abs(g.time-step.time-dt)>.001)step={age:0,index:(Number(e.id)||0)%2};
 step.time=g.time;step.age+=dt;strides.set(e,step);
 if(++step.index<2&&step.age+dt<=1/30+1e-9)return 0;
 const elapsed=step.age;step.age=0;step.index=0;
 return elapsed;
}
const cell=x=>Math.floor(x/48);
export class CrowdGrid {
 constructor(actors,radius,extras){
  this.actors=actors;
  this.buckets=new Map();this.locations=new Map();this.order=new Map();this.max=0;
  // Keep the existing AI index enemy-only. The same buckets can optionally
  // include players and solid summons for the synchronous separation pass.
  this.extra=extras?.length?new Set():null;
  this.compare=(a,b)=>this.order.get(a)-this.order.get(b);
  actors.forEach((a,i)=>{this.order.set(a,i);this.max=Math.max(this.max,radius(a));this.move(a);});
  this.allMax=this.max;
  if(this.extra)for(const a of extras){if(this.order.has(a)||this.extra.has(a))continue;this.extra.add(a);this.allMax=Math.max(this.allMax,radius(a));this.move(a);}
 }
 contains(a){return this.order.has(a)||this.extra?.has(a)===true;}
 move(a){
  const key=cell(a.x)+cell(a.y)*1048576,old=this.locations.get(a);
  if(key===old)return;
  this.buckets.get(old)?.delete(a);
  if(!this.buckets.has(key))this.buckets.set(key,new Set());
  this.buckets.get(key).add(a);this.locations.set(a,key);
 }
 nearInto(a,r,out,ordered=true,allActors=false){
  out.length=0;
  for(let y=cell(a.y-r);y<=cell(a.y+r);y++)for(let x=cell(a.x-r);x<=cell(a.x+r);x++){
   const bucket=this.buckets.get(x+y*1048576);
   if(bucket)for(const b of bucket)if(allActors||!this.extra||this.order.has(b))out.push(b);
  }
  if(ordered&&out.length>1)out.sort(this.compare);
  return out;
 }
 near(a,r,ordered=true){return this.nearInto(a,r,[],ordered);}
 // Read-only predicate query: no returned array, no sorting, and no new grid.
 // For tiny populations or a broad attack lane, the original array scan is
 // cheaper than a large rectangle of empty bucket lookups.
 anyNear(a,r,test){
  if(this.actors.length<48)return this.actors.some(test);
  const left=cell(a.x-r),right=cell(a.x+r),top=cell(a.y-r),bottom=cell(a.y+r);
  const cells=(right-left+1)*(bottom-top+1);
  if(!Number.isFinite(cells)||cells>this.actors.length*.70)return this.actors.some(test);
  for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
   const bucket=this.buckets.get(x+y*1048576);
   if(bucket)for(const b of bucket)if((!this.extra||this.order.has(b))&&test(b))return true;
  }
  return false;
 }
}
export function duringCrowd(g,actors,radius,fn,extras){
 if(actors.length+(extras?.length||0)<24)return fn(null);
 const previous=active.get(g),grid=new CrowdGrid(actors,radius,extras);
 active.set(g,grid);
 try{return fn(grid);}finally{if(previous)active.set(g,previous);else active.delete(g);}
}
// Summoning, despawning or replacing the list invalidates the pass. Fall
// back to the live list until the next pass builds a complete index.
export function crowdGrid(g){
 const grid=active.get(g);
 if(grid&&(grid.actors!==g.enemies||grid.order.size!==g.enemies.length)){
  active.delete(g);return;
 }
 return grid;
}
export function movedInCrowd(g,a){
 const grid=active.get(g);if(grid?.contains(a))grid.move(a);
}

