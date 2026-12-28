import test from 'node:test';
import assert from 'node:assert/strict';
import {createSurvivorGame} from '../src/felix-arcade-survivor.mjs';
import {HUNT_WORLD_WIDTH as W,HUNT_WORLD_HEIGHT as H,huntHouseDepthSubjects,paintHuntHouseTop} from '../src/felix-arcade-survivor-world.mjs';
import {huntWallSegments} from '../src/felix-arcade-survivor-building-collision.mjs';
const house={x:100,y:100,w:56,h:38,style:'forest'};
test('cutaway rear and either side sort behind all valid indoor feet; front remains above',()=>{
 for(const p of [{x:104,y:104},{x:152,y:120},{x:128,y:135}]){
  const subjects=huntHouseDepthSubjects(house,p);
  assert.deepEqual(subjects.map(s=>s.part),['rear','front']);
  assert(subjects[0].y<p.y&&subjects[1].y>p.y);
 }
 const exterior=huntHouseDepthSubjects(house,{x:90,y:120});
 assert.deepEqual(exterior.map(s=>s.part),['all']);assert.equal(exterior[0].y,138);
});
test('intact and damaged front/rear art reassembles the original raster',()=>{
 const make=()=>{const pixels=new Map(),c={fillStyle:'',fillRect(x,y,w,h){for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)pixels.set(i+','+j,this.fillStyle)}};return {c,pixels}};
 for(const b of [house,{...house,wallDamage:{[huntWallSegments(house)[0].id]:0,[huntWallSegments(house).at(-1).id]:18}}]){
  const all=make(),split=make();
  paintHuntHouseTop(all.c,b,0,0,true);
  paintHuntHouseTop(split.c,b,0,0,true,'rear');paintHuntHouseTop(split.c,b,0,0,true,'front');
  assert.deepEqual(split.pixels,all.pixels);
 }
});
test('world perimeter clamps whole hero with legacy loads and walk/dash at every edge',()=>{
 const g=createSurvivorGame({seed:4321});g.start();
 const fixture=g.exportSave();fixture.enemies=[];fixture.spawnClock=fixture.burstClock=99;fixture.waveBanner=0;
 const edges=[{x:1000,y:12,axis:'y',v:-1,limit:27},{x:1000,y:H-8,axis:'y',v:1,limit:H-8},{x:9,y:560,axis:'x',v:-1,limit:16},{x:W-9,y:560,axis:'x',v:1,limit:W-16}];
 for(const e of edges){
  const s=structuredClone(fixture);Object.assign(s.p,{x:e.x,y:e.y,inv:99,dashCd:0});assert(g.importSave(s));
  assert.equal(g.inspect().player[e.axis],e.limit);
  for(let n=0;n<90;n++){g.update(1/60,{[e.axis]:e.v,secondary:n===5});let q=g.inspect().player;assert(q.x>=16&&q.x<=W-16&&q.y>=27&&q.y<=H-8);}
  assert.equal(g.inspect().player[e.axis],e.limit);
  assert(g.importSave(g.exportSave()));
 }
 for(const [x,y,dx,dy]of [[9,12,-1,-1],[W-9,12,1,-1],[9,H-8,-1,1],[W-9,H-8,1,1]]){
  const s=structuredClone(fixture);Object.assign(s.p,{x,y,inv:99,dashCd:0});assert(g.importSave(s));
  for(let n=0;n<50;n++)g.update(1/60,{x:dx,y:dy,secondary:n===2});
  const q=g.inspect().player;assert(q.x>=16&&q.x<=W-16&&q.y>=27&&q.y<=H-8);
 }
});
