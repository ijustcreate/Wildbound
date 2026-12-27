import {waterAt,isQuicksand} from './environment.mjs';
import {classicIceMeltDepthAt} from './ice-thermal.mjs';
import {wildIceMeltDepthAt} from './wild-ice-heat.mjs';
import {wildIceSurfaceProtectedAt,wildIceOverheadAt} from './wild-ice-rail-cover.mjs';
import {actorRadius,collisionOffset,flies,swims} from './navigation.mjs';
import {reedShark} from './reed-shark-data.mjs';
import {splashOnWaterLanding} from './swimming.mjs';
import {extinguishBurn} from './burn-status.mjs';

const swimmers=new Set(['wolf','murk_wolf','fox','forest_fox','fox_kit','arctic_fox',
 'lion','white_lion','snow_leopard','dreadmane_lion','panther','tiger','boar',
 'crocodile','alligator','snake','anaconda','river_otter','elephant','zebra',
 'rhino','water_elemental','shore_goblin','bullywug','oathless_captain','hunter','werewolf',
 'redwood_bear','bear','scooby_doo','krampus','necromancer','ranger','night_stalker']);
const floating=new Set(['ghost','dementor','banshee_queen','flame_skull','arcane_eye','beholder','lesser_beholder','watcher','enchanted_book']);
export const ICE_ENEMY_SINK_SECONDS=2.8;
const rings=[18,34,50,74,100,132,176,224,288,384,512];
const headings=Array.from({length:8},(_,i)=>[Math.cos(i*Math.PI/4),Math.sin(i*Math.PI/4)]);
const activeStates=new WeakSet();
export function enemyIceWaterCapability(e){
 if(flies(e)||e.ghost||e.spiritGhost||e.intangible||e.spectral||floating.has(e.kind))return 'float';
 if(e.northernSquid||reedShark(e.kind))return 'aquatic';
 if(swims(e)||swimmers.has(e.kind)||e.swimCapable===true)return 'swim';
 return 'sink';
}
const meltAt=(g,x,y)=>g.trainTest?
 (wildIceMeltDepthAt(g.trainTest,x,y)==='water'&&!wildIceSurfaceProtectedAt(g.trainTest,x,y)):
 g.generatedEnvironment==='ice'&&classicIceMeltDepthAt(g,x,y)==='water';
const surfaceAt=(g,e,x=e.x,y=e.y)=>waterAt(g,x,y+collisionOffset(g,e));
const excluded=e=>e.hp<=0||e.room||e.carriedBy||e.controlledBy||e.allyOwner||e.ownerKey||e.hunterPet||e.pet||
 e.faction==='ally'||e.faction==='neutral'||e.practiceTarget||e.castleGargoyle||e.holidayReindeer||
 e.holidayTurkeyResident||e.trainRide||e.trainDeck||e.pirateRide||e.vehicleId||e.redwoodTier||
 e.cryptBoss||e.denSpider||e.trialRole||e.duellingClubMatch||e.skiffCaptain||e.graveEmergence||
 e.smokeMonsterRole||e.runeboundCat||e.lupinWerewolf||e.pirateRole||e.scoobyCaseBoss;
