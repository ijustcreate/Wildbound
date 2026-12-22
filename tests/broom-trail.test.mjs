import test from 'node:test';
import assert from 'node:assert/strict';
import {broomTrailParticles,tickBroomTrails,BROOM_TRAIL_STYLES} from '../src/broom-trail.mjs';
const fixture=(type='flying_broom')=>{
 const p={id:1,x:500,y:500,hp:100,faceX:1,faceY:0,jumpHeight:38,broomMount:{item:{type}}};
 const g={phase:'play',terrain:[],time:0,players:[p]};
 const step=(x=3.5,y=0)=>{p.x+=x;p.y+=y;g.time+=1/60;tickBroomTrails(g,1/60);};
 return {g,p,step};
};
test('all brooms leave bounded world-space stars that stay behind through turns and fade at rest',()=>{
 for(const type of Object.keys(BROOM_TRAIL_STYLES)){
  const {g,p,step}=fixture(type);
  for(let i=0;i<50;i++)step();
  const particles=broomTrailParticles(g),old=particles[0],point=[old.x,old.y];
  assert.ok(particles.length>10&&particles.length<=96);
  assert.ok(particles.every(q=>q.x<p.x&&q.y<p.y-20));
  assert.ok(particles.every(q=>BROOM_TRAIL_STYLES[type].colors.includes(q.color)));
  p.faceX=0;p.faceY=1;step(0,4);
  assert.deepEqual([old.x,old.y],point);
  for(let i=0;i<70;i++)step(0,0);
  assert.equal(broomTrailParticles(g).length,0);
 }
});
test('teleports, scene changes, dismount and non-broom mounts do not leave stray trails',()=>{
 const {g,p,step}=fixture();for(let i=0;i<30;i++)step();
 step(900,0);assert.equal(broomTrailParticles(g).length,0);
 for(let i=0;i<30;i++)step();delete p.broomMount;
 for(let i=0;i<70;i++)step();assert.equal(broomTrailParticles(g).length,0);
 p.broomMount={kind:'astral-steed',item:{type:'flying_broom'}};
 for(let i=0;i<30;i++)step();assert.equal(broomTrailParticles(g).length,0);
 p.broomMount={item:{type:'firebolt'}};for(let i=0;i<30;i++)step();
 g.trainTest={design:{activeRoom:'quidditch-pitch'}};step();assert.equal(broomTrailParticles(g).length,0);
});
test('co-op scene isolation, read-only rendering, pause and save separation',()=>{
 const {g,p,step}=fixture();
 g.trainTest={design:{wildLands:true},expeditionRoomActors:{}};
 p.wildLandsRoom=null;
 const q={...p,id:2,y:600,wildLandsRoom:'quidditch-pitch',broomMount:{item:{type:'nimbus_2000'}}};g.players.push(q);
 for(let i=0;i<45;i++){q.x+=4;step();}
 const a=broomTrailParticles(g);assert.ok(a.length>10);assert.ok(a.every(q=>q.y<500));
 const age=a[0].age;broomTrailParticles(g);assert.equal(a[0].age,age);
 g.paused=true;step();assert.equal(a[0].age,age);g.paused=false;
 g.trainTest.design.activeRoom='quidditch-pitch';const b=broomTrailParticles(g);
 assert.ok(b.length>10);assert.ok(b.every(q=>q.y>500));
 assert.equal(JSON.stringify(g).includes('particles'),false);
});
test('trail density stays consistent across simulation frame rates',()=>{
 const counts=[30,60,120].map(hz=>{
  const {g,p}=fixture();tickBroomTrails(g,1/hz);
  for(let i=0;i<hz;i++){p.x+=210/hz;g.time+=1/hz;tickBroomTrails(g,1/hz);}
  return broomTrailParticles(g).length;
 });
 assert.ok(Math.max(...counts)-Math.min(...counts)<=2,JSON.stringify(counts));
});
