// Bounded resident ecology for streamed surface habitats. Existing spawn,
// combat, poison, loot and hibernation ownership remain authoritative.
import {webTouches} from './spider-colony-webs.mjs';
import {timeOfDay} from './day-clock-phase.mjs';
import {actorRadius,collisionOffset,clearShot} from './navigation.mjs';
import {tickWildDrink,cancelWildDrink} from './wild-drinking.mjs';
import {avoidRivals} from './monster-factions.mjs';
import {olthoiIslandAt,isOlthoiKind} from './olthoi-island-layout.mjs';
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),finite=(x)=>Number.isFinite(x),land=new Set(['grass','sand','mud','snow','path']);
const hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
const now=g=>g.trainTest?.time??g.time??0;
const live=e=>e?.hp>0&&!e.room&&!e.controlledBy&&!e.ownerKey&&!e.allyOwner&&!e.pet&&!e.hunterPet&&e.faction!=='ally'&&!e.practiceTarget;
export function habitatKind(e){
 if(!live(e)||!e.wildSpawnKey||e.wildSpawnRoom&&e.wildSpawnRoom!=='surface'||e.boss||e.nocturnalForestSpider&&e.kind==='tarantula')return null;
 if(e.kind==='spider'||e.kind==='baby_spider')return finite(e.nestX)&&finite(e.nestY)?'silk-nest':null;
 if(e.kind==='bullywug'&&e.merlockCamp)return 'bullywug-camp';
 if(e.wildSpawnBiome==='forest'&&['forest_fox','boar'].includes(e.kind))return 'forest-forager';
 if(e.wildSpawnBiome==='forest'&&e.kind==='wolf'&&e.wildWolfPackSize)return 'forest-pack';
 if(e.kind==='crab'&&e.wildSpawnBiome==='beach'&&!String(e.wildSpawnKey).startsWith('tiki-beach-'))return 'shore-crab';
 if(isOlthoiKind(e.kind)&&String(e.wildSpawnKey).startsWith('olthoi:')&&e.kind.startsWith('olthoi_classic_'))return 'reef-colony';
 return null;
}
const PROFILES=Object.freeze({
 'silk-nest':{range:76,pace:.52,rest:3.1},'bullywug-camp':{range:126,pace:.48,rest:2.4},
 'forest-forager':{range:118,pace:.46,rest:4.7},'forest-pack':{range:122,pace:.54,rest:2.8},
 'shore-crab':{range:108,pace:.58,rest:3.6},'reef-colony':{range:116,pace:.49,rest:3.4}
});
const center=e=>habitatKind(e)==='silk-nest'?{x:e.nestX,y:e.nestY}:habitatKind(e)==='bullywug-camp'&&e.merlockCampCenter?e.merlockCampCenter:{x:e.homeX,y:e.homeY};
const validState=(raw,type)=>raw&&raw.version===1&&raw.type===type&&Number.isInteger(raw.cycle)&&raw.cycle>=0&&raw.cycle<1e6&&finite(raw.wait)&&raw.wait>=0&&raw.wait<=30;
export function snapshotHabitatEcology(e){
 const s=e.habitatEcology,type=habitatKind(e);if(!validState(s,type))return{};
 // Store only stable cadence and recent purpose, never an offscreen actor,
 // path search, references, health reward or a replacement spawn.
 return {ecology:{version:1,type,cycle:s.cycle,wait:Math.min(12,s.wait),mode:s.mode}};
}
export function restoreHabitatEcology(e,record){
 const type=habitatKind(e),raw=record?.ecology;
 if(!validState(raw,type))return false;
 e.habitatEcology={version:1,type,cycle:raw.cycle,wait:Math.min(12,raw.wait),mode:'rest',stage:'rest',elapsed:0,clock:0};
 delete e.habitatAway;return true;
}
function state(e,type){
 let s=e.habitatEcology;if(!validState(s,type)||!['rest','act','walk'].includes(s.stage)||!finite(s.clock)||!finite(s.elapsed)||s.stage==='walk'&&(!s.goal||!finite(s.goal.x+s.goal.y)||dist(s.goal,center(e))>PROFILES[type].range+40)){s=e.habitatEcology={version:1,type,cycle:0,wait:.4+(hash(e.wildSpawnKey)%20)*.1,mode:'rest',stage:'rest',elapsed:0,clock:0};}
 return s;
}
const groupFrames=new WeakMap(),planBudgets=new WeakMap();
 function claimPlan(g){const stamp=Math.floor(now(g)*5);let b=planBudgets.get(g);if(!b||b.stamp!==stamp){b={stamp,count:0};planBudgets.set(g,b);}if(b.count>=(globalThis.wildboundHandheld?.enabled?3:5))return false;b.count++;return true;}

