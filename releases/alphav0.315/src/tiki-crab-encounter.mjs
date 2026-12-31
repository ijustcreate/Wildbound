import {creatures} from './definitions.mjs';
import {wildLandsGround,wildLandsSurfaceAt} from './wild-lands-world.mjs';
import {clearShot} from './navigation.mjs';
import {hostileDamageScene} from './twilight-enemy-damage.mjs';
export const TIKI_RISE_SECONDS=1.12;
export const TIKI_CRAB_KIND='tiki_crab_witch_doctor',TIKI_REEF_KIND='drowned_reef';
export const TIKI_BEACH_HOMES=Object.freeze([[816,912],[624,4080],[1200,7536],[4944,336],[11760,336],[18288,4944],[16176,8112],[8016,8880]].map(([x,y],i)=>Object.freeze({x,y,key:'tiki-beach-'+i})));
const OFFSETS=[[0,0],[-76,0],[76,0],[0,78],[-60,-68],[60,-68]],KINDS=[TIKI_CRAB_KIND,'crab','crab','crab',TIKI_REEF_KIND,TIKI_REEF_KIND];
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const keyFor=(group,i)=>group+':'+i,metaKey=group=>group+':encounter',member=(plan,i)=>({kind:KINDS[i],key:keyFor(plan.key,i)});
const onBeach=(g,x,y)=>!g.trainTest?.design?.activeRoom&&wildLandsGround(g.trainTest.design,x,y)==='beach'&&wildLandsSurfaceAt(g.trainTest.design,x,y)==='grass';
const homeAt=(home,i)=>({x:home.x+OFFSETS[i][0],y:home.y+OFFSETS[i][1]});
const savedFor=g=>g.trainTest.wildBiomeSpawns??={};
function spawnMember(g,plan,i,point,record){
 const kind=KINDS[i],stats=creatures[kind].stats,e={id:g.nextId++,kind,skin:kind,group:plan.key,tikiEncounter:plan.key,tikiMember:i,
 x:point.x,y:point.y,homeX:point.x,homeY:point.y,wildSpawnKey:keyFor(plan.key,i),wildSpawnBiome:'beach',wildSpawnRoom:'surface',
 name:kind===TIKI_CRAB_KIND?'Tiki Crab Witch Doctor':kind===TIKI_REEF_KIND?'Drowned Reefspawn':'Tiki Crab Guard',
 hp:Math.min(stats.hp,Number.isFinite(record?.hp)?Math.max(1,record.hp):stats.hp),maxHp:stats.hp,speed:stats.speed,damage:stats.damage,
 state:'hunt',faceX:0,faceY:1,step:0,attack:0,flash:0,cooldown:i===0?1.3:.7,tacticTime:1.6,timer:1,dx:0,dy:0,orbit:1,temperament:'patient',moving:false};
 if(i===0)Object.assign(e,{hitRadius:25,tikiPhase:'idle',tikiProgress:0,tikiCooldown:1.1});
 g.configureCreature(e,false);g.enemies.push(e);return e;
}
const activeAt=(g,key)=>g.enemies.some(e=>e.wildSpawnKey===key&&e.hp>0);
function localCount(live,point){return live.filter(e=>gap(e,point)<940).length;}
export function wakeTikiBeach(g,t,anchors,live,active,limits,place){
 if(t.design.activeRoom||t.activeTwilightReality||!anchors.length)return 0;
 const saved=savedFor(g);
 for(const plan of TIKI_BEACH_HOMES){
  if(!anchors.some(p=>gap(p,plan)<1000))continue;
  let meta=saved[metaKey(plan.key)];
  // Entire encounter resets after boss defeat and normal regrowth, only when
  // no living members remain and nobody stands in the wake zone.
  const bossRecord=saved[keyFor(plan.key,0)];
  if(bossRecord?.defeatedAt!=null){
   if(t.time-bossRecord.defeatedAt<480||live.some(e=>e.tikiEncounter===plan.key))continue;
   if(anchors.some(p=>gap(p,plan)<490))continue;
   for(let i=0;i<6;i++)delete saved[keyFor(plan.key,i)];delete saved[metaKey(plan.key)];meta=null;
  }
  const count=meta?.summoned?6:4;
  const due=Array.from({length:count},(_,i)=>i).filter(i=>!active.has(keyFor(plan.key,i))&&saved[keyFor(plan.key,i)]?.defeatedAt==null);
  if(!due.length||live.length+due.length>limits.maxLive||localCount(live,plan)+due.length>limits.maxLocal)continue;
  // Initial placement is atomic and bounded; use authored alternate centers
  // only before a home is chosen. Saved homes never silently move.
  const homes=meta?.home?[meta.home]:[plan,{x:plan.x+64,y:plan.y},{x:plan.x-64,y:plan.y},{x:plan.x,y:plan.y+64}];
  for(const home of homes){
   const points=due.map(i=>saved[keyFor(plan.key,i)]?.home||homeAt(home,i));
   if(points.some(point=>!anchors.some(p=>gap(p,point)<940)||g.players.some(p=>p.hp>0&&gap(p,point)<490)))continue;
   if(!due.every((i,n)=>place(g,t,{key:plan.key,biome:'beach'},member(plan,i),points[n],live,!!saved[keyFor(plan.key,i)]?.home)))continue;
   saved[metaKey(plan.key)]={home:{x:home.x,y:home.y},summoned:!!meta?.summoned};
   for(const [n,i] of due.entries()){const e=spawnMember(g,plan,i,points[n],saved[keyFor(plan.key,i)]);saved[keyFor(plan.key,i)]??={home:{x:e.homeX,y:e.homeY}};live.push(e);active.add(e.wildSpawnKey);}
   return due.length;
  }
 }
 return 0;
}
function summonPair(g,e){
 const saved=savedFor(g),meta=saved[metaKey(e.tikiEncounter)];if(!meta||meta.summoned)return false;
 const live=g.enemies.filter(a=>a.hp>0&&a.wildSpawnKey);if(live.length+2>24||localCount(live,e)+2>12)return false;
 const points=[4,5].map(i=>homeAt(meta.home,i));
 if(points.some(p=>!onBeach(g,p.x,p.y)||g.blocked(p.x,p.y,15)||live.some(a=>gap(a,p)<40)||g.players.some(a=>a.hp>0&&gap(a,p)<45)))return false;
 // Commit the pair once before creating either actor. This marker is part of
 // the existing world/reality save, and survives actor eviction/rehydration.
 meta.summoned=true;
 for(let i=4;i<=5;i++){const a=spawnMember(g,{key:e.tikiEncounter},i,points[i-4]);saved[a.wildSpawnKey]={home:{x:a.x,y:a.y}};Object.assign(a,{tikiRiseAge:0,unattackable:true,intangible:true,state:'emerging',animationAction:'idle',cooldown:.75});}
 g.onSound?.('magic',e);return true;
}
function facing(e,p){const dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy)||1;e.faceX=dx/d;e.faceY=dy/d;return d;}
function beachMove(g,e,dx,dy,dt){
 const n=Math.hypot(dx,dy)||1,step=Math.min(e.speed*dt,n);
 for(const angle of [0,.75,-.75]){const vx=(dx*Math.cos(angle)-dy*Math.sin(angle))/n*step,vy=(dx*Math.sin(angle)+dy*Math.cos(angle))/n*step;
  if(!onBeach(g,e.x+vx,e.y+vy))continue;
  if(g.moveActor(e,vx,vy))return true;
 }
 return false;
}
function phase(e,name,progress=0){e.tikiPhase=name;e.tikiProgress=clamp(progress,0,1);e.moving=name==='scuttle';e.animationAction=name==='scuttle'?'walk':name.startsWith('cast')||name==='channel'?'cast':'idle';e.animationProgress=e.tikiProgress;}
const inBeachCombat=(g,e,p)=>p.hp>0&&!p.swimming&&!p.vehicleId&&!p.broomMount&&!p.wingHover&&onBeach(g,p.x,p.y)&&Math.hypot(p.x-e.homeX,p.y-e.homeY)<355&&gap(e,p)<310;
export function tikiBeachTargets(g,e,eligible){
 if(!e.tikiEncounter)return null;
 return eligible.filter(p=>inBeachCombat(g,e,p));
}
function resetCast(e){delete e.tikiCast;e.tikiCooldown=Math.max(e.tikiCooldown||0,.65);e.attack=0;phase(e,'idle');}
export function tickTikiBeachCombat(g,e,dt,targets){
 if(!e.tikiEncounter||!KINDS.includes(e.kind)||e.kind==='crab')return false;
 if(e.hp<=0)return true;
 // The rise clock belongs to simulation, not render time. A saved rising
 // actor resumes, while a hibernated existing member returns fully risen.
 if(e.kind===TIKI_REEF_KIND&&Number.isFinite(e.tikiRiseAge)){
  e.tikiRiseAge=Math.min(TIKI_RISE_SECONDS,e.tikiRiseAge+Math.max(0,dt));
  e.moving=false;e.attack=0;e.state='emerging';e.animationAction='idle';
  if(e.tikiRiseAge>=TIKI_RISE_SECONDS){delete e.tikiRiseAge;delete e.unattackable;delete e.intangible;e.state='hunt';e.cooldown=.75;}
  return true;
 }
 if(e.faction!=='enemy'||e.controlledBy){resetCast(e);return false;}
 e.flash=Math.max(0,(e.flash||0)-dt);e.hit=Math.max(0,(e.hit||0)-dt);e.frozen=Math.max(0,(e.frozen||0)-dt);e.stun=Math.max(0,(e.stun||0)-dt);e.cooldown=Math.max(0,(e.cooldown||0)-dt);e.attack=Math.max(0,(e.attack||0)-dt);e.rooted=Math.max(0,(e.rooted||0)-dt);e.moving=false;
 if(e.frozen>0||e.stun>0||e.sleeping>0||e.state==='snared'){resetCast(e);return true;}
 const target=targets.reduce((a,b)=>!a||gap(e,b)<gap(e,a)?b:a,null);
 if(e.kind===TIKI_REEF_KIND){
  if(!target){e.state='idle';e.animationAction='idle';if(gap(e,{x:e.homeX,y:e.homeY})>16&&!e.rooted)beachMove(g,e,e.homeX-e.x,e.homeY-e.y,dt);return true;}
  const d=facing(e,target);
  if(e.reefWindup>0){e.reefWindup=Math.max(0,e.reefWindup-dt);e.state='windup';e.animationAction='attack';e.animationProgress=1-e.reefWindup/.48;if(e.reefWindup===0){if(d<49&&clearShot(g,e,target))g.hurt(target,e.damage,e);e.attack=.28;e.cooldown=1.5;e.state='attack';}return true;}
  if(e.attack>0){e.state='attack';return true;}
  if(d<45&&e.cooldown<=0&&clearShot(g,e,target)){e.reefWindup=.48;return true;}
  e.state='hunt';e.animationAction='walk';if(d>40&&!e.rooted)beachMove(g,e,target.x-e.x,target.y-e.y,dt);return true;
 }
 e.tikiCooldown=Math.max(0,(e.tikiCooldown||0)-dt);
 if(!target){resetCast(e);if(gap(e,{x:e.homeX,y:e.homeY})>18&&!e.rooted&&beachMove(g,e,e.homeX-e.x,e.homeY-e.y,dt))phase(e,'scuttle');return true;}
 const distance=facing(e,target),cast=e.tikiCast;
 if(cast){
  e.faceX=cast.dx;e.faceY=cast.dy;cast.age+=dt; const victim=targets.find(p=>p.id===cast.targetId);
  if(cast.age<.5){phase(e,'cast-start',cast.age/.5);return true;}
  if(cast.age<1.3){phase(e,'channel',(cast.age-.5)/.8);return true;}
  if(!cast.fired){cast.fired=true;
   if(cast.summon){if(!summonPair(g,e))e.tikiCooldown=2.4;}
   else if(victim&&gap(e,victim)<310&&clearShot(g,e,victim)){
    const dx=cast.dx,dy=cast.dy;
    g.spells.push({x:e.x+dx*27,y:e.y+dy*27,vx:dx*190,vy:dy*190,life:1.55,remaining:285,size:8,damage:e.damage,color:'#9ce9ad',age:0,owner:e.id,hostile:true,magic:true,enemyDamageScene:hostileDamageScene(g,e),visualSeed:g.nextId++,tikiBolt:true});
    g.onSound?.('magic',e);e.attack=.38;
   }
  }
  if(cast.age<1.72){phase(e,'cast-end',(cast.age-1.3)/.42);return true;}
  resetCast(e);e.tikiCooldown=Math.max(e.tikiCooldown,2.1);return true;
 }
 if(e.tikiCooldown<=0&&distance<245&&clearShot(g,e,target)){
  const meta=savedFor(g)[metaKey(e.tikiEncounter)],canSummon=meta&&!meta.summoned;
  // Alternate failed summon attempts with ranged shots; a crowded beach
  // never leaves the caster endlessly chanting without firing.
  const summon=!!canSummon&&!e.tikiLastWasSummon;e.tikiLastWasSummon=summon;
  e.tikiCast={age:0,summon,dx:e.faceX,dy:e.faceY,targetId:target.id,fired:false};phase(e,'cast-start');g.effects.push({x:e.x,y:e.y-52,text:summon?'RAISE THE DROWNED':'TIKI HEX',color:summon?'#c9ec9e':'#f9dda4',life:1.3});return true;
 }
 const approach=distance>185?1:distance<95?-1:0;
 if(approach&&!e.rooted&&beachMove(g,e,(target.x-e.x)*approach,(target.y-e.y)*approach,dt))phase(e,'scuttle');else phase(e,'idle');
 return true;
}
