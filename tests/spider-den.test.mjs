import test from 'node:test';
import assert from 'node:assert/strict';
import {denBlocked,bridges,tickDen,bridgeBend,denTile} from '../src/spider-den.mjs';
import {damageEnemy} from '../src/enemy-damage.mjs';

test('Silkfall bridges connect every island with solid pit edges',()=>{
 for(const {a,b,length,dx,dy} of bridges){
  for(let u=0;u<=length;u+=5)assert.equal(denBlocked(a+dx*u,b+dy*u,16),false);
 }
 assert.equal(denBlocked(8000,5100),true);
 assert.equal(denBlocked(8105,5450),false);
});
test('Silk Queen cannot skip retreats, marks a fixed target and lands twice',()=>{
 const p={x:8000,y:5450,hp:100},hits=[];
 const g={trainTest:{},players:[p],enemies:[],nextId:1,moveActor(){},hurt(p,n){hits.push(n);},message(){}};
 const advance=n=>{while(n--)tickDen(g,.05);};
 advance(1);
 const s=g.trainTest.spiderDen;
 assert.deepEqual(s.arrivals.map(a=>a.wall),[false,true,false,true]);
 advance(100);assert.ok(s.arrivals.length&&g.enemies.length);
 Object.assign(p,{x:8030,y:3660});advance(1);
 const queen=g.enemies.find(e=>e.denQueen);
 for(let wave=1;wave<=2;wave++){
  damageEnemy(queen,9999);advance(1);
  assert.equal(queen.hp,540-180*wave);assert.equal(s.phase,'flee');
  assert.ok(!g.enemies.includes(queen));
  for(let i=0;i<200&&(s.phase!=='brood'||s.arrivals.length);i++)advance(1);
  assert.equal(s.phase,'brood');
  assert.equal(s.arrivals.length,0);
  const brood=g.enemies.filter(e=>e.brood&&e.hp>0);
  assert.equal(brood.length,5+wave*2);
  for(const e of brood)e.hp=0;
  advance(1);assert.equal(s.phase,'drop');
  if(wave===1)p.x+=145;
  advance(37);assert.equal(s.phase,'ground');
  assert.equal(s.impact.wave,wave);
  assert.equal(s.impact.x,queen.x);
  assert.equal(hits.filter(n=>n===26).length,wave-1);
 }
 damageEnemy(queen,9999);advance(10);
 assert.equal(s.phase,'clear');
});

test('Silk Queen locks her bite before impact and gives players time to move',()=>{
 const p={x:8030,y:3600,hp:100},hits=[];
 const g={trainTest:{},players:[p],enemies:[],nextId:1,moveActor(){},hurt(p,n){hits.push(n);},message(){}};
 const advance=n=>{while(n--)tickDen(g,.05);};
 advance(16);
 const queen=g.enemies[0];
 assert.deepEqual(queen.strike,{x:8030,y:3600});
 p.x+=90;advance(15);
 assert.deepEqual(hits,[]);
 p.x-=90;advance(40);
 assert.deepEqual(hits,[16]);
});
test('Reinforcements are bounded even if the player waits at the entrance',()=>{
 const g={trainTest:{},players:[{x:8000,y:5450,hp:100}],enemies:[],nextId:1,moveActor(){},hurt(){},message(){}};
 for(let i=0;i<1200;i++)tickDen(g,.05);
 assert.equal(g.enemies.length,12);
 assert.equal(g.trainTest.spiderDen.arrivals.length,0);
});

test('Candle occlusion and silk depth follow the player and the landing point',async()=>{
 const {denSubjects}=await import('../src/spider-den-art.mjs');
 const player={x:8129,y:5423};
 const arrival={actor:{x:8050,y:5500},remaining:.65,delay:0,wall:false};
 const game={time:0,players:[player],trainTest:{spiderDen:{arrivals:[arrival]}}};
 const subjects=denSubjects(game,true,{},()=>true);
 const lamp=subjects.findLast(o=>o.depth===5428);
 assert.ok(lamp.depth>player.y);
 let alpha;
 const ctx={globalAlpha:1,save(){},restore(){},fillRect(){alpha=this.globalAlpha;},
  createRadialGradient(){return {addColorStop(){}};}};
 lamp.denPaint(ctx);assert.ok(alpha<.5);
 player.y=5440;ctx.globalAlpha=1;lamp.denPaint(ctx);
 assert.equal(alpha,1);assert.ok(lamp.depth<player.y);
 assert.equal(subjects.at(-1).depth,5670);
 arrival.remaining=0;
 assert.equal(denSubjects(game,true,{},()=>true).at(-1).depth,5500);
});

