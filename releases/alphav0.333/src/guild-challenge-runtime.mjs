import {GUILD_ROOM,GUILD_ENDLESS_ROOM,GUILD_CHALLENGES,GUILD_DOORS,guildEndlessBlocked,guildPlatformHeight,guildDoorNear} from './guild-challenge-layout.mjs';
import {expeditionRoom,expeditionReality,expeditionPlayers,enableExpeditionLayers,withExpeditionTravellers,switchPartitionedExpeditionLayer} from './expedition-player-layers.mjs';
import {requestPartyTravel,togetherParty} from './party-travel.mjs';
import {creatures} from './definitions.mjs';
import {clearSwordPolish} from './sword-charge-state.mjs';
const own=p=>p.profileId?'hero:'+p.profileId:'player:'+p.id;
const scene=(g,p)=>expeditionRoom(g,p);
const realm=g=>g.trainTest?.activeTwilightReality?'twilight':'ordinary';
const alive=p=>p.hp>0&&!p.room&&!p.ui&&!p.trainRide&&!p.pirateRide&&!p.vehicleId&&!p.controlledFollowerId&&!p.broomMount&&!p.wingHover&&!p.fate;
const near=(p,q,r=24)=>Math.hypot(p.x-q.x,p.y-q.y)<=r;
const returns=g=>g.trainTest.guildChallengeReturns??={};
export const guildReturnFor=(g,p)=>g.trainTest?.guildChallengeReturns?.[own(p)];
export const forgetGuildReturn=(g,p)=>{if(g.trainTest?.guildChallengeReturns)delete g.trainTest.guildChallengeReturns[own(p)];};
export const inGuildEndless=g=>g.trainTest?.design.activeRoom===GUILD_ENDLESS_ROOM;
export const guildChallengeAvailable=(id,handheld=!!globalThis.wildboundHandheld?.enabled)=>id!=='ashen'||!handheld;
function settle(p,point,index=0){
 clearSwordPolish(p);for(const k of ['swordDash','swordStrike','swordFacing','queuedAttack','deathFall','jumpHeld','trainRide','pirateRide','slideX','slideY'])delete p[k];
 Object.assign(p,point,{x:point.x+(index%3-1)*9,y:point.y+Math.floor(index/3)*10,room:null,ui:null,swimming:false,trainGround:0,groundHeight:0,jumpHeight:0,jumpVelocity:0,moving:false,attack:0,charge:0,blocking:false,bowAiming:false,holdingPosition:false,stun:0,frozen:0,invuln:Math.max(p.invuln||0,1.1),faceX:0,faceY:-1});
}
function switchRoom(g,party,room){enableExpeditionLayers(g);withExpeditionTravellers(g,party,()=>switchPartitionedExpeditionLayer(g,room));g.trainTest.preparing=false;g.trainTest.noticeUntil=0;g.trainTest.wildLandsOverview=false;}
function travelers(g,p){return togetherParty(g)?[...expeditionPlayers(g)]:[p];}
export function guildArchPrompt(g,p){
 if(scene(g,p)!==GUILD_ROOM||!alive(p))return '';
 const a=guildDoorNear(p);if(!a)return '';
 if(g.trainTest.arena?.leagueGate)return 'FINISH YOUR GUILD CONTRACT FIRST';
 return guildChallengeAvailable(a.id)?'ENTER '+a.label.toUpperCase():'ASHEN SANCTUM · DESKTOP EDITION';
}
function ensureArena(g,party,record){
 const t=g.trainTest;
 if(!t.arena){const visit=t.arenaSerial=(t.arenaSerial||0)+1;t.arena={visit,entranceId:'meridian-hall',enteredAt:g.time,entryHealth:{},talk:{},combatEvents:[],nextCombatEvent:1,actors:null,house:null};}
 for(const p of party){t.arena.entryHealth??={};t.arena.entryHealth[p.id]??=record[p.id]?.entryHealth||p.hp;p.arenaVisit=t.arena.visit;}
}
export function enterGuildChallenge(g,p,id,agreed=false){
 const a=GUILD_CHALLENGES.find(q=>q.id===id);if(!a||scene(g,p)!==GUILD_ROOM||!alive(p)||!near(p,a))return false;
 if(g.trainTest.arena?.leagueGate){g.message?.('Finish your accepted duel before taking a challenge arch.');return true;}
 if(!guildChallengeAvailable(id)){g.message?.('Ashen Sanctum is available in the regular desktop edition.');return true;}
 if(!agreed&&requestPartyTravel(g,p,'guild:'+id,'enter '+a.label,()=>enterGuildChallenge(g,p,id,true),{canJoin:q=>alive(q)&&near(q,a,85)}))return true;
 const party=travelers(g,p),t=g.trainTest;
 if(party.some(q=>!alive(q)||scene(g,q)!==GUILD_ROOM)){g.message?.('Meet at the challenge arch on foot.');return true;}
 if(id==='endless'&&party.some(q=>q.zombieBite)){g.message?.('Treat your existing bite before entering the practice Crucible.');return true;}
 const ledger=returns(g);
 for(const q of party)ledger[own(q)]={id,room:a.room,entryHealth:q.hp,entryMana:q.mana,visit:t.arena?.visit,realm:expeditionReality(g,q)};
 switchRoom(g,party,a.room);for(const [i,q] of party.entries())settle(q,a.landing,i);
 if(id==='endless')ensureEndlessRun(g);
 g.onSound?.('stairsDown',a.landing);g.persist?.();return true;
}
export function guildReturnPrompt(g,p){
 const rec=guildReturnFor(g,p),a=GUILD_CHALLENGES.find(q=>q.id===rec?.id);
 return a&&scene(g,p)===a.room&&alive(p)&&near(p,a.return,26)?'RETURN TO DUELLING GUILD':'';
}
export function returnGuildChallenge(g,p,{agreed=false,knockout=false,beforeTravel=null}={}){
 const rec=guildReturnFor(g,p),a=GUILD_CHALLENGES.find(q=>q.id===rec?.id);
 if(!a||scene(g,p)!==a.room||(!knockout&&!guildReturnPrompt(g,p)))return false;
 if(!agreed&&!knockout&&requestPartyTravel(g,p,'guild:return','return to the Duelling Guild',()=>returnGuildChallenge(g,p,{agreed:true,beforeTravel}),{canJoin:q=>guildReturnFor(g,q)?.id===a.id&&near(q,a.return,90)&&alive(q)}))return true;
 const party=travelers(g,p).filter(q=>guildReturnFor(g,q)?.id===a.id&&scene(g,q)===a.room),record=Object.fromEntries(party.map(q=>[q.id,guildReturnFor(g,q)]));
 if(!party.length)return false;
 if(beforeTravel)beforeTravel(g,party,{room:GUILD_ROOM});
 if(a.id==='endless'){
  const remaining=expeditionPlayers(g).some(q=>!party.includes(q)&&scene(g,q)===a.room&&expeditionReality(g,q)===expeditionReality(g,p));
  if(!remaining){clearEndless(g);delete g.trainTest.guildEndlessRuns?.[realm(g)];}
 }
 switchRoom(g,party,GUILD_ROOM);ensureArena(g,party,record);
 for(const [i,q] of party.entries()){const r=record[q.id];if(knockout&&r.entryHealth>0)q.hp=Math.max(1,Math.min(q.maxHp||r.entryHealth,r.entryHealth));else q.hp=Math.max(1,q.hp);if(Number.isFinite(r.entryMana))q.mana=Math.min(q.mana??r.entryMana,r.entryMana);settle(q,{x:a.x,y:a.y+4},i);forgetGuildReturn(g,q);}
 g.onSound?.('stairsUp',a);g.persist?.();return true;
}
// Endless waves are a practice challenge, no XP/gold/quest kills or repeated
// boss drops. Native enemy AI/combat owns each admitted actor, not a bespoke DPS.
export const GUILD_WAVE_LIMITS=Object.freeze({alive:10,perWave:18,batch:3,gap:3.5,telegraph:1.0});
const THEMES=Object.freeze([
 {name:'Gravewatch',kinds:['skeleton','zombie','skeleton_archer']},
 {name:'Wild hunt',kinds:['wolf','werewolf','spider']},
 {name:'Stone and steel',kinds:['golem','skeleton','scorpion']},
 {name:'Night swarm',kinds:['bat','imp','spider','zombie']}
]);
const BOSSES=['golem','werewolf','scorpion_boss'];
const validKind=k=>creatures[k]?.stats?.hp>0&&creatures[k].stats.speed>0&&creatures[k].faction!=='ally';
const roll=(g,n)=>Math.min(n-1,Math.floor(Math.max(0,g.random?.()??Math.random())*n));
export function guildEndlessRun(g){return g.trainTest?.guildEndlessRuns?.[realm(g)]||null;}
function ensureEndlessRun(g){
 const runs=g.trainTest.guildEndlessRuns??={};return runs[realm(g)]??={wave:0,phase:'rest',timer:3,remaining:0,door:0,plan:[],bossQueued:false,knockouts:[],cleared:0};
}
const activeEnemies=g=>g.enemies.filter(e=>e.guildEndless&&e.hp>0);
function clearEndless(g){
 g.enemies=g.enemies.filter(e=>!e.guildEndless);
 for(const k of ['spells','arrows','boomerangs','rifleShots','traps','fireballs','poisonShots','impBombs','impFireCircles','effects','xpOrbs'])if(Array.isArray(g[k]))g[k]=[];
}
function newWave(g,r){
 r.wave++;const available=THEMES.filter(t=>t.kinds.some(validKind)),theme=available[roll(g,available.length)];
 const legal=theme?.kinds.filter(validKind)||['skeleton'].filter(validKind);
 if(!legal.length){r.phase='rest';r.timer=10;return;}
 r.theme=theme?.name||'Mixed';r.remaining=Math.min(GUILD_WAVE_LIMITS.perWave,4+Math.floor(r.wave*1.25)+Math.max(0,g.players.length-1)*2);
 r.bossQueued=r.wave%5===0&&BOSSES.some(validKind);r.plan=[];r.phase='prepare';r.timer=.6;
 r.pool=legal;g.onSound?.('clack',{x:270,y:210});
}
function chooseBatch(g,r){
 const doors=GUILD_DOORS.filter(d=>g.players.every(p=>Math.hypot(p.x-d.spawnX,p.y-d.spawnY)>36));
 if(!doors.length){r.timer=.5;return;}
 const d=doors[roll(g,doors.length)],count=Math.min(GUILD_WAVE_LIMITS.batch,r.remaining,GUILD_WAVE_LIMITS.alive-activeEnemies(g).length);if(count<=0)return;
 r.door=d.i;r.plan=[];
 for(let i=0;i<count;i++){const boss=r.bossQueued&&i===0,kinds=boss?BOSSES.filter(validKind):r.pool;
  const kind=kinds[roll(g,kinds.length)],offset=(i-(count-1)/2)*24,nx=-Math.sin(d.angle),ny=Math.cos(d.angle);
  const x=d.spawnX+nx*offset,y=d.spawnY+ny*offset;const radius=boss?16:10;
  if(!guildEndlessBlocked(x,y,radius)&&!g.enemies.some(e=>e.hp>0&&Math.hypot(x-e.x,y-e.y)<radius+12)&&g.players.every(p=>!near(p,{x,y},30))){r.plan.push({kind,x,y,boss});if(boss)r.bossQueued=false;}
 }
 if(r.bossQueued&&r.remaining===1)r.plan=[];if(!r.plan.length){r.timer=.5;return;}
 r.phase='warning';r.timer=GUILD_WAVE_LIMITS.telegraph;g.onSound?.('doorOpen',d);
}
function spawnBatch(g,r){
 for(const a of r.plan){
  if(activeEnemies(g).length>=GUILD_WAVE_LIMITS.alive||!r.remaining)break;
  if(r.bossQueued&&!a.boss&&r.remaining===1)continue;
  if(!validKind(a.kind)||guildEndlessBlocked(a.x,a.y,a.boss?16:10)||g.players.some(p=>near(p,a,27))||g.enemies.some(e=>e.hp>0&&near(e,a,a.boss?28:19))){if(a.boss)r.bossQueued=true;continue;}
  const stats=creatures[a.kind].stats,e={id:g.nextId++,kind:a.kind,skin:a.kind,group:'guild-wave-'+r.wave,x:a.x,y:a.y,homeX:a.x,homeY:a.y,hp:stats.hp,maxHp:stats.hp,damage:stats.damage,speed:stats.speed,state:'hunt',faceX:0,faceY:1,step:0,attack:0,cooldown:1,flash:0,dx:0,dy:0,timer:1,tacticTime:1.4,orbit:r.remaining%2?1:-1,temperament:'patient',guildEndless:true,guildWave:r.wave,guildBoss:a.boss};
  g.configureCreature(e,false);const level=Math.min(r.wave-1,20);
  e.hp=e.maxHp=Math.round(e.maxHp*(1+level*.085)*(a.boss?2.5:1));e.damage=Math.max(1,Math.round(e.damage*(1+level*.045)*(a.boss?1.22:1)));e.speed*=1+Math.min(.23,level*.012);e.boss=!!a.boss;e.guildEndless=true;
  g.enemies.push(e);r.remaining--;
 }
 r.plan=[];r.phase='fight';r.timer=1.3;
}
export function guildEndlessKnockout(g,p){if(!inGuildEndless(g)||!guildReturnFor(g,p))return false;const r=ensureEndlessRun(g);if(!r.knockouts.includes(p.id))r.knockouts.push(p.id);p.hp=1;p.invuln=10;p.attack=p.charge=0;delete p.deathFall;return true;}
export function settleGuildEnemyDeath(g,e){if(!e.guildEndless)return false;e.defeated=true;e.deathTimer=0;e.state='death';e.animationAction='death';g.onSound?.('hurt',e);return true;}
export function tickGuildEndless(g,dt){
 if(!inGuildEndless(g))return;const r=ensureEndlessRun(g);
 if(r.knockouts.length){const p=g.players.find(q=>r.knockouts.includes(q.id));r.knockouts=[];if(p){g.message?.('Crucible run ended at wave '+r.wave+'. Return to the guild.');returnGuildChallenge(g,p,{knockout:true});if(!inGuildEndless(g))return;}}
 for(const p of g.players)p.groundHeight=guildPlatformHeight(p.x,p.y);
 for(const e of g.enemies)if(e.guildEndless)e.groundHeight=guildPlatformHeight(e.x,e.y);
 if(!g.players.some(p=>p.hp>0&&guildReturnFor(g,p)))return;
 r.timer=Math.max(0,r.timer-dt);const count=activeEnemies(g).length;
 if(r.phase==='rest'&&r.timer===0)newWave(g,r);
 else if(r.phase==='warning'&&r.timer===0)spawnBatch(g,r);
 else if((r.phase==='fight'||r.phase==='prepare')&&r.timer===0){
  if(r.remaining>0&&count<GUILD_WAVE_LIMITS.alive)chooseBatch(g,r);
  else if(!r.remaining&&!count&&!r.bossQueued){r.cleared=r.wave;r.phase='rest';r.timer=GUILD_WAVE_LIMITS.gap;g.onSound?.('win');g.persist?.();}
 }
}
