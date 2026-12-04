import assert from 'node:assert/strict';
import test from 'node:test';
import {buildTrainRoute,nearestTrainTrack,sampleTrainRoute} from '../src/train-track.mjs';
import {validateTrainDesign} from '../src/train-design.mjs';
import {wildLandsDesign,ensureNorthernRailStops} from '../src/wild-lands.mjs';
import {MAIN_WILDS_ROUTE,NORTH_RAIL_ROUTE,NORTH_RAIL_MIN_RADIUS,WILDS_JUNCTION_STOPS,ensureNorthernRailDesign} from '../src/northern-rail-layout.mjs';
import {createTrainRuntime} from '../src/train-test.mjs';
import {initializeRailwayServices,withRailService} from '../src/railway-dual-service.mjs';
import {restoreWildLands,snapshotWildLands} from '../src/wild-lands-session.mjs';
import {railBridgeSpanKey,railwayBridgeState} from '../src/railway-bridge-support.mjs';
import {railwayStations,stationHouse,stationBlocked} from '../src/railway-station.mjs';
import {stationAssetHouse,stationEntrance,stationEntrances} from '../src/station-building.mjs';

test('the permanent mainland and northern circuits have distinct rails and paired Junction stops',()=>{
  const design=validateTrainDesign(wildLandsDesign());
  assert.deepEqual(design.routes.map(route=>route.id),[MAIN_WILDS_ROUTE,NORTH_RAIL_ROUTE]);
  const [a,b]=design.routes;
  assert.ok(b.nodes.every(id=>!a.nodes.includes(id)));
  const main=buildTrainRoute(design,a.id),north=buildTrainRoute(design,b.id);
  for(const [index,point] of north.points.entries()){
    if(index%3===0)assert.ok(nearestTrainTrack(main,point.x,point.y).distance>340);
  }
  ensureNorthernRailStops({design,route:main,otherRoutes:[north]});
  const [platformA,platformB]=WILDS_JUNCTION_STOPS.map(({id})=>design.wildStops.find(stop=>stop.id===id));
  assert.equal(platformA.name,platformB.name);
  assert.deepEqual([platformA.platform,platformB.platform],['A','B']);
  assert.ok(Math.abs(platformB.x-platformA.x)<3&&platformA.y-platformB.y>540);
  assert.ok(Math.cos(platformA.a)>.99&&Math.cos(platformB.a)<-.99);
  assert.ok(design.wildStops.every(stop=>nearestTrainTrack(stop.stationRouteId===north.id?north:main,stop.x,stop.y).distance<1));
});

test('Wilds Junction hall has traversable doors on both its north and south walls',()=>{
 const design=wildLandsDesign();
 ensureNorthernRailStops({design,route:buildTrainRoute(design,MAIN_WILDS_ROUTE),
  otherRoutes:[buildTrainRoute(design,NORTH_RAIL_ROUTE)]});
 const hall=railwayStations(design).find(world=>world.station.platform==='A');
 assert.ok(hall);
 const entries=stationEntrances(hall.station);
 assert.deepEqual(entries.map(entry=>entry.side).sort(),['north','south']);
 assert.equal(stationEntrance(hall.station).side,'south','The original platform-facing south entrance stays primary');
 const house=stationAssetHouse(hall,stationHouse(hall));
 for(const entry of entries){
  for(const step of [-23,-12,0,12,23])
   assert.equal(stationBlocked(hall,entry.x+entry.nx*step,entry.y+entry.ny*step,7),false,entry.side+' doorway lane');
  for(const offset of [-55,55])
   assert.equal(stationBlocked(hall,entry.x+entry.ny*offset,entry.y-entry.nx*offset,7),true,entry.side+' wall beside doorway');
  assert.ok(house.walls.some(wall=>wall.id.includes(':'+entry.side+'-')));
 }
});

