import test from 'node:test';
import assert from 'node:assert/strict';
import {createWildboundRallyGame,RALLY_CARS,RALLY_TRACKS,RALLY_LAPS,rallyPoint,rallyInput,rallyCarContact} from '../src/felix-arcade-rally.mjs';
import {RALLY_CAR_ATLAS,drawRallyCar} from '../src/felix-arcade-rally-car-art.mjs';
import {nearestSample,wrappedDelta,normalizeAngle} from '../src/felix-arcade-rally-geometry.mjs';
const tick=(g,n,input={})=>{for(let i=0;i<n;i++)g.update(1/60,input)};
test('all 13 current cars, native dimensions, distinct tuning and 416-pose atlas contract',()=>{
 assert.equal(RALLY_CARS.length,13);assert.equal(new Set(RALLY_CARS.map(c=>c.id)).size,13);
 assert.deepEqual(RALLY_CARS.map(c=>c.id),['villa-car','court-car-0','court-car-1','court-car-2','court-car-3','court-car-4','pickup','pickup-red','time-machine','rv','maple-sundae','mystery-machine','hover-car']);
 assert.equal(RALLY_CARS.find(c=>c.id==='rv').native.h,208);assert.equal(RALLY_CARS.find(c=>c.id==='hover-car').native.w,60);
 assert.equal(new Set(RALLY_CARS.map(c=>JSON.stringify(c.stats))).size,13);
 assert.equal(RALLY_CAR_ATLAS.width,RALLY_CAR_ATLAS.cell*32);assert.equal(RALLY_CAR_ATLAS.height,RALLY_CAR_ATLAS.cell*13);
 const draws=[],ctx={save(){},restore(){},drawImage(...args){draws.push(args)}},atlas={width:RALLY_CAR_ATLAS.width,height:RALLY_CAR_ATLAS.height};
 for(const [i,c] of RALLY_CARS.entries())for(let h=0;h<32;h++){assert.equal(drawRallyCar(ctx,atlas,{id:c.id,x:0,y:0,heading:h/32*Math.PI*2}),true);assert.equal(draws.at(-1)[1],h*80);assert.equal(draws.at(-1)[2],i*80);}
 assert.equal(draws.length,416);
});
test('MIT track geometry generates wrapped closed splines and nearest progress',()=>{
 for(const tr of RALLY_TRACKS){assert.ok(tr.totalLength>1600);assert.equal(tr.samples.length,tr.points.length*34);const p=rallyPoint(tr,-12),q=rallyPoint(tr,tr.totalLength-12);assert.ok(Math.hypot(p.x-q.x,p.y-q.y)<1e-8);assert.ok(nearestSample(tr,p).distance<=5);assert.equal(wrappedDelta(tr.totalLength-5,5,tr.totalLength),10);}
});
test('title carousel selection of every car, track cycling, analog title inputs and X edge wrap',()=>{
 const g=createWildboundRallyGame();assert.equal(g.getState().mode,'title');
 for(let i=0;i<13;i++){assert.equal(g.selectCar(i),true);assert.equal(g.getState().selectedCar,RALLY_CARS[i].id);}
 g.cycleCar(1);assert.equal(g.getState().selectedCarIndex,0);g.update(.02,{x:1});assert.equal(g.getState().selectedCarIndex,1);g.update(.02,{x:1});assert.equal(g.getState().selectedCarIndex,1);g.update(.02,{});g.update(.02,{secondary:true});assert.equal(g.getState().selectedCarIndex,2);g.update(.02,{secondary:true});assert.equal(g.getState().selectedCarIndex,2);
 g.update(.02,{y:1});assert.equal(g.getState().trackIndex,1);g.selectTrack('ember');assert.equal(g.getState().trackIndex,2);g.cycleTrack(1);assert.equal(g.getState().trackIndex,0);assert.equal(g.selectCar('no'),false);
});
test('native chassis SAT rejects false overlap and separates real front/rear impacts',()=>{
 const a={profile:'rv',x:0,y:0,heading:0};
 assert.equal(rallyCarContact(a,{profile:'villa-car',x:40,y:0,heading:0}),null);
 assert.ok(rallyCarContact(a,{profile:'villa-car',x:0,y:24,heading:0}).overlap>0);
 assert.equal(rallyCarContact(a,{profile:'villa-car',x:0,y:60,heading:0}),null);
});
test('controller controls, countdown, actual held throttle and brake, steering/slip',()=>{
 assert.deepEqual(rallyInput({x:1.5,y:-.6}),{steer:1,gas:.6,brake:0});
 assert.equal(rallyInput({fire:true,secondary:true}).brake,1);
 assert.deepEqual(rallyInput({x:NaN,y:Infinity}),{steer:0,gas:0,brake:0});
 const g=createWildboundRallyGame({seed:9});g.start();const p=g.snapshot().player;tick(g,100,{fire:true});assert.equal(g.snapshot().player.x,p.x);assert.equal(g.getState().time,0);
 tick(g,120,{fire:true});assert.ok(g.getState().speed>20);const v=g.getState().speed,heading=g.snapshot().player.heading;tick(g,12,{x:1,secondary:true});assert.ok(g.getState().speed<v);assert.notEqual(g.snapshot().player.heading,heading);assert.ok(g.snapshot().player.drift>0);
});
function drive(g,carIndex,limit=60*155,pace=1){
 for(let frame=0;frame<limit&&g.getState().mode==='playing';frame++){
  const {player:p,track:t}=g.snapshot();const s=t.samples[p.hint],aim=rallyPoint(t,s.distance+24+p.speed*.23);
  const err=normalizeAngle(Math.atan2(aim.y-p.y,aim.x-p.x)+Math.PI/2-p.heading);
  const bend=Math.abs(normalizeAngle(aim.angle-s.angle)),speed=RALLY_CARS[carIndex].stats.speed*(1-bend*.67)*pace;
  const steer=Math.max(-1,Math.min(1,err*2.5)),brake=p.speed>speed+12||Math.abs(err)>1&&p.speed>70;
  g.update(1/60,{x:steer,fire:!brake,secondary:brake});
 }
 return g.getState();
}
test('each of 39 native car / track combos can complete all three valid laps',()=>{
 let wins=0,losses=0;
 for(let t=0;t<3;t++)for(let c=0;c<13;c++){
  const g=createWildboundRallyGame({seed:42});g.selectCar(c);g.selectTrack(t);g.start();const s=drive(g,c);
  assert.equal(s.lap,RALLY_LAPS,JSON.stringify([RALLY_CARS[c].id,t,s.mode,s.lap]));assert.ok(s.finishTime>0&&s.finishTime<60);assert.ok(s.finishPosition>=1&&s.finishPosition<=4);
  if(s.mode==='won')wins++;else if(s.mode==='lost')losses++;
 }
 assert.ok(wins>=30);
 const slow=createWildboundRallyGame({seed:42});slow.start();const loss=drive(slow,0,60*155,.52);assert.equal(loss.mode,"lost");assert.equal(loss.lap,3);assert.ok(loss.finishPosition>1);
});
test('checkpoint protection rejects straight-line shortcut attempts and idle times out',()=>{
 const g=createWildboundRallyGame({rules:{timeout:10}});g.start();tick(g,60*14,{fire:true,x:0});const s=g.getState();assert.equal(s.lap,0);assert.notEqual(s.mode,'won');assert.ok(s.collisions>0&&s.penalty>0);
 const h=createWildboundRallyGame({rules:{timeout:10}});h.start();tick(h,60*14);assert.equal(h.getState().mode,'lost');assert.equal(h.getState().lap,0);
});
test('pause halts physics/clock, restart retains record and selection, return to title',()=>{
 const g=createWildboundRallyGame({seed:42,highScore:17000});g.selectCar(9);g.selectTrack(2);g.start();tick(g,60*5,{fire:true});g.setPaused(true);const before=g.snapshot();tick(g,120,{fire:true,x:1});assert.deepEqual(g.snapshot(),before);g.setPaused(false);tick(g,10,{fire:true});assert.ok(g.getState().time>before.state.time);g.restart();assert.equal(g.getState().selectedCar,'rv');assert.equal(g.getState().trackIndex,2);assert.equal(g.getState().highScore,17000);assert.equal(g.getState().time,0);assert.equal(g.returnToTitle(),true);assert.equal(g.getState().mode,'title');assert.equal(g.selectCar(12),true);g.dispose();assert.equal(g.start(),false);assert.equal(g.update(.016),false);
});
test('same seed + inputs yields identical independent multiplayer state',()=>{
 const a=createWildboundRallyGame({seed:55}),b=createWildboundRallyGame({seed:55});a.selectCar(8);b.selectCar(8);a.start();b.start();for(let i=0;i<900;i++){const input={x:i%120<60?.3:-.3,fire:true,secondary:i%100<5};a.update(1/60,input);b.update(1/60,input);}assert.deepEqual(a.snapshot(),b.snapshot());
});
