import test from 'node:test';import assert from 'node:assert/strict';
import {AIR_HOCKEY as C,HOCKEY_DASH as D,createFelixAirHockeyEngine as make} from '../src/felix-arcade-air-hockey.mjs';
import {HOCKEY_CASTLE_TARGETS as T} from '../src/felix-arcade-hockey-castle.mjs';
const tick=(e,n=1)=>{for(let i=0;i<n;i++)e.tick(1/60)};
const fresh=(opts={},rules='classic',match='duo')=>{const e=make(opts);e.start(match,'rookie',rules);e.getState().serve=0;return e};
test('controller dash is brief, cooldown blocks repeats, respects center and second-player collision, CPU cannot dash',()=>{
 const sounds=[],e=fresh({onSound:id=>sounds.push(id)}),s=e.getState(),m=s.mallets[0],start=m.x;
 e.setVector(0,1,0,true);assert(e.dash(0,{x:1,y:0}));assert(!e.dash(0,{x:1,y:0}));tick(e,5);
 assert(s.mallets[0].x-start>C.maxMalletSpeed*.9*5/60*1.5);
 assert(s.dashes[0].cooldown>0);tick(e,50);assert(s.dashes[0].cooldown===0);assert(s.mallets[0].x<=320);
 e.setTarget(0,320,180);e.setTarget(1,320,180);tick(e,100);assert(Math.hypot(s.mallets[0].x-s.mallets[1].x,s.mallets[0].y-s.mallets[1].y)>=42-.001);
 assert(e.dash(1,{x:-1,y:0}));tick(e,10);assert(s.mallets[1].x>=320&&s.mallets[0].x<=320);assert.equal(sounds.filter(x=>x==='hockey-dash').length,2);
 const solo=fresh({},'castle','solo');assert(!solo.dash(1,{x:1,y:0}));assert(solo.dash(0,{x:0,y:-1}));
});
test('dash hit boosts actual puck once, preserves bounded puck speed and serialized cooldown/boost',()=>{
 const events=[],a=fresh({onSound:id=>events.push(id)}),b=fresh(),sa=a.getState(),sb=b.getState();
 for(const [e,s] of [[a,sa],[b,sb]]){const m=s.mallets[0];Object.assign(s.puck,{x:m.x+41,y:m.y,vx:0,vy:0});e.setVector(0,1,0,true);}
 assert(a.dash(0,{x:1,y:0}));tick(a,3);tick(b,3);assert(sa.puck.vx>sb.puck.vx);assert(sa.puckBoost>0);assert(sa.puck.vx<=C.maxPuckSpeed*(1+D.boostScale)+.001);assert.equal(events.filter(x=>x==='hockey-dash-hit').length,1);
 const saved=a.exportSave(),restore=make();assert(restore.importSave(saved));restore.resume();assert.deepEqual(restore.getState().dashes,sa.dashes);assert.equal(restore.getState().puckBoost,sa.puckBoost);assert(!restore.dash(0,{x:1,y:0}));
});
test('actual ordinary strike, wall, goal, castle target and win events are distinct and rate-limited',()=>{
 const events=[],a=fresh({onSound:id=>events.push(id)}),s=a.getState();
 const m=s.mallets[0];Object.assign(s.puck,{x:m.x+40,y:m.y,vx:-80,vy:0});tick(a,6);assert(events.includes('hockey-tap'));
 Object.assign(s.puck,{x:m.x+40,y:m.y,vx:-550,vy:0});tick(a,6);assert(events.includes('hockey-strike'));
 Object.assign(s.puck,{x:250,y:17,vx:0,vy:-300});tick(a,4);assert(events.includes('hockey-wall'));
 s.scores[0]=6;Object.assign(s.puck,{x:655,y:180,vx:500,vy:0});tick(a,4);assert(events.includes('hockey-goal')&&events.includes('hockey-win'));
 const c=fresh({onSound:id=>events.push(id)},'castle'),t=T[2];Object.assign(c.getState().puck,{x:t.x,y:t.y,vx:0,vy:0});tick(c,60);assert.equal(events.filter(id=>id==='hockey-target').length,1);
});
