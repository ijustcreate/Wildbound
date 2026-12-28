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
 constructor(actors,radius){
  this.actors=actors;
  this.buckets=new Map();this.locations=new Map();this.order=new Map();this.max=0;
  actors.forEach((a,i)=>{this.order.set(a,i);this.max=Math.max(this.max,radius(a));this.move(a);});
 }
 move(a){
  const key=cell(a.x)+cell(a.y)*1048576,old=this.locations.get(a);
  if(key===old)return;
  this.buckets.get(old)?.delete(a);
  if(!this.buckets.has(key))this.buckets.set(key,new Set());
  this.buckets.get(key).add(a);this.locations.set(a,key);
 }
 near(a,r,ordered=true){
  const out=[];
  for(let y=cell(a.y-r);y<=cell(a.y+r);y++)for(let x=cell(a.x-r);x<=cell(a.x+r);x++){
   const bucket=this.buckets.get(x+y*1048576);
   if(bucket)for(const b of bucket)out.push(b);
  }
  if(!ordered)return out;
  return out.sort((a,b)=>this.order.get(a)-this.order.get(b));
 }
}
export function duringCrowd(g,actors,radius,fn){
 if(actors.length<24)return fn(null);
 const previous=active.get(g),grid=new CrowdGrid(actors,radius);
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
 const grid=active.get(g);if(grid?.order.has(a))grid.move(a);
}

