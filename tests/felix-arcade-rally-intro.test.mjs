import test from 'node:test';
import assert from 'node:assert/strict';
import {createWildboundRallyGame,RALLY_CARS,RALLY_TRACKS,rallyPoint} from '../src/felix-arcade-rally.mjs';
import {normalizeAngle} from '../src/felix-arcade-rally-geometry.mjs';
const steps=(g,n,input={})=>{for(let i=0;i<n;i++)g.update(1/60,input)};
test('intro and mode selection are free states before the paid race, touch car pick and modern three circuit',()=>{
 const g=createWildboundRallyGame();
 assert.equal(g.getState().titleStage,'intro');assert.equal(g.getState().freeStart,true);
 steps(g,10,{x:1,secondary:true});assert.equal(g.getState().selectedCarIndex,0);
 assert.equal(g.confirmStart(),true);assert.equal(g.getState().titleStage,'format');
 steps(g,10,{x:1});assert.ok(g.confirmStart());assert.equal(g.getState().titleStage,'garage');
 assert.equal(g.getState().cupTotal,3);assert.equal(g.getState().freeStart,false);
 assert.ok(g.selectHeroAt(160,178));assert.equal(g.getState().selectedCarIndex,8);
 assert.ok(g.confirmStart());assert.equal(g.getState().mode,'playing');
 assert.equal(g.getState().selectedCar,'rv');assert.equal(g.exportSave().cup.route,'modern-three');
 const fresh=createWildboundRallyGame();assert.ok(fresh.importSave(g.exportSave()));assert.equal(fresh.getState().mode,'paused');assert.equal(fresh.getState().cupTotal,3);
});
test('RV has deliberately slower launch, decent long straight speed and lagged loaded turn response',()=>{
 const setup=id=>{const g=createWildboundRallyGame({seed:42});g.selectCar(id);g.start();
 const d=g.exportSave(),q=rallyPoint(RALLY_TRACKS[0],.16*RALLY_TRACKS[0].totalLength);Object.assign(d.player,{x:q.x,y:q.y,hint:q.index,lastDistance:.16*RALLY_TRACKS[0].totalLength,progress:.16*RALLY_TRACKS[0].totalLength,heading:q.angle+Math.PI/2});d.rivals.forEach((r,i)=>{const q=rallyPoint(RALLY_TRACKS[0],(.5+i*.1)*RALLY_TRACKS[0].totalLength);Object.assign(r,{x:q.x,y:q.y,hint:q.index,lastDistance:(.5+i*.1)*RALLY_TRACKS[0].totalLength,progress:(.5+i*.1)*RALLY_TRACKS[0].totalLength})});d.countdown=0;d.camX=q.x;d.camY=q.y;d.mode='playing';assert.ok(g.importSave(d));g.setPaused(false);return g;};
 let rv=setup('rv'),sedan=setup('court-car-0');steps(rv,30,{fire:true});steps(sedan,30,{fire:true});assert.ok(rv.getState().speed<sedan.getState().speed*.65);
 const stats=RALLY_CARS.find(c=>c.id==='rv').stats;assert.ok(stats.speed>=180&&stats.accel<60);
 const d=rv.exportSave();d.player.vx=Math.sin(d.player.heading)*100;d.player.vy=-Math.cos(d.player.heading)*100;d.player.speed=100;assert.ok(rv.importSave(d));rv.setPaused(false);
 const h=rv.snapshot().player.heading;steps(rv,1,{fire:true,x:1});const p=rv.snapshot().player;assert.ok(p.steerLag>0&&p.steerLag<.2);assert.ok(Math.abs(normalizeAngle(p.heading-h))<.01);steps(rv,12,{x:1,fire:true});assert.ok(rv.snapshot().player.bodyRoll<-.15);const resumed=setup('rv');assert.ok(resumed.importSave(rv.exportSave()));assert.equal(resumed.snapshot().player.bodyRoll,rv.snapshot().player.bodyRoll);
});
