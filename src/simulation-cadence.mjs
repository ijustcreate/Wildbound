// Runtime-only state. No clocks, references to other actors or interpolated
// coordinates are written to saves or network snapshots.
const schedules=new WeakMap();
const preference='wildbound-adaptive-effects';
let adaptive=false;
try{adaptive=globalThis.localStorage?.getItem(preference)==='on';}catch{}
export const adaptiveEffectsEnabled=()=>adaptive;
export function setAdaptiveEffects(value){
 adaptive=!!value;
 try{globalThis.localStorage?.setItem(preference,adaptive?'on':'off');}catch{}
}
export function reduceEffects(game){
 return adaptive&&!game.liveEditView&&game.phase==='play'&&schedules.get(game)?.reduceEffects===true;
}
export function frameLoad(game,elapsed){
 let s=schedules.get(game);
 if(!s){
  s={pressure:0,heavy:false,ambient:new Map(),plans:new WeakMap(),poses:new WeakMap(),alpha:1};
  schedules.set(game,s);
 }
 // Enter after several misses, recover more slowly to avoid oscillation.
 s.pressure=Math.max(0,Math.min(30,s.pressure+(elapsed>.022?4:elapsed<.019?-1:0)));
 if(s.pressure>=12)s.heavy=true;
 if(s.pressure<=2)s.heavy=false;
 // Ignore isolated hitches and require sustained headroom before restoring shadows.
 const change=elapsed>.05?6:elapsed<.028||!s.limitShadows?-1:0;
 s.slowFrames=Math.max(0,Math.min(60,(s.slowFrames??0)+change));
 if(s.slowFrames>=48)s.limitShadows=true;
 if(s.slowFrames===0)s.limitShadows=false;
 // A few loading hitches should not change the scene. Require sustained
 // headroom before restoring effects, even on displays faster than 60 Hz.
 if(!adaptive||game.liveEditView||game.phase!=='play'){
  s.effectDebt=0;s.reduceEffects=false;
 }else{
  const delta=elapsed>1/30+.001?2:elapsed<.027?-1:s.reduceEffects?0:-1;
  s.effectDebt=Math.max(0,Math.min(90,(s.effectDebt??0)+delta));
  if(s.effectDebt>=30)s.reduceEffects=true;
  if(!s.effectDebt)s.reduceEffects=false;
 }
}
export const limitShadows=game=>schedules.get(game)?.limitShadows===true;
export function resetCadence(game){schedules.delete(game);}
export const underLoad=game=>schedules.get(game)?.heavy===true;
export function ambientDelta(game,key,dt){
 const s=schedules.get(game);
 if(!s)return dt;
 const age=(s.ambient.get(key)||0)+dt;
 const run=age+1e-9>=(s.heavy?.2:.1);
 s.ambient.set(key,run?0:age);
 return run?age:0;
}
export function pathPeriod(game,distance){
 return underLoad(game)||distance>300?.5:.2;
}
// Cache only choices, never damage, action phase, legal target membership,
// or attack visibility. Spread first refreshes across the simulation ticks.
export function decision(g,e,key,distance,compute,valid){
 const schedule=schedules.get(g);
 if(!schedule||!Number.isFinite(g.time))return compute();
 let plans=schedule.plans.get(e);
 if(!plans){plans=Object.create(null);schedule.plans.set(e,plans);}
 const old=plans[key],far=distance>300;
 const ticks=far?(schedule.heavy?15:12):(schedule.heavy?6:4);
 if(old&&old.far===far&&g.time>=old.at&&g.time+1e-9<old.next&&(!valid||valid(old.value)))return old.value;
 const value=compute(),delay=old?ticks:1+Math.abs(Number(e.id)||0)%ticks;
 plans[key]={value,far,at:g.time,next:g.time+delay/60};
 return value;
}

// Capture endpoints after each authoritative tick, including catch-up ticks.
// A stride on alternate ticks spans two display intervals. A continuous
// mover only needs one. Warps and platform attachments snap immediately.
export function captureMotion(game,dt=1/60){
 const s=schedules.get(game);
 if(!s)return;
 // At low display rates, show the latest completed step immediately.
 if(dt>1/60+1e-8){if(!s.coarse)s.poses=new WeakMap();s.coarse=true;return;}
 s.coarse=false;
 function sample(a,enemy){
  let p=s.poses.get(a);
  if(a.room||a.trainRide||a.pirateRide||a.vehicleId||a.hp<=0||a.controlledBy||
     a.jumpHeight||a.ragdollPose||a.state==='windup'||a.state==='charge'||a.attack>0){
   if(p)s.poses.delete(a);
   return;
  }
  if(!p){
   s.poses.set(a,{x:a.x,y:a.y,age:1,span:1});
   return;
  }
  const dx=a.x-p.x,dy=a.y-p.y;
  if(dx||dy){
   p.span=enemy&&p.age>=1&&a.moving?2:1;
   p.fromX=p.x;p.fromY=p.y;p.x=a.x;p.y=a.y;
   p.age=dx*dx+dy*dy>144?p.span:0;
  }else p.age=Math.min(p.span,p.age+1);
 }
 for(const a of game.players)sample(a,false);
 for(const a of game.enemies)sample(a,true);
}
export function motionPhase(game,alpha){
 const s=schedules.get(game);
 if(s)s.alpha=Math.max(0,Math.min(1,alpha));
}
export function presentedActor(game,a){
 const s=schedules.get(game),p=s?.poses.get(a);
 if(!p||p.age>=p.span||a.x!==p.x||a.y!==p.y)return a;
 const t=(p.age+s.alpha)/p.span;
 return {...a,x:p.fromX+(p.x-p.fromX)*t,y:p.fromY+(p.y-p.fromY)*t};
}
