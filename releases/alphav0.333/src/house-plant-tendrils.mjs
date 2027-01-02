import {trainOutsideCombatBlocked} from './train-combat-shelter.mjs';
import {clearShot,segmentOpen} from './navigation.mjs';
import {damageDebug,traceCircle,traceContact} from './damage-range-debug.mjs';
import {isCharmed} from './succubus-charm.mjs';
import {spawnParticleEffect} from './particles.mjs';
import {selectMawOpening,validateMawOpening,breachMawOpening} from './maw-openings.mjs';

const ROOT_RADIUS=9, GRID=16, SAMPLE=3, MAX_SEARCH=420, MAX_POINTS=64;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const point=(a)=>({x:a.x,y:a.y}),mix=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
const alive=(a)=>a?.hp>0&&!a.controlledBy&&!['ally','neutral'].includes(a.faction);
const sameRoom=(a,b)=>(a.room||null)===(b.room||null);
const role=e=>e.wildPlantRole||e.boardPlantRole;
export const isHouseTendrilPlant=e=>e?.kind==='carnivorous_flower'&&!!role(e);
const config=e=>role(e)==='giant'?{length:e.wildPlantRole?315:510,reach:16,speed:100,width:9,pull:e.wildPlantRole?110:62,bite:42,hold:8}:role(e)==='sprout'?{length:e.wildPlantRole?178:225,reach:12,speed:80,width:5,pull:38,bite:23,hold:6}:{length:e.wildPlantRole?225:350,reach:14,speed:90,width:7,pull:49,bite:30,hold:7};
export const plantSenseRange=e=>config(e).length+48;
const blocked=(g,e,x,y)=>g.blocked?.(x,y,ROOT_RADIUS,false,false,false,0,0,false,e)||false;
const open=(g,e,a,b)=>segmentOpen(a,b,(x,y)=>blocked(g,e,x,y),SAMPLE);
// Margin absorbs visual sway and substep sampling at a diagonal corner.
const planBlocked=(g,e,x,y)=>g.blocked?.(x,y,ROOT_RADIUS+2,false,false,false,0,0,false,e)||false;
const planOpen=(g,e,a,b)=>segmentOpen(a,b,(x,y)=>planBlocked(g,e,x,y),2);
const routeLength=path=>path.reduce((n,p,i)=>n+(i?dist(path[i-1],p):0),0);
const targets=(g,e,eligible)=>(g.players||[]).filter(p=>!eligible||eligible.includes(p)).filter(p=>p.hp>0&&sameRoom(e,p)&&!isCharmed(p)&&!p.room&&!trainOutsideCombatBlocked(g,e,p)).sort((a,b)=>dist(e,a)-dist(e,b));
const time=g=>Number(g.time)||0;
const pathBudgets=new WeakMap();
function canPlan(g){const now=time(g);if(pathBudgets.get(g)===now)return false;pathBudgets.set(g,now);return true;}
function truncate(path,len){
 const out=[point(path[0])];let rem=len;
 for(let i=1;i<path.length&&rem>0;i++){
  const d=dist(path[i-1],path[i]);
  if(d>rem){out.push(mix(path[i-1],path[i],rem/d));break;}
  out.push(point(path[i]));rem-=d;
 }return out;
}
function resample(path,step=12){
 const out=[point(path[0])];
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i],d=dist(a,b),n=Math.ceil(d/step);
  for(let j=1;j<=n;j++)out.push(mix(a,b,j/n));
 }return out.slice(0,MAX_POINTS);
}
// bounded local A*, exact clearance on each edge, including doorway crossings.
export function findHouseTendrilPath(g,e,from,goal,maxLength){
 const gap=dist(from,goal);if(gap<3||maxLength<8)return [point(from)];
 const dest=gap>maxLength?mix(from,goal,maxLength/gap):point(goal);
 if(planOpen(g,e,from,dest))return [point(from),dest];
 const ax=Math.round(from.x/GRID),ay=Math.round(from.y/GRID),key=(x,y)=>x+','+y,at=(x,y)=>({x:x*GRID,y:y*GRID});
 const frontier=[],nodes=new Map;let best=null,bestDist=dist(from,dest);
 const neighbours=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]];
 // Reject routes that cannot improve the current search before sampling
 // their collision edges. Preserve the original endpoint check too: exact
 // coordinates matter at boundaries even when the sampled edge is clear.
 const tryPush=(x,y,cost,parent,start,p)=>{const k=key(x,y);if(cost>maxLength||nodes.get(k)?.cost<=cost)return;
  if(!planOpen(g,e,start,p)||planBlocked(g,e,p.x,p.y))return;const h=dist(p,dest),node={x,y,p,cost,parent,h};nodes.set(k,node);frontier.push(node);
 };
 for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){const p=at(ax+dx,ay+dy);tryPush(ax+dx,ay+dy,dist(from,p),null,from,p);}
 let complete=false;
 for(let i=0;i<MAX_SEARCH&&frontier.length;i++){
  let k=0;for(let j=1;j<frontier.length;j++)if(frontier[j].cost+frontier[j].h<frontier[k].cost+frontier[k].h)k=j;
  const n=frontier.splice(k,1)[0];if(nodes.get(key(n.x,n.y))!==n)continue;
  const improves=n.h<bestDist;if(improves){best=n;bestDist=n.h;}
  if((improves||n.h<48)&&n.cost+n.h<=maxLength&&planOpen(g,e,n.p,dest)){best=n;complete=true;break;}
  for(const [dx,dy] of neighbours){const x=n.x+dx,y=n.y+dy,p=at(x,y);tryPush(x,y,n.cost+dist(n.p,p),n,n.p,p);}
 }
 if(!best)return [point(from)];
 const raw=[];for(let n=best;n;n=n.parent)raw.unshift(n.p);raw.unshift(point(from));if(complete)raw.push(dest);
 // Shortcut along proved clear segments to smooth grid turns, never cut a wall corner.
 const path=[raw[0]];for(let i=0;i<raw.length-1;){let j=raw.length-1;while(j>i+1&&!planOpen(g,e,raw[i],raw[j]))j--;path.push(raw[j]);i=j;}
 return truncate(path,maxLength);
}
function makeState(e){return Array.from({length:clamp(Math.floor(e.vineTendrilCount||1),1,3)},(_,id)=>({id,phase:'rest',wait:.3+id*.55,path:[point(e)],goal:null,length:0,fragment:null,cycle:0}));}
function reset(e,v){v.path=[point(e)];v.length=0;v.goal=null;v.phase='rest';v.wait=1.1+v.id*.35;v.targetId=null;v.hold=0;}
function retract(v){v.phase='retract';v.targetId=null;v.hold=0;v.goal=null;v.biteTime=0;v.biteWait=0;v.grip=null;v.opening=null;v.pressure=0;v.seekTargetId=null;v.trackedGoal=null;v.investigateGoal=null;}
function candidate(g,e,v,eligible){
 const players=targets(g,e,eligible);
 const p=players[(v.id+v.cycle)%Math.max(1,players.length)];
 if(p&&dist(e,p)<plantSenseRange(e)){
  // Three giant tips flank rather than stack on exactly one centerline.
  if(role(e)==='giant'&&v.id){const d=dist(e,p)||1,side=v.id===1?1:-1;return {x:p.x-side*(p.y-e.y)/d*13,y:p.y+side*(p.x-e.x)/d*13,targetId:p.id};}
  return p;
 }
 const a=e.id*.97+v.id*2.094+v.cycle*1.87,r=config(e).length*(.58+(v.cycle%2)*.25);
 return {x:e.x+Math.cos(a)*r,y:e.y+Math.sin(a)*r};
}
// Check the newly-traversed part of the *actual bent route*, not a chord
// through the inside of a corner between the previous and next visible tips.
function openRouteAdvance(g,e,route,fromLength,toLength){
 let total=0;
 for(let i=1;i<route.length&&total<toLength;i++){
  const a=route[i-1],b=route[i],len=dist(a,b);if(!len)continue;
  if(total+len>fromLength){
   const lo=clamp((fromLength-total)/len,0,1),hi=clamp((toLength-total)/len,0,1);
   if(hi>lo&&!open(g,e,mix(a,b,lo),mix(a,b,hi)))return false;
  }
  total+=len;
 }
 return true;
}
function mawRoute(g,e,v,from,target,max,eligible){
 const player=targets(g,e,eligible).find(p=>p.id===(target.targetId??target.id));
 const routeFn=(a,b,length)=>findHouseTendrilPath(g,e,a,b,length);
 if(player&&!open(g,e,from,target)){
  const opening=selectMawOpening(g,e,player,from,max,routeFn);
  if(opening){v.opening=opening;return opening.path;}
 }
 const route=routeFn(from,target,max);
 // No valid opening or direct pursuit? Keep exploring accessible space
 // instead of repeatedly trying to walk through an intact wall.
 if(role(e)==='giant'&&player&&dist(route.at(-1),target)>30){
  for(let i=0;i<3;i++){
   const angle=e.id*.97+v.id*2.094+v.cycle*1.87+i*2.09,r=Math.min(max,80+i*24);
   const q={x:from.x+Math.cos(angle)*r,y:from.y+Math.sin(angle)*r};
   if(open(g,e,from,q))return [point(from),q];
  }
 }
 return route;
}
function followMawTarget(g,e,v,cfg,eligible,t){
 if(v.opening||!['grow','probe'].includes(v.phase)||t<(v.trackAt??0))return;
 const player=targets(g,e,eligible).find(p=>p.id===v.seekTargetId);
 if(!player)return;
 const from=v.path.at(-1),used=routeLength(v.path),remaining=cfg.length-used;
 if(v.investigateGoal&&(open(g,e,from,player)||dist(from,v.investigateGoal)<15))v.investigateGoal=null;
 const target=v.investigateGoal??player;
 if(v.trackedGoal&&dist(target,v.trackedGoal)<18)return;
 if(remaining<12||!canPlan(g))return;
 v.trackAt=t+.5+v.id*.09;v.trackedGoal=point(target);
 const route=mawRoute(g,e,v,from,target,remaining,eligible);
 if(route.length<2||dist(from,route.at(-1))<5)return;
 v.goal=[...v.path,...route.slice(1)];v.length=used;v.phase='grow';
}
function updateFragment(v,dt){if(v.fragment){v.fragment.age+=dt;if(v.fragment.age>=1.25)v.fragment=null;}}
function tipDamage(g,e,v,cfg,eligible){
 const tip=v.path.at(-1),p=targets(g,e,eligible).find(p=>dist(tip,p)<cfg.reach+5&&(p.jumpHeight||0)<12);
 if(damageDebug.enemy)traceCircle(g,'enemy',tip.x,tip.y,cfg.reach+5,'House plant grasp',e,'sample');
 if(!p||p.invuln>0||p.dashTime>0||!open(g,e,tip,p)||g.shieldBlocks?.(p,{...e,x:tip.x,y:tip.y}))return false;
 // Never stack grapples from a giant's three tendrils or another flower.
 if((g.enemies||[]).some(a=>a.hp>0&&a.houseVines?.some(w=>w.phase==='holding'&&w.targetId===p.id)))return false;
 v.path.push(point(p));v.length=routeLength(v.path);
 v.opening=null;v.pressure=0;v.targetId=p.id;v.phase='holding';v.hold=cfg.hold;v.hit=false;v.grip=point(p);v.biteTime=0;v.biteWait=.25;
 g.effects?.push({x:p.x,y:p.y,text:'GRASP!',color:'#b8dc7a',life:.6});
 return true;
}
export function tickHousePlantTendrils(g,e,dt,eligible){
 if(!isHouseTendrilPlant(e))return false;
 if(!alive(e)||e.hp<=0){delete e.houseVines;delete e.animationAction;delete e.poseTime;e.attack=0;return false;}
 const t=time(g),cfg=config(e);
 if(e.wildPlantRole&&!eligible?.length&&!e.houseVines){e.moving=false;e.state='idle';return true;}
 e.houseVines??=makeState(e);
 const hurt=e.vinePreviousHp!=null&&e.hp<e.vinePreviousHp;e.vinePreviousHp=e.hp;
 for(const v of e.houseVines){
  updateFragment(v,dt);
  if(e.wildPlantRole&&!eligible?.length){if(v.phase!=='rest'&&v.phase!=='retract')retract(v);if(v.phase==='rest')continue;}
  if(e.frozen>0||e.stun>0){if(['holding','pressure'].includes(v.phase))retract(v);continue;}
  if(hurt&&['holding','pressure'].includes(v.phase))retract(v);
  // A closing door may obstruct the body, not just its growing tip.
  // Recheck the drawn path on a bounded cadence and withdraw to the last
  // clear portion rather than clipping through newly closed geometry.
  if(v.path.length>1&&v.phase!=='retract'&&t>=(v.clearCheckAt??0)){
   v.clearCheckAt=t+.65+v.id*.07;
   const blockedIndex=v.path.findIndex((p,i)=>i>0&&!open(g,e,v.path[i-1],p));
   if(blockedIndex>0){v.path=v.path.slice(0,blockedIndex);v.length=routeLength(v.path);retract(v);}
  }
  if(v.opening&&v.phase==='grow'&&t>=(v.openingCheckAt??0)){
   v.openingCheckAt=t+.4;if(!validateMawOpening(g,e,v.opening)){retract(v);continue;}
  }
  followMawTarget(g,e,v,cfg,eligible,t);
  if(v.phase==='rest'){
   v.wait-=dt;if(v.wait>0||v.fragment)continue;
   if(!canPlan(g)){v.wait=.12;continue;}
   v.cycle++;const target=candidate(g,e,v,eligible);let start=e;
   if(role(e)==='giant'&&v.id){
    const d=dist(e,target)||1,side=v.id===1?1:-1,branch={x:e.x-(target.y-e.y)/d*side*20,y:e.y+(target.x-e.x)/d*side*20};
    if(open(g,e,e,branch))start=branch;
   }
   v.seekTargetId=target.targetId??target.id??null;v.trackedGoal=point(target);v.trackAt=t+.5;
   v.goal=mawRoute(g,e,v,start,target,cfg.length-dist(e,start),eligible);
   if(start!==e)v.goal.unshift(point(e));
   v.length=0;v.path=[point(e)];v.phase=v.goal.length>1?'grow':'rest';if(v.phase==='rest')v.wait=1.3;
  }else if(v.phase==='grow'){
   const nextLength=Math.min(routeLength(v.goal),v.length+cfg.speed*dt),path=resample(truncate(v.goal,nextLength));
   // Door closes/furniture moves: stop before obstruction and retract.
   if(!openRouteAdvance(g,e,v.goal,v.length,nextLength)){retract(v);continue;}
   v.length=nextLength;v.path=path;
   if(tipDamage(g,e,v,cfg,eligible))continue;
   if(v.length>=routeLength(v.goal)-.01){
    if(v.opening){v.phase='pressure';v.pressure=0;v.nextTap=.12;v.openingCheckAt=0;}
    else {v.phase='probe';v.wait=.8;}
   }
  }else if(v.phase==='pressure'){
   if(!v.opening||dist(v.path.at(-1),v.opening.approach)>4){retract(v);continue;}
   if(t>=(v.openingCheckAt??0)){
    v.openingCheckAt=t+.25;
    if(!validateMawOpening(g,e,v.opening)){retract(v);continue;}
   }
   v.pressure+=dt;const door=v.opening.kind==='door';
   if(v.pressure>=v.nextTap){
    v.nextTap+=door?.55:.34;
    g.effects?.push({x:v.opening.center.x,y:v.opening.center.y-7,text:door?'CREAK':'TAP',color:door?'#c7d28b':'#d0e6d6',life:.32});
    g.onSound?.('hit',v.opening.center);
   }
   if(v.pressure>=(door?2.2:1.12)){
    if(!breachMawOpening(g,e,v.opening)){retract(v);continue;}
    // Real opening now exists. Continue from the current tip rather than
    // teleporting onto the other side; ordinary range and path checks apply.
    v.investigateGoal=door?point(v.opening.goal):null;v.opening=null;v.pressure=0;v.trackedGoal=null;v.trackAt=t;
    v.phase='probe';v.wait=1;
   }
  }else if(v.phase==='probe'){
   if(tipDamage(g,e,v,cfg,eligible))continue;
   v.wait-=dt;if(v.wait<=0)retract(v);
  }else if(v.phase==='holding'){
   const p=(g.players||[]).find(a=>a.id===v.targetId),tip=v.path.at(-1),strong=e.wildPlantRole==='giant';
   if(!p||trainOutsideCombatBlocked(g,e,p)||p.hp<=0||p.dashTime>0||(p.jumpHeight||0)>14||p.swimming||p.vehicleId||p.broomMount||isCharmed(p)||(e.wildPlantRole&&!eligible?.includes(p))||!sameRoom(p,e)||dist(p,tip)>(strong?76:48)||v.hold<=0){retract(v);continue;}
   v.hold-=dt;
   // The tether follows normal input but retracts against it. Subtract the
   // outward movement already performed this tick, then apply the slow pull
   // along the proved-clear previous route. No teleport or root lock.
   const gap=dist(p,tip),previousLen=routeLength(v.path);
   if(!open(g,e,p,tip)){retract(v);continue;}
   const near=dist(p,e)<=cfg.bite&&open(g,e,p,e);
   if(!near){
    v.biteTime=0;v.biteWait=.2;
    const nextLen=Math.max(cfg.bite*.52,previousLen-cfg.pull*dt),next=truncate(v.path,nextLen),end=next.at(-1),travel=dist(p,end);
    if(open(g,e,p,end)&&travel>0){
     const step=Math.min(travel,Math.min((strong?650:350)*dt,gap+cfg.pull*dt));
     g.moveActor?.(p,(end.x-p.x)*step/travel,(end.y-p.y)*step/travel);
     // Actual successful movement, rather than an assumed position, owns tip.
     if(dist(p,end)<=3){v.path=next;v.path[v.path.length-1]=point(p);}
     else{v.path=v.path.slice(0,-1);v.path.push(point(p));}
     v.length=routeLength(v.path);
    }
   }else{
    // A readable open-maw windup and brief recovery for each bite. Dodge,
    // jump, damage the plant or cut the visible tether to stop the attack.
    const dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy)||1;e.faceX=dx/d;e.faceY=dy/d;
    if(v.biteWait>0)v.biteWait=Math.max(0,v.biteWait-dt);
    else{
     v.biteTime=(v.biteTime||0)+dt;
     if(v.biteTime>=.48){if(!p.invuln){const hp=p.hp;g.hurt?.(p,e.damage||14,e);if(p.hp<hp){spawnParticleEffect(g,'vine-sap-hit',p.x,p.y-14,Math.round((g.time||0)*1000)+v.id*17);g.effects?.push({x:p.x,y:p.y-14,text:'CHOMP!',color:'#e9db84',life:.4});}}v.biteTime=0;v.biteWait=.75;}
    }
    // Pull a fleeing target back into bite range, but leave visible body space.
    if(gap>1){const step=Math.min(gap,(strong?650:350)*dt);g.moveActor?.(p,(tip.x-p.x)*step/gap,(tip.y-p.y)*step/gap);}
    v.path[v.path.length-1]=point(p);v.length=routeLength(v.path);
   }
  }else if(v.phase==='retract'){
   const len=routeLength(v.path)-112*dt;
   if(len<=2)reset(e,v);
   else {v.path=truncate(v.path,len);v.length=len;}
  }
 }
 e.moving=false;const held=e.houseVines.find(v=>v.phase==='holding');
 e.state=held?'swallow':'idle';e.attack=held?.biteTime>0?(.48-held.biteTime):0;
 if(held){e.animationAction=held.biteTime>0?'attack':'grab';e.poseTime=held.biteTime>0?Math.min(1,held.biteTime/.48):.35;}
 else {delete e.animationAction;delete e.poseTime;}
 return true;
}
// The visible vine and cut share path coordinates and segment widths; a hit
// must be inside the actual melee sector and have unobstructed contact.
export function tendrilRadius(e,index,count){return Math.max(2,config(e).width*.5*(1-.6*index/Math.max(1,count-1)));}
export function cutHousePlantTendrils(g,p,range,arc=100,damage=1){
 if(!p||p.hp<=0||p.room||g.paused||isCharmed(p)||damage<=0)return 0;
 const face=Math.hypot(p.faceX||0,p.faceY||0)||1,cos=Math.cos(arc*Math.PI/360);let hits=0;
 for(const e of g.enemies||[]){if(!alive(e)||!isHouseTendrilPlant(e)||!sameRoom(p,e))continue;
  for(const v of e.houseVines||[]){if(!['grow','probe','holding','pressure'].includes(v.phase)||v.path.length<2)continue;
   let cut=null,best=Infinity;
   for(let i=1;i<v.path.length;i++){
    const a=v.path[i-1],b=v.path[i],d=dist(a,b),n=Math.max(1,Math.ceil(d/3)),r=tendrilRadius(e,i,v.path.length);
    for(let j=0;j<=n;j++){const q=mix(a,b,j/n),dx=q.x-p.x,dy=q.y-p.y,dd=Math.hypot(dx,dy);
     if(dd>range+r||dd>=best||dd>r&&(dx*p.faceX+dy*p.faceY)/(dd*face)<cos||!clearShot(g,p,q,1))continue;
     if(dist(e,q)<12)continue;cut={i,q};best=dd;
    }
   }
   if(!cut)continue;
   const {i,q}=cut,detached=[q,...v.path.slice(i)],connected=[...v.path.slice(0,i),q];
   v.fragment=detached.length>1?{path:detached,age:0,seed:v.id+e.id}:null;
   v.path=connected;v.length=routeLength(connected);retract(v);hits++;
   g.effects?.push({x:q.x,y:q.y,text:'SNIP',color:'#e3e7a0',life:.4});
   spawnParticleEffect(g,'vine-sap-cut',q.x,q.y,e.id+v.id);
   g.onSound?.('harvest',p);if(damageDebug.player)traceContact(g,'player',q,'Vine cut');
  }
 }return hits;
}

