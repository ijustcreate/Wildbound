import test from 'node:test';
import assert from 'node:assert/strict';
import {createWildboundRallyGame,RALLY_CARS,RALLY_TRACKS,RALLY_LAPS,rallyPoint,rallyInput,rallyCarContact,rallySurface} from '../src/felix-arcade-rally.mjs';
import {RALLY_CARS as ALL_RALLY_CARS,RALLY_CAR_ATLAS,drawRallyCar} from '../src/felix-arcade-rally-car-art.mjs';
import {LEGACY_COURSES,rallyBridgeLevel,sameRallyDeck} from '../src/felix-arcade-rally-courses.mjs';
import {nearestSample,wrappedDelta,normalizeAngle} from '../src/felix-arcade-rally-geometry.mjs';
const tick=(g,n,input={})=>{for(let i=0;i<n;i++)g.update(1/60,input)};
test('12 selectable cars, preserved 13-car world atlas and distinct handling',()=>{
 assert.equal(RALLY_CARS.length,12);assert.equal(new Set(RALLY_CARS.map(c=>c.id)).size,12);assert.equal(ALL_RALLY_CARS.length,13);
 assert.deepEqual(RALLY_CARS.map(c=>c.id),['court-car-0','court-car-1','court-car-2','court-car-3','court-car-4','pickup','pickup-red','time-machine','rv','maple-sundae','mystery-machine','hover-car']);
 assert.equal(RALLY_CARS.find(c=>c.id==='rv').native.h,208);assert.equal(RALLY_CARS.find(c=>c.id==='hover-car').native.w,60);
 assert.equal(new Set(RALLY_CARS.map(c=>JSON.stringify(c.stats))).size,12);
 assert.equal(RALLY_CAR_ATLAS.width,RALLY_CAR_ATLAS.cell*32);assert.equal(RALLY_CAR_ATLAS.height,RALLY_CAR_ATLAS.cell*13);
 const draws=[],ctx={save(){},restore(){},drawImage(...args){draws.push(args)}},atlas={width:RALLY_CAR_ATLAS.width,height:RALLY_CAR_ATLAS.height};
 for(const [i,c] of ALL_RALLY_CARS.entries())for(let h=0;h<32;h++){assert.equal(drawRallyCar(ctx,atlas,{id:c.id,x:0,y:0,heading:h/32*Math.PI*2}),true);assert.equal(draws.at(-1)[1],h*80);assert.equal(draws.at(-1)[2],i*80);}
 assert.equal(draws.length,416);
});
test('MIT track geometry generates wrapped closed splines and nearest progress',()=>{
 for(const tr of RALLY_TRACKS){assert.ok(tr.totalLength>1600);assert.equal(tr.samples.length,tr.points.length*34);const p=rallyPoint(tr,-12),q=rallyPoint(tr,tr.totalLength-12);assert.ok(Math.hypot(p.x-q.x,p.y-q.y)<1e-8);assert.ok(nearestSample(tr,p).distance<=5);assert.equal(wrappedDelta(tr.totalLength-5,5,tr.totalLength),10);}
});
test('title carousel selection of every car, track cycling, analog title inputs and X edge wrap',()=>{
 const g=createWildboundRallyGame();assert.equal(g.getState().mode,'title');
 for(let i=0;i<12;i++){assert.equal(g.selectCar(i),true);assert.equal(g.getState().selectedCar,RALLY_CARS[i].id);}
 g.cycleCar(1);assert.equal(g.getState().selectedCarIndex,0);g.update(.02,{x:1});assert.equal(g.getState().selectedCarIndex,1);g.update(.02,{x:1});assert.equal(g.getState().selectedCarIndex,1);g.update(.02,{});g.update(.02,{secondary:true});assert.equal(g.getState().selectedCarIndex,1);assert.equal(g.getState().trackIndex,1);g.update(.02,{secondary:true});assert.equal(g.getState().trackIndex,1);
 g.update(.02,{y:1});assert.equal(g.getState().selectedCarIndex,7);g.update(.02,{});g.update(.02,{x:-1});assert.equal(g.getState().selectedCarIndex,6);g.update(.02,{});g.update(.02,{x:-1});assert.equal(g.getState().selectedCarIndex,11);g.update(.02,{});g.update(.02,{y:-1});assert.equal(g.getState().selectedCarIndex,5);assert.equal(g.getState().trackIndex,1);g.selectTrack('ember');assert.equal(g.getState().trackIndex,2);g.cycleTrack(1);assert.equal(g.getState().trackIndex,3);g.selectTrack('sky');g.cycleTrack(1);assert.equal(g.getState().extended,true);g.cycleTrack(1);g.cycleTrack(1);g.cycleTrack(1);assert.equal(g.getState().cupMode,true);g.cycleTrack(1);assert.equal(g.getState().trackIndex,0);assert.equal(g.selectCar('no'),false);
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
test('each of 60 native car / track combos can complete all three valid laps',()=>{
 let wins=0,losses=0;
 for(let t=0;t<RALLY_TRACKS.length;t++)for(let c=0;c<12;c++){
  const g=createWildboundRallyGame({seed:42});g.selectCar(c);g.selectTrack(t);g.start();const s=drive(g,c);
  assert.equal(s.lap,RALLY_LAPS,JSON.stringify([RALLY_CARS[c].id,t,s.mode,s.lap]));assert.ok(s.finishTime>0&&s.finishTime<85);assert.ok(s.finishPosition>=1&&s.finishPosition<=4);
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
 const g=createWildboundRallyGame({seed:42,highScore:17000});g.selectCar('rv');g.selectTrack(2);g.start();tick(g,60*5,{fire:true});g.setPaused(true);const before=g.snapshot();tick(g,120,{fire:true,x:1});assert.deepEqual(g.snapshot(),before);g.setPaused(false);tick(g,10,{fire:true});assert.ok(g.getState().time>before.state.time);g.restart();assert.equal(g.getState().selectedCar,'rv');assert.equal(g.getState().trackIndex,2);assert.equal(g.getState().highScore,17000);assert.equal(g.getState().time,0);assert.equal(g.returnToTitle(),true);assert.equal(g.getState().mode,'title');assert.equal(g.selectCar(11),true);g.dispose();assert.equal(g.start(),false);assert.equal(g.update(.016),false);
});
test('same seed + inputs yields identical independent multiplayer state',()=>{
 const a=createWildboundRallyGame({seed:55}),b=createWildboundRallyGame({seed:55});a.selectCar(8);b.selectCar(8);a.start();b.start();for(let i=0;i<900;i++){const input={x:i%120<60?.3:-.3,fire:true,secondary:i%100<5};a.update(1/60,input);b.update(1/60,input);}assert.deepEqual(a.snapshot(),b.snapshot());
});

test('race resume restores physical progress, selection, score and deterministic updates, rejecting malformed saves',()=>{
 const a=createWildboundRallyGame({seed:777}),b=createWildboundRallyGame({seed:99});
 a.selectCar(5);a.selectTrack(1);a.start();tick(a,60*6,{fire:true,x:.12});
 const exported=JSON.parse(JSON.stringify(a.exportSave()));
 assert.equal(b.importSave(exported),true);assert.equal(b.getState().mode,'paused');
 assert.deepEqual(a.snapshot().player,b.snapshot().player);assert.deepEqual(a.snapshot().rivals,b.snapshot().rivals);
 b.setPaused(false);
 for(let i=0;i<400;i++){const input={fire:true,x:Math.sin(i/35)*.4,secondary:i%81<5};a.update(1/60,input);b.update(1/60,input)}
 assert.deepEqual(a.snapshot(),b.snapshot());
 assert.equal(b.importSave({...exported,player:{...exported.player,hint:1e9}}),false);
 const title=createWildboundRallyGame();title.selectCar(11);title.selectTrack(2);assert.ok(b.importSave(JSON.parse(JSON.stringify(title.exportSave()))));assert.equal(b.getState().mode,'title');assert.equal(b.getState().selectedCar,'hover-car');assert.equal(b.getState().trackIndex,2);
});

test('three biome hazards affect only a visible lane; draft reward requires a moving aligned rival',()=>{
 const positions=[[.28,-1,'gravel'],[.18,1,'gravel'],[.40,1,'gravel'],[.39,1,'leaves'],[.40,1,'ice']];
 for(let i=0;i<RALLY_TRACKS.length;i++){const t=RALLY_TRACKS[i],q=rallyPoint(t,positions[i][0]*t.totalLength),near=nearestSample(t,q),side=positions[i][1];assert.equal(rallySurface(t,near,q),'road');assert.equal(rallySurface(t,near,{x:q.x+q.normalX*t.width*.36*side,y:q.y+q.normalY*t.width*.36*side}),positions[i][2]);}
 const g=createWildboundRallyGame({seed:21});g.start();const snapshot=JSON.parse(JSON.stringify(g.exportSave())),p=snapshot.player;
 // Place the leader directly ahead and set the owner's draft meter near full
 // using a serialized scenario. A real game update must earn the rest.
 const tr=RALLY_TRACKS[0],pt=rallyPoint(tr,100),ahead=rallyPoint(tr,145);snapshot.countdown=0;
 Object.assign(p,{x:pt.x,y:pt.y,heading:pt.angle+Math.PI/2,speed:105,vx:Math.cos(pt.angle)*105,vy:Math.sin(pt.angle)*105,hint:pt.index,lastDistance:100,progress:100,draft:.97});
 const rival=snapshot.rivals[0];Object.assign(rival,{x:ahead.x,y:ahead.y,heading:ahead.angle+Math.PI/2,speed:105,vx:Math.cos(ahead.angle)*105,vy:Math.sin(ahead.angle)*105,hint:ahead.index,lastDistance:145,progress:145});
 assert.ok(g.importSave(snapshot));g.setPaused(false);g.update(1/60,{fire:true});assert.ok(g.getState().boost>0);
});

test('legacy 13-car garage and active Villa race migrate by stable identity, not shifted index',()=>{
 const a=createWildboundRallyGame(),b=createWildboundRallyGame();a.selectCar('rv');const original=a.exportSave();assert.equal(original.version,3);assert.ok(b.importSave({...original,version:1,selected:9}));assert.equal(b.getState().selectedCar,'rv');
 a.selectCar(0);a.start();tick(a,250,{fire:true});let old=a.exportSave();old={...old,version:1,selected:0,player:{...old.player,profile:'villa-car'}};const tr=LEGACY_COURSES[0];for(const [i,r] of [old.player,...old.rivals].entries()){const q=rallyPoint(tr,70+i*30);Object.assign(r,{x:q.x,y:q.y,hint:q.index,lastDistance:70+i*30,progress:70+i*30,heading:q.angle+Math.PI/2});}
 assert.ok(b.importSave(old));assert.equal(b.getState().selectedCar,'court-car-0');assert.equal(b.snapshot().player.profile,'court-car-0');assert.equal(b.snapshot().player.x,old.player.x);assert.equal(b.getState().mode,'paused');assert.equal(b.selectCar('villa-car'),false);
});

test('three-race circuit runs modern courses, persists between races, and keeps a stable competitor roster',()=>{
 let g=createWildboundRallyGame({seed:42});g.selectCar('court-car-0');assert.ok(g.selectTrack('cup'));assert.equal(g.getState().cupMode,true);g.start();let profiles=g.snapshot().rivals.map(r=>r.profile);
 for(let round=0;round<3;round++){
  assert.equal(g.getState().trackIndex,round);assert.equal(g.getState().cupRound,round+1);assert.deepEqual(g.snapshot().rivals.map(r=>r.profile),profiles);
  const result=drive(g,0);assert.equal(result.lap,3);assert.ok(result.finishPosition>=1&&result.finishPosition<=4);
  const save=g.exportSave();assert.equal(save.cup.results.length,round+1);assert.equal(save.cup.results[round].rows.length,4);assert.equal(result.cupStandings.length,4);
  const b=createWildboundRallyGame();assert.ok(b.importSave(save));assert.deepEqual(b.getState().cupStandings,g.getState().cupStandings);g=b;
  if(round<2){assert.equal(g.getState().resultAction,'NEXT RACE');g.restart();}
 }
 assert.equal(g.getState().resultTitle,'CUP RESULTS');assert.equal(g.getState().resultAction,'RACE AGAIN');g.restart();assert.equal(g.getState().cupRound,1);assert.equal(g.getState().trackIndex,0);
});

test('all five distinct themes and AI physically finish, including grade separated shadow crossing',()=>{
 assert.deepEqual(RALLY_TRACKS.map(t=>t.terrain),['forest','beach','desert','shadow','sky']);
 assert.equal(new Set(RALLY_TRACKS.map(t=>JSON.stringify(t.points))).size,5);
 for(let i=0;i<RALLY_TRACKS.length;i++){const g=createWildboundRallyGame({seed:42});g.selectTrack(i);g.start();tick(g,60*100);assert(g.snapshot().rivals.every(r=>r.laps===3&&r.finishTime>0),RALLY_TRACKS[i].name);assert.equal(g.getState().mode,'playing');}
 const t=RALLY_TRACKS[3],a=t.samples[2*34],b=t.samples[8*34];assert(Math.hypot(a.x-b.x,a.y-b.y)<.01);assert.equal(rallyBridgeLevel(t,{hint:a.index}),1);assert.equal(rallyBridgeLevel(t,{hint:b.index}),0);assert(!sameRallyDeck(t,{hint:a.index},{hint:b.index}));
 const g=createWildboundRallyGame({seed:42});g.selectTrack('shadow');g.start();const d=g.exportSave();d.countdown=0;for(const [r,q] of [[d.player,a],[d.rivals[0],b]])Object.assign(r,{x:q.x,y:q.y,hint:q.index,heading:q.angle+Math.PI/2,lastDistance:q.distance,progress:q.distance,vx:0,vy:0,speed:0});
 assert(g.importSave(d));g.setPaused(false);g.update(1/60,{});assert.equal(g.getState().collisions,0);assert(Math.abs(g.snapshot().player.hint-a.index)<4);
});
test('forest mud gap matches actual central contact and has two dry side lanes',()=>{
 const t=RALLY_TRACKS[0],q=rallyPoint(t,.57*t.totalLength),near=nearestSample(t,q);assert.equal(rallySurface(t,near,q),'mud');
 for(const side of [-1,1])assert.equal(rallySurface(t,near,{x:q.x+q.normalX*t.width*.43*side,y:q.y+q.normalY*t.width*.43*side}),'road');
});
test('legacy version two active race retains original road and exact car coordinates while new races use new geometry',()=>{
 const g=createWildboundRallyGame({seed:42});g.selectTrack(1);g.start();const d=g.exportSave(),old=LEGACY_COURSES[1];
 d.version=2;delete d.legacyCourse;
 for(const [i,r] of [d.player,...d.rivals].entries()){const q=rallyPoint(old,100+i*40);Object.assign(r,{x:q.x,y:q.y,hint:q.index,lastDistance:100+i*40,progress:100+i*40,heading:q.angle+Math.PI/2});}
 const restored=createWildboundRallyGame();assert(restored.importSave(d));assert.equal(restored.snapshot().track.name,'FROST PASS');assert.equal(restored.snapshot().player.x,d.player.x);assert(restored.exportSave().legacyCourse);
 assert(restored.restart());assert.equal(restored.snapshot().track.name,'TIDELINE BEACH');
});
