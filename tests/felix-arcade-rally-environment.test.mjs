import test from 'node:test';
import assert from 'node:assert/strict';
import {createWildboundRallyGame,RALLY_CARS,RALLY_TRACKS,rallyPoint,rallySurface,rallyBoostAt} from '../src/felix-arcade-rally.mjs';
import {rallyLandscape,RALLY_WORLD,rallyChassis,rallyTreeContact,constrainRallyFence} from '../src/felix-arcade-rally-environment.mjs';
import {nearestSample} from '../src/felix-arcade-rally-geometry.mjs';
const tick=(g,n,input={})=>{for(let i=0;i<n;i++)g.update(1/60,input)};
const signed=r=>r.vx*Math.sin(r.heading)-r.vy*Math.cos(r.heading);
const start=(track=0)=>{const g=createWildboundRallyGame({seed:42});g.selectTrack(track);g.start();return g;};
function fixture(g,changes={}){const d=g.exportSave();d.countdown=0;Object.assign(d.player,changes);for(const [i,r] of d.rivals.entries()){r.finishTime=12+i;r.laps=3;r.nextGate=1;r.earnedGate=12;r.finishPosition=i+1;}
 d.finishers=d.rivals.map(r=>r.driver);return d;}
function restore(g,d){assert.ok(g.importSave(d));g.setPaused(false);return g;}
function atTrack(tr,u,lane=0,speed=70,backwards=false){
 const p=rallyPoint(tr,u),x=p.x+p.normalX*lane,y=p.y+p.normalY*lane,near=nearestSample(tr,{x,y});
 return {x,y,heading:p.angle+Math.PI/2,vx:Math.cos(p.angle)*speed*(backwards?-1:1),vy:Math.sin(p.angle)*speed*(backwards?-1:1),speed,hint:near.index,lastDistance:near.sample.distance};
}
test('each seeded biome has a bounded deterministic native forest clear of every drivable lane',()=>{
 for(const tr of RALLY_TRACKS){
  const a=rallyLandscape(tr,42),b=rallyLandscape(tr,42);assert.deepEqual(a,b);assert.notDeepEqual(a,rallyLandscape(tr,43));assert.ok(a.trees.length>=32&&a.trees.length<=96);
  assert.ok(a.trees.every((t,i)=>t.id===i&&nearestSample(tr,t).distance>tr.width*.5+33&&t.x>RALLY_WORLD.left&&t.x<RALLY_WORLD.right&&t.y>RALLY_WORLD.top&&t.y<RALLY_WORLD.bottom));
  assert.ok(a.plants.length>100);
 }
});
test('four outer rails physically contain all twelve chassis at all eight test headings',()=>{
 for(const h of RALLY_CARS)for(let i=0;i<8;i++){const heading=i*Math.PI/4,q=rallyChassis(h,heading),r={heading,x:RALLY_WORLD.right+4,y:RALLY_WORLD.bottom+4,vx:70,vy:60};
  assert.ok(constrainRallyFence(r,h));assert.ok(r.x+q.extentX<=RALLY_WORLD.right+1e-7&&r.y+q.extentY<=RALLY_WORLD.bottom+1e-7);assert.ok(r.vx<=0&&r.vy<=0);
 }
});
test('holding player X brakes all the way to zero then actually reverses; backing steering naturally flips; down brake does not reverse',()=>{
 const g=start(),tr=RALLY_TRACKS[0];restore(g,fixture(g,atTrack(tr,30,0,80)));
 const before=g.snapshot().player;let stopped=false,reverse=false,firstReverse=-1;
 for(let i=0;i<160;i++){g.update(1/60,{secondary:true});const p=g.snapshot().player;if(Math.abs(signed(p))<3)stopped=true;if(signed(p)<-2){firstReverse=i;reverse=true;break;}}
 assert.ok(stopped&&reverse&&firstReverse>5);assert.equal(g.getState().reversing,true);
 const p=g.snapshot().player,heading=p.heading;tick(g,10,{x:1,secondary:true});const aft=g.snapshot().player;assert.ok(aft.heading<heading-0.02,'backing right steering turns body left');
 restore(g,fixture(g,atTrack(tr,30,0,40)));tick(g,100,{y:1});assert.ok(signed(g.snapshot().player)>=-.001);
 const d=fixture(g,atTrack(tr,30,0,80));d.rivals[0].finishTime=null;Object.assign(d.rivals[0],atTrack(tr,400,0,115));restore(g,d);tick(g,100,{secondary:true});assert.ok(signed(g.snapshot().rivals[0])>=-.001,'AI brake never engages reverse');
});
test('a real chassis impact breaks one native tree, keeps fall direction and id, and restores the landscape across checkpoint',()=>{
 const g=start(),tr=RALLY_TRACKS[0],p=RALLY_CARS[0],q=rallyChassis(p,Math.PI/2);
 const layout=rallyLandscape(tr,42),tree=layout.trees.find(t=>t.x>RALLY_WORLD.left+50&&t.x<RALLY_WORLD.right-40&&t.y>RALLY_WORLD.top+35&&t.y<RALLY_WORLD.bottom-35&&nearestSample(tr,t).distance>tr.width*.5+49&&layout.trees.every(o=>o===t||Math.hypot(o.x-(t.x-q.halfLength-t.radius-1),o.y-t.y)>25));assert.ok(tree);
 const x=tree.x-q.halfLength-tree.radius-.6,y=tree.y,near=nearestSample(tr,{x,y});
 const data=fixture(g,{x,y,heading:Math.PI/2,vx:88,vy:0,speed:88,hint:near.index,lastDistance:near.sample.distance});restore(g,data);
 assert.equal(g.snapshot().fallenTrees.length,0);tick(g,4,{fire:true});const fallen=g.snapshot().fallenTrees.find(f=>f.id===tree.id);
 assert.ok(fallen,'actual physics impact must fell rooted tree');assert.ok(fallen.dx>.9&&Math.abs(fallen.dy)<.1);assert.ok(fallen.at>0);assert.equal(g.getState().collisions,1);
 const save=JSON.parse(JSON.stringify(g.exportSave())),copy=start();assert.ok(copy.importSave(save));assert.deepEqual(copy.snapshot().fallenTrees,g.snapshot().fallenTrees);copy.setPaused(false);tick(copy,35,{fire:true});assert.equal(copy.snapshot().fallenTrees.filter(t=>t.id===tree.id).length,1);
});
test('a real impact at the visible outside fence penalizes and prevents escape, no invisible recovery teleports player',()=>{
 const g=start(),tr=RALLY_TRACKS[0],h=RALLY_CARS[0],q=rallyChassis(h,Math.PI/2),x=RALLY_WORLD.right-q.extentX-1,y=300,n=nearestSample(tr,{x,y});
 restore(g,fixture(g,{x,y,heading:Math.PI/2,vx:90,vy:0,speed:90,hint:n.index,lastDistance:n.sample.distance}));
 tick(g,8,{fire:true});const s=g.snapshot();assert.ok(s.player.x+rallyChassis(h,s.player.heading).extentX<=RALLY_WORLD.right+1e-7);assert.ok(s.state.penalty>=.4);assert.ok(s.state.collisions>=1);
});
test('visible boost strip accelerates actual chassis and mud is an elliptical tire surface, not a wall',()=>{
 const tr=RALLY_TRACKS[0],g=start(),u=.095*tr.totalLength,point=rallyPoint(tr,u),near=nearestSample(tr,point);assert.ok(rallyBoostAt(tr,near,point));
 restore(g,fixture(g,atTrack(tr,u,0,55)));tick(g,1,{});assert.ok(g.getState().boost>0,'physical trigger');assert.ok(g.getState().speed>=60,'actual speed impulse');
 const mud=rallyPoint(tr,.43*tr.totalLength),n=nearestSample(tr,mud),lane={x:mud.x+mud.normalX*tr.width*.31,y:mud.y+mud.normalY*tr.width*.31};
 assert.equal(rallySurface(tr,n,lane),'mud');assert.notEqual(rallySurface(tr,n,mud),'mud');
 restore(g,fixture(g,atTrack(tr,.43*tr.totalLength,tr.width*.31,55)));tick(g,2,{fire:true});assert.equal(g.getState().surface,'mud');
});
test('reverse crossing rolls a checkpoint back without duplicate score; valid third lap with penalties resolves instantly after rivals',()=>{
 const tr=RALLY_TRACKS[0],g=start(),cp=tr.totalLength/4;
 let d=fixture(g,{...atTrack(tr,cp+8,0,44,true),nextGate:2,earnedGate:1,progress:cp+8});d.score=400;restore(g,d);tick(g,35,{secondary:true});let p=g.snapshot().player;
 assert.equal(p.nextGate,1);assert.equal(g.getState().score,400);
 // Re-enter the same gate forward using the actual physics and earned gate.
 d=g.exportSave();Object.assign(d.player,atTrack(tr,cp-8,0,45));restore(g,d);tick(g,40,{fire:true});assert.equal(g.snapshot().player.nextGate,2);assert.equal(g.getState().score,400,'no score farming by recrossing');
 d=fixture(g,{...atTrack(tr,tr.totalLength-8,0,70),laps:2,nextGate:4,earnedGate:11,progress:tr.totalLength*3-8,penalty:35,lastLap:30});d.time=75;restore(g,d);
 for(let i=0;i<30&&g.getState().mode==='playing';i++)g.update(1/60,{fire:true});
 assert.equal(g.getState().lap,3);assert.equal(g.getState().mode,'lost');assert.equal(g.getState().finishPosition,4);assert.ok(g.getState().finishTime-g.getState().time>34);assert.notEqual(g.getState().notice,'CHECKING FINAL TIME');
 const slow=start();d=fixture(slow,atTrack(tr,90,0,0));d.time=151;restore(slow,d);tick(slow,3,{});assert.equal(slow.getState().mode,'playing','default race does not expire when rivals have already finished');
});