test('Silkfall minimap and collision agree at every terrain cell center',async()=>{
 const {denTile,DEN_BOUNDS}=await import('../src/spider-den.mjs');
 const {left,top,right,bottom}=DEN_BOUNDS;
 const types=new Set();
 for(let x=left;x<right;x+=32)for(let y=top;y<bottom;y+=32){
  const tile=denTile(x/32,y/32);
  types.add(tile);
  assert.equal(denBlocked(x+16,y+16,0),tile==='cave_void');
 }
 assert.deepEqual(types,new Set(['cave_void','cave_floor','bridge']));
});

test('Long crossing blocks the pit just past each bowed rail',()=>{
 const deck=bridges[2],{a,b,start,span,dx,dy}=deck;
 for(const fraction of [.4,.5,.6]){
  const u=start+span*fraction;
  for(const side of [-1,1]){
   const blocked=offset=>{
    const v=bridgeBend(deck,u-start)+offset*side;
    return denBlocked(a+dx*u-dy*v,b+dy*u+dx*v,7);
   };
   assert.equal(blocked(15),false);
   assert.equal(blocked(23),true);
  }
 }
});
test('Each mineral seam has three crystals rooted in the rock beyond the floor',async()=>{
 const {denProps}=await import('../src/spider-den-art.mjs');
 const seams=new Map();
 for(const p of denProps.filter(p=>p.kind.endsWith('_crystal'))){
  assert.ok(p.wall);
  assert.equal(denTile(p.x>>5,p.rootY>>5),'cave_void');
  seams.set(p.wall,(seams.get(p.wall)??0)+1);
 }
 assert.ok(seams.size>10);
 for(const count of seams.values())assert.equal(count,3);
});
test('Candle flames vary independently and loop every second',async()=>{
 const {candleFrame}=await import('../src/silkfall-stone.mjs');
 const loop=(x,t)=>Array.from({length:12},(_,i)=>candleFrame(x,t+(i+.1)/12));
 const cycle=loop(8129,0);
 assert.deepEqual(cycle,loop(8129,1));
 assert.notDeepEqual(cycle,loop(8122,0));
 assert.ok(new Set(cycle.map(f=>f.lift)).size>=4);
});

test('Offscreen spiders do not draw silk through another chamber',async()=>{
 const {denSubjects}=await import('../src/spider-den-art.mjs');
 const arrivals=[{actor:{x:8050,y:5500},remaining:.65,delay:0,wall:false}];
 const game={time:0,players:[],trainTest:{spiderDen:{arrivals}}};
 const visible=(p,margin)=>Math.abs(p.y-4755)<180+margin;
 assert.ok(!denSubjects(game,true,{},visible).some(p=>p.depth===5670));
});

test('Silk wiggles alternate with rest and leave the bottom of the egg planted',async()=>{
 const {eggLean,drawSpiderEgg}=await import('../src/spider-egg-art.mjs');
 const frames=Array.from({length:48},(_,i)=>eggLean(i/16));
 assert.ok(frames.includes(-4)&&frames.includes(4));
 assert.equal(eggLean(3),eggLean(0));
 assert.ok(frames.slice(-16).every(x=>x===0));
 const pixels=eggPhase=>{
  const result=[];
  drawSpiderEgg({save(){},restore(){},translate(){},fillRect(...args){result.push(args);}},
   {x:0,y:0,eggPhase});
  return result;
 };
 const a=pixels(0),b=pixels(.25);
 assert.notDeepEqual(a,b);
 assert.deepEqual(a.filter(r=>r[1]>=13),b.filter(r=>r[1]>=13));
});
