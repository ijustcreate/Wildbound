import assert from 'node:assert/strict';
import test from 'node:test';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {homeCombat} from '../scripts/home-combat.mjs';
import analyze from './summarize-gameplay.cjs';
import budget from '../scripts/project/frame-budget.cjs';

test('opposite exits, actual enemy damage and travel past both encounters',()=>{
 let seed=273;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const saved=Math.random;
 Math.random=random;
 try{
  const g=new Game(random,{deferWorld:true});g.persist=g.onSound=()=>{};
  const p=g.addPlayer('keyboard','Walker'),q=g.addPlayer('benchmark','Ranger');
  assert.ok(enterWildLands(g,{persistent:true,homeStart:true}).ok);
  const r=homeCombat(g);
  for(let i=0;i<810;i++){g.update(1/60,r.next());r.after();}
  assert.ok(p.y-q.y>1900);
  assert.ok(Object.keys(g.trainTest.finalGame.cells).length>90);
  for(const row of r.report){
   assert.ok(row.commands>0&&row.attacks>0&&row.damage===row.initialHp&&row.defeat>row.encounter);
   assert.ok(Math.hypot(row.spawn[0]-row.start[0],row.spawn[1]-row.start[1])>650);
  }
  const sample={muted:true,screen:'play',errors:[],frames:3,scenario:{home:true},shadows:true,zoom:1,
   canvas:[1762,938],route:r.report,maxDistance:p.y-q.y,travel:1400,
   samples:[0,20,50,90].map((end,i)=>({end,sim:2,ticks:1,draw:15,views:2,subjects:8,routeTicks:i*270,mapCalls:1,mapMs:1}))};
  assert.deepEqual(budget(sample).thirds.map(f=>f.ms),[20,30,40]);
  assert.equal(budget(sample).all.zeroSubjectsMs,22);
  assert.throws(()=>analyze({...sample,maxDistance:100}));
  assert.throws(()=>analyze({...sample,unfocused:1}));
  r.report[0].damage=0;
  assert.throws(()=>analyze(sample));
 }finally{Math.random=saved;}
});
