import assert from 'node:assert/strict';
import test from 'node:test';
import {tickBoardSequence} from '../src/board-sequence.mjs';
import {boardEmblem} from '../src/board-emblem.mjs';
import {createArenaLevel,arenaSolids,moveArenaBody,ARENA_JUMP_SPEED} from '../src/tv-arena-level.mjs';
import {playCollectFeedback} from '../src/gameplay-fx.mjs';
import {ITEMS} from '../src/items.mjs';
import {startJump,releaseJump,tickJump} from '../src/jumping.mjs';
import {reactSpeciesHit} from '../src/enemy-combat-catalog.mjs';

test('board contact cadence counts each space once and resolves only one final knock',()=>{
 const sounds=[],owner={id:1},roll={elapsed:0,playerId:1,landingAt:2.24,startProgress:0,targetProgress:4,dice:[4]};
 const g={players:[owner],roll,onSound:cue=>sounds.push(cue),resolveRoll(){roll.resolved=true;}};
 for(let i=0;i<155;i++)tickBoardSequence(g,1/60);
 assert.deepEqual(sounds,['dieContact','dieContact','dieContact','dieContact','pawnTap','pawnTap','pawnTap','pawnSettle']);
 assert.equal(boardEmblem({kind:'hunter'}),'danger');
 assert.equal(boardEmblem({type:'mystery'}),'discovery');
 assert.equal(boardEmblem({emblem:'ordinary',type:'mystery'}),'ordinary');
});

test('both practice spans are the same width and clearable with the ordinary jump solver',()=>{
 const level=createArenaLevel();
 for(const origin of level.platforms.filter(p=>p.practiceLip==='right')){
  const lip=origin.x+origin.w,landing=level.platforms.find(p=>p.y===origin.y&&p.practiceLip==='left');
  assert.equal(landing.x-lip,56);
  for(const dt of [1/60,1/30,.05]){
   const body={x:lip-12,y:origin.y,vx:170,vy:-ARENA_JUMP_SPEED};
   for(let t=0;t<1.3&&!body.grounded;t+=dt)moveArenaBody(body,dt,arenaSolids(level));
   assert.equal(body.y,landing.y);assert.ok(body.x>=landing.x&&body.x<landing.x+landing.w);
  }
 }
});

test('drop weight scales with impact speed and debris emits on contact only',()=>{
 function land(speed){
  const g={effects:[]},actor={hp:10,x:10,y:10,jumpHeight:1,jumpVelocity:-speed};
  tickJump(actor,.03,g);tickJump(actor,.03,g);
  assert.equal(g.effects.length,1);return [actor.landingWeight,g.effects[0].landingDust];
 }
 const soft=land(60),hard=land(230);
 assert.ok(hard.every((v,i)=>v>soft[i]));
 function ordinaryJump(held){
  const p={hp:10,x:0,y:0,jumpHeld:held,jumpImpulse:230,jumpGravity:1200};
  startJump(p);if(!held)releaseJump(p);
  for(let i=0;i<160&&p.jumpHeight>0;i++)tickJump(p,1/120);
  return p.landingWeight;
 }
 assert.ok(ordinaryJump(true)>ordinaryJump(false)+.15);
});

test('a rare drop traces to the correct collector across room coordinates',()=>{
 const sounds=[],g={onSound:cue=>sounds.push(cue),effects:[]},p={id:2,room:'house'};
 const rare=Object.keys(ITEMS).find(id=>ITEMS[id].rarity==='rare');
 playCollectFeedback(g,{type:'potion',x:10,y:20},p);
 playCollectFeedback(g,{type:rare,x:10,y:20},p);
 assert.deepEqual(sounds,['loot','rareFind']);
 assert.deepEqual(g.effects.map(f=>[f.targetId,f.room,f.fromX,f.fromY]),[[2,'house',10,20]]);
});

test('only an actual eldritch interruption cuts the rising sound and breaks the cast',()=>{
 const sounds=[],g={time:2,onSound:cue=>sounds.push(cue)},e={kind:'watcher',x:10,y:30,eldritchWindup:.6};
 reactSpeciesHit(g,e,10,'physical',{heavy:false});assert.equal(e.eldritchWindup,.6);
 reactSpeciesHit(g,e,10,'physical',{heavy:true});
 reactSpeciesHit(g,e,10,'physical',{heavy:true});
 assert.equal(e.eldritchWindup,0);assert.deepEqual(sounds,['endCastRise']);
 assert.equal(g.effects.length,1);
});
