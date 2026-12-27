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
test('native formed ships articulate wing tips and ports while keeping their central hull and slot fixed',()=>{
 const palettes={
  moth:['#426e82','#69bca5','#c0f1bb','#e0f9cb','#d4a5e6','#f1d4f9'],
  hornet:['#805d67','#d69467','#ffcd7c','#fff0b4','#a95867','#f9de89','#fff3b9'],
  crystal:['#746aa2','#ac9add','#d0b6ea','#f9e5f2','#b8e5ee','#d2c6f1'],
  sentinel:['#875272','#d9868c','#ffe0b8','#efa7a8','#fadd9d','#ffe5b9'],
  captor:['#374b66','#5d9d9d','#b6e0b6','#d5f0d1','#6cc8cf','#fcf3bc','#526580','#ecc991','#e8ffe9','#9de2db'],
  crown:['#70547b','#c69374','#f7cf87','#f4e5b2','#99dccb','#fffde0','#9d666d','#ffc48c','#fff3b5','#f7b97f']
 };
 for(const [id,palette] of Object.entries(palettes)){
  const colors=new Set(palette),pixels=[];
  const ctx={fillRect(x,y,w,h){if(colors.has(this.fillStyle)&&x>130&&x<245&&y>26&&y<114)pixels.push([x,y,w,h,this.fillStyle]);}};
  const g=createStarRunnerGame({canvas:{getContext:()=>ctx}});g.start();
  const s=g.exportSave(),e=s.enemies.find(e=>e.id==='moth');
  const boss=id==='crown',command=boss||id==='captor';
  Object.assign(e,{id,phase:'formation',row:command?-1:1,col:3,age:0,cast:999,heading:0});
  s.enemies=[e];s.phase='fleet';s.p.inv=999;s.diveClock=s.shotClock=999;assert(g.importSave(s));
  const states=new Set(),shapes=new Set(),hulls=new Set();let point;
  for(let i=0;i<32;i++){
   for(let k=0;k<6;k++)g.update(dt,{});
   const unit=g.inspect().enemies[0];const where=[unit.x,unit.y,unit.heading];
   if(point)assert.deepEqual(where,point);else point=where;
   g.draw();
   const frame=pixels.splice(0).filter(([x,y])=>Math.abs(x-unit.x)<24&&Math.abs(y-unit.y)<14);
   assert(frame.length>30,id);
   states.add(JSON.stringify(frame));shapes.add(JSON.stringify(frame.map(v=>v.slice(0,4))));
   // Identity pixels inside the central hull remain in their exact places
   // (lamp brightness is allowed to change, not its position).
   hulls.add(JSON.stringify(frame.filter(([x])=>Math.abs(x-unit.x)<=2).map(v=>v.slice(0,4)).sort()));
  }
  assert(states.size>1,id+' needs an individual animated detail');
  assert.equal(hulls.size,1,id+' central hull drifted');
  if(['moth','hornet','sentinel'].includes(id))assert(shapes.size>1,id+' wings should actually articulate');
  else assert.equal(shapes.size,1,id+' armored center should not flap');
 }
});
