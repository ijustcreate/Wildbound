import test from 'node:test';import assert from 'node:assert/strict';
import {arcadeResultTheme} from '../src/felix-arcade-result-art.mjs';
import {observeArcadeResult,arcadeResultPending,expireArcadeResult,payArcadeContinuation,arcadeResultStats,ARCADE_RESULT_GAMES} from '../src/felix-arcade-results.mjs';
import {createFrogCrossingGame} from '../src/felix-arcade-frog-crossing.mjs';
import {createSkySquadronGame} from '../src/felix-arcade-sky-squadron.mjs';
import {createBubbleBurrowGame} from '../src/felix-arcade-bubble-burrow.mjs';
import {createStarRunnerGame} from '../src/felix-arcade-star-runner.mjs';
import {createEmberVanguardGame} from '../src/felix-arcade-ember-vanguard.mjs';
import {createBurrowBlitzGame} from '../src/felix-arcade-burrow-blitz.mjs';
import {createIronwoodSiegeGame} from '../src/felix-arcade-ironwood-siege.mjs';
import {createSurvivorGame} from '../src/felix-arcade-survivor.mjs';
import {createGhostMazeGame} from '../src/felix-arcade-ghost-maze.mjs';
const cases=[
 ['frog-crossing',createFrogCrossingGame,s=>Object.assign(s,{lives:1,clock:.002,freeze:0,score:431})],
 ['sky-squadron',createSkySquadronGame,s=>{s.lives=1;s.score=431;s.player.inv=0;s.player.shield=0;s.hostiles=[{x:s.player.x,y:s.player.y,vx:0,vy:0,t:2}]}],
 ['star-runner',createStarRunnerGame,s=>{s.lives=1;s.score=431;s.p.inv=0;s.p.respawn=0;s.hostiles=[{x:s.p.x,y:s.p.y,vx:0,vy:0,color:'#ffab8b'}]}],
 ['ember-vanguard',createEmberVanguardGame,s=>{s.lives=1;s.score=431;s.player.inv=0;s.player.shield=0;s.player.hp=1;s.hostiles=[{x:s.player.x,y:s.player.y-12,vx:0,vy:0,t:2,style:'basic'}]}],
 ['bubble-burrow',createBubbleBurrowGame,s=>{s.lives=1;s.score=431;s.timeLeft=.001;s.player.inv=0;}],
 ['burrow-blitz',createBurrowBlitzGame,s=>{s.state.mode='lost';s.state.lives=0;s.state.score=431;s.state.down=null;}],
 ['ironwood-siege',createIronwoodSiegeGame,s=>{s.player.hp=1;s.player.inv=0;s.score=431;for(const e of s.enemies){e.x=s.player.x+7;e.y=s.player.y;}}],
 ['midnight-hunt',createSurvivorGame,s=>{s.p.hp=1;s.p.inv=0;s.score=431;}],
 ['ghost-maze',createGhostMazeGame,s=>{s.lives=1;s.score=431;s.freeze=0;s.transition='';Object.assign(s.ghosts[0],s.p,{id:s.ghosts[0].id,index:0,mode:'chase'});}]
];
test('all nine explicit life/campaign adapters continue same score and stage from qualified defeat snapshots and actual loss transitions',()=>{
 for(const [id,factory,mutate]of cases){
  const g=factory({seed:43});g.start();let s=g.exportSave();assert(s,id);mutate(s);
  const accepted=g.importSave(s);assert.ok(accepted,id+' fixture accepted');if(g.getState().mode==='paused')g.setPaused(false);
  for(let i=0;i<18000&&g.getState().mode!=='lost';i++)g.update(1/60,{});
  const before=g.getState();assert.equal(before.mode,'lost',id+' actual terminal '+JSON.stringify(before).slice(0,250));assert.ok(g.continueRun(),id);const after=g.getState();
  assert.equal(after.mode,'playing',id);assert.equal(after.score,before.score,id);assert.equal(after.stage??after.level??after.wave,before.stage??before.level??before.wave,id);assert.equal(g.continueRun(),false,id+' no repeated credit after recovery');
  assert.ok(g.exportSave(),id+' resumed checkpoint');g.dispose();
 }
});
test('one actual gold credit, same identity, duplicate denied, timeout finalizes once, excluded games untouched',()=>{
 const owner={recordRunId:'same',engine:{mode:'lost',getState(){return{mode:this.mode}},continueRun(){this.mode='playing';return true}}};
 const p={id:1,device:'keyboard',hp:100,coins:2},world={players:[p],persist(){this.count=(this.count||0)+1}};observeArcadeResult(owner,'sky-squadron',{mode:'lost',score:50},owner.engine);
 assert(arcadeResultPending(owner));assert(payArcadeContinuation(owner,world,p));assert.equal(p.coins,1);assert.equal(world.count,1);assert.equal(owner.recordRunId,'same');assert.equal(payArcadeContinuation(owner,world,p),false);assert.equal(p.coins,1);
 owner.engine.mode='lost';owner.result=null;observeArcadeResult(owner,'sky-squadron',{mode:'lost',score:50},owner.engine);p.coins=0;
 assert.equal(payArcadeContinuation(owner,world,p),false);let expired=0;for(let i=0;i<120;i++)expireArcadeResult(owner,.1,()=>expired++);assert.equal(expired,1);assert.equal(payArcadeContinuation(owner,world,p),false);
 for(const id of ['crystal-stack','wildwest-pinball','skee-ball','wilds-duel','air-hockey','wildbound-rally','underhold'])assert.equal(observeArcadeResult({},id,{mode:'lost'},owner.engine),null);
 assert.equal(ARCADE_RESULT_GAMES.length,9);assert.deepEqual(arcadeResultStats({score:50,highScore:65,stage:2,totalStages:4,time:72,kills:3,lives:0}),[['Score','50'],['Best','65'],['Stage','2/4'],['Defeated','3'],['Time','1:12'],['Lives','0']]);
});

