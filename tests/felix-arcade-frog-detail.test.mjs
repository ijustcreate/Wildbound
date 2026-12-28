import test from 'node:test';
import assert from 'node:assert/strict';
import {createFrogCrossingGame,CROSSING_STAGES,CROSSING_LANES,CROSSING_NESTS,crossingLaneObjects} from '../src/felix-arcade-frog-crossing.mjs';
import {crossingBugs,crossingBugPosition,crossingTireTracks} from '../src/felix-arcade-frog-detail.mjs';
import {CROSSING_CARS} from '../src/felix-arcade-frog-car-art.mjs';
import {frogRoute,frogMove,reachCompanion} from './frog-companion-route.mjs';
test('natural moving log passenger picked up by hop, carried, saved, delivers exactly 300 and cannot farm',()=>{
 const g=createFrogCrossingGame({seed:99});g.start();assert(reachCompanion(g));assert.equal(g.getState().bonusCompanions,0);const saved=g.exportSave();const clean=createFrogCrossingGame({seed:99});assert(clean.importSave(saved));assert.equal(clean.inspect().companion.status,'riding');const control=createFrogCrossingGame({seed:99});assert(control.importSave({...saved,companion:{...saved.companion,status:'lost'}}));
 const route=frogRoute(clean,6);assert(route);for(const m of route){frogMove(clean,m);frogMove(control,m);}
 assert.equal(clean.getState().filled,1);assert.equal(clean.getState().bonusCompanions,1);assert.equal(clean.getState().score-control.getState().score,300);assert.equal(clean.inspect().companion.status,'delivered');assert(clean.inspect().companionHeart.t>0);assert.equal(clean.getState().lives,3);
 for(let i=0;i<200;i++)clean.update(.025,{});assert.equal(clean.getState().bonusCompanions,1);
 const lost=createFrogCrossingGame({seed:99});assert(lost.importSave(saved));let s=lost.exportSave();s.row=s.fromRow=1;s.hop=0;s.x=s.fromX=Array.from({length:310},(_,i)=>i+10).find(x=>!crossingLaneObjects(CROSSING_LANES[1],1,s.time+.025,1).some(o=>x>=o.x+1&&x<=o.x+o.len-1));assert(lost.importSave(s));lost.update(.025,{});assert.equal(lost.inspect().companion.status,'lost');assert.equal(lost.getState().bonusCompanions,0);
});
test('stage progression is five gradual increments and stage-one traffic is less dense; tracks are tiny bounded behind each car',()=>{
 assert.equal(CROSSING_STAGES,5);
 for(let row=6;row<=9;row++){let prior=0,priorCount=0;for(let stage=1;stage<=5;stage++){const lane=CROSSING_LANES[row],o=crossingLaneObjects(lane,row,0,stage);assert(Math.abs(o[0].speed)>prior);prior=Math.abs(o[0].speed);const count=Array.from({length:60},(_,n)=>crossingLaneObjects(lane,row,n*.1,stage).length).reduce((a,b)=>a+b,0);assert(count>=priorCount-8);priorCount=count;}}
 for(const dir of [-1,1])for(const car of CROSSING_CARS){const q={kind:'cart',speed:dir*40,len:30},marks=crossingTireTracks(q,car,40,100);if(car.id==='hover-car')assert.equal(marks.length,0);else {assert.equal(marks.length,6);assert(marks.every(m=>m.w<=6&&m.alpha<=.2&&m.y>100&&m.y<117&&(dir>0?m.x+m.w<=40:m.x>=70)));}}
});
test('insect placement varies across seeds, stays bounded, has distinct motion and preserves reachable starter',()=>{
 const a=crossingBugs(99,1),b=crossingBugs(42,1);assert.notDeepEqual(a,b);assert.equal(a.length,8);assert.equal(a[0].row,10);assert(a[0].x>=193&&a[0].x<=197);
 for(const insect of a)for(let t=0;t<10;t+=.5){const p=crossingBugPosition(insect,t);assert(p.x>=8&&p.x<=330);assert(Math.abs(p.y-insect.row*17-5.5)<4);}
});
test('mid-stage scroll is saved, resumes progress, and clock is stationary while new street advances',()=>{
 const g=createFrogCrossingGame({seed:99});g.start();for(const n of [CROSSING_NESTS[2],CROSSING_NESTS[1],CROSSING_NESTS[3],CROSSING_NESTS[0],CROSSING_NESTS[4]]){const path=frogRoute(g,n);assert(path);for(const m of path)frogMove(g,m);if(n!==CROSSING_NESTS[4])for(let i=0;i<30;i++)g.update(.025,{});}
 assert.equal(g.getState().stage,2);assert(g.inspect().stageTransition.t>0);const s=g.exportSave(),h=createFrogCrossingGame({seed:99});assert(h.importSave(s));assert.equal(h.inspect().stageTransition.t,g.inspect().stageTransition.t);let clock=h.getState().clock;h.update(.10,{});assert.equal(h.getState().clock,clock);for(let i=0;i<30;i++)h.update(.025,{});assert.equal(h.inspect().stageTransition,null);assert.equal(h.inspect().row,10);assert.equal(h.getState().lives,3);
});
