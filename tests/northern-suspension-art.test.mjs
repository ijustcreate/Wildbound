import test from 'node:test';import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';import {enterWildLands} from '../src/wild-lands.mjs';import {nearestTrainTrack,sampleTrainRoute} from '../src/train-track.mjs';import {bridgeSupportAt} from '../src/railway-bridge-support.mjs';
import {NORTH_RAIL_ROUTE,NORTHERN_RAIL_SUSPENSION} from '../src/northern-rail-layout.mjs';
import {inspectNorthernSuspension,northernBridgeSubjects,suspensionTowerHeight} from '../src/northern-rail-art.mjs';
const init=()=>{const g=new Game(()=>.5,{deferWorld:true});g.addPlayer('keyboard');g.persist=()=>{};assert(enterWildLands(g,{persistent:true}).ok);return g};
test('all 8 pairs have continuous water foundations and exact cable endpoints at correct above-deck tower height',()=>{
 const g=init(),b=NORTHERN_RAIL_SUSPENSION.bounds,m=inspectNorthernSuspension(g,b);assert.equal(m.towers.length,16);assert(m.segments.length>100);
 const endpoints=new Set(m.segments.flatMap(s=>[s.wire.join(','),s.prev.join(',')]));
 for(const t of m.towers){assert.equal(t.height,suspensionTowerHeight(t.index,8));assert(Math.abs(t.deck[1]-t.top[1]-t.height)<=1);assert(t.foot[1]>=t.deck[1]+8);assert.equal(t.deck[0],t.foot[0]);assert(endpoints.has(t.top.join(',')),'saddle exactly meets a main cable');}
 assert.equal(m.towers.find(t=>t.index===4).height,182);assert.equal(m.towers.find(t=>t.index===7).height,110);
});
test('foreground sections depth-sort ahead of deck walkers, rear geometry removed from actor pass',()=>{
 const g=init(),b=NORTHERN_RAIL_SUSPENSION.bounds,m=inspectNorthernSuspension(g,b),subjects=northernBridgeSubjects(g,b,[]);
 assert.equal(subjects.filter(o=>o.bridgePart==='front-tower').length,8);assert.equal(subjects.filter(o=>o.bridgePart==='front-cable').length,m.segments.filter(s=>s.front).length);
 const actual=subjects.filter(o=>o.bridgePart==='front-cable'),expected=m.segments.filter(s=>s.front);for(let i=0;i<actual.length;i++)assert(actual[i].depth>expected[i].depthY);
 assert.equal(northernBridgeSubjects(g,{left:0,right:200,top:0,bottom:200}).length,0);
});
test('existing native railway deck support stays traversable along all seven suspension spans',()=>{
 const g=init(),t=g.trainTest,route=[t.route,...t.otherRoutes].find(r=>r.id===NORTH_RAIL_ROUTE),points=NORTHERN_RAIL_SUSPENSION.anchors.map(([x,y])=>nearestTrainTrack(route,x,y)).sort((a,b)=>a.s-b.s);
 for(let i=0;i<points.length-1;i++)for(let k=0;k<=10;k++){const q=sampleTrainRoute(route,points[i].s+(points[i+1].s-points[i].s)*k/10);assert(bridgeSupportAt(t,q.x,q.y),'rail deck retains support across span '+i);}
});
