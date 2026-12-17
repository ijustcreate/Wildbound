import test from 'node:test';
import assert from 'node:assert/strict';
import {TvWildbound} from '../src/tv-wildbound.mjs';
import {previewEncounters,startEncounter,tickArenaProjectiles} from '../src/tv-arena-run.mjs';

function setup(){
 const m=new TvWildbound([{id:1},{id:2}],42);m.intro=3;
 const [p,q]=m.players.values();p.x=1400;q.x=2250;
 const spawn=(kind,x,y=437)=>Object.assign(m.spawnAt({x,y,face:1},kind),{emerging:0,grounded:true});
 const tick=(n,input={})=>{for(let i=0;i<n;i++)m.step(1/60,{1:input});};
 return {m,p,q,tick,spawn};
}
test('the opening roll unlocks two event faces, keeps all old choices and respects the 24-foe limit',()=>{
 const {m}=setup();
 assert.equal(previewEncounters(m)[1],'skirmish');
 startEncounter(m,1,1);
 assert.deepEqual(previewEncounters(m).slice(0,5),['skirmish','vault','treasure','lantern','hazard']);
 for(const [roll,kind] of [[2,'vaultnut'],[4,'lanternwing']]){
  startEncounter(m,roll,1);
  const queue=m.waveQueue.slice(-5);
  assert.equal(queue.filter(e=>e.kind===kind).length,3);
  assert.equal(new Set(queue.map(e=>e.spawnId)).size,5);
 }
 assert.equal(m.progress,7);
 assert.equal(previewEncounters(m)[5],'champion');
 for(let i=0;i<5;i++)startEncounter(m,2,1);
 assert.equal(m.waveQueue.length,24);
});
test('knight commits to a lower tier, lands once and sends two waves along it',()=>{
 const {m,p,tick,spawn}=setup(),e=spawn('vaultnut',1200,317);
 tick(1);assert.ok(e.windup.drop);
 p.x=1100;tick(38);assert.equal(e.x,1200);assert.equal(m.projectiles.length,0);
 tick(73);assert.equal(e.y,437);assert.ok(e.x>1350&&e.rest>0);
 assert.deepEqual(m.projectiles.map(s=>Math.sign(s.vx)),[-1,1]);
 assert.ok(m.projectiles.every(s=>s.kind==='quake'&&!s.friendly));
});
test('a held stomp reverses waves and a second airborne stomp refreshes dash',()=>{
 const {m,p,tick,spawn}=setup(),e=spawn('vaultnut',1400);
 Object.assign(p,{y:400,vy:135,grounded:false,jumpHeld:true,coyote:0,airDodges:1,dashCooldown:.65});
 tick(1,{jump:true});assert.equal(e.alive,false);assert.ok(p.vy<-550);assert.equal(p.airDodges,0);
 assert.equal(m.projectiles.filter(s=>s.kind==='quake'&&s.friendly&&s.owner===1).length,2);
 const other=spawn('bramblecap',1400,317);
 Object.assign(p,{y:282,vy:130});tick(1);
 assert.equal(other.alive,false);assert.equal(p.stompChain,2);assert.equal(p.dashCooldown,0);
 Object.assign(p,{y:436,vy:130});tick(1);assert.equal(p.stompChain,0);
});
test('moth telegraphs before firing a spread, and a hit interrupts charging',()=>{
 const {m,tick,spawn}=setup(),e=spawn('lanternwing',1250,330);
 tick(30);assert.ok(e.volley);assert.equal(m.projectiles.length,0);
 m.damageEnemy(e);assert.equal(e.volley,null);tick(40);assert.equal(m.projectiles.length,0);
 tick(96);assert.equal(m.projectiles.filter(s=>s.kind==='spark').length,3);
});
test('a dash reflects a spark through a ledge, protects the other player and hits the caster',()=>{
 const {m,p,q,spawn,tick}=setup();
 const moth=spawn('lanternwing',1400,270);
 q.x=p.x;p.invulnerable=q.invulnerable=0;
 const shot={kind:'spark',x:1400,y:400,vx:0,vy:165,life:2,friendly:false,damage:1};
 m.projectiles.push(shot);tick(1,{dash:true});
 assert.equal(shot.owner,1);assert.equal(shot.friendly,true);assert.ok(shot.vy<0);
 for(let i=0;i<40;i++)tickArenaProjectiles(m,1/60);
 assert.equal(q.hp,3);assert.equal(p.hp,3);assert.equal(moth.alive,false);
});
test('Mossback stops its rush at a lip and Bramblecap can be interrupted before hopping',()=>{
 const {m,p,spawn,tick}=setup();p.x=1820;p.y=317;
 const shell=spawn('mossback',1710,317);tick(5);assert.ok(shell.windup);
 tick(55);assert.equal(shell.y,317);assert.ok(shell.x<1780&&shell.rest>0);
 const cap=spawn('bramblecap',p.x-65,p.y);tick(1);assert.ok(cap.windup);
 m.damageEnemy(cap);assert.equal(cap.windup,null);assert.equal(cap.alive,false);
});
