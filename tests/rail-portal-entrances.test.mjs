import test from 'node:test';
import assert from 'node:assert/strict';
import {wildLandsDesign} from '../src/wild-lands.mjs';
import {validateTrainDesign} from '../src/train-design.mjs';
import {buildTrainRoute,nearestTrainTrack,sampleTrainRoute} from '../src/train-track.mjs';
import {WEST_RAIL_PORTAL,PEARLWATER_PORTAL,NORTH_RAIL_ROUTE,exposedRailSample,ensureNorthernRailDesign,hasOriginalNorthernBends} from '../src/northern-rail-layout.mjs';
import {northernCoastMargin} from '../src/wild-north-geography.mjs';
import {northernPortalFrame,northernPortalClipEdge} from '../src/northern-rail-portal-art.mjs';

test('the west portal moved to the Castle Island shore and both entrances use the actual rail direction',()=>{
 const d=validateTrainDesign(wildLandsDesign()),route=buildTrainRoute(d,NORTH_RAIL_ROUTE);
 for(const [anchor,sign] of [[WEST_RAIL_PORTAL,-1],[PEARLWATER_PORTAL,1]]){
  const q=nearestTrainTrack(route,anchor.x,anchor.y);
  assert.ok(q.distance<3);
  assert.ok(q.z>-30, "mouth follows the shoreline-grade cutting");
  const coast=northernCoastMargin(q.x,q.y);
  assert.ok(coast>=0&&coast<95,`mouth must be within ninety-five world units of the coast: ${coast}`);
  const frame=northernPortalFrame(q,sign);
  assert.ok(Math.abs(frame.approach.x*frame.cross.x+frame.approach.y*frame.cross.y)<1e-9);
  const [ax,ay]=frame.project(0,-57),[bx,by]=frame.project(0,57);
  assert.ok(Math.abs((bx-ax)*Math.cos(q.a)+(by-ay)*Math.sin(q.a))<1e-8);
  const edge=northernPortalClipEdge(q,sign,-5630,-3520);
  assert.ok(edge[1][1]<=edge[2][1]);
  const [cx,cy]=edge[1],[dx,dy]=edge[2];
  assert.ok(Math.abs((dx-cx)*Math.cos(q.a)+(dy-cy)*Math.sin(q.a))<1e-7);
  for(let s=8;s<=90;s+=8)assert.ok(exposedRailSample(route,sampleTrainRoute(route,q.s+s*sign)));
  assert.equal(exposedRailSample(route,sampleTrainRoute(route,q.s-80*sign)),false);
 }
 const original=nearestTrainTrack(route,6120,-4740);
 assert.ok(northernCoastMargin(original.x,original.y)>500);
});


test('old stock rail grading migrates as a complete curve without changing edited track',()=>{
 const d=wildLandsDesign();
 const old=[-25,-53,-74,-69];
 for(let i=0;i<4;i++)d.nodes.find(n=>n.id==='north-rail-'+(i+16)).z=old[i];
 assert.ok(hasOriginalNorthernBends(d));
 const custom=structuredClone(d),node=custom.nodes.find(n=>n.id==='north-rail-18');
 node.x+=5;
 ensureNorthernRailDesign(custom);
 assert.deepEqual([16,17,18,19].map(i=>custom.nodes.find(n=>n.id==='north-rail-'+i).z),old);
 ensureNorthernRailDesign(d);
 assert.deepEqual([16,17,18,19].map(i=>d.nodes.find(n=>n.id==='north-rail-'+i).z),[-4,-20,-55,-72]);
 assert.ok(buildTrainRoute(validateTrainDesign(d),NORTH_RAIL_ROUTE).length>33000);
});