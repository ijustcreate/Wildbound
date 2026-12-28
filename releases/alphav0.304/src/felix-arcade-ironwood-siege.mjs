/**
 * Ironwood Siege, Wildbound's original belt-scroll arcade adventure.
 * Adapted actor proximity and NPC pursuit from YokosukaJS physics.js/directors.js
 * (c) 2018 Allen Ussher, MIT, commit e5c2af9037d0ad3af88e1807aeb0b340c0809ddb.
 * Full notice: docs/licenses/FELIX-ARCADE-IRONWOOD-SIEGE-MIT.txt.
 * No upstream graphics, audio, branding or other assets included.
 */
import * as art from './felix-arcade-sprite-art.mjs';
import {IRONWOOD_ARENA_WIDTH,IRONWOOD_LEGACY_ARENA_WIDTH,ironwoodPropX,migrateIronwoodArena} from './felix-arcade-ironwood-geometry.mjs';
export {IRONWOOD_ARENA_WIDTH} from './felix-arcade-ironwood-geometry.mjs';
import {createIronwoodJourney,ironwoodJourneyPose,validIronwoodJourney} from './felix-arcade-ironwood-map-journey.mjs';
import {IRONWOOD_ROUTE,IRONWOOD_OLD_STAGE_MAP,IRONWOOD_OLD_SIX_STAGE_MAP,ironwoodStageId,ironwoodNodes,ironwoodUnlocked,ironwoodMapDirection,drawIronwoodMap} from './felix-arcade-ironwood-route.mjs';
import {loadIronwoodCover,drawIronwoodTitle,drawIronwoodStageBackdrop,ironwoodGateCue} from './felix-arcade-ironwood-art.mjs';
import {makeIronwoodFragments,stepIronwoodFragment,drawIronwoodFragment,drawIronwoodBrokenProp} from './felix-arcade-ironwood-environment.mjs';
import {IRONWOOD_GAIT_STRIDE,IRONWOOD_HEROES,ironwoodHero,drawIronwoodHero,drawIronwoodHeart} from './felix-arcade-ironwood-heroes.mjs';
export {IRONWOOD_HEROES} from './felix-arcade-ironwood-heroes.mjs';
import {IRONWOOD_ARCHER,ironwoodArcherMove,ironwoodArcherArrow,drawIronwoodArcher} from './felix-arcade-ironwood-archer.mjs';
import {drawIronwoodEnemyAction} from './felix-arcade-ironwood-enemy-animation.mjs';
import {drawIronwoodEntryPortal,drawIronwoodSkeletonRise} from './felix-arcade-ironwood-entry.mjs';
import {drawIronwoodKing} from './felix-arcade-ironwood-king-art.mjs';
import {ironwoodBatHeight,ironwoodBatMeleeReach,ironwoodBatProjectileReach,ironwoodAirContact} from './felix-arcade-ironwood-flight.mjs';
export const IRONWOOD_WIDTH=384, IRONWOOD_HEIGHT=216;
const W=384,H=216,MIN_Y=128,MAX_Y=194,ARENA=IRONWOOD_ARENA_WIDTH,MAX_STEP=1/60;
const clamp=(n,a,b)=>Math.max(a,Math.min(n,b)),px=Math.round;
const choose=(rng,a)=>a[Math.min(a.length-1,Math.floor(rng()*a.length))];
const rng=seed=>{let n=(Number(seed)||0x14c72038)>>>0;const roll=()=>{n=(n+0x6d2b79f5)>>>0;let t=n;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;};roll.state=()=>n;roll.restore=v=>{n=v>>>0;};return roll;};
const clone=v=>JSON.parse(JSON.stringify(v));
const finite=(v,lo,hi)=>Number.isFinite(v)&&v>=lo&&v<=hi;
/** Adapted YokosukaJS f_ActorsTouching: enabled actors, self exclusion,
 * Euclidean distance on the ground; squash depth to respect belt rows. */
export function ironwoodContacts(actors){
 const result=new Map();
 actors.filter(a=>a.enabled!==false).forEach(actor=>{
  const touching=[];
  actors.filter(a=>a.enabled!==false).forEach(other=>{
   if(other.id===actor.id||!ironwoodAirContact(actor,other))return;
   const xd=(actor.x-other.x)**2,yd=((actor.y-other.y)*1.75)**2;
   if(Math.sqrt(xd+yd)<(actor.radius??9)+(other.radius??9))touching.push(other.id);
  });
  result.set(actor.id,touching);
 });
 return result;
}
/** Adaptation of YokosukaJS director's offset target, deadband and independent
 * ground-plane direction requests. Stable side slots replace its screen halves. */
