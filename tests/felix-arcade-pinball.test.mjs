import test from 'node:test';
import assert from 'node:assert/strict';
import {createPinballPhysics,PINBALL_TABLES} from '../src/felix-arcade-pinball-physics.mjs';
import {createWildWestPinballGame,createJungleTemplePinballGame} from '../src/felix-arcade-pinball.mjs';
import {mapCabinetPlayInput,cabinetPlayVector,cabinetActionLabel,cabinetSecondaryLabel} from '../src/felix-arcade-cabinet-input.mjs';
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

test('both actual flippers snap up in 75ms, settle with no overshoot and return naturally',()=>{
 for(const theme of ['west','jungle']) {
  const p=createPinballPhysics(theme),read=()=>p.inspect().flippers;
  step(p,2,{left:true,right:true});
  assert.ok(read()[0].angle<.24&&read()[1].angle>Math.PI-.24,'first 16.7ms responds');
  step(p,7,{left:true,right:true});
  assert.ok(Math.abs(read()[0].angle+.62)<.03&&Math.abs(read()[1].angle-(Math.PI+.62))<.04,'75ms full stroke');
  step(p,30,{left:true,right:true});
  assert.ok(Math.abs(read()[0].angle+.62)<.005&&Math.abs(read()[1].angle-(Math.PI+.62))<.005,'hold at physical stop');
  step(p,12);
  assert.ok(Math.abs(read()[0].angle-.35)<.015&&Math.abs(read()[1].angle-(Math.PI-.35))<.015,'100ms natural return');
  assert.equal(p.inspect().events.filter(e=>e.type==='flipper').length,2,'held inputs do not retrigger coil');
 }
});
test('one 120Hz tap kicks a real incoming ball hard on both sides; passive flippers do not boost',()=>{
 for(const theme of ['west','jungle'])for(const left of [true,false]){
  const active=createPinballPhysics(theme),passive=createPinballPhysics(theme);
  const x=left?59:85;active.addBall(x,175,0,95);passive.addBall(x,175,0,95);
  let strongest=0,passiveStrongest=0;
  for(let i=0;i<16;i++){
   active.step(i===0?{left,right:!left}:{});passive.step();
   strongest=Math.min(strongest,active.inspect().balls[0]?.vy??0);
   passiveStrongest=Math.min(passiveStrongest,passive.inspect().balls[0]?.vy??0);
  }
  assert.ok(active.inspect().events.some(e=>e.type==='flip-contact'),theme);
  assert.ok(strongest<-350,theme+' physical launch '+strongest);
  assert.ok(Math.abs(strongest)>3*Math.abs(passiveStrongest),theme+' passive vs powered '+passiveStrongest+' / '+strongest);
  assert.equal(active.inspect().events.filter(e=>e.type==='flipper').length,1);
 }
});
test('sub-physics-step tap is latched; same input directions and simultaneous faces on both themes',()=>{
 for(const make of [createWildWestPinballGame,createJungleTemplePinballGame]){
  const g=make();g.start();g.update(.002,{fire:true});g.update(.01,{});
  assert.ok(g.inspect().physics.flippers[0].angle<.34);assert.equal(g.inspect().physics.flippers[1].held,false);
  for(let i=0;i<5;i++)g.update(1/60,{});
  assert.ok(g.inspect().physics.flippers[0].angle<-.5,'minimum stroke reached peak before release');
 }
});

test('pinball controller remap changes only this cabinet and both held buttons remain independent',()=>{
 const config={pinball:true,action:'LEFT FLIPPER',secondary:'RIGHT FLIPPER'},zero={x:0,y:0};
 assert.equal(cabinetActionLabel(config,'pad:0'),'RIGHT FLIPPER');
 assert.equal(cabinetSecondaryLabel(config,'pad:0'),'LEFT FLIPPER');
 assert.equal(cabinetActionLabel(config,'keyboard'),'LEFT FLIPPER');
 assert.deepEqual(cabinetPlayVector(config,'pad:0',zero,{x:-.9,y:.1},zero),{x:.9,y:.1});
 assert.deepEqual(cabinetPlayVector(config,'pad:0',zero,zero,{x:-.9,y:.1}),{x:-.9,y:.1});
 assert.deepEqual(cabinetPlayVector(config,'keyboard',{x:-1,y:0},zero,zero),{x:-1,y:0});
 const raw={action:true,fire:true,secondary:false};
 assert.equal(mapCabinetPlayInput({fire:true},raw,'pad:0'),raw);
 assert.equal(mapCabinetPlayInput(config,raw,'keyboard'),raw);
 for(const make of [createWildWestPinballGame,createJungleTemplePinballGame]){
  for(const input of [raw,{action:false,fire:false,secondary:true},{action:true,fire:true,secondary:true}]){
   const a=make(),b=make();a.start();b.start();
   const mapped=mapCabinetPlayInput(config,input,'pad:0');
   for(let i=0;i<5;i++){a.update(1/60,mapped);b.update(1/60,mapCabinetPlayInput(config,input,'keyboard'));}
   const aa=a.inspect().physics.flippers,bb=b.inspect().physics.flippers;
   assert.deepEqual(aa.map(f=>f.held),bb.map(f=>f.held).reverse());
  }
 }
});