test('native skids leave paired bounded marks for hard braking and CPU drift; then fade',()=>{
 const g=start(),tr=RALLY_TRACKS[0];
 const d=fixture(g,atTrack(tr,40,0,175));const ai=d.rivals[0];Object.assign(ai,atTrack(tr,330,0,225),{finishTime:null,finishPosition:0,laps:0,earnedGate:0,phase:'race'});
 // A high crosswise velocity produces visible slipping even while steering.
 const q=rallyPoint(tr,330);ai.vx=Math.cos(q.angle)*140+q.normalX*75;ai.vy=Math.sin(q.angle)*140+q.normalY*75;ai.speed=Math.hypot(ai.vx,ai.vy);d.finishers=d.finishers.filter(v=>v!==ai.driver);
 restore(g,d);tick(g,13,{secondary:true});const marks=g.getSkidMarks();
 assert.ok(marks.some(m=>m.driver==='YOU'),'straight hard braking leaves player tire marks');
 assert.ok(marks.some(m=>m.driver===ai.driver),'CPU slipping/braking also leaves tire marks');
 assert.ok(marks.length<=220&&marks.every(m=>m.life>0&&m.life<=1.25));
 const old=marks[0];tick(g,85,{});assert.ok(!g.getSkidMarks().some(m=>m.driver===old.driver&&m.a.x===old.a.x&&m.a.y===old.a.y),'original mark fades out in bounded lifetime');restore(g,fixture(start(),atTrack(tr,40,0,0)));tick(g,95,{});assert.equal(g.getSkidMarks().length,0,'marks reset on restore and stationary cars leave none');
});

test('ordinary off-road cap is lower than former 54 percent; pickup keeps a modest off-road advantage',()=>{
 const tr=RALLY_TRACKS[0],measure=(profile,lane)=>{
  const g=createWildboundRallyGame({seed:42});g.selectCar(profile);g.start();
  restore(g,fixture(g,atTrack(tr,tr.totalLength*.135,lane,75)));tick(g,42,{fire:true});
  const state=g.getState();assert.equal(state.collisions,0);assert.equal(state.boost,0);return state;
 };
 const sedan=measure('court-car-0',tr.width*.63),pickup=measure('pickup',tr.width*.63);
 const sedanRoad=measure('court-car-0',0),pickupRoad=measure('pickup',0);
 assert(sedan.offroad&&pickup.offroad&&!sedanRoad.offroad&&!pickupRoad.offroad);
 assert(sedan.speed<99&&pickup.speed<108,'old measured caps 104.22/113.42');
 assert(pickup.speed>sedan.speed*1.05&&pickup.speed<sedan.speed*1.18);
 assert(sedanRoad.speed>140&&pickupRoad.speed>130&&sedanRoad.speed>pickupRoad.speed);
});
