import test from 'node:test';import assert from 'node:assert/strict';
import {createFelixAirHockeyEngine as make,AIR_HOCKEY as C,hockeyRankScore} from '../src/felix-arcade-air-hockey.mjs';import {HOCKEY_CASTLE_TARGETS as T} from '../src/felix-arcade-hockey-castle.mjs';
const step=(e,count=1)=>{for(let i=0;i<count;i++)e.tick(1/60)};
function start(rules='castle'){let e=make();e.setRules(rules);e.start('duo');e.getState().serve=0;return e}
function hit(e,i){const t=T[i],s=e.getState();s.serve=0;Object.assign(s.puck,{x:t.x,y:t.y,vx:0,vy:0});step(e);}
function away(e){Object.assign(e.getState().puck,{x:320,y:180,vx:0,vy:0});step(e);}
function goal(e,side){const s=e.getState();s.serve=0;Object.assign(s.puck,{x:side?C.width+15:-15,y:C.height/2,vx:side?600:-600,vy:0});step(e,3);}
test('castle four target contacts damage owner once, rearm after separation and preserve contact on save',()=>{
 const e=start();assert.deepEqual(e.getState().castleHP,[20,20]);hit(e,0);step(e,40);assert.deepEqual(e.getState().castleHP,[19,20]);
 const saved=e.exportSave(),loaded=make();assert(loaded.importSave(saved));loaded.resume();step(loaded,20);assert.deepEqual(loaded.getState().castleHP,[19,20]);away(loaded);hit(loaded,0);assert.deepEqual(loaded.getState().castleHP,[18,20]);
 for(const i of [1,2,3]){away(loaded);hit(loaded,i);}assert.deepEqual(loaded.getState().castleHP,[17,18]);
});
test('both castle goals -5 HP; victory at 0; regular seven-goal mode unchanged and classic legacy save migrates',()=>{
 const e=start();goal(e,0);assert.deepEqual(e.getState().castleHP,[15,20]);goal(e,1);assert.deepEqual(e.getState().castleHP,[15,15]);
 goal(e,1);goal(e,1);assert.equal(e.getState().mode,'playing');goal(e,1);assert.equal(e.getState().mode,'won');assert.equal(e.getState().winner,0);assert.equal(e.getState().castleHP[1],0);assert(hockeyRankScore(e.getState())>0);
 const saved=e.exportSave(),loaded=make();assert(loaded.importSave(saved));assert.equal(loaded.getState().winner,0);loaded.restart();assert.deepEqual(loaded.getState().castleHP,[20,20]);assert.equal(loaded.getState().rules,'castle');
 const regular=start('classic');hit(regular,0);assert.deepEqual(regular.getState().castleHP,[20,20]);goal(regular,1);assert.deepEqual(regular.getState().scores,[1,0]);const old=regular.exportSave();delete old.state.rules;delete old.state.castleHP;delete old.state.castleContacts;assert(loaded.importSave(old));assert.equal(loaded.getState().rules,'classic');
});
test('castle may win via last target, no duplicate damage or negative HP',()=>{const e=start();e.getState().castleHP[1]=1;hit(e,2);assert.equal(e.getState().mode,'won');assert.equal(e.getState().winner,0);step(e,80);assert.equal(e.getState().castleHP[1],0);});
