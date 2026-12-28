import test from 'node:test';
import assert from 'node:assert/strict';
import {createWildboundRallyGame,RALLY_CARS,RALLY_TRACKS,RALLY_SELECTABLE_TRACKS,rallyPoint,rallySurface} from '../src/felix-arcade-rally.mjs';
import {RALLY_EXTENDED_COURSES} from '../src/felix-arcade-rally-courses.mjs';
import {rallyWorld,constrainRallyFence,rallyLandscape,RALLY_WORLD} from '../src/felix-arcade-rally-environment.mjs';
import {RALLY_BOOST_ZONES,rallyBoostZone,rallyBoostSide} from '../src/felix-arcade-rally-contact-gates.mjs';
import {nearestSample,wrappedDelta,normalizeAngle} from '../src/felix-arcade-rally-geometry.mjs';
test('three authored extended maps preserve normal route footprint, lane width and independent closed road',()=>{
 assert.equal(RALLY_TRACKS.length,5);assert.equal(RALLY_SELECTABLE_TRACKS.length,8);
 for(const [i,t] of RALLY_EXTENDED_COURSES.entries()){
  const base=RALLY_TRACKS[i],world=rallyWorld(t);assert.ok(t.totalLength/base.totalLength>1.8&&t.totalLength/base.totalLength<2.3,t.id);assert.equal(t.width,base.width);
  assert.ok(world.width*world.height>RALLY_WORLD.width*RALLY_WORLD.height*2);assert.ok(t.samples.every(p=>p.x>world.left+t.width/2&&p.x<world.right-t.width/2&&p.y>world.top+t.width/2&&p.y<world.bottom-t.width/2));
  let separation=Infinity;for(const a of t.samples)for(const b of t.samples)if(Math.abs(wrappedDelta(a.distance,b.distance,t.totalLength))>220)separation=Math.min(separation,Math.hypot(a.x-b.x,a.y-b.y));assert.ok(separation>t.width,t.id+' '+separation);
  const landscape=rallyLandscape(t,42);assert.ok(landscape.trees.length>0&&landscape.trees.some(o=>o.x>RALLY_WORLD.right));assert.ok(landscape.trees.every(o=>nearestSample(t,o).distance>t.width*.5+30));
  const r={x:world.right+20,y:world.height*.5,vx:100,vy:0,heading:Math.PI/2};assert.ok(constrainRallyFence(r,RALLY_CARS[0],world));assert.ok(r.x>RALLY_WORLD.right&&r.x<world.right);
  for(const [j,z] of RALLY_BOOST_ZONES[t.id].entries()){const q=rallyPoint(t,(z.from+z.to)/2*t.totalLength),near=nearestSample(t,q),side=rallyBoostSide(j);assert.equal(rallyBoostZone(t,near,{x:q.x+q.normalX*t.width*.3*side,y:q.y+q.normalY*t.width*.3*side,radius:9}),j);assert.equal(rallyBoostZone(t,near,{x:q.x-q.normalX*t.width*.3*side,y:q.y-q.normalY*t.width*.3*side,radius:9}),-1);}
 }
});
test('course IDs persist at actual positions outside old map and reject mismatch / no ID; old save remains compatible',()=>{
 const g=createWildboundRallyGame({seed:42}),next=createWildboundRallyGame();
 for(const t of RALLY_EXTENDED_COURSES){
  assert.ok(g.selectTrack(t.id));g.start();const s=g.exportSave(),q=t.samples.find(p=>p.x>1000);s.countdown=0;Object.assign(s.player,{x:q.x,y:q.y,hint:q.index,lastDistance:q.distance,progress:q.distance,heading:q.angle+Math.PI/2});s.camX=q.x;s.camY=q.y;
  assert.ok(next.importSave(s));assert.equal(next.getState().courseId,t.id);assert.equal(next.snapshot().player.x,q.x);assert.equal(next.importSave({...s,courseId:'maple'}),false);const old={...s};delete old.courseId;assert.equal(next.importSave(old),false);g.returnToTitle();
 }
 g.selectTrack('maple');g.start();const old=g.exportSave();delete old.courseId;assert.ok(next.importSave(old));
});
test('each extended track completes all three laps with observation-only steering, rival AI also finishes',()=>{
 for(const [i,t] of RALLY_EXTENDED_COURSES.entries()){
  const g=createWildboundRallyGame({seed:42}),carIndex=i===2?5:0;g.selectCar(carIndex);g.selectTrack(t.id);g.start();
  for(let f=0;f<60*260&&g.getState().mode==='playing';f++){
   const {player:p,track}=g.snapshot(),s=track.samples[p.hint],aim=rallyPoint(track,s.distance+24+p.speed*.23),err=normalizeAngle(Math.atan2(aim.y-p.y,aim.x-p.x)+Math.PI/2-p.heading),bend=Math.abs(normalizeAngle(aim.angle-s.angle)),speed=RALLY_CARS[carIndex].stats.speed*(1-bend*.67),brake=p.speed>speed+12||Math.abs(err)>1&&p.speed>70;
   g.update(1/60,{x:Math.max(-1,Math.min(1,err*2.5)),fire:!brake,secondary:brake});
  }
  const r=g.getState();console.log(t.id,r.lap,r.finishTime,r.finishPosition,r.mode);assert.equal(r.lap,3,t.id);assert.ok(r.finishTime>0&&r.finishTime<230,t.id);
  const ai=createWildboundRallyGame({seed:42});ai.selectTrack(t.id);ai.start();for(let k=0;k<60*215;k++)ai.update(1/60);assert.ok(ai.snapshot().rivals.every(r=>r.laps===3&&r.finishTime>0),t.id);
 }
});
