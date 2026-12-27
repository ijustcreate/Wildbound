import test from 'node:test';
import assert from 'node:assert/strict';
import {createStarRunnerGame} from '../src/felix-arcade-star-runner.mjs';
const dt=1/60;
function stageGame(stage){
 const game=createStarRunnerGame({seed:31});game.start();
 if(stage>1){const save=game.exportSave();save.stage=stage-1;save.phase='clear';save.phaseTimer=.001;assert(game.importSave(save));game.update(dt,{});}
 const save=game.exportSave();save.p.inv=999;save.diveClock=save.shotClock=999;assert(game.importSave(save));return game;
}
test('normal convoy approach is deliberately paced, with smooth banks, monotonic altitude and no landing jump across the campaign',()=>{
 for(const stage of [1,2,3,5,6,13,30,43,59,60]){
  const g=stageGame(stage),expected=g.inspect().enemies.length,last=new Map(),landed=new Map(),turns=[],speeds=[];
  let frames=0,activeMax=0;
  while(g.getState().stagePhase==='entry'&&frames<60*19){
   g.update(dt,{});frames++;
   const enemies=g.inspect().enemies;activeMax=Math.max(activeMax,enemies.filter(e=>e.phase==='entry'&&e.age>=e.delay).length);
   for(const e of enemies){
    const a=last.get(e.uid);last.set(e.uid,e);
    if(a?.phase==='entry'&&a.age>=a.delay){
     const velocity=Math.hypot(e.x-a.x,e.y-a.y)/dt;
     assert(velocity<124,'Arrival exceeds its cruise band on stage '+stage);
     assert(e.y>=a.y-1e-6,'Arrival reversed altitude');
     assert(Math.abs(e.heading-a.heading)<.04,'Abrupt heading flip');
     if(e.phase==='entry'){turns.push(Math.abs(e.heading-a.heading));speeds.push(velocity);}
     else{assert(velocity<3,'Ship did not brake before joining formation');assert.equal(e.heading,0);landed.set(e.uid,[e.x,e.y]);}
    }else if(a?.phase==='formation')assert.deepEqual([e.x,e.y],landed.get(e.uid));
   }
  }
  assert.equal(g.getState().stagePhase,'fleet');assert.equal(landed.size,expected);assert(activeMax<=7);
  assert(speeds.some(v=>v>90));assert(turns.some(v=>v>.003));
  assert.equal(new Set([...landed.values()].map(p=>p.join(','))).size,expected,'ships must occupy distinct slots');
 }
});
test('an in-progress current save resumes the same flight and final settle',()=>{
 const g=stageGame(2);for(let i=0;i<270;i++)g.update(dt,{});
 const save=g.exportSave(),h=createStarRunnerGame();assert(h.importSave(save));assert.deepEqual(h.inspect(),g.inspect());
 for(let i=0;i<600;i++){g.update(dt,{});h.update(dt,{});assert.deepEqual(h.inspect(),g.inspect());}
});
test('existing v2 entry checkpoint migrates active ships in place and queues retain groups',()=>{
 const g=stageGame(1);for(let i=0;i<95;i++)g.update(dt,{});
 const save=g.exportSave();
 for(const e of save.enemies)if(e.phase==='entry'){e.entryV=2;delete e.entryStartBank;}
 const active=save.enemies.filter(e=>e.phase==='entry'&&e.age>=e.delay);
 assert(active.length>0);
 const h=createStarRunnerGame();assert(h.importSave(save));
 for(const e of active){const v=h.inspect().enemies.find(v=>v.uid===e.uid);assert.deepEqual([v.x,v.y],[e.x,e.y]);assert.equal(v.entryV,3);}
 h.update(dt,{});
 for(const e of active){const v=h.inspect().enemies.find(v=>v.uid===e.uid);assert(Math.hypot(v.x-e.x,v.y-e.y)<2);}
 for(let i=0;i<1000&&h.getState().stagePhase==='entry';i++)h.update(dt,{});
 assert.equal(h.getState().stagePhase,'fleet');
});
test('challenge-stage flyby retains its original five eight-ship waves and no attack',()=>{
 const g=stageGame(4);assert.equal(g.inspect().enemies.length,40);
 for(let i=0;i<5;i++)assert.equal(g.inspect().enemies.filter(e=>e.row===i).length,8);
 for(let i=0;i<60*25&&g.getState().stage===4;i++){g.update(dt,{});assert.equal(g.inspect().hostiles.length,0)}
 assert.equal(g.getState().stage,5);
});
test('actual native renderer keeps a formed ship hull rigid instead of flapping pixels',()=>{
 const colors=new Set(['#426e82','#69bca5','#c0f1bb','#e0f9cb','#d4a5e6']),pixels=[];
 const ctx={fillRect(x,y,w,h){if(colors.has(this.fillStyle)&&x>150&&x<230&&y>45&&y<90)pixels.push([x,y,w,h,this.fillStyle]);}};
 const g=createStarRunnerGame({canvas:{getContext:()=>ctx}});g.start();
 const s=g.exportSave(),e=s.enemies.find(e=>e.id==='moth');
 Object.assign(e,{phase:'formation',row:0,col:3,age:0,cast:999,heading:0});
 s.enemies=[e];s.phase='fleet';s.p.inv=999;s.diveClock=s.shotClock=999;assert(g.importSave(s));
 g.update(dt,{});g.draw();const first=pixels.splice(0);assert(first.length>40);
 for(let i=0;i<12;i++){
  for(let k=0;k<6;k++)g.update(dt,{});
  g.draw();assert.deepEqual(pixels.splice(0),first,'Stationary native hull changed shape');
 }
});
