import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultSpiderMotion,spiderQueenSample,spiderAction} from '../src/spider-motion.mjs';
import {enemyCombatAnimation} from '../src/enemy-combat-animation.mjs';
import {denSubjects} from '../src/spider-den-art.mjs';
import {steerQueen,queenLift,queenSample,queenPose,DROP_TIME,CLIMB_TIME} from '../src/silk-queen-motion.mjs';
import {rockfall,impactFloor} from '../src/silk-queen-effects.mjs';
import {queenImpact,tickDen} from '../src/spider-den.mjs';
import {projectPoint} from '../src/actor-projection.mjs';

test('A held combat frame cannot pin the legs during retreat or climb',()=>{
 const m=defaultSpiderMotion();
 const q={kind:'spider',hp:360,denQueen:true,faceX:0,faceY:-1,x:8030,y:3660,state:'stagger',wave:1};
 const s={phase:'flee',timer:0,climber:q,arrivals:[]};
 const g={time:0,players:[{hp:100,x:q.x,y:q.y}],enemies:[],trainTest:{spiderDen:s}};
 const frames={flee:new Set(),climb:new Set()};
 const animator={draw(c,a,time){
  const actor=enemyCombatAnimation(a,m);
  assert.equal(actor.animationAction,'recover');
  const sample=spiderQueenSample(actor,time,spiderAction(actor));
  assert.equal(sample.mode,s.phase);
  const p=queenPose(m,sample);
  frames[s.phase].add(JSON.stringify([p.foot0L,p.knee1R]));
 }};
 const pen={save(){},restore(){},fillRect(){},globalAlpha:1};
 for(let i=0;i<60&&s.phase!=='brood';i++){
  tickDen(g,.1);
  if(s.phase!=='brood')denSubjects(g,true,animator,()=>false).at(-1).denPaint(pen);
 }
 assert.equal(s.phase,'brood');
 for(const poses of Object.values(frames))assert.ok(poses.size>=8);
});

test('Wall holds remain fixed through alternating pulls as the body climbs',()=>{
 const m=defaultSpiderMotion();
 const feet=Object.keys(m.joints).filter(n=>n.startsWith('foot'));
 let previous,travel=0;
 for(let i=10;i<=100;i++){
  const t=i/100,lift=queenLift('climb',t*CLIMB_TIME);
  const pose=queenPose(m,{mode:'climb',t,phase:0,drive:1});
  const points=feet.map(n=>{
   const p=projectPoint(pose[n],4);
   return [p.x*3.25,p.y*3.25-lift];
  });
  if(previous){
   const fixed=points.filter(([x,y],j)=>Math.hypot(x-previous[j][0],y-previous[j][1])<1e-6);
   assert.ok(fixed.length>=4);
   travel+=Math.abs(points[0][1]-previous[0][1]);
  }
  previous=points;
 }
 assert.ok(travel>300);
});

test('Rockfall has staggered falls, distinct breaks and clears after impact',()=>{
 const impact=queenImpact({x:8030,y:3660,wave:1});
 const at=age=>rockfall({...impact,age});
 assert.equal(at(0).length,0);
 assert.ok(at(.3).every(r=>r.height>0));
 assert.ok(at(1.2).some(r=>r.height>0));
 assert.ok(at(1.2).some(r=>r.after>=0&&r.height===0));
 assert.equal(at(2.7).length,0);
});

test('Rock shadow keeps its damage footprint and signals the last quarter second',()=>{
 const hit=queenImpact({x:8030,y:3660,wave:1});
 const rock=hit.rocks.at(-1);
 hit.rocks=[rock];
 for(const remaining of [.5,.1]){
  const spans=[];
  const pen={save(){},restore(){},fillRect(x,y,w,h){spans.push({x,y,w,h,color:this.fillStyle});}};
  impactFloor(pen,{...hit,age:rock.lands-remaining});
  assert.equal(Math.min(...spans.map(s=>s.x)),rock.x-rock.radius);
  assert.equal(Math.max(...spans.map(s=>s.x+s.w-1)),rock.x+rock.radius);
  assert.equal(Math.min(...spans.map(s=>s.y)),rock.y-rock.radius);
  assert.equal(Math.max(...spans.map(s=>s.y+s.h-1)),rock.y+rock.radius);
  assert.equal(spans.some(s=>s.color==='#ffc477'),remaining<.25);
 }
});

