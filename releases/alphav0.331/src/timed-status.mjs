// Authoritative finite status lifetime safety net. Existing species own their
// explicit per-tick decrements; only missed clocks are advanced here. No wall
// time, renderer mutation, save keys, or broad clearing of persistent auras.
const KEYS=['stun','frozen','bansheeIce','jumanjiVines','rooted','sleeping','poison','burning','charmGrace'];
const EPS=1e-9;
const revisions=new WeakMap(),layerActors=new WeakMap();
export const timedStatusActive=(actor,key)=>Number.isFinite(actor?.[key])&&actor[key]>EPS;
function mark(actor,key){let r=revisions.get(actor);if(!r)revisions.set(actor,r={});r[key]=(r[key]||0)+1;}
const revision=(actor,key)=>revisions.get(actor)?.[key]||0;
export function applyTimedStatus(actor,key,duration,replace=false){
 if(!actor||!Number.isFinite(duration)||duration<=0||actor.hp<=0)return false;
 const before=Number.isFinite(actor[key])?actor[key]:0;
 // Mark an equal-duration refresh, not just a changed numeric value. A weaker
 // non-refresh application must not postpone a surviving stronger status.
 if(replace||duration>=before){actor[key]=duration;mark(actor,key);}
 else actor[key]=before;
 return true;
}
export function clearPoison(a){a.poison=a.poisonTick=a.poisonDamage=0;delete a.poisonEnemyDamageScene;}
export function applyPoison(a,duration,damage=2,scene){
 if(!applyTimedStatus(a,'poison',duration))return false;
 // Preserve existing accepted-dose cadence (one second until next pulse).
 a.poisonTick=1;a.poisonDamage=damage;a.poisonEnemyDamageScene=scene;mark(a,'poison');
 return true;
}
export function clearBurn(a){
 a.burning=0;
 for(const key of ['burnDamage','burnTick','burnOwner','burnEnemyDamageScene','burnParticleTimer','energyBladeBurnUntil'])delete a[key];
}
function expire(a,key){
 if(key==='poison')clearPoison(a);
 else if(key==='burning')clearBurn(a);
 else{a[key]=0;if(key==='stun')delete a.stunMax;}
}
function relevant(a){return a&&KEYS.some(k=>typeof a[k]==='number'&&a[k]!==0)||a&&(a.poisonTick>0||a.burnTick!==undefined||a.stunMax!==undefined);}
export function activeStatusActors(g){
 return new Set([...(g.players||[]),...(g.enemies||[]),...(g.ghosts||[]),...(g.villageFollowers||[]),
  ...(g.players||[]).flatMap(p=>[p.hunterPet,p.ritualPet,p.scoobyPet]).filter(Boolean)].filter(Boolean));
}
function dormantSubjects(layer){
 if(!layer||typeof layer!=='object')return [];
 let list=layerActors.get(layer);
 if(!list){list=new Set([...(layer.enemies||[]),...(layer.ghosts||[]),...(layer.villageFollowers||[])].filter(relevant));layerActors.set(layer,list);}
 for(const a of list)if(!relevant(a))list.delete(a);
 return list;
}
export function captureTimedStatusFrame(g){
 if(!['play','won'].includes(g.phase)||g.paused||g.trainTest?.preparing)return null;
 const actors=activeStatusActors(g);
 // Inactive room snapshots retain actor objects; do not let a status remain
 // frozen forever simply because this room is not the current simulation pane.
 // Cached sparse subjects keep this scan bounded; no inactive damage is dealt.
 for(const layer of Object.values(g.trainTest?.expeditionRoomActors||{}))for(const a of dormantSubjects(layer))actors.add(a);
 const entries=[];
 for(const a of actors)if(relevant(a)){
  const status=[];
  for(const k of KEYS)if(typeof a[k]==='number'&&a[k]!==0||k==='stun'&&a.stunMax!==undefined||k==='poison'&&a.poisonTick>0||k==='burning'&&a.burnTick!==undefined)
   status.push([k,a[k],revision(a,k)]);
  if(status.length)entries.push([a,status]);
 }
 const charms=(g.players||[]).filter(p=>p.succubusCharm).map(p=>[p,p.succubusCharm,p.succubusCharm.remaining]);
 return {time:g.time||0,entries,charms};
}
export function finishTimedStatusFrame(g,frame,dt,clearCharm){
 if(!frame)return;
 const elapsed=Math.min(Math.max(0,Number.isFinite(dt)?dt:0),.05,Math.max(0,(g.time||0)-frame.time));
 if(!(elapsed>0))return; // pause/read/fully frozen hitstop/portal reset do not age
 for(const [a,fields] of frame.entries)for(const [key,old,rev] of fields){
  // Numeric statuses only: boolean NPC sleeping and intentional bed rest
  // are authored/resident states, not finite combat debuffs.
  if(key==='sleeping'&&a.bedRest&&a.hp>0)continue;
  if(a.hp<=0||a[key]==null||typeof a[key]==='number'&&(!Number.isFinite(a[key])||a[key]<=EPS)){expire(a,key);continue;}
  if(a[key]===old&&revision(a,key)===rev&&timedStatusActive(a,key)){
   const remaining=Math.max(0,old-elapsed);if(remaining<=EPS)expire(a,key);else a[key]=remaining;
   // A suspended/otherwise unowned DOT clock ages without offscreen damage.
   // Resume with the original period phase; never burst missed ticks.
   if(key==='poison'&&a.poison>EPS&&Number.isFinite(a.poisonTick))a.poisonTick=cycle(a.poisonTick,elapsed,1);
   if(key==='burning'&&a.burning>EPS&&Number.isFinite(a.burnTick))a.burnTick=cycle(a.burnTick,elapsed,.5);
  }
 }
 // Charm is an owned effect: the source module still exclusively performs
 // release/grace/input cleanup. Object identity detects a fresh application.
 if(clearCharm)for(const [p,charm,remaining] of frame.charms||[]){
  if(p.succubusCharm!==charm)continue;
  if(p.hp<=0||p.room||!Number.isFinite(charm.remaining)||g.phase!=='play'){clearCharm(p);continue;}
  if(charm.remaining===remaining){
   charm.remaining=Math.max(0,Math.min(5,remaining)-elapsed);
   charm.attackCooldown=Math.max(0,(charm.attackCooldown||0)-elapsed);
   if(charm.remaining<=EPS)clearCharm(p);
  }
 }
}
function cycle(left,dt,period){const n=left-dt;return n<=0?((n%period)+period)%period||period:n;}
