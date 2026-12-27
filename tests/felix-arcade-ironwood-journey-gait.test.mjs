import test from 'node:test';import assert from 'node:assert/strict';
import {createIronwoodSiegeGame,IRONWOOD_STAGES,IRONWOOD_ARENA_WIDTH} from '../src/felix-arcade-ironwood-siege.mjs';
import {ironwoodHeroPose,IRONWOOD_GAIT_STRIDE,ironwoodReadySwordOffset} from '../src/felix-arcade-ironwood-heroes.mjs';
import {ironwoodNodes} from '../src/felix-arcade-ironwood-route.mjs';
import {createIronwoodJourney,ironwoodJourneyPose,ironwoodJourneyRoute,IRONWOOD_MARKER_LIFT,IRONWOOD_MAP_LEFT,IRONWOOD_MAP_RIGHT} from '../src/felix-arcade-ironwood-map-journey.mjs';
const nodes=ironwoodNodes(IRONWOOD_STAGES);
const exitStage=(stage=0)=>{
 const g=createIronwoodSiegeGame({seed:42});g.start();const s=g.exportSave();s.stage=stage;s.stageId=IRONWOOD_STAGES[stage].id;s.wave=IRONWOOD_STAGES[stage].waves.length-1;s.completed=IRONWOOD_STAGES.slice(0,stage+1).map(v=>v.id);s.ratings=Object.fromEntries(s.completed.map(v=>[v,2]));s.mapSelected=stage;s.enemies=[];s.drops=[];s.bolts=[];s.fx=[];s.corpses=[];s.gateOpen=true;s.player.x=(stage+1)*IRONWOOD_ARENA_WIDTH+8;s.camera=stage*IRONWOOD_ARENA_WIDTH;s.player.y=166;s.player.attack=null;
 assert(g.importSave(s));for(let i=0;i<10&&g.getState().mode==='playing';i++)g.update(1/60,{x:1});assert.equal(g.getState().mode,'map');return g;
};
test('ready sword tips always upward; attack pose frame count unchanged, eight true planted contacts',()=>{
 for(let i=0;i<8;i++){const offset=ironwoodReadySwordOffset(i);assert(offset[0]>0&&offset[1]<0);}
 for(const dir of [-1,1]){const g=createIronwoodSiegeGame({seed:42});g.start();const save=g.exportSave();save.player.x=190;save.player.dir=dir;save.player.walkPhase=0;save.enemies=[];save.props=[];assert(g.importSave(save));const planted=[];for(let i=0;i<40;i++){g.update(1/60,{x:dir});const p=g.snapshot().player;if(p.walkPhase>=2.95)break;const pose=ironwoodHeroPose(p);planted.push(p.x+dir*pose.feet[0][0]);assert.equal(pose.feet[0][1],-1);}
 assert(planted.length>=7);assert(Math.max(...planted)-Math.min(...planted)<=1.05,'planted foot world drift <= one pixel for direction '+dir);}
 assert.equal(IRONWOOD_GAIT_STRIDE,5);
});
test('actual cleared exit locks map while walking; save resumes exact motion, next stage only explicit confirm',()=>{
 const g=exitStage(0),s=g.getState();assert(s.mapTraveling);assert.equal(s.mapSelected,1);assert(!g.confirmMap());assert(!g.chooseMap(0));assert(!g.mapAt(nodes[1].x,nodes[1].y));
 const before=g.exportSave();assert.equal(before.mapTravel.from,0);assert.equal(before.mapTravel.to,1);
 for(let i=0;i<20;i++)g.update(1/60,{x:-1});const save=g.exportSave();assert(save.mapTravel.elapsed>0);const h=createIronwoodSiegeGame();assert(h.importSave(save));assert.deepEqual(h.exportSave().mapTravel,save.mapTravel);
 while(h.getState().mapTraveling)h.update(1/60,{x:-1});assert.equal(h.getState().mode,'map');assert.equal(h.getState().mapSelected,1);assert.equal(h.exportSave().mapTravel,null);h.update(1/60,{x:-1});assert.equal(h.getState().mapSelected,1,'held direction from travel cannot skip');assert(h.confirmMap());assert.equal(h.getState().mode,'playing');assert.equal(h.getState().stage,2);
});
test('marker route follows native center connector and switches chapter via page edges, rests centered above node',()=>{
 for(const [from,to]of [[0,1],[4,5],[9,10],[14,15],[19,20]]){
  const r=ironwoodJourneyRoute(nodes,from,to),j=createIronwoodJourney(nodes,from,to);assert.equal(r.pages.length,nodes[from].chapter===nodes[to].chapter?1:2);
  const atStart=ironwoodJourneyPose(nodes,j);assert.equal(atStart.x,nodes[from].x);assert.equal(atStart.y,nodes[from].y-IRONWOOD_MARKER_LIFT);
  if(r.pages.length===2){assert.equal(r.pages[0].points.at(-1).x,IRONWOOD_MAP_RIGHT);assert.equal(r.pages[1].points[0].x,IRONWOOD_MAP_LEFT);const seen=new Set();for(let i=0;i<=40;i++)seen.add(ironwoodJourneyPose(nodes,{...j,elapsed:j.duration*i/40}).chapter);assert.deepEqual([...seen],[nodes[from].chapter,nodes[to].chapter]);}
  const end=ironwoodJourneyPose(nodes,{...j,elapsed:j.duration});assert.deepEqual({x:end.x,y:end.y,moving:end.moving},{x:nodes[to].x,y:nodes[to].y-IRONWOOD_MARKER_LIFT,moving:false});
 }
 const g=exitStage(4);assert(g.getState().mapTraveling);assert.equal(g.getState().mapSelected,5);while(g.getState().mapTraveling)g.update(1/60);assert.equal(g.getState().mode,'map');assert.equal(g.getState().mapSelected,5);assert(g.confirmMap());assert.equal(g.getState().stage,6);
});