function groups(g){
 let f=groupFrames.get(g),stamp=Math.floor(now(g)*5);
 if(f?.stamp===stamp&&f.enemies===g.enemies)return f.map;
 const map=new Map();for(const e of g.enemies||[]){if(!live(e)||!e.group&&!e.merlockCamp)continue;const key=e.merlockCamp||e.group;
  let a=map.get(key);if(!a)map.set(key,a=[]);if(a.length<10)a.push(e);}
 groupFrames.set(g,{stamp,enemies:g.enemies,map});return map;
}
const members=(g,e)=>groups(g).get(e.merlockCamp||e.group)||[];
function activeObservers(g,e,r=560){return (g.players||[]).filter(p=>p.hp>0&&!p.room&&!p.disconnected&&!p.lobbyDisconnected&&!p.spectator&&!p.unavailable&&!p.trainRide&&!p.pirateRide&&dist(p,e)<r);}
function allowed(g,e,p,opts,profile){
 const c=center(e),r=actorRadius(e),radius=profile.range+40;
 if(!finite(p.x+p.y)||!finite(c.x+c.y)||dist(c,p)>radius||opts.unsafe?.(g.trainTest,p.x,p.y,e.wildSpawnKey))return false;
 if(!land.has(opts.surfaceAt(g,p.x,p.y))||g.blocked(p.x,p.y,r+1,false,false,false,collisionOffset(g,e),0,false,e))return false;
 if(e.wildSpawnBiome&&opts.groundAt(g,p.x,p.y)!==e.wildSpawnBiome)return false;
 if(habitatKind(e)==='reef-colony'&&olthoiIslandAt(p.x,p.y,8)!==olthoiIslandAt(e.homeX,e.homeY,8))return false;
 return true;
}
function straight(g,e,goal,opts,profile){
 const d=dist(e,goal),r=actorRadius(e);if(!allowed(g,e,goal,opts,profile))return false;
 const n=Math.max(1,Math.ceil(d/18));if(n>10)return false;
 for(let i=1;i<n;i++){const x=e.x+(goal.x-e.x)*i/n,y=e.y+(goal.y-e.y)*i/n;
  if(!land.has(opts.surfaceAt(g,x,y))||opts.unsafe?.(g.trainTest,x,y,e.wildSpawnKey)||g.blocked(x,y,r,false,false,false,collisionOffset(g,e),0,false,e))return false;}
 return true;
}
function choose(g,e,s,opts,profile,mode,point=null,range=profile.range){
 const c=center(e),seed=hash(e.wildSpawnKey+':'+s.cycle),theta=(seed%6283)/1000;
 if(!finite(c.x+c.y))return null;
 const options=[];
 if(point){for(let i=0;i<6;i++){const a=theta+i*Math.PI/3;options.push({x:point.x+Math.cos(a)*22,y:point.y+Math.sin(a)*22});}}
 else if(mode==='return'||mode==='rest-den'){const home={x:e.homeX,y:e.homeY};if(dist(e,home)<8)return null;options.push(home);}
 else if(mode==='formation'){
  // Existing mates retain their original home offsets, translating with
  // the same deterministic bearing rather than clumping at a single goal.
  const a=hash(e.group+':'+Math.floor(now(g)/8))%6283/1000;options.push({x:e.homeX+Math.cos(a)*range*.7,y:e.homeY+Math.sin(a)*range*.7});
 }
 for(let i=0;i<8;i++){const a=theta+i*Math.PI/4,r=range*(.55+.4*((seed>>>(i%16))%7)/6);
  const p={x:c.x+Math.cos(a)*r,y:c.y+Math.sin(a)*r};
  if(mode==='shore-feed'){
   // A coastal forager only selects a dry edge with genuine wet neighbors.
   if(![[26,0],[-26,0],[0,26],[0,-26]].some(([dx,dy])=>['water','shallow'].includes(opts.surfaceAt(g,p.x+dx,p.y+dy))))continue;
  }
  options.push(p);
 }
 for(const p of options)if(dist(p,e)>7&&straight(g,e,p,opts,profile))return p;
 return null;
}
function face(e,p){const d=dist(e,p);if(d>.1){e.faceX=(p.x-e.x)/d;e.faceY=(p.y-e.y)/d;}}
function clearDuty(e){delete e.habitatAway;delete e.habitatPose;delete e.habitatForageLean;if(e.habitatEcology?.stage==='walk'||e.habitatEcology?.stage==='act'){e.habitatEcology.stage='rest';e.habitatEcology.wait=1.4;delete e.habitatEcology.goal;} }
export function interruptHabitatEcology(e,target=null,g=null){if(!e.habitatEcology)return;clearDuty(e);if(target&&g)e.habitatEcology.threat={x:target.x,y:target.y,at:now(g)};}
// Shared defense is additional LOCAL awareness only. Native targets and actual
// combat remain authoritative, including native telegraphs and hit checks.
export function habitatDefenceTargets(g,e,eligible,native,opts={}){
 const type=habitatKind(e);if(native.length||!['silk-nest','bullywug-camp','reef-colony','forest-pack'].includes(type)||g.trainTest?.design?.activeRoom||g.trainTest?.activeTwilightReality)return native;
 const c=center(e),range=type==='silk-nest'?126:type==='bullywug-camp'?152:150,territory=type==='silk-nest'?168:type==='bullywug-camp'?205:220;
 if(!finite(c.x+c.y)||dist(e,c)>territory)return native;
 const peers=members(g,e).filter(v=>v!==e&&live(v)&&dist(e,v)<range&&v.wildAwareOf?.length);
 const ownWeb=type==='silk-nest'?(g.webs||[]).find(w=>w.group===e.group&&w.wildNest&&!w.wildColonyLink&&w.clearStartedAt==null):null;
 if(!peers.length&&!ownWeb)return native;
 const shared=eligible.filter(p=>opts.eligible?.(p)!==false&&dist(p,c)<territory&&dist(p,e)<range&&(!opts.unsafe||!opts.unsafe(g.trainTest,p.x,p.y,e.wildSpawnKey))&&(ownWeb&&webTouches(ownWeb,p.x,p.y,0)||peers.some(v=>v.wildAwareOf.includes(p.id)&&clearShot(g,v,p,2)))&&clearShot(g,e,p,2));
 return shared.length?shared:native;
}
function pause(e,s,wait){
 s.stage='rest';s.wait=wait;s.clock=0;s.elapsed=0;delete s.goal;e.moving=false;delete e.habitatPose;delete e.habitatForageLean;
}
function beginPlan(g,e,s,opts,profile){
 const day=timeOfDay(g),type=s.type,peers=members(g,e);s.cycle=(s.cycle+1)%1e6;let mode='patrol',target=null,range=profile.range;
 if(s.threat&&now(g)-s.threat.at<7){mode='return';delete s.threat;}
 else if(type==='silk-nest'){
  if(e.kind==='spider'){const brood=peers.filter(v=>['spider_egg','baby_spider'].includes(v.kind)&&v.hp>0).sort((a,b)=>dist(e,a)-dist(e,b))[0];
   if(brood&&s.cycle%3!==0){mode='tend-brood';target=brood;range=46;}else mode='web-watch';}
  else{mode=s.cycle%2?'brood-huddle':'brood-explore';range=mode==='brood-huddle'?24:48;}
 }else if(type==='bullywug-camp'){
  if(day==='night'){mode='return';}
  else if(e.shoreRole==='healer'){mode='camp-watch';range=35;}
  else if(day==='dusk'||s.cycle%3===0){mode='camp-watch';range=82;}
  else{mode='gather-shore';range=118;}
 }else if(type==='forest-forager'){
  if(day==='night'){mode='rest-den';range=32;}
  else if(day==='day'&&s.cycle%3===0){mode='rest-den';range=38;}
  else{mode='forage';range=day==='dawn'||day==='dusk'?118:79;}
 }else if(type==='forest-pack'){
  mode=day==='day'&&s.cycle%3===0?'rest-den':'formation';range=mode==='formation'?122:42;
 }else if(type==='shore-crab'){
  mode=day==='night'?'rest-den':s.cycle%3===0?'shore-shelter':'shore-feed';range=mode==='shore-feed'?108:50;
 }else if(type==='reef-colony'){
  if(e.kind==='olthoi_classic_worker'){mode='colony-work';target=peers.find(v=>v!==e&&v.kind==='olthoi_classic_guard')||null;range=74;}
  else{mode='colony-watch';range=e.kind==='olthoi_classic_scout'?116:68;}
 }
 const goal=choose(g,e,s,opts,profile,mode,target,range);s.mode=mode;s.actionTarget=target?{x:target.x,y:target.y}:null;s.elapsed=0;s.clock=0;
 if(!goal){s.stage='act';s.wait=mode==='rest-den'?profile.rest+7:profile.rest;return;}
 s.goal=goal;s.stage='walk';s.wait=0;
}
function walk(g,e,s,dt,opts,profile){
 const d=dist(e,s.goal);if(d<4){s.stage='act';s.wait=profile.rest+(s.mode==='rest-den'?7:0)+(hash(e.wildSpawnKey+':'+s.cycle)%17)*.1;e.moving=false;return;}
 s.elapsed+=dt;if(s.elapsed>12){pause(e,s,1.5);return;}
 s.clock+=dt;const pace=e.speed*profile.pace,interval=Math.min(.10,Math.max(.035,2.6/Math.max(1,pace)));
 if(s.clock<interval)return;const elapsed=Math.min(s.clock,.12);s.clock=0;
 const dx=s.goal.x-e.x,dy=s.goal.y-e.y,step=Math.min(d,pace*elapsed,3),motion=avoidRivals(g,e,dx/d*step,dy/d*step),nx=e.x+motion.x,ny=e.y+motion.y;
 if(!land.has(opts.surfaceAt(g,nx,ny))||opts.unsafe?.(g.trainTest,nx,ny,e.wildSpawnKey)||!g.moveActor(e,motion.x,motion.y)){pause(e,s,1.6);return;}
 e.moving=true;e.faceX=dx/d;e.faceY=dy/d;e.state='idle';
 if(e.kind==='bullywug'){e.animationAction='walk';delete e.poseTime;e.habitatAway=dist(e,center(e))>40;}
}
export function tickHabitatEcology(g,e,dt,targets,opts){
 const t=g.trainTest,type=habitatKind(e),profile=PROFILES[type];
 if(!profile||t?.design?.activeRoom||t.activeTwilightReality||!finite(e.homeX+e.homeY)||e.wildMountain||e.returningToWildSpawn)return false;
 const s=state(e,type);
 // Never interfere with active fight/attack/CC/retaliation. Remember danger
 // briefly so unengaged residents regroup or seek cover once it is gone.
 if(targets.length||e.attack>0||e.flash>0||e.shoreAction||e.stun>0||e.frozen>0||e.sleeping>0||e.rooted>0||e.state==='snared'||['windup','active','recover'].includes(e.speciesCombat?.phase)||e.tactics){
  if(targets.length){s.threat={x:targets[0].x,y:targets[0].y,at:now(g)};clearDuty(e);cancelWildDrink(e);}
  return false;
 }
 if(type==='bullywug-camp'&&(timeOfDay(g)==='night'||e.bullywugSocial||e.merlockSleeping||e.merlockLookout)){clearDuty(e);return false;}
 const observers=activeObservers(g,e);
 if(!observers.length){e.moving=false;return true;}
 // Preserve native drinks instead of constructing a parallel thirst system.
 if((type==='forest-forager'||type==='forest-pack')&&tickWildDrink(g,e,dt,{unsafe:opts.unsafe,surfaceAt:opts.surfaceAt})){return true;}
 e.state='idle';
 if(type==='bullywug-camp'&&e.habitatAway!==true&&s.stage==='rest'&&s.wait>0){s.wait=Math.max(0,s.wait-dt);return false;}
 if(s.stage==='walk'&&s.goal){walk(g,e,s,dt,opts,profile);return true;}
 if(s.stage==='act'){
  e.moving=false;if(s.actionTarget)face(e,s.actionTarget);
  e.habitatPose=s.mode;s.wait=Math.max(0,s.wait-dt);if(type==='forest-forager'&&s.mode==='forage')e.habitatForageLean=.65+.14*Math.sin((profile.rest-s.wait)*4);else delete e.habitatForageLean;
  if(type==='bullywug-camp'){e.animationAction=s.mode==='camp-watch'?'guard':'idle';delete e.poseTime;e.habitatAway=dist(e,center(e))>40;}
  if(s.wait<=0){delete s.goal;s.stage='rest';s.wait=.3;delete e.habitatPose;delete e.habitatForageLean;}
  return true;
 }
 s.wait=Math.max(0,s.wait-dt);e.moving=false;if(s.wait<=0){if(claimPlan(g))beginPlan(g,e,s,opts,profile);else s.wait=.18;}return true;
}