test('Both waves warn at the actual contact point and hit once, even across a long frame',()=>{
 for(const wave of [1,2]){
  const impact=queenImpact({x:8030,y:3660,wave});
  const rock=impact.rocks[0];
  assert.ok(impact.rocks.every(b=>b.flight>=.8));
  const stay={x:rock.x,y:rock.y,hp:100},dodge={...stay},edge={...stay,x:rock.x+rock.radius};
  const hits=[];
  const s={phase:'clear',impact,arrivals:[]};
  const g={players:[stay,dodge,edge],enemies:[],trainTest:{spiderDen:s},
   hurt(p,amount,b){hits.push({p,amount,b});}};
  tickDen(g,rock.lands-.12);
  const warning=rockfall(impact).find(b=>b.seed===rock.seed);
  assert.ok(warning.after<0);
  assert.deepEqual([warning.x,warning.y,warning.radius],[rock.x,rock.y,rock.radius]);
  assert.equal(hits.length,0);
  dodge.x+=rock.radius+1;
  tickDen(g,.18);
  assert.deepEqual(hits.map(h=>h.p),[stay,edge]);
  assert.ok(hits.every(h=>h.amount===12&&h.b===rock));
  dodge.x=rock.x;
  tickDen(g,.05);
  assert.equal(hits.length,2);
  tickDen(g,2);
  assert.equal(s.impact,null);
  assert.equal(hits.length,2);
 }
});

test('Queen turns progressively and blocked movement does not advance a straight stride',()=>{
 const q={faceX:0,faceY:1,x:0,y:0};
 steerQueen(q,{x:0,y:100},.05,88,()=>{});
 assert.equal(q.gait,0);
 steerQueen(q,{x:0,y:-100},.05,88,()=>{});
 assert.ok(q.faceY>0&&Math.abs(q.faceX)>.1);
 assert.ok(q.gait>0);
});

test('Queen feet stay planted during stance and alternate support through the cycle',()=>{
 const m=defaultSpiderMotion(),sample={mode:'ground',drive:1,t:0};
 const pose=phase=>queenPose(m,{...sample,phase});
 const start=pose(0);
 for(let i=0;i<32;i++){
  const p=pose(i/32);
  const feet=Object.keys(p).filter(n=>n.startsWith('foot'));
  assert.equal(feet.length,8);
  assert.ok(feet.filter(n=>p[n][2]===0).length>=4);
  // Right forefoot supports the first half. Left takes over half a cycle later.
  const next=pose((i+1)/32);
  for(const id of i<16?['foot0R','foot1L','foot2R','foot3L']:['foot0L','foot1R','foot2L','foot3R']){
   assert.equal(p[id][2],0);
   assert.ok(Math.abs((next[id][1]-p[id][1])*156/48+68/32)<1e-6);
  }
 }
 assert.deepEqual(pose(1),start);
});

test('Queen bite and landing join without a pose jump, and the drop accelerates',()=>{
 const m=defaultSpiderMotion();
 const pose=(mode,t)=>queenPose(m,{mode,t,drive:0,phase:0});
 assert.deepEqual(pose('coil',1),pose('bite',0));
 assert.deepEqual(pose('drop',1),pose('land',0));
 assert.ok(pose('land',.18).chest[2]<pose('land',0).chest[2]);
 assert.equal(queenLift('drop',DROP_TIME),0);
 assert.ok(queenLift('drop',1.6)-queenLift('drop',1.8)>queenLift('drop',1.4)-queenLift('drop',1.6));
 const q={faceX:1,faceY:0,wave:2,windup:.26};
 assert.equal(queenSample(q,1).t,.5);
});
