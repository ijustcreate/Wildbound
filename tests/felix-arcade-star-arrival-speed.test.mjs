import test from 'node:test';import assert from 'node:assert/strict';import {createStarRunnerGame} from '../src/felix-arcade-star-runner.mjs';
const step=(g,n=1)=>{while(n--)g.update(1/60,{})};
function stageGame(stage,seed=39){const g=createStarRunnerGame({seed});g.start();if(stage!==1){const s=g.exportSave();Object.assign(s,{stage:stage-1,phase:'clear',phaseTimer:.001,enemies:[]});s.p.inv=999;assert(g.importSave(s));step(g);}let d=g.exportSave();d.p.inv=999;d.diveClock=d.shotClock=999;assert(g.importSave(d));return g;}
const delta=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
const intendedCruise=(stage,id)=>(['captor','crown'].includes(id)?132:177)+((stage-1)%6>=4?7:0);
test('convoy follows its authored cruise, bounded acceleration and turn rates, then brakes into fixed distinct slots',()=>{
 const result=[];
 for(const stage of [1,5,19,27,49,53,59,60]){
  const g=stageGame(stage),start=g.exportSave(),previous=new Map(),velocity=new Map(),settled=new Map(),speeds={},headings=[];let elapsed=0,maxAccel=0;
  while(g.getState().stagePhase==='entry'&&elapsed++<1800){
   step(g);const view=g.inspect();assert.equal(view.hostiles.length,0);
   for(const e of view.enemies){
    const p=previous.get(e.uid);
    if(p&&p.phase==='entry'&&p.age>=p.delay){
     const v=Math.hypot(e.x-p.x,e.y-p.y)*60;
     if(e.phase==='entry'&&e.age>=e.delay){
      assert(v<=intendedCruise(stage,e.id)+.05,stage+' '+e.id+' velocity '+v);
      if(velocity.has(e.uid))maxAccel=Math.max(maxAccel,Math.abs(v-velocity.get(e.uid)));
      velocity.set(e.uid,v);
      const turn=delta(e.heading,p.heading);assert(turn<=.171,stage+' turn '+turn);
      if(e.y>=0&&p.y>=0){(speeds[e.id]??=[]).push(v);if(v>15)headings.push(turn);}
     }else if(e.phase==='formation'){assert(v<1,stage+' landing '+v);assert.equal(e.heading,0);}
    }
    if(e.phase==='formation'){
     if(!settled.has(e.uid))settled.set(e.uid,{x:e.x,y:e.y});
     assert.deepEqual({x:e.x,y:e.y},settled.get(e.uid));
    }
    previous.set(e.uid,e);
   }
  }
  assert.equal(settled.size,start.enemies.length);assert.equal(new Set([...settled.values()].map(v=>v.x+','+v.y)).size,settled.size);
  assert(maxAccel<30.5,'single-frame speed discontinuity '+maxAccel);assert(elapsed/60<=12.5);
  const medians={};for(const [id,a] of Object.entries(speeds)){a.sort((a,b)=>a-b);const mid=a[Math.floor(a.length/2)];assert(Math.abs(mid-intendedCruise(stage,id))<1.5,id+' median '+mid);medians[id]=Math.round(mid);}
  result.push({stage,duration:elapsed/60,maxTurn:Math.max(...headings),maxAccel,medians});
 }
 console.log('Measured convoy speed and settle',JSON.stringify(result));
});
test('v3 and missing-entry legacy checkpoints migrate in place; the next v4 checkpoint replays deterministically',()=>{
 const a=stageGame(5);step(a,75);const old=a.exportSave(),active=old.enemies.filter(e=>e.phase==='entry'&&e.age>=e.delay);assert(active.length);
 for(const e of old.enemies){if(e.uid%2)e.entryV=3;else{delete e.entryV;delete e.entryX;delete e.entryY;}if(e.phase==='entry'&&e.age<e.delay){e.x=e.edge;e.y=-28;}}
 const b=createStarRunnerGame();assert(b.importSave(old));const d=b.exportSave();
 for(const e of active){const r=d.enemies.find(x=>x.uid===e.uid);assert.equal(r.x,e.x);assert.equal(r.y,e.y);assert.equal(r.entryV,4);assert.equal(r.entryV,a.exportSave().enemies.find(x=>x.uid===e.uid).entryV);}
 const c=createStarRunnerGame();assert(c.importSave(d));for(let i=0;i<180;i++){step(b);step(c);}assert.deepEqual(b.exportSave(),c.exportSave());
});
test('convoy cruise and real ordinary dive flight use distinct authored speeds; neither receives an accidental global multiplier',()=>{
 const evidence=[];
 for(const stage of [1,5,59,60]){
  const source=stageGame(stage),initial=source.exportSave(),entryTypes=[...new Set(initial.enemies.map(e=>e.id))];
  let previous=new Map(),entry={};
  while(source.getState().stagePhase==='entry'){step(source);for(const e of source.inspect().enemies){const p=previous.get(e.uid);if(p&&p.phase==='entry'&&e.phase==='entry'&&p.y>=0&&e.y>=0&&e.age>e.delay&&p.age>p.delay)(entry[e.id]??=[]).push(Math.hypot(e.x-p.x,e.y-p.y)*60);previous.set(e.uid,e);}}
  for(const id of entryTypes){
   const g=stageGame(stage),d=g.exportSave(),e=d.enemies.find(e=>e.id===id);Object.assign(e,{phase:'warning',age:0,warning:.01});d.enemies=[e];d.phase='fleet';d.diveClock=d.shotClock=999;d.p.inv=999;assert(g.importSave(d));
   let prior,ordinary=[];for(let i=0;i<180;i++){step(g);const v=g.inspect().enemies[0];if(v.phase==='dive'&&prior?.phase==='dive'&&v.y>21&&v.y<216&&prior.y>21&&prior.y<216)ordinary.push(Math.hypot(v.x-prior.x,v.y-prior.y)*60);prior=v;if(v.phase==='return')break;}
   assert(ordinary.length>30);ordinary.sort((a,b)=>a-b);entry[id].sort((a,b)=>a-b);
   const cruise=entry[id][Math.floor(entry[id].length*.5)],dive=ordinary[Math.floor(ordinary.length*.5)],top=ordinary[Math.floor(ordinary.length*.9)];
   assert(Math.abs(cruise-intendedCruise(stage,id))<1.5);
   // Ordinary attack-flight speeds are measured independently, not inferred
   // from the fast ingress stream. A global speed multiplier would fail this.
   assert(dive>=90&&dive<=126&&top>=110&&top<=192,stage+' '+id+' ordinary '+dive+'/'+top);
   assert(cruise>dive);evidence.push({stage,id,entry:Math.round(cruise),ordinary:Math.round(dive),ordinary90:Math.round(top)});
  }
 }
 console.log('Convoy versus ordinary actual flight speeds',JSON.stringify(evidence));
});