export function tickHabitatThreatRetreat(g,e,dt,targets,opts){
 if(habitatKind(e)!=='forest-forager'||e.kind!=='forest_fox'||g.trainTest?.design?.activeRoom||g.trainTest?.activeTwilightReality||!targets.length||e.hp<=0||e.hp>e.maxHp*.35||e.attack>0||e.stun>0||e.rooted>0||e.frozen>0||e.sleeping>0||e.flash>0||e.state==='snared'||['windup','active','recover'].includes(e.speciesCombat?.phase)||e.tactics)return false;
 const s=state(e,'forest-forager'),profile=PROFILES[s.type],threat=targets[0],time=now(g);
 if(!s.escape||s.escape.until<=time||dist(e,s.escape.goal)<5){
  if((s.escapeNext||0)>time)return false;
  const dx=e.x-threat.x,dy=e.y-threat.y,len=Math.hypot(dx,dy)||1,theta=Math.atan2(dy,dx);
  let goal;
  for(const offset of [0,.6,-.6,1.2,-1.2]){
   const p={x:e.x+Math.cos(theta+offset)*64,y:e.y+Math.sin(theta+offset)*64};
   if(straight(g,e,p,opts,profile)){goal=p;break;}
  }
  s.escapeNext=time+18;if(!goal)return false;clearDuty(e);s.escape={goal,until:time+2.5};
 }
 const goal=s.escape.goal,d=dist(e,goal);if(d<4)return false;
 const step=Math.min(d,e.speed*.95*dt,2.8),dx=(goal.x-e.x)/d,dy=(goal.y-e.y)/d;
 if(!land.has(opts.surfaceAt(g,e.x+dx*step,e.y+dy*step))||opts.unsafe?.(g.trainTest,e.x+dx*step,e.y+dy*step,e.wildSpawnKey)||!g.moveActor(e,dx*step,dy*step)){delete s.escape;return false;}
 e.faceX=dx;e.faceY=dy;e.moving=true;e.state='idle';e.habitatPose='flee';return true;
}
