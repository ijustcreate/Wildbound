import test from 'node:test';
import assert from 'node:assert/strict';
import {createPinballPhysics,PINBALL_TABLES} from '../src/felix-arcade-pinball-physics.mjs';
import {createWildWestPinballGame,createJungleTemplePinballGame} from '../src/felix-arcade-pinball.mjs';
const step=(engine,n,inputs={})=>{for(let i=0;i<n;i++)engine.step(typeof inputs==='function'?inputs(i):inputs)};
test('table colliders and stories differ; Planck flippers are real moving motorized joints',()=>{
 assert.notDeepEqual(PINBALL_TABLES.west.bumpers,PINBALL_TABLES.jungle.bumpers);
 assert.notDeepEqual(PINBALL_TABLES.west.ramps,PINBALL_TABLES.jungle.ramps);
 for(const theme of ['west','jungle']){
  const p=createPinballPhysics(theme);step(p,60,{left:true,right:true});
  let s=p.inspect();assert.ok(s.flippers[0].angle<-.5);assert.ok(s.flippers[1].angle>Math.PI+.5);
  step(p,60,{left:false,right:false});s=p.inspect();assert.ok(s.flippers[0].angle>.25);assert.ok(s.flippers[1].angle<Math.PI-.25);
  step(p,60,{left:true});s=p.inspect();assert.ok(s.flippers[0].angle<-.5);assert.ok(s.flippers[1].angle<Math.PI-.25);
 }
});
test('charged plunger gives energy and ball physically enters table in both themes',()=>{
 for(const theme of ['west','jungle']){
  const weak=createPinballPhysics(theme),strong=createPinballPhysics(theme);
  weak.serve();strong.serve();step(strong,15);assert.equal(strong.inspect().balls[0].waiting,true);
  weak.launch(0);strong.launch(1);assert.ok(strong.inspect().balls[0].vy<weak.inspect().balls[0].vy);
  step(strong,120);const b=strong.inspect().balls[0];assert.ok(b&&!b.waiting&&b.x<137&&b.y<160);
 }
});
test('physical solid bumper and bank impacts give score; target bank unlocks actual multiball',()=>{
 for(const theme of ['west','jungle']){
  const p=createPinballPhysics(theme);const [x,y,r]=PINBALL_TABLES[theme].bumpers[0];
  p.addBall(x,y-r-6,0,100);step(p,15);
  assert.ok(p.inspect().events.some(e=>e.type==='bumper'&&e.points>0),theme);
  for(const [tx,ty,angle] of PINBALL_TABLES[theme].targets){
   // Approach the actual exposed target face normal without changing score.
   const nx=-Math.sin(angle),ny=Math.cos(angle);
   p.addBall(tx-nx*8,ty-ny*8,nx*130,ny*130);step(p,22);
  }
  let s=p.inspect();assert.equal(s.events.some(e=>e.type==='bonus'),true,theme+JSON.stringify(s.events));assert.ok(s.multiball);
 }
});
test('flipper transfers energy to a real incoming ball (not a cosmetic animation)',()=>{
 for(const theme of ['west','jungle']){
  const p=createPinballPhysics(theme);p.addBall(59,175,0,95);step(p,16,{left:true});
  const s=p.inspect(),b=s.balls[0];assert.ok(s.events.some(e=>e.type==='flip-contact'),JSON.stringify(s));
  assert.ok(b.vy<0||Math.abs(b.vx)>50,JSON.stringify(s));
 }
});
test('three whole balls end a session; pause freezes; score retained through restart',()=>{
 for(const make of [createWildWestPinballGame,createJungleTemplePinballGame]){
  const g=make({highScore:42});assert.equal(g.getState().mode,'title');assert.equal(g.getState().startLabel,'NEW GAME');g.start();assert.equal(g.getState().balls,3);
  g.setPaused(true);let state=g.inspect();g.update(1,{y:1});assert.deepEqual(g.inspect(),state);g.setPaused(false);
  for(let i=0;i<12000&&g.getState().mode==='playing';i++){
    const s=g.inspect();const input=s.physics.balls.some(b=>b.waiting)?{y:i%60<30?1:0}:{};g.update(1/60,input);
  }
  assert.equal(g.getState().mode,'lost',g.inspect().theme);
  assert.equal(g.getState().balls,0);const score=g.getState().score;
  g.restart();assert.equal(g.getState().score,0);assert.equal(g.getState().highScore,Math.max(42,score));assert.equal(g.getState().balls,3);
 }
});