export function ironwoodPursuit(actor,target,side,reach=22,deadband=3){
 const tx=target.x+side*reach,ty=target.y;
 const dx=tx-actor.x,dy=ty-actor.y;
 const x=Math.abs(dx)>deadband?Math.sign(dx):0;
 const y=Math.abs(dy)>deadband?Math.sign(dy):0;
 const len=Math.hypot(x,y)||1;return {x:x/len,y:y/len};
}
export function ironwoodMove(input={}){
 let x=Number(input.x)||0,y=Number(input.y)||0;
 if(!Number.isFinite(x)||!Number.isFinite(y))return {x:0,y:0};
 const m=Math.hypot(x,y);if(m<.1)return {x:0,y:0};const k=Math.min(1,m)/m;return {x:x*k,y:y*k};
}
const ENEMIES={
 skeleton_archer:IRONWOOD_ARCHER,
 skeleton:{name:'BONE GUARD',hp:37,speed:33,dmg:8,wind:.38,reach:23,score:100,scale:1.5,style:'melee'},
 zombie:{name:'SHAMBLER',hp:62,speed:22,dmg:11,wind:.64,reach:25,score:150,scale:1.65,style:'tank'},
 slime:{name:'MIRE OOZE',hp:24,speed:28,dmg:7,wind:.46,reach:19,score:80,scale:1.45,style:'melee'},
 bat:{name:'DUSKBAT',hp:23,speed:43,dmg:6,wind:.28,reach:22,score:90,scale:1.25,style:'pounce'},
 spider:{name:'THORN SPIDER',hp:37,speed:38,dmg:9,wind:.30,reach:27,score:135,scale:1.4,style:'pounce'},
 wolf:{name:'BRAMBLE WOLF',hp:43,speed:47,dmg:12,wind:.37,reach:33,score:150,scale:1.6,style:'pounce'},
 ghost:{name:'RUIN WRAITH',hp:45,speed:29,dmg:11,wind:.54,reach:28,score:160,scale:1.5,style:'melee'},
 imp:{name:'EMBER IMP',hp:34,speed:30,dmg:9,wind:.56,reach:90,score:175,scale:1.4,style:'ranged'},
 werewolf:{name:'MOON RAIDER',hp:85,speed:38,dmg:15,wind:.45,reach:30,score:260,scale:1.9,style:'pounce'},
 skeleton_wizard:{name:'ASH MAGUS',hp:64,speed:24,dmg:12,wind:.8,reach:100,score:275,scale:1.6,style:'ranged'},
 tree_ent:{name:'ROOT WARDEN',hp:123,speed:17,dmg:17,wind:.86,reach:35,score:360,scale:2.25,style:'tank'},
 golem:{name:'IRONWOOD KING',hp:660,speed:25,dmg:21,wind:.95,reach:38,score:1500,scale:2.9,style:'boss'},
 beholder:{name:'GATEKEEPER',hp:120,speed:24,dmg:15,wind:.75,reach:80,score:450,scale:2,style:'ranged'},
};
export const IRONWOOD_STAGES=IRONWOOD_ROUTE;
const ATTACKS=[
 {time:.29,active:.105,damage:18,reach:37,depth:18,knock:37},
 {time:.32,active:.12,damage:22,reach:42,depth:19,knock:50},
 {time:.43,active:.15,damage:34,reach:46,depth:22,knock:94},
];
const MOTION={heavy:{time:.57,active:.22,damage:43,reach:50,depth:30,knock:105},dodge:{time:.4,active:.18,damage:24,reach:29,depth:19,knock:62}};
function rect(ctx,x,y,w,h,c){if(w<=0||h<=0)return;ctx.fillStyle=c;ctx.fillRect(px(x),px(y),Math.max(1,px(w)),Math.max(1,px(h)));}
function label(ctx,s,x,y,color='#eee2b0',size=8,align='left'){
 ctx.font='bold '+size+'px monospace';ctx.textAlign=align;ctx.textBaseline='top';ctx.fillStyle='#171e20';ctx.fillText(s,px(x)+1,px(y)+1);ctx.fillStyle=color;ctx.fillText(s,px(x),px(y));
}
function ellipse(ctx,x,y,rx,ry,c){ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(px(x),px(y),Math.max(1,rx),Math.max(1,ry),0,0,Math.PI*2);ctx.fill();}
function line(ctx,x,y,x2,y2,c,width=1){ctx.strokeStyle=c;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(px(x)+.5,px(y)+.5);ctx.lineTo(px(x2)+.5,px(y2)+.5);ctx.stroke();}
function actorFallback(ctx,id,x,y,dir,scale,flash){
 const colors={hero:'#8bb56c',skeleton:'#d8cfab',zombie:'#75916f',slime:'#78c77d',bat:'#80769c',spider:'#94695b',wolf:'#b0a18e',ghost:'#a0caec',imp:'#d97458',werewolf:'#936f50',skeleton_wizard:'#a78ecc',tree_ent:'#7e9e51',golem:'#7c8592',beholder:'#d39374'};
 const c=flash?'#fff4cd':colors[id]||'#b7bd9d',s=scale;
 rect(ctx,x-5*s,y-19*s,10*s,9*s,'#25252e');rect(ctx,x-4*s,y-18*s,8*s,6*s,c);rect(ctx,x-4*s,y-10*s,8*s,7*s,c);
 rect(ctx,x-5*s,y-3*s,4*s,3*s,'#25252e');rect(ctx,x+1*s,y-3*s,4*s,3*s,'#25252e');rect(ctx,x+(dir===6?2:-3)*s,y-16*s,2*s,2*s,'#f8ebbc');
}
export function createIronwoodSiegeGame({canvas=null,seed=0x14c72038,highScore=0,onStateChange=null,onHighScore=null,onSound=null,assets=null,rules={}}={}){
 const initialSeed=Number(seed)||0x14c72038;
 // Audio is an optional presentation observer; never let a mixer affect combat, RNG or saves.
 const sound=id=>{try{onSound?.(id);}catch{}};
 let ctx=canvas?.getContext?.('2d')||null;if(canvas){canvas.width=W;canvas.height=H;if(ctx)ctx.imageSmoothingEnabled=false;}
 let atlas=assets?.atlas||assets?.sprites||null,tiles=assets?.terrain||null,disposed=false;
 let titleCover=assets?.titleCover||null;
 const pending=[];if(!titleCover&&canvas)pending.push(loadIronwoodCover().then(v=>{if(!disposed)titleCover=v;}));if(!atlas&&canvas)pending.push(art.loadArcadeSpriteAtlas().then(v=>{if(!disposed)atlas=v;}));
 if(!tiles&&canvas)pending.push(art.loadArcadeTerrainAtlas().then(v=>{if(!disposed)tiles=v;}));
 const assetsReady=Promise.allSettled(pending);
 const stageData=rules.stages||IRONWOOD_STAGES;
 let random=rng(initialSeed),runSeed=initialSeed,mode='title',player=null,enemies=[],drops=[],bolts=[],fx=[],corpses=[],props=[],time=0,score=0,kills=0,high=Math.max(0,Math.floor(Number(highScore)||0)),stage=0,wave=0,gateOpen=false,waveClock=0,camera=0,shake=0,hitStop=0,uid=0,banner=0,attract=0,stateSig='',wasX=false,buffer=0,pendingX=0;
 let selectedHero='barbarian',choosingHero=false,menuX=0,menuSecondary=false;
 let completed=new Set(),ratings={},mapSelected=0,mapAxis=0,mapTravel=null,campaignWon=false,replay=null,stageStats={started:0,damage:0};
 const routeNodes=ironwoodNodes(stageData),stageId=i=>ironwoodStageId(stageData[i],i),unlocked=()=>ironwoodUnlocked(stageData,completed);
 let terrain=[];function buildProps(){
  // Two optional breakables per stage. Fixed world coordinates and IDs make
  // attacks, art and save/resume agree. They don't obstruct the combat belt.
  const types=['wood','urn','bud','rune'];
  props=stageData.flatMap((_,i)=>[ {id:-1-i*2,x:ironwoodPropX(i,0),y:187,type:types[i%4],hp:1,reward:'stamina'}, {id:-2-i*2,x:ironwoodPropX(i,1),y:137,type:types[i%4],hp:2,reward:'heal'} ]);
 }
 function buildTerrain(){
  terrain=stageData.map((s,i)=>{const rr=rng(runSeed+i*7919),data=[];
   for(let n=0;n<Math.round(120*ARENA/IRONWOOD_LEGACY_ARENA_WIDTH);n++)data.push({x:i*ARENA+rr()*ARENA,y:114+rr()*93,k:Math.floor(rr()*8),size:1+Math.floor(rr()*3)});
   return data;
  });
 }buildTerrain();
 function getState(){
  const boss=enemies.find(e=>e.stageBoss||e.type==='golem');
  return {title:'IRONWOOD SIEGE',mode,score:replay?.score??score,highScore:replay?.high??high,time,kills:replay?.kills??kills,stage:stage+1,totalStages:stageData.length,wave:wave+1,totalWaves:stageData[stage]?.waves.length||2,waveName:stageData[stage]?.title||'IRONWOOD KEEP',hp:player?.hp??100,maxHp:100,heroClass:player?.heroClass||selectedHero,heroChoosing:choosingHero,mana:Math.round(player?.mana??100),holdLabel:mode==='title'?(choosingHero?'NEXT HERO':'CHOOSE HERO'):['won','lost'].includes(mode)?'CHOOSE HERO':ironwoodHero(player?.heroClass).special,gateOpen,bossHp:boss?.hp||0,bossMaxHp:boss?.maxHp||0,energy:player?Math.round(player.stamina):100,level:stage+1,chain:player?.chain??0,bossName:boss?.stageBoss||'IRONWOOD KING',bossPhase:boss?boss.hp<boss.maxHp*.25?3:boss.hp<boss.maxHp*.46?2:1:0,mapSelected,mapTraveling:!!mapTravel,mapUnlocked:unlocked(),completedStages:[...completed],stars:{...ratings},campaignWon,resultTitle:mode==='won'?'SIEGE BROKEN':mode==='lost'?'FALLEN':null,resultAction:mode==='won'&&campaignWon?'JOURNEY MAP':null,replaying:!!replay,mapStory:stageData[mapSelected]?.story||'',mapStageName:stageData[mapSelected]?.title||''};
 }
 function snapshot(){return {state:getState(),player:player?{...player,attack:player.attack?{...player.attack,hit:[...player.attack.hit]}:null}:null,enemies:enemies.map(e=>({...e})),drops:drops.map(e=>({...e})),camera,hitStop,bolts:bolts.map(e=>({...e})),props:props.map(e=>({...e}))};}
 function notify(force=false){if(disposed||!onStateChange)return;const s=getState(),sig=JSON.stringify([s.mode,s.stage,s.wave,s.score,s.hp,s.kills,s.gateOpen,s.bossHp,Math.floor(s.time),s.energy,s.mana,s.heroClass,s.heroChoosing,s.mapSelected,s.mapTraveling,s.completedStages,s.stars,s.campaignWon]);if(force||sig!==stateSig){stateSig=sig;onStateChange(s);}}
 function spawn(type,index,count){
  const d=ENEMIES[type]||ENEMIES.skeleton,start=stage*ARENA,right=(stage+1)*ARENA-26;
  const risen=type==='skeleton'||type==='skeleton_wizard',fromLeft=wave>0&&index===0&&type!=='golem'&&camera>start+50;
  const desired=fromLeft?start+25:Math.min(right,Math.max(camera+W+10,player.x+125)+index*12);
  const x=risen?clamp(player.x+(index%2?1:-1)*(82+index*15),start+27,right):desired;
  const y=MIN_Y+12+(index*23+Math.floor(random()*10))%(MAX_Y-MIN_Y-12);
  const info=stageData[stage].boss,isBoss=info&&wave===stageData[stage].waves.length-1&&type===info.type;
  const hp=isBoss?info.hp:d.hp,visible=x>=camera-20&&x<=camera+W+20;
  enemies.push({id:++uid,type,x,y,radius:10*d.scale/1.5,hp,maxHp:hp,stageBoss:isBoss?info.name:null,dir:fromLeft||x<player.x?1:-1,slot:fromLeft||x<player.x?-1:1,phase:'approach',timer:.5+index*.31,cd:.6+index*.34,flash:0,stun:0,kx:0,ky:0,moving:false,anim:random()*2,attackHit:false,emerge:risen?.55:0,emergeMax:.55,entryPortal:!risen&&visible?.55:0,entryPortalMax:.55});
 }
 function spawnWave(){const list=stageData[stage].waves[wave];enemies=[];for(let i=0;i<list.length;i++)spawn(list[i],i,list.length);waveClock=0;banner=1.8;sound(enemies.some(e=>e.stageBoss)?'boss':'wave');}
 function selectHero(id){
  if(disposed||mode!=='title'||!IRONWOOD_HEROES.some(h=>h.id===id))return false;
  selectedHero=id;choosingHero=true;notify(true);return true;
 }
 function cycleHero(n=1){const i=IRONWOOD_HEROES.findIndex(h=>h.id===selectedHero);return selectHero(IRONWOOD_HEROES[(i+n+IRONWOOD_HEROES.length)%IRONWOOD_HEROES.length].id);}
 function selectHeroAt(x,y){if(!choosingHero||x<15||x>=369||y<46||y>153)return false;return selectHero(IRONWOOD_HEROES[Math.min(2,Math.floor((x-15)/118))].id);}
 function confirmStart(){if(mode!=='title')return false;if(!choosingHero){choosingHero=true;menuX=0;menuSecondary=false;notify(true);return true;}return start(initialSeed,selectedHero);}
 function returnToTitle(){if(disposed)return false;sound('stop');mode='title';player=null;mapTravel=null;choosingHero=true;menuX=0;menuSecondary=false;enemies=[];bolts=[];drops=[];fx=[];corpses=[];notify(true);return true;}
 function start(newSeed=initialSeed,heroId=selectedHero){
  if(disposed)return false;runSeed=Number(newSeed)||initialSeed;random=rng(runSeed);buildTerrain();mode='playing';selectedHero=ironwoodHero(heroId).id;choosingHero=false;menuX=0;menuSecondary=false;player={id:0,heroClass:selectedHero,mana:100,walkPhase:0,x:55,y:166,radius:11,hp:100,dir:1,stamina:100,inv:0,attack:null,combo:0,comboWindow:0,chain:0,chainTime:0,riposte:0,direction:6,heavyCd:0,dodgeCd:0,hurt:0,moving:false,anim:0,kx:0,ky:0};
  enemies=[];drops=[];bolts=[];fx=[];corpses=[];time=score=kills=stage=wave=camera=hitStop=shake=buffer=pendingX=uid=0;gateOpen=false;waveClock=0;wasX=false;banner=2.6;completed=new Set();ratings={};mapSelected=mapAxis=0;mapTravel=null;campaignWon=false;replay=null;stageStats={started:0,damage:0};buildProps();sound('entry');spawnWave();notify(true);return true;
 }
 function restart(){return start(initialSeed);}
 function continueRun(){if(disposed||mode!=='lost'||!player)return false;player.hp=100;player.mana=100;player.stamina=100;player.inv=3;player.hurt=0;player.attack=null;player.kx=player.ky=0;player.combo=0;player.chain=0;bolts=[];wasX=false;mode='playing';notify(true);return true;}
 function setPaused(v=true){if(disposed)return false;if(v&&mode==='playing'){mode='paused';sound('stop');notify(true);return true;}if(!v&&mode==='paused'){mode='playing';wasX=false;notify(true);return true;}return false;}
 function restoreReplay(){if(!replay)return;const b=replay;score=b.score;kills=b.kills;high=b.high;time=b.time;player.hp=b.hp;player.mana=b.mana;player.stamina=b.stamina;random.restore(b.random);replay=null;}
 function returnToMap(){if(disposed||!player||!(mode==='won'||gateOpen||replay))return false;const wasReplay=!!replay;restoreReplay();mode='map';sound('stop');mapSelected=wasReplay?stage:unlocked();mapTravel=wasReplay?null:createIronwoodJourney(routeNodes,stage,mapSelected);mapAxis=0;gateOpen=false;enemies=[];bolts=[];drops=[];fx=[];corpses=[];player.attack=null;player.kx=player.ky=0;player.moving=false;notify(true);return true;}
 function recordStageClear(){const id=stageId(stage),def=stageData[stage],first=!completed.has(id),elapsed=time-stageStats.started;
  const stars=1+(elapsed<=(def.timeGoal||60)?1:0)+(stageStats.damage<=(def.damageGoal||35)?1:0);
  ratings[id]=Math.max(ratings[id]||0,stars);completed.add(id);
  if(first&&!replay){score+=300;high=Math.max(high,score);}sound('clear');
 }
 function chooseMap(index){if(mode!=='map'||mapTravel||!Number.isInteger(index)||index<0||index>unlocked())return false;mapSelected=index;notify(true);return true;}
 function mapAt(x,y){if(mode!=='map')return false;let n=routeNodes.find(v=>v.chapter===routeNodes[mapSelected]?.chapter&&Math.hypot(x-v.x,y-v.y)<23);return n?chooseMap(n.index):false;}
 function confirmMap(){if(mode==='won'&&campaignWon)return returnToMap();if(mode!=='map'||mapTravel||mapSelected>unlocked())return false;
  const next=mapSelected,id=stageId(next);if(completed.has(id)){replay={score,kills,high,time,hp:player.hp,mana:player.mana,stamina:player.stamina,random:random.state()};player.hp=player.mana=player.stamina=100;}
  stage=next;wave=0;gateOpen=false;mode='playing';mapAxis=0;mapTravel=null;player.x=stage*ARENA+45;player.y=166;player.attack=null;player.hurt=0;player.inv=.35;player.kx=player.ky=0;player.chain=player.combo=0;player.comboWindow=0;player.dodgeCd=player.heavyCd=0;buffer=pendingX=hitStop=shake=0;wasX=false;camera=stage*ARENA;bolts=[];corpses=[];drops=[];fx=[];
  // Replays use the same arena but no progression/score or supplies can escape.
  if(replay)for(const p of props.filter(v=>Math.floor(v.x/ARENA)===stage))p.hp=0;
  stageStats={started:time,damage:0};sound('entry');spawnWave();banner=2.5;notify(true);return true;
 }
 function finish(win){if(mode==='won'||mode==='lost')return;if(replay){returnToMap();return;}mode=win?'won':'lost';sound(win?'won':'lost');if(win&&!campaignWon){campaignWon=true;score+=1000+Math.round(player.hp)*10;}high=Math.max(high,score);onHighScore?.({score,highScore:high,won:win,time});notify(true);}
 function effect(x,y,c,count=8,kind='spark'){
  for(let i=0;i<count&&fx.length<120;i++){const angle=random()*Math.PI*2,speed=32+random()*95;fx.push({x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,life:.18+random()*.24,max:.45,c,kind});}
 }
 function scatterProp(d,dir){fx.push(...makeIronwoodFragments(d,dir,Math.max(0,120-fx.length)));}
 function floating(x,y,value,c){if(fx.length<120)fx.push({x,y,vx:0,vy:-30,life:.7,max:.7,c,kind:'text',value:String(value)});}
 function hitEnemy(e,move){
  if(e.hp<=0||move.hit.has(e.id)||e.emerge>0||e.entryPortal>0)return;move.hit.add(e.id);
  const d=ENEMIES[e.type],amount=move.damage,boss=e.type==='golem',lift=ironwoodBatHeight(e);e.hp=Math.max(0,e.hp-amount);e.stun=boss?0:.22;e.flash=.18;
  const dir=Math.sign(e.x-player.x)||player.dir;e.kx=dir*move.knock*(e.type==='golem'?.18:1);e.ky=Math.sign(e.y-player.y)*move.knock*.19;if(!boss){e.phase='approach';e.cd=Math.max(e.cd,.34);e.timer=.12;}
  player.chain=Math.min(12,player.chain+1);player.chainTime=1.4;
  score+=10+(player.chain>2?Math.floor(player.chain/3)*5:0);hitStop=Math.max(hitStop,move.kind==='heavy'||move.combo===2?.073:.043);shake=Math.max(shake,move.kind==='heavy'?4:2);
  sound('hit');effect(e.x,e.y-lift-18*d.scale,'#f4dc8b',move.kind==='heavy'?14:7);floating(e.x,e.y-lift-27*d.scale,amount,'#ffe4a0');
  if(e.hp<=0){
   kills++;sound('enemyDown');score+=d.score;corpses.push({...e,life:.7,deathHeight:lift});effect(e.x,e.y-lift-8,'#95bc83',10);
   // A defeated heavy foe or every third kill leaves useful loot; guaranteed
   // tonic after each stage makes every remaining encounter recoverable.
   if(e.type!=='golem'&&(kills%3===0||d.style==='tank'||d.style==='boss'))drops.push({x:e.x,y:e.y,kind:'heal',hearts:kills%6===0?5:3,life:30});
   else drops.push({x:e.x,y:e.y,kind:'coin',life:22});
   if(e.type!=='golem'&&kills%4===0)drops.push({x:e.x-14,y:e.y+8,kind:'heart',life:24});
   if(e.type!=='golem'&&kills%5===0)drops.push({x:e.x+14,y:e.y-8,kind:'mana',life:27});
  }
  high=Math.max(high,score);
 }
 function hurt(amount,sourceX){
  if(mode!=='playing')return false;
  if(player.inv>0){if(player.attack?.kind==='dodge'&&player.riposte<=0){player.riposte=.8;player.stamina=Math.min(100,player.stamina+12);floating(player.x,player.y-48,'EVADE','#bdebc1');}return false;}sound('hurt');stageStats.damage+=Math.min(player.hp,amount);player.hp=Math.max(0,player.hp-amount);player.inv=.82;player.hurt=.27;player.attack=null;player.combo=0;player.chain=0;player.chainTime=0;player.kx=(Math.sign(player.x-sourceX)||-player.dir)*72;shake=4;hitStop=.065;effect(player.x,player.y-18,'#fd9580',10);floating(player.x,player.y-48,'OOF!','#ffd0a0');floating(player.x,player.y-36,'-'+amount,'#ffc2a3');if(player.hp<=0)finish(false);return true;
 }
 function startAttack(kind,v){
  const p=player,hero=ironwoodHero(p.heroClass);if(p.attack||p.hurt>0)return false;
  if(kind==='dodge'){
   if(p.stamina<18||p.dodgeCd>0)return false;p.stamina-=18;p.dodgeCd=.85;p.inv=.48;const vx=v.x||0,vy=v.y||0;if(Math.abs(vx)>.1)p.dir=Math.sign(vx);
   p.attack={...MOTION.dodge,kind,elapsed:0,hit:new Set(),vx,vy,combo:-1};p.combo=0;p.comboWindow=0;effect(p.x,p.y,'#beae83',6,'dust');sound('dodge');return true;
  }
  if(kind==='heavy'){
   if(p.mana<hero.manaCost||p.heavyCd>0||(hero.id==='barbarian'&&p.stamina<28))return false;p.mana-=hero.manaCost;if(hero.id==='barbarian')p.stamina-=28;p.heavyCd=1.35;p.inv=.32;p.attack={...hero.heavy,kind,elapsed:0,hit:new Set(),combo:-1};floating(p.x,p.y-48,hero.special,hero.color);p.combo=0;p.comboWindow=0;sound('spell');return true;
  }
  const i=p.riposte>0?2:p.comboWindow>0?p.combo:0;
  if(p.riposte>0){p.riposte=0;floating(p.x,p.y-40,'COUNTER','#e7edac');}
  p.attack={...hero.light[i],kind:'light',elapsed:0,hit:new Set(),combo:i};p.combo=(i+1)%3;p.comboWindow=1;if(!p.attack.projectile)sound('attack');return true;
 }
 function fireHeroProjectile(move){
  if(move.fired)return;move.fired=true;sound(move.projectile==='arrow'?'arrow':'magic');
  const p=player,dirs=move.fan?[-1,0,1]:[0];
  for(const lane of dirs){bolts.push({friendly:true,style:move.projectile,x:p.x+p.dir*10,y:p.y+lane*6,vx:p.dir*move.speed,vy:lane*49,
   life:move.reach/move.speed,damage:move.damage,knock:move.knock,splash:move.splash||0,color:move.projectile==='arrow'?'#efd5a4':'#b1bcff',kind:move.kind,combo:move.combo});}
  effect(p.x+p.dir*12,p.y-20,move.projectile==='arrow'?'#e6c89b':'#cec8fc',5);
 }
 function checkAttack(move){
  if(move.elapsed<move.active||move.elapsed>move.active+.095)return;
  if(move.projectile){fireHeroProjectile(move);return;}
  if(move.nova&&!move.fired){move.fired=true;for(let i=0;i<24;i++){const q=i*Math.PI/12;effect(player.x+Math.cos(q)*51,player.y+Math.sin(q)*24,'#c3bcff',2);}}
  for(const d of props){if(d.hp<=0||move.hit.has(d.id))continue;
   const dx=d.x-player.x,dy=Math.abs(d.y-player.y);
   if((move.kind!=='light'||dx*player.dir>=-8)&&Math.abs(dx)<=move.reach+6&&dy<=move.depth+3){move.hit.add(d.id);d.hp-=move.kind==='heavy'?2:1;effect(d.x,d.y-8,'#d5b681',8,'dust');
    if(d.hp<=0){sound('break');scatterProp(d,player.dir);drops.push({x:d.x,y:d.y,kind:d.reward,life:24});floating(d.x,d.y-17,d.reward==='heal'?'TONIC':'STAMINA','#cce4ae');score+=30;high=Math.max(high,score);}}
  }
  for(const e of enemies){
   if(e.hp<=0)continue;const dx=e.x-player.x,dy=Math.abs(e.y-player.y);
   const facing=move.kind==='heavy'||move.kind==='dodge'||dx*player.dir>=-8;
   if(facing&&Math.abs(dx)<=move.reach+e.radius*.35&&dy<=move.depth&&ironwoodBatMeleeReach(e,move))hitEnemy(e,move);
  }
 }
 function step(dt,input){
  if(mode!=='playing')return;attract+=dt;
  if(hitStop>0){hitStop=Math.max(0,hitStop-dt);return;}
  time+=dt;const p=player,moveStartX=p.x,moveStartY=p.y,v=ironwoodMove(input),A=!!(input.fire||input.action),xEdge=pendingX>0;pendingX=Math.max(0,pendingX-dt);
  p.inv=Math.max(0,p.inv-dt);p.hurt=Math.max(0,p.hurt-dt);p.heavyCd=Math.max(0,p.heavyCd-dt);p.dodgeCd=Math.max(0,p.dodgeCd-dt);p.comboWindow=Math.max(0,p.comboWindow-dt);
  const hero=ironwoodHero(p.heroClass);p.stamina=Math.min(100,p.stamina+dt*22);p.mana=Math.min(100,p.mana+dt*hero.manaRegen);
  p.chainTime=Math.max(0,p.chainTime-dt);if(!p.chainTime)p.chain=0;p.riposte=Math.max(0,p.riposte-dt);
  if(!p.attack&&Math.hypot(v.x,v.y)>.15){p.direction=(Math.round(Math.atan2(-v.x,v.y)*4/Math.PI)+8)%8;}if(A)buffer=.19;else buffer=Math.max(0,buffer-dt);
  if(p.hurt===0&&!p.attack&&Math.abs(v.x)>.1)p.dir=Math.sign(v.x);
  if(xEdge){
   const moving=Math.hypot(v.x,v.y)>.1;
   if(!p.attack){if(startAttack(moving?'dodge':'heavy',v))pendingX=0;}
   else if(p.attack.kind==='light'&&p.attack.elapsed>p.attack.active+.035){p.attack=null;if(startAttack(moving?'dodge':'heavy',v))pendingX=0;}
  }
  if(!p.attack&&p.hurt===0&&buffer>0){startAttack('light',v);buffer=0;}
  let walk=1;p.moving=false;
  if(p.attack){const m=p.attack;m.elapsed+=dt;walk=m.kind==='dodge'?0:m.kind==='heavy'?.05:.14;
   if(m.kind==='dodge'){const pace=175*(1-.47*m.elapsed/m.time);p.x+=m.vx*pace*dt;p.y+=m.vy*pace*.69*dt;if(random()<.45)effect(p.x,p.y,'#b4ac8a',1,'dust');}
   else if(m.kind==='light'&&!m.projectile&&m.elapsed<m.active)p.x+=p.dir*10*dt;
   checkAttack(m);if(m.elapsed>=m.time)p.attack=null;
  }
  if(p.hurt>0)walk=0;
  if(walk>0){p.x+=v.x*hero.speed*dt*walk;p.y+=v.y*hero.speed*.725*dt*walk;p.moving=Math.hypot(v.x,v.y)>.1&&walk>.4;}
  p.x+=p.kx*dt;p.ky=0;p.kx*=Math.max(0,1-11*dt);p.anim+=dt;
  const left=stage*ARENA+15,right=(stage+1)*ARENA-17;
  p.x=clamp(p.x,left,gateOpen&&stage<stageData.length-1?right+38:right);p.y=clamp(p.y,MIN_Y,MAX_Y);if(p.moving){const distance=Math.hypot(p.x-moveStartX,p.y-moveStartY);p.moving=distance>.001;p.walkPhase+=distance/IRONWOOD_GAIT_STRIDE;}
  const contact=ironwoodContacts([p,...enemies.filter(e=>e.hp>0)]);
  for(const e of enemies){
   if(e.hp<=0)continue;
   const d=ENEMIES[e.type];e.anim+=dt;if((e.emerge||0)>0||(e.entryPortal||0)>0){e.emerge=Math.max(0,(e.emerge||0)-dt);e.entryPortal=Math.max(0,(e.entryPortal||0)-dt);e.moving=false;continue;}e.flash=Math.max(0,e.flash-dt);e.cd=Math.max(0,e.cd-dt);e.stun=Math.max(0,e.stun-dt);e.moving=false;
   e.x+=e.kx*dt;e.y+=e.ky*dt;e.kx*=Math.max(0,1-dt*8);e.ky*=Math.max(0,1-dt*8);
   if(e.stun<=0){
    const dx=p.x-e.x,dy=p.y-e.y,dist=Math.hypot(dx,dy*1.65);
    if(e.phase==='approach'){
     e.dir=Math.sign(dx)||e.dir;
     // Retain upstream target offset and axis deadband while allowing ranged
     // enemies to keep distance and melee enemies to surround the Explorer.
     if(e.type==='skeleton_archer'){
      const mv=ironwoodArcherMove(e,p,left,right);
      if(mv.fire){if(e.cd<=0){e.phase='windup';e.timer=d.wind;e.attackHit=false;e.targetX=p.x;e.targetY=p.y;}}
      else{e.x+=mv.x*d.speed*dt;e.y+=mv.y*d.speed*.75*dt;e.moving=Math.hypot(mv.x,mv.y)>.01;}
     }else{
     let optimal=d.style==='ranged'?64:d.reach-5;const mv=ironwoodPursuit(e,p,e.x<p.x?-1:1,optimal,4);
     if(dist>d.reach-4||Math.abs(dy)>11){e.x+=mv.x*d.speed*dt;e.y+=mv.y*d.speed*.75*dt;e.moving=true;}
     else if(e.cd<=0){e.phase='windup';e.timer=d.wind*(e.type==='golem'&&e.hp<e.maxHp*.46?.66:1);e.attackHit=false;e.targetX=p.x;e.targetY=p.y;}}
    }else if(e.phase==='windup'){
     e.timer-=dt;
     if(e.timer<=0){
      e.phase='strike';sound('enemy');e.timer=d.style==='pounce'?.23:d.style==='boss'?.27:.14;
      if(e.type==='skeleton_archer'){bolts.push(ironwoodArcherArrow(e));e.attackHit=true;}
      else if(d.style==='ranged'){const angle=Math.atan2((e.targetY-e.y)*1.4,e.targetX-e.x),spread=e.stageBoss?[-.25,0,.25]:[0];for(const a of spread)bolts.push({x:e.x,y:e.y,vx:Math.cos(angle+a)*97,vy:Math.sin(angle+a)*69,life:1.65,damage:d.dmg,color:e.type==='imp'?'#ff9662':'#d0adfc'});e.attackHit=true;}
      else if(d.style==='boss'){effect(e.x,e.y,'#e7b677',24,'dust');
       if(e.hp<e.maxHp*.25){const ddx=e.targetX-e.x,ddy=e.targetY-e.y;const len=Math.hypot(ddx,ddy*1.45)||1;e.rushX=ddx/len*88;e.rushY=ddy/len*88;e.timer=.44;}
       shake=4;if(e.hp<e.maxHp*.46){const aim=Math.sign(e.targetX-e.x)||e.dir;for(const lane of [-1,0,1])bolts.push({x:e.x,y:e.y+lane*10,vx:aim*115,vy:lane*18,life:1.2,damage:13,color:'#f7ae71'});}}
     }
    }else if(e.phase==='strike'){
     if(d.style==='pounce')e.x+=e.dir*d.speed*2.4*dt;
     if(d.style==='boss'&&e.rushX!==undefined){e.x+=e.rushX*dt;e.y+=e.rushY*dt;}

     if(!e.attackHit&&ironwoodBatHeight(e)<=8&&Math.abs(p.x-e.x)<=d.reach+5&&Math.abs(p.y-e.y)<(d.style==='boss'?30:15)&&(d.style==='boss'||(p.x-e.x)*e.dir>=-9)){hurt(d.dmg,e.x);e.attackHit=true;}
     e.timer-=dt;if(e.timer<=0){e.phase='recover';e.timer=d.style==='boss'?.74:.52;delete e.rushX;delete e.rushY;}
    }else{e.timer-=dt;if(e.timer<=0){e.phase='approach';e.cd=.75+random()*.65;}}
   }
   for(const id of contact.get(e.id)||[]){if(id===0)continue;const other=enemies.find(o=>o.id===id);if(!other)continue;const ddx=e.x-other.x,ddy=e.y-other.y;if(Math.abs(ddx)+Math.abs(ddy)>.1){e.x+=Math.sign(ddx)*8*dt;e.y+=Math.sign(ddy)*5*dt;}}
   e.x=clamp(e.x,left,right);e.y=clamp(e.y,MIN_Y,MAX_Y);
  }
  enemies=enemies.filter(e=>e.hp>0);
   for(const b of bolts){
    b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;
    if(b.friendly){
     const target=enemies.find(e=>e.hp>0&&Math.abs(b.x-e.x)<Math.max(10,e.radius)&&Math.abs(b.y-e.y)<(b.style==='orb'?15:11)&&ironwoodBatProjectileReach(e,b));
     const cache=props.find(d=>d.hp>0&&Math.abs(b.x-d.x)<10&&Math.abs(b.y-d.y)<12);
     if(target){const move={hit:new Set(),damage:b.damage,knock:b.knock,kind:b.kind,combo:b.combo};hitEnemy(target,move);
      if(b.splash)for(const near of enemies)if(near!==target&&near.hp>0&&Math.hypot(near.x-target.x,(near.y-target.y)*1.7)<b.splash)hitEnemy(near,{...move,damage:Math.ceil(b.damage*.65)});
      b.life=0;effect(b.x,b.y-12,b.color,b.style==='orb'?13:5);
     }else if(cache){cache.hp-=b.kind==='heavy'?2:1;b.life=0;effect(cache.x,cache.y-8,'#d5b681',7,'dust');if(cache.hp<=0){sound('break');scatterProp(cache,Math.sign(b.vx)||p.dir);drops.push({x:cache.x,y:cache.y,kind:cache.reward,life:24});score+=30;high=Math.max(high,score);}}
    }else if(Math.abs(b.x-p.x)<10&&Math.abs(b.y-p.y)<10){hurt(b.damage,b.x-b.vx*.1);b.life=0;effect(b.x,b.y-8,b.color,5);}
   }
  bolts=bolts.filter(b=>b.life>0&&b.x>left&&b.x<right&&b.y>MIN_Y-5&&b.y<MAX_Y+5);
  for(const d of drops){d.life-=dt;if(Math.abs(d.x-p.x)<17&&Math.abs(d.y-p.y)<13){d.life=0;sound('pickup');if(d.kind==='heal'||d.kind==='heart'){const amount=Math.min(100-p.hp,d.kind==='heart'?10:d.hearts===5?50:30);p.hp+=amount;floating(p.x,p.y-32,'+'+Math.round(amount)+' HP','#b7f2b0');}else if(d.kind==='mana'){p.mana=Math.min(100,p.mana+65);floating(p.x,p.y-32,'+ MANA','#bac8ff');}else if(d.kind==='stamina'){p.stamina=Math.min(100,p.stamina+40);floating(p.x,p.y-32,'+40 STAMINA','#b4e9dc');}else{score+=45;high=Math.max(high,score);floating(p.x,p.y-30,'+45','#ffdd8d');}effect(d.x,d.y-3,'#e8d78e',7);}}
  drops=drops.filter(d=>d.life>0);
  for(const f of fx){f.life-=dt;if(f.kind==='prop-fragment')stepIronwoodFragment(f,dt);else{f.x+=f.vx*dt;f.y+=f.vy*dt;if(f.kind!=='text')f.vy+=65*dt;}}fx=fx.filter(f=>f.life>0);for(const c of corpses)c.life-=dt;corpses=corpses.filter(c=>c.life>0);
  shake=Math.max(0,shake-dt*18);banner=Math.max(0,banner-dt);
  if(mode!=='playing')return;
  if(enemies.length===0&&!gateOpen){
   waveClock+=dt;
   if(waveClock>1.1){if(wave+1<stageData[stage].waves.length){wave++;spawnWave();}
    else if(stage===stageData.length-1){recordStageClear();finish(true);}
    else{recordStageClear();gateOpen=true;bolts=[];drops.push({x:right-20,y:166,kind:'heal',hearts:5,life:50});banner=2.5;}}
  }
  if(gateOpen&&mode==='playing'&&p.x>=right+27&&stage+1<stageData.length){
   returnToMap();return;
  }
  const worldMax=stageData.length*ARENA-W;
  const desired=clamp(p.x-145,0,Math.max(0,worldMax));camera+=(desired-camera)*Math.min(1,dt*6);
 }
 function update(dt,input={}){
  if(disposed)return false;dt=clamp(Number(dt)||0,0,.125);
     if(mode==='title'){
    attract+=dt;const axis=Math.abs(input.x||0)>.5?Math.sign(input.x):Math.abs(input.y||0)>.5?Math.sign(input.y):0,s=!!input.secondary;
    if(axis&&axis!==menuX)cycleHero(axis);if(s&&!menuSecondary){if(choosingHero)cycleHero(1);else{choosingHero=true;notify(true);}}
    menuX=axis;menuSecondary=s;
    if(input.pointerTap)selectHeroAt(input.pointerX,input.pointerY);
    return true;
   }if(mode==='map'){const v=ironwoodMove(input),axis=Math.abs(v.x)>=Math.abs(v.y)?Math.sign(v.x):Math.sign(v.y);if(mapTravel){mapAxis=Math.hypot(v.x,v.y)>.45?axis:0;mapTravel.elapsed=Math.min(mapTravel.duration,mapTravel.elapsed+dt);if(mapTravel.elapsed>=mapTravel.duration){mapTravel=null;notify(true);}return true;}if(Math.hypot(v.x,v.y)>.45&&axis!==mapAxis)chooseMap(ironwoodMapDirection(routeNodes,mapSelected,unlocked(),v.x,v.y));mapAxis=Math.hypot(v.x,v.y)>.45?axis:0;if(input.pointerTap)mapAt(input.pointerX,input.pointerY);return true;}if(mode!=='playing')return false;
  // Host can call at any refresh rate; never step combat by more than 1/60s.
  // X edge kept through all substeps; A hold may naturally buffer the combo.
  const X=!!input.secondary;if(X&&!wasX)pendingX=.18;wasX=X;
  while(dt>0.000001&&mode==='playing'){const d=Math.min(MAX_STEP,dt);step(d,input);dt-=d;}
  notify();return true;
 }
const GLYPHS={
 'A':['01110','10001','10001','11111','10001','10001','10001'],'B':['11110','10001','10001','11110','10001','10001','11110'],
 'C':['01111','10000','10000','10000','10000','10000','01111'],'D':['11110','10001','10001','10001','10001','10001','11110'],
 'E':['11111','10000','10000','11110','10000','10000','11111'],'F':['11111','10000','10000','11110','10000','10000','10000'],
 'G':['01111','10000','10000','10111','10001','10001','01111'],'H':['10001','10001','10001','11111','10001','10001','10001'],
 'I':['111','010','010','010','010','010','111'],'J':['00111','00010','00010','00010','10010','10010','01100'],
 'K':['10001','10010','10100','11000','10100','10010','10001'],'L':['10000','10000','10000','10000','10000','10000','11111'],
 'M':['10001','11011','10101','10101','10001','10001','10001'],'N':['10001','11001','10101','10011','10001','10001','10001'],
 'O':['01110','10001','10001','10001','10001','10001','01110'],'P':['11110','10001','10001','11110','10000','10000','10000'],
 'Q':['01110','10001','10001','10001','10101','10010','01101'],'R':['11110','10001','10001','11110','10100','10010','10001'],
 'S':['01111','10000','10000','01110','00001','00001','11110'],'T':['11111','00100','00100','00100','00100','00100','00100'],
 'U':['10001','10001','10001','10001','10001','10001','01110'],'V':['10001','10001','10001','10001','10001','01010','00100'],
 'W':['10001','10001','10001','10101','10101','11011','10001'],'X':['10001','10001','01010','00100','01010','10001','10001'],
 'Y':['10001','10001','01010','00100','00100','00100','00100'],'Z':['11111','00001','00010','00100','01000','10000','11111'],
 '0':['01110','10001','10011','10101','11001','10001','01110'],'1':['010','110','010','010','010','010','111'],
 '2':['01110','10001','00001','00010','00100','01000','11111'],'3':['11110','00001','00001','01110','00001','00001','11110'],
 '4':['00010','00110','01010','10010','11111','00010','00010'],'5':['11111','10000','10000','11110','00001','00001','11110'],
 '6':['01110','10000','10000','11110','10001','10001','01110'],'7':['11111','00001','00010','00100','01000','01000','01000'],
 '8':['01110','10001','10001','01110','10001','10001','01110'],'9':['01110','10001','10001','01111','00001','00001','01110'],
 ':':['0','1','1','0','1','1','0'],'/':['00001','00001','00010','00100','01000','10000','10000'],
 '-':['000','000','000','111','000','000','000'],'+':['000','010','010','111','010','010','000'],
 '.':['0','0','0','0','0','1','1'],'!':['1','1','1','1','1','0','1'],'?':['11110','00001','00001','00110','00100','00000','00100'],
 ' ':['000','000','000','000','000','000','000'],"'":['1','1','0','0','0','0','0'],'%':['11001','11010','00010','00100','01000','01011','10011']};
function textWidth(str,size=1){return [...String(str).toUpperCase()].reduce((w,c)=>w+((GLYPHS[c]||GLYPHS['?'])[0].length+1)*size,0)-size}
function pixText(ctx,str,x,y,color='#f2eccb',size=1,align='left'){
 str=String(str).toUpperCase();if(align==='center')x-=textWidth(str,size)/2;if(align==='right')x-=textWidth(str,size);x=px(x);y=px(y);
 ctx.fillStyle=color;for(const c of str){const g=GLYPHS[c]||GLYPHS['?'];for(let r=0;r<7;r++)for(let k=0;k<g[r].length;k++)if(g[r][k]==='1')ctx.fillRect(x+k*size,y+r*size,size,size);x+=(g[0].length+1)*size}
}
 function polygon(points,c){ctx.beginPath();ctx.moveTo(px(points[0][0]),px(points[0][1]));for(const [x,y] of points.slice(1))ctx.lineTo(px(x),px(y));ctx.closePath();ctx.fillStyle=c;ctx.fill();}
 function tree(x,y,s,shade,foliage,detail){
  // Hand-stepped irregular tiers and little highlight clusters give the pine
  // a pixel-art canopy rather than a flat triangular icon.
  rect(ctx,x-4*s,y-40*s,8*s,40*s,shade);rect(ctx,x-1*s,y-37*s,2*s,36*s,detail);
  polygon([[x-7*s,y-3*s],[x-2*s,y-12*s],[x+1*s,y-17*s],[x+4*s,y-12*s],[x+9*s,y-3*s]],shade);
  polygon([[x-25*s,y-13*s],[x-17*s,y-21*s],[x-22*s,y-21*s],[x-12*s,y-31*s],[x-17*s,y-31*s],[x-7*s,y-43*s],[x-12*s,y-43*s],[x-4*s,y-54*s],[x-7*s,y-54*s],[x,y-73*s],[x+7*s,y-53*s],[x+4*s,y-53*s],[x+13*s,y-41*s],[x+7*s,y-41*s],[x+20*s,y-29*s],[x+13*s,y-27*s],[x+26*s,y-15*s],[x+16*s,y-12*s],[x+8*s,y-12*s],[x+4*s,y-9*s],[x-8*s,y-13*s]],foliage);
  // Scumbled clusters are anchored to each canopy and remain stationary.
  for(let n=0;n<8;n++){
   const yy=y-(20+n*5.5)*s,wide=(24-n*2.35)*s;
   rect(ctx,x-wide+((n*7)%5)*s,yy,Math.max(2,wide*.65),2*s,detail);
   rect(ctx,x-wide*.62,yy-2*s,Math.max(2,wide*.29),2*s,detail);
   rect(ctx,x+wide*.16,yy+4*s,Math.max(2,wide*.37),2*s,shade);
  }
  rect(ctx,x-10*s,y-1*s,20*s,2*s,shade);
 }
 function ruin(x,y,s,shade,light){
  polygon([[x,y],[x,y-51*s],[x+6*s,y-51*s],[x+6*s,y-61*s],[x+19*s,y-61*s],[x+19*s,y-49*s],[x+29*s,y-49*s],[x+29*s,y]],shade);
  rect(ctx,x+2*s,y-50*s,3*s,47*s,light);for(let v=0;v<5;v++){rect(ctx,x+5*s,y-8*s-v*9*s,22*s,1*s,light);rect(ctx,x+10*s+(v%2)*8*s,y-8*s-v*9*s,1*s,8*s,light);}
 }
 function background(cam,st){
  return drawIronwoodStageBackdrop(ctx,cam,st,{arena:ARENA,stageCount:stageData.length,biome:stageData[st]?.biome??st,variant:stageData[st]?.variant??0,gateOpen,tiles,drawTile:art.drawArcadeTile,text:pixText});
 }

 function sprite(id,actor,cam,dead=false){
  const type=actor.type||'hero',d=ENEMIES[type],scale=(d?.scale||1.75)*(actor.stageBoss&&type!=='golem'?1.18:1),x=actor.x-cam,y=actor.y;
  ellipse(ctx,x,y+1,9*scale,3.5,'#594d3c');if(!dead)ellipse(ctx,x,y,7*scale,2.4,'#4f4b3f');
  if(id==='hero'){
   if(actor.inv>0&&actor.hurt<=0&&Math.floor(actor.inv*22)%3===1)ctx.globalAlpha=.65;
   drawIronwoodHero(ctx,actor,x,y,1,actor.hurt>0);
   const move=actor.attack,f=actor.dir||1;
   if(move&&move.elapsed>=move.active-.02&&move.elapsed<=move.active+.13){
    if(ironwoodHero(actor.heroClass).id==='barbarian'&&move.kind!=='dodge'){
     for(let j=0;j<10;j++){const q=-1.15+j*.26,rad=(move.kind==='heavy'?40:29)-j*.7;rect(ctx,x+f*Math.cos(q)*rad,y-15+Math.sin(q)*rad*.55,4,2,j<3?'#c4a66b':'#fff0b7');}
     if(move.kind==='heavy')for(let j=0;j<16;j++){const q=j*Math.PI/8;rect(ctx,x+Math.cos(q)*48,y+Math.sin(q)*25,4,2,j%2?'#e8bb77':'#fff0b9');}}else if(move.nova){const a=move.elapsed/move.time;for(let j=0;j<24;j++){const q=j*Math.PI/12;rect(ctx,x+Math.cos(q)*(28+a*43),y+Math.sin(q)*(13+a*16),3,2,j%2?'#d6c2ff':'#9ba9eb');}}
   }
   if(actor.riposte>0){ellipse(ctx,x,y+1,15,3,'#8dbd9c');rect(ctx,x-1,y-44,2,2,'#e5f2bf');}
   if(move?.kind==='dodge'){for(let j=1;j<=3;j++)rect(ctx,x-move.vx*j*7-4,y-move.vy*j*3-1,8,2,j%2?'#bda77d':'#d7c996');}
   ctx.globalAlpha=1;return;
  }
  let action='idle',frame=Math.floor((actor.anim||attract)*4),flash=actor.flash>0;
  if(dead){action='death';frame=Math.floor((.7-actor.life)*6);ctx.globalAlpha=clamp(actor.life*3,0,1);}
  else if(actor.attack){action='attack';frame=Math.min(3,Math.floor(actor.attack.elapsed/actor.attack.time*4));}
  else if(actor.phase==='windup'){action='attack';frame=0;}
  else if(actor.phase==='strike'){action='attack';frame=2;}
  else if(actor.moving){action='walk';frame=Math.floor(actor.anim*10);}
  if(id==='hero'&&actor.hurt>0)flash=true;
  if(id==='hero'&&actor.inv>0&&Math.floor(actor.inv*22)%3===1)ctx.globalAlpha=.62;
  let direction=(actor.dir||1)>0?6:2;
  if(id==='hero'&&actor.moving&&Number.isInteger(actor.direction))direction=actor.direction;
  if(id==='hero'&&actor.attack?.kind==='dodge'&&Math.abs(actor.attack.vy)>Math.abs(actor.attack.vx))direction=actor.attack.vy>0?0:4;
  // Read attacks through articulated anticipation, impact and recovery rather
  // than artificial directional ground lines or warning rings.
  if(!dead&&d){drawIronwoodEntryPortal(ctx,actor,x,y,scale);if(drawIronwoodSkeletonRise(ctx,atlas,{actor,x,y,direction,scale,flash})){ctx.globalAlpha=1;return;}}
  const enemyAction=type==='skeleton_archer'?drawIronwoodArcher(ctx,{actor,x,y,scale,flash,dead}):type==='golem'?drawIronwoodKing(ctx,{actor,def:d,x,y,flash,dead}):!dead&&d&&drawIronwoodEnemyAction(ctx,atlas,{actor,def:d,x,y:y-ironwoodBatHeight(actor),direction,scale,flash});
  const renderY=y-ironwoodBatHeight(actor),rendered=enemyAction||art.drawArcadeSprite(ctx,atlas,{id:type,x,y:renderY,direction,action,frame,scale,flash});
  if(!rendered)actorFallback(ctx,type,x,renderY,direction,scale,flash);
  ctx.globalAlpha=1;
  if(!dead&&d&&type!=='golem'&&actor.hp<actor.maxHp){const width=Math.max(15,22*scale);rect(ctx,x-width/2,renderY-32*scale,width,3,'#423039');rect(ctx,x-width/2+1,renderY-32*scale+1,(width-2)*actor.hp/actor.maxHp,1,'#e2a47f');}
 }
 function dropSprite(d,cam){
  const x=d.x-cam,y=d.y,hop=2+Math.sin(time*5+d.x)*1.5;ellipse(ctx,x,y+1,5,2,'#58493a');
  if(d.kind==='heart'){drawIronwoodHeart(ctx,x-3,y-11-hop,1,1);}
  else if(d.kind==='mana'){rect(ctx,x-3,y-11-hop,6,9,'#343952');rect(ctx,x-2,y-10-hop,4,7,'#8d9cdc');rect(ctx,x-1,y-10-hop,1,5,'#c3d3f9');rect(ctx,x-2,y-13-hop,4,3,'#ded4bc');}
  else if(d.kind==='heal'){rect(ctx,x-3,y-11-hop,6,9,'#4a3c42');rect(ctx,x-2,y-10-hop,4,7,'#dd7c83');rect(ctx,x-1,y-10-hop,2,5,'#f7ae98');rect(ctx,x-2,y-13-hop,4,3,'#e6d197');if(d.hearts===5)rect(ctx,x-1,y-7-hop,2,3,'#fff0b3');}
  else if(d.kind==='stamina'){polygon([[x,y-16-hop],[x+5,y-9-hop],[x,y-4-hop],[x-5,y-9-hop]],'#26494d');polygon([[x,y-15-hop],[x+3,y-9-hop],[x,y-6-hop],[x-3,y-9-hop]],'#91dbc8');rect(ctx,x-1,y-12-hop,2,3,'#d6f6d3');}
  else{ellipse(ctx,x,y-6-hop,4,5,'#755134');ellipse(ctx,x,y-6-hop,3,4,'#eac16e');rect(ctx,x-1,y-9-hop,1,5,'#fff0a2');}
 }
 function propSprite(d,cam){
  const x=d.x-cam,y=d.y;if(x<-30||x>W+30)return;
  ellipse(ctx,x,y+1,9,3,'#51463f');
  if(d.hp<=0){drawIronwoodBrokenProp(ctx,d,cam);return;}
  if(d.type==='wood'){rect(ctx,x-9,y-14,18,14,'#51483b');rect(ctx,x-8,y-13,16,12,'#997756');rect(ctx,x-7,y-12,14,2,'#c7a576');for(let j=0;j<3;j++)rect(ctx,x-6+j*5,y-10,1,9,'#64533f');line(ctx,x-7,y-12,x+7,y-2,'#bda279',2);}
  else if(d.type==='urn'){polygon([[x-5,y-16],[x+5,y-16],[x+8,y-11],[x+7,y-3],[x+4,y],[x-5,y],[x-8,y-3],[x-8,y-11]],'#574e50');rect(ctx,x-5,y-13,10,10,'#9d8a78');rect(ctx,x-5,y-10,11,2,'#c5a988');rect(ctx,x-3,y-7,2,4,'#dac4ac');rect(ctx,x-6,y-17,13,2,'#c2a38b');}
  else if(d.type==='bud'){polygon([[x-8,y-3],[x-6,y-13],[x,y-17],[x+6,y-13],[x+8,y-3],[x,y]],'#4a5260');polygon([[x-5,y-3],[x-3,y-12],[x,y-15],[x+4,y-11],[x+5,y-3],[x,y-1]],'#a68baf');rect(ctx,x-1,y-12,2,7,'#d5cbb7');rect(ctx,x-8,y-2,4,2,'#7c916b');}
  else{rect(ctx,x-9,y-14,18,14,'#453e45');rect(ctx,x-7,y-13,14,12,'#837069');rect(ctx,x-6,y-12,12,1,'#b9a189');polygon([[x,y-11],[x+5,y-7],[x,y-3],[x-5,y-7]],'#d3a873');rect(ctx,x-1,y-8,2,3,'#694a4b');}
 }
 function hud(){
  rect(ctx,0,0,W,30,'#17232b');rect(ctx,0,28,W,2,'#be9567');rect(ctx,7,5,12,17,'#56483b');rect(ctx,8,6,10,15,'#cdab76');
  drawIronwoodHero(ctx,{heroClass:player?.heroClass||selectedHero,dir:1},13,24,.46);
  pixText(ctx,ironwoodHero(player?.heroClass||selectedHero).name,24,3,'#f0dfb3');for(let i=0;i<10;i++)drawIronwoodHeart(ctx,24+i*8,13,clamp(((player?.hp??100)-10*i)/10,0,1));
  pixText(ctx,'HP '+Math.ceil(player?.hp??100),109,12,'#f6d0a2');
  rect(ctx,24,22,81,3,'#34464b');rect(ctx,24,22,81*(player?.mana??100)/100,3,'#9caef2');pixText(ctx,'MP',109,22,'#c0ceff');rect(ctx,150,23,28,2,'#34464b');rect(ctx,150,23,28*(player?.stamina??100)/100,2,'#82c5a5');
  pixText(ctx,'STAGE '+(stage+1)+'/'+stageData.length,190,5,'#efdaab');
  pixText(ctx,'SCORE '+String(score).padStart(6,'0'),376,5,'#ffe4a6',1,'right');
  pixText(ctx,'BEST '+String(high).padStart(6,'0'),376,17,'#a5b7b2',1,'right');
  if(mode==='playing'){
   const boss=enemies.find(e=>e.stageBoss||e.type==='golem');
   if(boss){rect(ctx,90,40,204,13,'#392e37');pixText(ctx,boss.type==='golem'?(boss.hp<boss.maxHp*.25?'KING  III - CHARGE':boss.hp<boss.maxHp*.46?'KING  II - RAGE':'IRONWOOD KING'):boss.stageBoss,192,42,'#f4d9aa',1,'center');rect(ctx,92,51,200,4,'#69474b');rect(ctx,92,51,200*boss.hp/boss.maxHp,4,'#de825e');}
   else pixText(ctx,'WAVE '+(wave+1)+'/'+stageData[stage].waves.length+'   FOES '+enemies.length,192,34,'#f6e6b4',1,'center');
  }
  if(player?.riposte>0)pixText(ctx,'A COUNTER READY',376,35,'#c7e9b6',1,'right');
  if(player?.chain>2&&player.chainTime>0)pixText(ctx,player.chain+' HIT CHAIN',9,34,'#f5dca1',1);
  rect(ctx,0,208,W,8,'#17232b');
  pixText(ctx,'A '+ironwoodHero(player?.heroClass||selectedHero).subtitle+'  X '+ironwoodHero(player?.heroClass||selectedHero).special+' / MOVE+X DODGE',192,208,'#d6dac0',1,'center');
 }
 function card(title,sub,footer){
  rect(ctx,50,54,284,108,'#17282c');rect(ctx,52,56,280,104,'#c5a36e');rect(ctx,54,58,276,100,'#24403d');
  rect(ctx,60,64,264,88,'#203431');for(const xx of [60,319])for(const yy of [64,147])rect(ctx,xx,yy,5,5,'#dfbd83');
  pixText(ctx,title,192,75,'#f8da8f',2,'center');pixText(ctx,sub,192,105,'#d3e4c0',1,'center');pixText(ctx,footer,192,131,'#fff1bc',1,'center');
 }
 function heroSelection(){
  if(!choosingHero)return false;
  rect(ctx,7,41,370,143,'#171f2d');rect(ctx,9,43,366,139,'#b79768');rect(ctx,11,45,362,135,'#283d42');
  pixText(ctx,'CHOOSE YOUR HERO',192,48,'#fff0be',1,'center');
  IRONWOOD_HEROES.forEach((h,i)=>{
   const x=15+i*118,on=h.id===selectedHero;
   rect(ctx,x,61,113,92,on?'#efcc88':'#536970');rect(ctx,x+2,63,109,88,on?'#314c4d':'#22343a');
   ellipse(ctx,x+56,111,20,3,'#172a30');
   drawIronwoodHero(ctx,{heroClass:h.id,dir:1,anim:attract,moving:false},x+56,112,1);
   pixText(ctx,h.name,x+56,117,on?'#ffe2a5':h.color,1,'center');
   pixText(ctx,h.subtitle,x+56,128,'#d0e0cf',1,'center');
   pixText(ctx,h.special,x+56,139,'#bfcaff',1,'center');
  });
  pixText(ctx,'STICK / X TO CHOOSE',192,156,'#c5d2c9',1,'center');
  rect(ctx,100,168,184,12,'#b19765');rect(ctx,102,170,180,8,'#25343d');
  pixText(ctx,'A  BEGIN ADVENTURE',192,170,'#fff0bf',1,'center');
  rect(ctx,0,184,W,32,'#17232b');rect(ctx,0,184,W,1,'#b79768');
  const chosen=ironwoodHero(selectedHero);
  pixText(ctx,chosen.hint+' / '+chosen.special+' '+chosen.manaCost+' MP',192,193,'#d1ddc5',1,'center');
  return true;
 }
 function draw(){
  if(disposed||!ctx)return false;ctx.save();ctx.imageSmoothingEnabled=false;
  let cx=mode==='title'?Math.sin(attract*.13)*25+10:camera;
  if(shake>0&&mode==='playing')cx+=Math.sin(time*94)*shake;cx=px(cx);
  if(mode==='map'){drawIronwoodMap(ctx,stageData,{completed,ratings,selected:mapSelected,unlocked:unlocked(),text:pixText,markerPose:ironwoodJourneyPose(routeNodes,mapTravel),traveling:!!mapTravel,marker:(x,y,pose)=>drawIronwoodHero(ctx,{heroClass:player?.heroClass||selectedHero,dir:pose?.dir||1,moving:!!pose?.moving,walkPhase:(pose?.distance||0)/(IRONWOOD_GAIT_STRIDE*.5)},x,y,.5),won:campaignWon});ctx.restore();return true;}
  if(mode==='title'){
   drawIronwoodTitle(ctx,titleCover,{time:attract,highScore:high,text:pixText});
   heroSelection();ctx.restore();return true;
  }

  background(cx,stage);
  for(const d of drops)dropSprite(d,cx);
  for(const d of props)if(d.hp<=0)propSprite(d,cx);
  const actors=[...corpses.map(e=>({id:e.type,e,dead:true})),...enemies.map(e=>({id:e.type,e,dead:false})),...props.filter(e=>e.hp>0).map(e=>({id:'prop',e,dead:false})),{id:'hero',e:player,dead:false}].filter(a=>a.e).sort((a,b)=>a.e.y-b.e.y);
  for(const a of actors)if(a.id==='prop')propSprite(a.e,cx);else sprite(a.id,a.e,cx,a.dead);
  for(const b of bolts){const x=b.x-cx;
   if(b.style==='enemy-arrow'){const d=Math.hypot(b.vx,b.vy)||1,ux=b.vx/d,uy=b.vy/d,yy=b.y-19;line(ctx,x-ux*12,yy-uy*12,x+ux*4,yy+uy*4,'#a77b52',2);line(ctx,x-ux*10,yy-uy*10,x+ux*4,yy+uy*4,'#eed2a5',1);rect(ctx,x+ux*3-1,yy+uy*3-1,3,3,'#f8f0cf');rect(ctx,x-ux*11-1,yy-uy*11-1,2,3,'#bf8a77');}
   else if(b.friendly&&b.style==='arrow'){const f=Math.sign(b.vx);line(ctx,x-f*12,b.y-19,x+f*4,b.y-19,'#d9b77a',1);rect(ctx,x+f*3,b.y-20,2,3,'#f8ead0');rect(ctx,x-f*12,b.y-20,2,3,'#b2c69a');}
   else{ellipse(ctx,x,b.y-12,b.friendly?7:6,b.friendly?6:3,b.color);rect(ctx,x-2,b.y-14,4,4,'#fff6cf');}
  }
  for(const f of fx){ctx.globalAlpha=clamp(f.life*4,0,1);const x=f.x-cx;if(f.kind==='text')pixText(ctx,f.value,x,f.y,f.c,1,'center');else if(f.kind==='prop-fragment')drawIronwoodFragment(ctx,f,cx);else if(f.kind==='dust')rect(ctx,x,f.y,3,2,f.c);else rect(ctx,x,f.y,2,2,f.c);}ctx.globalAlpha=1;
  const exitCue=mode==='playing'?ironwoodGateCue({stage,arena:ARENA,stageCount:stageData.length,gateOpen,playerX:player.x,enemies}):null;
  if(exitCue){
   const ready=exitCue.kind==='ready',edge=ready?'#d5e6a6':'#e4b47e',mid=ready?'#283f3a':'#463339';
   rect(ctx,74,50,236,25,'#20282d');rect(ctx,75,51,234,23,mid);rect(ctx,75,51,234,1,edge);
   pixText(ctx,ready?'READY  NEXT LEVEL':'DEFEAT '+exitCue.count+' ENEM'+(exitCue.count===1?'Y':'IES'),192,54,edge,1,'center');
   pixText(ctx,ready?'WALK EAST TO CONTINUE':exitCue.direction<0?'ENEMIES BEHIND YOU':'ENEMIES AHEAD',192,64,'#ede5cb',1,'center');
   const blink=Math.floor(time*3)%2;
   if(!ready||blink){const arrow=exitCue.direction,ax=arrow<0?88:295,ay=62;
     rect(ctx,ax-5,ay-1,10,3,edge);rect(ctx,ax+arrow*4-1,ay-4,3,9,edge);rect(ctx,ax+arrow*7-1,ay-2,2,5,edge);}
  }
  else if(banner>0&&mode==='playing'&&!enemies.some(e=>e.type==='golem')){rect(ctx,75,51,234,22,'#293c3c');rect(ctx,75,51,234,1,'#cfa873');pixText(ctx,stageData[stage]?.title||'ROAD',192,55,'#f9dca4',1,'center');pixText(ctx,stageData[stage]?.sub||'Fight!',192,65,'#d4e6c9',1,'center');}
  hud();
  if(mode==='paused')card('PAUSED','THE ROAD CAN WAIT','PRESS A TO RESUME');
  if(mode==='lost')card('FALLEN','SCORE '+String(score).padStart(6,'0'),'PRESS A TO TRY AGAIN');
  if(mode==='won')card('SIEGE BROKEN','SCORE '+String(score).padStart(6,'0'),'A TO JOURNEY MAP');
  ctx.restore();return true;
 }
 function exportSave(){
  if(disposed||mode==='title'||!player)return null;
  return clone({version:1,routeVersion:2,arenaWidth:ARENA,stageId:stageId(stage),completed:[...completed],ratings,mapSelected,mapTravel,campaignWon,replay,stageStats,game:'ironwood-siege',random:random.state(),runSeed,mode,player:{...player,attack:player.attack?{...player.attack,hit:[...player.attack.hit]}:null},enemies,drops,bolts,fx,corpses,props,time,score,kills,high,stage,wave,gateOpen,waveClock,camera,shake,hitStop,uid,banner,attract,wasX,buffer,pendingX});
 }
 function importSave(raw){
  if(disposed||!raw||raw.version!==1||raw.game!=='ironwood-siege'||!['playing','paused','lost','won','map'].includes(raw.mode))return false;
  try{
   const v=clone(raw);
   if(v.routeVersion!==undefined&&v.routeVersion!==2)return false;
   if(v.routeVersion!==2&&!rules.stages){
    const oldCount=Array.isArray(v.props)&&v.props.length>=12?6:4,map=oldCount===6?IRONWOOD_OLD_SIX_STAGE_MAP:IRONWOOD_OLD_STAGE_MAP;
    if(!Number.isInteger(v.stage)||v.stage<0||v.stage>=map.length)return false;
    const old=v.stage,next=map[old],oldArena=IRONWOOD_LEGACY_ARENA_WIDTH,offset=(next-old)*oldArena;
    if(v.player)v.player.x+=offset;v.camera+=offset;
    for(const key of ['enemies','drops','bolts','fx','corpses'])if(Array.isArray(v[key]))for(const e of v[key]){e.x+=offset;if(Number.isFinite(e.targetX))e.targetX+=offset;}
    const types=['wood','urn','bud','rune'],prior=v.props||[];
    v.props=stageData.flatMap((_,i)=>[ {id:-1-i*2,x:ironwoodPropX(i,0,oldArena),y:187,type:types[i%4],hp:1,reward:'stamina'}, {id:-2-i*2,x:ironwoodPropX(i,1,oldArena),y:137,type:types[i%4],hp:2,reward:'heal'} ]);
    for(const prop of prior){const oldI=Math.floor(prop.x/oldArena),mapped=map[oldI];if(mapped==null)continue;const j=oldI*2+(prop.id===-1-oldI*2?0:1),dst=mapped*2+j%2;v.props[dst]={...prop,id:-1-dst,x:prop.x+(mapped-oldI)*oldArena};}
    if(Array.isArray(v.player?.attack?.hit))v.player.attack.hit=v.player.attack.hit.map(id=>{if(id>=0)return id;const k=-1-id,idx=Math.floor(k/2);return map[idx]===undefined?id:-1-map[idx]*2-k%2;});
    v.arenaWidth=oldArena;v.stage=next;v.completed=stageData.slice(0,next+(v.mode==='won'?1:0)).map((s,i)=>ironwoodStageId(s,i));v.ratings=Object.fromEntries(v.completed.map(id=>[id,1]));v.mapSelected=next;v.campaignWon=v.mode==='won';v.stageStats={started:v.time,damage:0};
   }
   if(v.routeVersion===2&&v.stageId!==stageId(v.stage))return false;
   if(!migrateIronwoodArena(v,stageData.length))return false;
   if(!Number.isInteger(v.stage)||v.stage<0||v.stage>=stageData.length||!Number.isInteger(v.wave)||v.wave<0||v.wave>=stageData[v.stage].waves.length)return false;
   if(!v.player||!finite(v.player.x,0,stageData.length*ARENA)||!finite(v.player.y,MIN_Y,MAX_Y)||!finite(v.player.hp,0,100)||!finite(v.player.stamina,0,100)||!finite(v.random,0,4294967295)||!finite(v.time,0,1e7)||!finite(v.score,0,1e10)||!finite(v.kills,0,10000))return false;
   for(const key of ['enemies','drops','bolts','fx','corpses','props'])if(!Array.isArray(v[key])||v[key].length>200)return false;
   if(!Number.isFinite(v.runSeed)||!finite(v.high,0,1e10)||!finite(v.waveClock,0,200)||!finite(v.camera,0,stageData.length*ARENA)||!finite(v.uid,0,10000)||!finite(v.hitStop,0,2)||!finite(v.shake,0,100)||!finite(v.banner,0,5)||!finite(v.attract,0,1e7)||!finite(v.pendingX,0,1)||!finite(v.buffer,0,1))return false;
   if(v.props.some(e=>!finite(e.x,0,stageData.length*ARENA)||!finite(e.y,MIN_Y,MAX_Y)||!['wood','urn','bud','rune'].includes(e.type)||!['heal','stamina'].includes(e.reward)))return false;
   if(v.enemies.some(e=>!ENEMIES[e.type]||!finite(e.x,0,stageData.length*ARENA)||!finite(e.y,MIN_Y,MAX_Y)||!finite(e.hp,0,e.maxHp)))return false;
   if(v.player.attack){if(!['light','dodge','heavy'].includes(v.player.attack.kind)||!Array.isArray(v.player.attack.hit)||v.player.attack.hit.length>100)return false;v.player.attack.hit=new Set(v.player.attack.hit);}
   const validIds=new Set(stageData.map((s,i)=>ironwoodStageId(s,i)));v.completed??=[];v.ratings??={};v.mapSelected??=v.stage;v.mapTravel??=null;v.stageStats??={started:v.time,damage:0};
   if(!Array.isArray(v.completed)||v.completed.length>stageData.length||new Set(v.completed).size!==v.completed.length||v.completed.some(id=>!validIds.has(id)))return false;
   if(!v.ratings||typeof v.ratings!=='object'||Object.entries(v.ratings).some(([id,n])=>!validIds.has(id)||!Number.isInteger(n)||n<1||n>3||!v.completed.includes(id)))return false;
   if(!Number.isInteger(v.mapSelected)||v.mapSelected<0||v.mapSelected>ironwoodUnlocked(stageData,new Set(v.completed))||v.mapTravel&&(v.mode!=='map'||!validIronwoodJourney(routeNodes,v.mapTravel,v.mapSelected,ironwoodUnlocked(stageData,new Set(v.completed))))||!finite(v.stageStats.started,0,v.time)||!finite(v.stageStats.damage,0,1e6))return false;
   if(v.replay&&(!v.completed.includes(stageId(v.stage))||!['score','kills','high','time','hp','mana','stamina','random'].every(k=>Number.isFinite(v.replay[k]))||v.replay.hp<0||v.replay.hp>100||v.replay.mana<0||v.replay.mana>100||v.replay.stamina<0||v.replay.stamina>100))return false;
   if(v.player.heroClass!==undefined&&!IRONWOOD_HEROES.some(h=>h.id===v.player.heroClass))return false;v.player.heroClass=ironwoodHero(v.player.heroClass).id;if(v.player.mana==null)v.player.mana=100;if(!finite(v.player.mana,0,100))return false;if(!Number.isFinite(v.player.walkPhase))v.player.walkPhase=0;completed=new Set(v.completed);ratings={...v.ratings};mapSelected=v.mapSelected;mapAxis=0;mapTravel=v.mapTravel&&v.mapTravel.elapsed<v.mapTravel.duration?v.mapTravel:null;campaignWon=!!v.campaignWon;replay=v.replay||null;stageStats=v.stageStats;selectedHero=v.player.heroClass;choosingHero=false;random.restore(v.random);runSeed=v.runSeed;buildTerrain();mode=v.mode;player=v.player;enemies=v.enemies;drops=v.drops;bolts=v.bolts;fx=v.fx;corpses=v.corpses;props=v.props;time=v.time;score=v.score;kills=v.kills;high=Math.max(high,v.high||0,score);stage=v.stage;wave=v.wave;gateOpen=!!v.gateOpen;waveClock=v.waveClock;camera=v.camera;shake=v.shake;hitStop=v.hitStop;uid=v.uid;banner=v.banner;attract=v.attract;wasX=v.wasX;buffer=v.buffer;pendingX=v.pendingX;notify(true);return true;
  }catch{return false;}
 }
 function dispose(){if(!disposed)sound('stop');disposed=true;enemies=[];drops=[];bolts=[];fx=[];corpses=[];ctx=null;atlas=tiles=null;return true;}
 notify(true);
 return Object.freeze({start,confirmStart,confirmMap,returnToMap,chooseMap,mapAt,selectHero,cycleHero,selectHeroAt,returnToTitle,restart,continueRun,setPaused,dispose,draw,update,getState,assetsReady,snapshot,exportSave,importSave});
}