// Rooted sandbox/controller uses the native plant path and rounded ribbon,
// but never enters hostile house-breach logic or relocates the rooted body.
const flowerTarget=(e,p)=>p&&p!==e&&p.hp>0&&sameRoom(e,p)&&p.faction!=='ally'&&p.faction!=='neutral'&&!p.controlledBy;
export function beginControlledFlowerBite(g,e,targets=[],aimX=e.faceX??0,aimY=e.faceY??1){
 if(e?.kind!=='carnivorous_flower'||e.controlledBy==null||e.hp<=0||e.cooldown>0||e.controlledFlowerBite||e.controlledFlowerVine?.phase==='holding')return false;
 const d=Math.hypot(aimX,aimY)||1;e.faceX=aimX/d;e.faceY=aimY/d;e.moving=false;e.state='windup';e.animationAction='attack';e.poseTime=0;
 e.controlledFlowerBite={phase:'windup',age:0,dx:e.faceX,dy:e.faceY};g.onSound?.('attack',e);return true;
}
function flowerHit(g,e,p,damageEnemy){
 if(!flowerTarget(e,p)||typeof damageEnemy!=='function')return false;
 const hp=p.hp,owner=g.players?.find(q=>q.id===e.controlledBy);
 damageEnemy(p,e.damage||14,'physical',{g,p:owner,secondary:true});if(p.hp<hp){p.killedBy=owner?.id;p.aggro=true;}return p.hp<hp;
}
function flowerSeek(g,e,v,targets){
 const max=config(e).length;
 const candidates=targets.filter(p=>flowerTarget(e,p)&&dist(e,p)<=max).sort((a,b)=>dist(e,a)-dist(e,b)).slice(0,3);
 for(const p of candidates){
  const route=findHouseTendrilPath(g,e,e,p,max);if(route.length<2||dist(route.at(-1),p)>config(e).reach+4)continue;
  v.targetId=p.id;v.goal=route;v.path=[point(e)];v.length=0;v.phase='grow';v.trackAt=time(g)+.35;v.trackedGoal=point(p);return true;
 }
 return false;
}
export function tickControlledFlower(g,e,dt,targets=[],held=false,damageEnemy){
 if(e?.kind!=='carnivorous_flower'||e.controlledBy==null)return false;
 e.moving=false;e.vx=e.vy=0;e.cooldown=Math.max(0,(e.cooldown||0)-dt);const bite=e.controlledFlowerBite;
 if(e.hp<=0){delete e.controlledFlowerVine;delete e.controlledFlowerBite;delete e.animationAction;return false;}
 if(bite){
  bite.age+=dt;e.animationAction='attack';e.faceX=bite.dx;e.faceY=bite.dy;e.poseTime=Math.min(1,bite.age/.82);
  if(bite.phase==='windup'&&bite.age>=.44){bite.phase='recover';e.state='attack';
   for(const p of targets){const dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy)||1;if(flowerTarget(e,p)&&d<=46&&(dx*bite.dx+dy*bite.dy)/d>=.44&&open(g,e,e,p))flowerHit(g,e,p,damageEnemy);}
  }
  if(bite.age>=.82){delete e.controlledFlowerBite;e.cooldown=.35;e.state='idle';delete e.animationAction;delete e.poseTime;}
  return true;
 }
 let v=e.controlledFlowerVine;
 if(!v&&held){v=e.controlledFlowerVine={id:0,phase:'rest',path:[point(e)],length:0,wait:0};}
 if(!v)return false;
 const cfg=config(e);
 if(!held||e.stun>0||e.frozen>0){if(v.phase==='rest'){delete e.controlledFlowerVine;return false;}v.phase='retract';v.targetId=null;}
 const target=targets.find(p=>p.id===v.targetId&&flowerTarget(e,p));
 if(v.phase==='rest'){
  v.wait=Math.max(0,v.wait-dt);if(v.wait===0&&held){if(!flowerSeek(g,e,v,targets))v.wait=.35;}
 }else if(v.phase==='grow'){
  if(!target||dist(e,target)>cfg.length+cfg.reach){v.phase='retract';}
  else{
   // Follow the selected nearest target, but never jump the grown tip.
   if(time(g)>=v.trackAt&&dist(target,v.trackedGoal)>12){v.trackAt=time(g)+.35;const tip=v.path.at(-1),remaining=cfg.length-v.length,tail=findHouseTendrilPath(g,e,tip,target,remaining);if(tail.length>1&&dist(tail.at(-1),target)<=cfg.reach+4){v.goal=[...v.path,...tail.slice(1)];v.length=routeLength(v.path);v.trackedGoal=point(target);}}
   const nextLength=Math.min(routeLength(v.goal),v.length+cfg.speed*1.25*dt);
   if(!openRouteAdvance(g,e,v.goal,v.length,nextLength)){v.phase='retract';}
   else{
    v.length=nextLength;v.path=resample(truncate(v.goal,nextLength));const tip=v.path.at(-1);
    if(dist(tip,target)<=cfg.reach+3&&(target.jumpHeight||0)<12&&open(g,e,tip,target)){v.phase='holding';v.biteAge=0;v.hold=0;v.path.push(point(target));v.length=routeLength(v.path);}
    else if(nextLength>=routeLength(v.goal)-.01){v.phase='retract';}
   }
  }
 }else if(v.phase==='holding'){
  if(!target||dist(target,v.path.at(-1))>45||(target.jumpHeight||0)>14||target.dashTime>0||!open(g,e,v.path.at(-1),target)){v.phase='retract';}
  else{
   v.hold+=dt;
   const d=dist(e,target);
   if(d>28){
    const next=truncate(v.path,Math.max(28,routeLength(v.path)-cfg.pull*dt)),tip=next.at(-1),gap=dist(target,tip);
    if(gap>0&&open(g,e,target,tip)){g.moveActor?.(target,(tip.x-target.x)/gap*Math.min(gap,cfg.pull*dt),(tip.y-target.y)/gap*Math.min(gap,cfg.pull*dt));if(dist(target,tip)<=4)v.path=next;v.path[v.path.length-1]=point(target);}
   }else{
    const dx=target.x-e.x,dy=target.y-e.y,length=Math.hypot(dx,dy)||1;e.faceX=dx/length;e.faceY=dy/length;e.animationAction='attack';v.biteAge+=dt;e.poseTime=Math.min(1,v.biteAge/.8);
    if(v.biteAge>=.48){flowerHit(g,e,target,damageEnemy);v.phase='retract';}
   }
   if(v.hold>cfg.hold)v.phase='retract';
  }
 }else if(v.phase==='retract'){
  const len=routeLength(v.path)-112*dt;
  if(len<=2){delete e.controlledFlowerVine;delete e.animationAction;delete e.poseTime;e.state='idle';return false;}
  v.path=truncate(v.path,len);v.length=len;
 }
 if(v.phase!=='holding'||!(v.biteAge>0)){e.animationAction=v.phase==='grow'||v.phase==='holding'?'grab':'sway';e.poseTime=v.phase==='grow'?Math.min(.55,v.length/Math.max(1,cfg.length)):.35;}
 e.state=v.phase==='holding'?'swallow':'idle';return true;
}
