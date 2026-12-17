import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {startHouseHorde} from '../src/homestead-board.mjs';
import {tickZombie,drawZombieTells} from '../src/zombies.mjs';
import {zombieRole,SLAM_RADIUS} from '../src/zombie-roles.mjs';
import {saveSession,restoreSession} from '../src/session.mjs';

function field(zombieVariant,x=45){
 const p={x,y:0,hp:100,id:1},e={id:8,kind:'zombie',x:0,y:0,faceX:1,faceY:0,hp:80,maxHp:80,speed:32,damage:14,cooldown:0,zombieVariant};
 const g={players:[p],time:0,projectileBlocked:()=>false,hurt(q,n){q.hp-=n;},
  moveActor(q,dx,dy){q.x+=dx;q.y+=dy;return Math.hypot(dx,dy);}};
 const tick=dt=>{g.time+=dt;tickZombie(g,e,g.players,dt);};
 return {g,e,p,tick};
}
test('ordinary roles split at 10%, only a graveyard leader rolls for a boss',()=>{
 const roles=Array.from({length:1000},(_,i)=>zombieRole(i,i/1000));
 assert.equal(roles.filter(r=>r==='runner').length,100);
 assert.ok(!roles.includes('gravebell'));
 assert.equal(zombieRole(0,.1,true),'gravebell');
 assert.equal(zombieRole(0,.15,true),'shambler');
});
test('a real siege has one boss and two runners in 25 slots, with damage preserved on reload',()=>{
 const g=new Game(()=>.31,{deferWorld:true}),p=g.addPlayer('keyboard','Defender');
 g.onSound=g.persist=()=>{};enterWildLands(g,{persistent:true,homeStart:true});
 assert.ok(startHouseHorde(g,p.id,25).ok);
 const wave=g.enemies.filter(e=>e.houseSiege);
 assert.equal(wave.length,25);assert.equal(wave.filter(e=>e.zombieVariant==='runner').length,2);
 const bosses=wave.filter(e=>e.zombieVariant==='gravebell');
 assert.equal(bosses.length,1);
 const boss=bosses[0];assert.equal(boss.maxHp,5*wave[0].maxHp);
 boss.hp-=17;
 const saved=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));
 const restored=saved.enemies.find(e=>e.id===boss.id);
 assert.equal(restored.zombieVariant,'gravebell');assert.equal(restored.hp,boss.hp);assert.equal(restored.maxHp,boss.maxHp);
});
test('a runner closes quickly, then commits to a narrow swipe and pauses',()=>{
 const {e,p,tick}=field('runner',135);tick(.5);assert.equal(e.x,52);
 p.x=e.x+40;tick(.01);assert.equal(e.zombieWindup,.42);
 p.x=e.x+30;p.y=35;tick(.43);assert.equal(p.hp,100);
 tick(.1);assert.equal(e.x,52);
 const hit=field('runner');hit.tick(.01);hit.tick(.43);assert.equal(hit.p.hp,86);
});
test('rear approaches require a pivot before a claw, and runners react first',()=>{
 for(const role of ['shambler','one_arm','broken_jaw','runner']){
  const {p,e,tick}=field(role,-45);
  tick(.05);assert.ok(Math.abs(e.faceY)>0);assert.ok(!e.zombieWindup);
  for(let i=0;i<4;i++)tick(.05);
  assert.equal(!!e.zombieWindup,role==='runner');
  if(role!=='runner')for(let i=0;i<10;i++)tick(.05);
  assert.ok(e.zombieWindup>0);assert.equal(e.zombieAim.x,-1);
  p.x=45;tick(.7);assert.equal(p.hp,100);
 }
});
test('a pivot resists co-op distance jitter but yields to a close threat',()=>{
 const {g,e,p,tick}=field('shambler',-95);
 const other={...p,id:2,x:98};
 g.players.push(other);tick(.05);
 other.x=93;tick(.05);assert.equal(e.zombieLastSeen.id,p.id);
 other.x=40;tick(.05);assert.equal(e.zombieLastSeen.id,other.id);
});
test('runners hear farther, keep charging after footsteps stop and lose sight at walls',()=>{
 for(const role of ['shambler','runner']){
  const {g,p,e,tick}=field(role,-290);
  p.moving=true;tick(.05);p.moving=false;
  for(let i=0;i<9;i++)tick(.05);
  if(role==='shambler'){assert.equal(e.x,0);continue;}
  assert.ok(e.x<-30);g.projectileBlocked=()=>true;p.x=150;tick(.1);
  assert.equal(e.zombieLastSeen.x,-290);
 }
});
test('a walker has time to reach a distant last sighting without tracking through cover',()=>{
 const {g,p,e,tick}=field('shambler',320);
 p.moving=true;tick(.05);g.projectileBlocked=()=>true;p.x=-200;
 for(let i=0;i<200;i++)tick(.05);
 assert.equal(e.x,312);tick(2);assert.equal(e.state,'idle');
});
test('search never follows a hidden target after reaching its last position',()=>{
 const {g,e,p,tick}=field('shambler',45);
 e.cooldown=1;tick(.01);e.x=40;g.projectileBlocked=()=>true;p.x=200;
 tick(.2);assert.ok(e.faceY>.1);assert.equal(e.x,40);
 tick(6);assert.equal(e.zombieLastSeen,null);assert.equal(e.state,'idle');
});
test('the warning matches the slam, includes the rear, and respects range, walls, floors and jumping',()=>{
 const {g,e,p,tick}=field('gravebell');tick(.01);
 const arcs=[];drawZombieTells({save(){},restore(){},translate(){},rotate(){},beginPath(){},closePath(){},fill(){},stroke(){},arc(...a){arcs.push(a);}}, {enemies:[e]});
 assert.deepEqual(arcs[0],[0,0,SLAM_RADIUS,-Math.PI,Math.PI]);
 p.x=SLAM_RADIUS+1;
 g.players.push(...[{x:-SLAM_RADIUS},{x:35,jumpHeight:22},{x:55,groundHeight:24},{x:0,y:47}].map((o,i)=>({id:i+2,hp:100,y:0,...o})));
 g.projectileBlocked=(x,y)=>y>20;
 tick(1.16);assert.deepEqual(g.players.map(q=>q.hp),[100,78,100,100,100]);
 tick(.1);assert.equal(g.players[1].hp,78);
});
test('a hurt boss enrages, can be frozen and interrupted, and never hits through cancellation',()=>{
 const {e,p,tick}=field('gravebell');e.hp=40;tick(.01);assert.equal(e.zombieWindup,.85);
 e.frozen=1;tick(1);assert.equal(e.zombieWindup,.85);
 e.frozen=0;e.flash=.1;tick(.1);assert.equal(e.zombieWindup,0);assert.equal(p.hp,100);
});