test('legacy northern route checkpoints shed only the shared track and keep authored middle points',()=>{
  const design=wildLandsDesign(),[a,b]=design.routes;
  const oldNodes=b.nodes.slice(0,41);
  design.nodes=design.nodes.filter(node=>!b.nodes.slice(41).includes(node.id));
  Object.assign(design.nodes.find(node=>node.id===oldNodes[0]),{x:2200,y:1750});
  Object.assign(design.nodes.find(node=>node.id===oldNodes[1]),{x:2260,y:1370});
  const edited=design.nodes.find(node=>node.id===oldNodes[18]);
  edited.z=-70;
  b.nodes=[...a.nodes.slice(0,2),...oldNodes,...a.nodes.slice(4)];
  const mainland=JSON.stringify(a);
  ensureNorthernRailDesign(design);
  assert.equal(JSON.stringify(a),mainland);
  assert.equal(edited.z,-70);
  assert.ok(b.nodes.every(id=>!a.nodes.includes(id)));
  assert.equal(b.nodes.length,44);
  assert.doesNotThrow(()=>buildTrainRoute(validateTrainDesign(design),NORTH_RAIL_ROUTE));
  const migrated=JSON.stringify(design);
  ensureNorthernRailDesign(design);
  assert.equal(JSON.stringify(design),migrated);
});

test('the northern loop keeps a broad bend radius including its closing seam',()=>{
  const route=buildTrainRoute(wildLandsDesign(),NORTH_RAIL_ROUTE);
  const points=route.points.slice(0,-1);
  for(let i=0;i<points.length;i++){
    const a=points[(i+points.length-1)%points.length],b=points[i],c=points[(i+1)%points.length];
    const dx=b.x-a.x,dy=b.y-a.y,ex=c.x-b.x,ey=c.y-b.y;
    const radius=Math.hypot(dx,dy)*Math.hypot(ex,ey)*Math.hypot(dx+ex,dy+ey)/(2*Math.abs(dx*ey-dy*ex));
    assert.ok(radius>=NORTH_RAIL_MIN_RADIUS,`track segment ${b.edge} has a radius of ${radius}`);
  }
});

function previousNorthernDesign(){
  const design=wildLandsDesign();
  const oldPoints=[[0,2550,1260],[1,2180,1070],[2,2370,800],[3,2420,120],[33,15000,-4060]];
  for(const [i,x,y] of oldPoints)Object.assign(design.nodes.find(node=>node.id===`north-rail-${i}`),{x,y});
  return design;
}

test('a saved northern train and damaged bridge stay at their old locations when stock bends update',()=>{
  const design=previousNorthernDesign();
  const custom=design.nodes.find(node=>node.id==='north-rail-18');
  custom.z=-70;
  const train=createTrainRuntime(validateTrainDesign(design));
  initializeRailwayServices(train);
  const bridgePoint={x:10522,y:-4798};
  const oldHead=withRailService(train,'B',()=>{
    train.distance=nearestTrainTrack(train.route,7320,-4230).s;
    const span=railBridgeSpanKey(train.route,nearestTrainTrack(train.route,bridgePoint.x,bridgePoint.y).s);
    const state=railwayBridgeState(train.design);
    state.broken.add(span);state.damage.set(span,60);
    return sampleTrainRoute(train.route,train.distance);
  });
  const copy=restoreWildLands(JSON.parse(JSON.stringify(snapshotWildLands(train))));
  withRailService(copy,'B',()=>{
    const head=sampleTrainRoute(copy.route,copy.distance+copy.routeSegments.at(-1).offset);
    assert.ok(Math.hypot(head.x-oldHead.x,head.y-oldHead.y)<1);
    const span=railBridgeSpanKey(copy.route,nearestTrainTrack(copy.route,bridgePoint.x,bridgePoint.y).s);
    assert.ok(railwayBridgeState(copy.design).broken.has(span));
    assert.equal(railwayBridgeState(copy.design).damage.get(span),60);
  });
  assert.equal(copy.design.nodes.find(node=>node.id===custom.id).z,-70);
  assert.notEqual(copy.design.nodes.find(node=>node.id==='north-rail-1').x,2180);
});

test('an older edited northern route retains its original approach if widening would invalidate the grade',()=>{
  const design=previousNorthernDesign();
  const node=design.nodes.find(node=>node.id==='north-rail-1');
  node.z=-20;
  const train=createTrainRuntime(validateTrainDesign(design));
  initializeRailwayServices(train);
  const copy=restoreWildLands(JSON.parse(JSON.stringify(snapshotWildLands(train))));
  assert.deepEqual(copy.design.nodes.find(point=>point.id===node.id),node);
});
