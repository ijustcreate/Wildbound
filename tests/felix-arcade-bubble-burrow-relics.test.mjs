import test from 'node:test';
import assert from 'node:assert/strict';
import {createBubbleBurrowGame,BUBBLE_BURROW_LEVELS} from '../src/felix-arcade-bubble-burrow.mjs';
import {burrowTimeLimit,burrowRelics,burrowVisualPlatform} from '../src/felix-arcade-bubble-burrow-relics.mjs';
import {collectBurrowRelics} from './bubble-burrow-relic-pilot.mjs';
function fixture(stage){const g=createBubbleBurrowGame({seed:42});g.start();const s=g.exportSave();s.stage=stage;s.timeLeft=burrowTimeLimit(stage)-20;s.player.inv=100;s.enemies=s.enemies.map(e=>({...e,status:'trapped'}));assert(g.importSave(s));return g;}
test('all eighteen authored relics reachable through actual platform controls, once-only score/time rewards saved',()=>{
 for(let i=1;i<=6;i++){
  const g=fixture(i),s0=g.getState();for(const r of burrowRelics(i))assert(BUBBLE_BURROW_LEVELS[i-1].platforms.some(p=>p.y===r.y&&r.x>=p.x+6&&r.x<=p.x+p.w-6));
  assert(collectBurrowRelics(g),'stage '+i);const s=g.getState();assert.equal(s.relics,3);assert.equal(s.score-s0.score,1190);assert(s.timeLeft>s0.timeLeft-(s.time-s0.time)+12);assert.equal(g.inspect().relics.length,0);
  const h=createBubbleBurrowGame();assert(h.importSave(g.exportSave()));assert.equal(h.getState().relics,3);assert.equal(h.getState().score,s.score);for(let n=0;n<120;n++)h.update(1/60,{});assert.equal(h.getState().score,s.score);assert.equal(h.inspect().relics.length,0);
 }
});
test('timeout costs one life, resets fair timer and respawns safe while retaining enemies, relics and score',()=>{
 const g=fixture(2),s=g.exportSave();s.timeLeft=.015;s.relicMask=1;s.score=120;assert(g.importSave(s));g.setPaused(true);g.update(.24);assert.equal(g.getState().timeLeft,.015);g.setPaused(false);g.update(.04);let q=g.getState();assert.equal(q.lives,3);assert.equal(q.stage,2);assert.equal(q.relics,1);assert.equal(q.score,120);assert(q.timeLeft>84.8);assert.equal(q.remaining,s.enemies.length);assert(g.inspect().player.inv>2);
 const last=g.exportSave();last.lives=1;last.timeLeft=.005;assert(g.importSave(last));g.update(.04);assert.equal(g.getState().mode,'lost');assert.equal(g.getState().lives,0);
});
test('legacy checkpoint has safe remaining time, no auto-awards; malformed timer/mask rejected',()=>{
 const g=fixture(4),s=g.exportSave();delete s.relicMask;delete s.timeLeft;s.stageTime=400;assert(g.validateSave(s)&&g.importSave(s));assert.equal(g.getState().timeLeft,15);assert.equal(g.getState().relics,0);assert.equal(g.getState().score,0);assert(!g.validateSave({...s,timeLeft:-1}));assert(!g.importSave({...s,relicMask:8}));assert(!g.importSave({...s,timeLeft:99999}));
});
test('only outer ledges visually meet native map edges; collision platforms and both floor gaps stay intact',()=>{
 for(const l of BUBBLE_BURROW_LEVELS){const left=l.platforms.find(p=>p.y===199&&p.x===17),right=l.platforms.find(p=>p.y===199&&p.x+p.w===367);assert.equal(burrowVisualPlatform(left).x,0);const rightVisual=burrowVisualPlatform(right);assert.equal(rightVisual.x+rightVisual.w,384);assert.equal(left.x,17);assert.equal(right.x+right.w,367);const floors=l.platforms.filter(p=>p.y===199).sort((a,b)=>a.x-b.x);assert.equal(floors.length,3);}
});
test('all three relics and enemy defeat are both required; post-combat traversal remains safe and receives minimum fair time',()=>{
 const g=fixture(1),s=g.exportSave();s.enemies=s.enemies.map(e=>({...e,status:'dead'}));s.timeLeft=3;s.foesCleared=false;s.relicMask=0;
 assert(g.importSave(s));g.update(.05);assert(g.getState().foesCleared);assert(g.getState().timeLeft>=29.9);assert(!g.getState().roundClearing);assert.equal(g.getState().cleared,0);
 for(let i=0;i<180;i++)g.update(1/60,{});assert.equal(g.getState().stage,1);assert.equal(g.getState().lives,4);
 assert(collectBurrowRelics(g));assert(g.getState().exitReady);assert(g.getState().roundClearing);
 for(let i=0;i<150;i++)g.update(1/60,{});assert.equal(g.getState().stage,2);assert.equal(g.getState().relics,0);
 const h=fixture(1);assert(collectBurrowRelics(h));assert(!h.getState().roundClearing&&h.getState().remaining>0);assert.equal(h.getState().stage,1);
});
test('prior enemy-only clear in old snapshot is not reopened and no new reward is granted retroactively',()=>{
 const g=createBubbleBurrowGame();g.start();const s=g.exportSave();delete s.relicObjectiveVersion;delete s.foesCleared;s.relicMask=0;s.roundClear=1;s.cleared=1;s.score=400;s.enemies=s.enemies.map(e=>({...e,status:'dead'}));assert(g.importSave(s));assert.equal(g.getState().relics,3);assert.equal(g.getState().score,400);for(let i=0;i<70;i++)g.update(1/60,{});assert.equal(g.getState().stage,2);assert.equal(g.getState().score,400);
});