test('result palettes cover all upright games and alternate cabinet skins; meaningful metrics do not invent score or continuing',()=>{
 const cases=[['frog-crossing'],['star-runner'],['sky-squadron','dragons'],['sky-squadron','airplanes'],['midnight-hunt'],['ghost-maze'],['burrow-blitz'],['bubble-burrow'],['crystal-stack'],['ironwood-siege'],['underhold'],['legendary-frontier'],['ember-vanguard'],['wilds-duel'],['wildbound-rally','cars'],['wildbound-rally','brooms'],['wildwest-pinball'],['jungle-temple-pinball'],['arcade-chess','classic'],['arcade-chess','wizard'],['prize-claw']];
 const keys=new Set();for(const [id,visualTheme] of cases){const theme=arcadeResultTheme(id,{visualTheme});assert(theme.title&&theme.emblem&&/^#[\da-f]{6}$/i.test(theme.gold));keys.add(theme.key);}
 assert.equal(keys.size,21);
 assert.deepEqual(arcadeResultStats({score:431,highScore:600,stage:2,totalStages:5,homes:7,totalHomes:25,bonusBugs:3,bonusCompanions:1},'frog-crossing'),[['Score','431'],['Best','600'],['Stage','2/5'],['Homes','7/25'],['Bugs','3'],['Friends','1']]);
 assert.deepEqual(arcadeResultStats({attempts:4,personalClaims:2,score:100,remaining:3,reserved:0},'prize-claw'),[['Attempts','4'],['Claimed','2'],['Remaining','3'],['In tray','0']]);
 assert.deepEqual(arcadeResultStats({chessMode:'joined',moves:33,captures:5,time:120,score:0},'arcade-chess'),[['Moves','33'],['Captures','5'],['Time','2:00']]);
 assert.deepEqual(arcadeResultStats({score:400,highScore:900,lines:9,level:2,quads:1,bestCombo:3},'crystal-stack').map(x=>x[0]),['Score','Best','Lines','Level','Quads','Best combo']);
});