function clearAttack(e){
 e.state='hunt';e.attack=0;e.timer=0;e.animationAction=null;e.poseTime=null;
 delete e.speciesCombat;delete e.faunaCombat;delete e.foxWildAttack;
 if(e.tactics){e.tactics={phase:'approach',remaining:0,duration:0,dx:e.faceX??0,dy:e.faceY??1,hitIds:[]};}
 e.cooldown=Math.max(.35,e.cooldown||0);e.fireballsAttack=0;
}
function exit(g,e,splash=true){
 delete e.iceEnemyWater;e.swimming=false;e.underWildIce=false;e.underBridge=false;e.diveDepth=0;
 e.moving=false;e.animationAction=null;e.poseTime=null;e.cooldown=Math.max(.25,e.cooldown||0);
 if(splash)splashOnWaterLanding(g,e);
}
function solidExit(g,e,x,y){
 const ground=surfaceAt(g,e,x,y);
 if(ground==='water'||isQuicksand(ground)||g.trainTest&&wildIceOverheadAt(g.trainTest,x,y))return false;
 return !g.blocked(x,y,actorRadius(e),false,false,false,collisionOffset(g,e),0,false,e);
}
function nearestBank(g,e,state){
 // Each swimmer samples a fixed set of rings only on a slow cadence. Stop at
 // the first reachable-radius band; never walk the world or allocate a grid.
 const closePlayer=(g.players||[]).filter(p=>p.hp>0&&!p.room&&!p.swimming&&Math.hypot(p.x-e.x,p.y-e.y)<320)
   .sort((a,b)=>(a.x-e.x)**2+(a.y-e.y)**2-(b.x-e.x)**2-(b.y-e.y)**2)[0];
 for(const r of rings){
  let best=null,score=Infinity;
  for(const [dx,dy] of headings){
   const x=e.x+dx*r,y=e.y+dy*r;
   if(state.bad&&state.bad.until>g.time&&Math.hypot(state.bad.x-x,state.bad.y-y)<28)continue;
   if(!solidExit(g,e,x,y))continue;
   const candidate=closePlayer?Math.hypot(closePlayer.x-x,closePlayer.y-y):Math.hypot(x-(e.homeX??e.x),y-(e.homeY??e.y));
   if(candidate<score){score=candidate;best={x,y};}
  }
  if(best)return best;
 }
 // A very large thaw may contain no bank in the bounded probe radius. Swim
 // toward the existing spawn/home or nearest player and re-evaluate later.
 const target=Number.isFinite(e.homeX+e.homeY)&&Math.hypot(e.homeX-e.x,e.homeY-e.y)>18?{x:e.homeX,y:e.homeY}:closePlayer;
 if(target)return {x:target.x,y:target.y};
 return {x:e.x+(e.faceX||1)*160,y:e.y+(e.faceY||0)*160};
}
export function tickEnemyIceWater(g,e,dt){
 let state=e.iceEnemyWater;
 const terrainIce=g.trainTest?.design?.wildLands||g.generatedEnvironment==='ice';
 if(!terrainIce)return false;
 if(excluded(e)){if(state&&e.hp>0){delete e.iceEnemyWater;e.diveDepth=0;}return false;}
 if(e.jumpHeight>0||e.groundHeight>0||e.flightHeight>0||e.roostHeight>0)return false;
 // Thermal holes are disposable; a saved enemy cannot keep drowning on
 // solid ice solely because the serialized actor had a pending water state.
 if(state&&!activeStates.has(state)){
  if(surfaceAt(g,e)!=='water'){exit(g,e,false);return false;}
  activeStates.add(state);
 }
 if(!state){
  if(!meltAt(g,e.x,e.y+collisionOffset(g,e)))return false;
  const mode=enemyIceWaterCapability(e);
  if(mode==='float'||mode==='aquatic')return false;
  e.iceEnemyWater={mode,age:0,nextPlan:0,x:e.x,y:e.y,blocked:0};activeStates.add(e.iceEnemyWater);
  e.swimming=true;e.diveDepth=0;e.groundHeight=0;e.jumpHeight=0;e.jumpVelocity=0;
  clearAttack(e);splashOnWaterLanding(g,e);if(e.burning>0)extinguishBurn(e);
 }
 const s=e.iceEnemyWater;
 if(!s||s.mode==='drowned')return false;
 // A knockback that carries a struggling creature to stable ground saves it.
 // Unsuccessful swimmers do not magically stand up when their original hole
 // closes above them: the sinking sequence stays authoritative.
 const surface=surfaceAt(g,e),overhead=!!g.trainTest&&wildIceOverheadAt(g.trainTest,e.x,e.y);
 if(surface!=='water'&&!overhead&&(s.mode==='swim'||Math.hypot(e.x-s.x,e.y-s.y)>12)){
  exit(g,e);return false;
 }
 s.age+=dt;e.swimming=true;e.groundHeight=0;e.attack=0;e.cooldown=Math.max(0,(e.cooldown||0)-dt);
 e.flash=Math.max(0,(e.flash||0)-dt);
 for(const field of ['stun','frozen','rooted'])if(e[field]>0)e[field]=Math.max(0,e[field]-dt);
 if(s.mode==='sink'){
  e.moving=false;e.diveDepth=Math.min(1,s.age/ICE_ENEMY_SINK_SECONDS);
  if(s.age>=ICE_ENEMY_SINK_SECONDS){
   s.mode='drowned';e.hp=0;e.diveDepth=1;e.drownedByIce=true;delete e.killedBy;delete e.ritualKill;
  }
  return true;
 }
 e.underBridge=overhead;e.diveDepth=overhead?.45:0;
 if(e.stun>0||e.frozen>0||e.rooted>0){e.moving=false;return true;}
 if(!s.goal||g.time>=s.nextPlan){
  if(!s.goal||!solidExit(g,e,s.goal.x,s.goal.y)||s.blocked>.25)s.goal=nearestBank(g,e,s);
  s.nextPlan=(g.time||0)+.8;s.blocked=0;
 }
 const dx=s.goal.x-e.x,dy=s.goal.y-e.y,d=Math.hypot(dx,dy)||1;
 const step=Math.min(d,Math.max(35,e.speed||55)*dt),mx=dx/d,my=dy/d;
 e.faceX=mx;e.faceY=my;
 let moved=g.moveActor(e,mx*step,my*step)||0;
 if(moved<step*.15&&step>.01){
  // Don't commit to a point behind a boulder/tree or a crowded lane. Two
  // short side attempts cost less than a global path search.
  for(const sign of [e.id%2?1:-1,e.id%2?-1:1]){
   const ax=(mx-my*sign)*Math.SQRT1_2,ay=(my+mx*sign)*Math.SQRT1_2;
   moved=g.moveActor(e,ax*step,ay*step)||0;
   if(moved>step*.15){e.faceX=ax;e.faceY=ay;break;}
  }
 }
 if(moved<=step*.15){
  s.blocked+=dt;
  if(s.blocked>.35){s.bad={...s.goal,until:g.time+2};s.nextPlan=0;}
 }else s.blocked=0;
 if(surfaceAt(g,e)!=='water'&&!(g.trainTest&&wildIceOverheadAt(g.trainTest,e.x,e.y))){
  exit(g,e);return true;
 }
 return true;
}
