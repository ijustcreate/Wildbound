import test from 'node:test';
import assert from 'node:assert/strict';
import {wildLandsDesign,enterWildLands} from '../src/wild-lands.mjs';
import {Game} from '../src/core.mjs';
import {stopRailwayStream} from '../src/railway-stream.mjs';
import {trainCarsForService,withRailService} from '../src/railway-dual-service.mjs';
import {validateTrainDesign} from '../src/train-design.mjs';
import {buildTrainRoute,nearestTrainTrack,sampleTrainRoute,trainWorld,trainLocal} from '../src/train-track.mjs';
import {WEST_RAIL_PORTAL,PEARLWATER_PORTAL,NORTH_RAIL_ROUTE,exposedRailSample,ensureNorthernRailDesign,hasOriginalNorthernBends} from '../src/northern-rail-layout.mjs';
import {northernCoastMargin} from '../src/wild-north-geography.mjs';
import {drawNorthernRailPortal,northernPortalFrame,northernPortalClipEdge,PORTAL_CLEAR_HALF_WIDTH} from '../src/northern-rail-portal-art.mjs';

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

// Existing helper-only tests missed a second, west-only rotation inside the
// raster baker. Record the aperture clip actually drawn by the painter, not
// another independently computed ideal frame, so a sideways fascia cannot
// pass while the track and clipping geometry are correct.
test('painted aperture and train occlusion share the physical transverse mouth at both entrances',()=>{
 const d=validateTrainDesign(wildLandsDesign()),route=buildTrainRoute(d,NORTH_RAIL_ROUTE);
 const previous=globalThis.document;
 let path,painted,translation,origin;
 const pen={
  translate(x,y){translation=[x,y];}, fillRect(){}, save(){},restore(){},
  beginPath(){path=[];},moveTo(x,y){path.push([x,y]);},lineTo(x,y){path.push([x,y]);},closePath(){},
  clip(){painted=path.map(p=>[...p]);},createRadialGradient(){return {addColorStop(){}};}
 };
 globalThis.document={createElement(){return {getContext(){return pen;}};}};
 try{
  for(const [anchor,sign] of [[WEST_RAIL_PORTAL,-1],[PEARLWATER_PORTAL,1]]){
   const q=nearestTrainTrack(route,anchor.x,anchor.y);
   drawNorthernRailPortal({drawImage(_art,x,y){origin=[x,y];}},q,sign,d.gauge);
   const frame=northernPortalFrame(q,sign);
   const [first,last]=[painted[0],painted.at(-1)];
   assert.deepEqual(first,frame.project(0,-PORTAL_CLEAR_HALF_WIDTH,0), 'painted far jamb foot');
   assert.deepEqual(last,frame.project(0,PORTAL_CLEAR_HALF_WIDTH,0), 'painted near jamb foot');
   const [tx,ty]=[Math.cos(q.a),Math.sin(q.a)];
   const [dx,dy]=[last[0]-first[0],last[1]-first[1]];
   assert.ok(Math.abs(dx*tx+dy*ty)<1e-8,'actual dark aperture is perpendicular to rails');
   assert.ok(Math.abs(Math.hypot(dx,dy)-PORTAL_CLEAR_HALF_WIDTH*2)<1e-8);
   const edge=northernPortalClipEdge(q,sign,-5630,-3520).slice(1,3);
   const world=[first,last].map(([x,y])=>[x+translation[0]+origin[0],y+translation[1]+origin[1]]).sort((a,b)=>a[1]-b[1]);
   for(let i=0;i<2;i++)assert.ok(Math.hypot(world[i][0]-edge[i][0],world[i][1]-edge[i][1])<1,'raster rounding only: train clip agrees with painted lip');
  }
 }finally{
  if(previous===undefined)delete globalThis.document;else globalThis.document=previous;
 }
});



test('the actual Northern service crosses both mouth thresholds under the ordinary Game tick',()=>{
 const g=new Game(()=>.4,{deferWorld:true}),p=g.addPlayer('keyboard','Rail Investigator');
 g.start();g.persist=()=>{};assert.ok(enterWildLands(g,{persistent:true}).ok);
 const t=g.trainTest;t.preparing=false;t.streamDisabled=true;stopRailwayStream(t);
 const route=[t.route,...t.otherRoutes].find(r=>r.id===NORTH_RAIL_ROUTE);
 for(const anchor of [WEST_RAIL_PORTAL,PEARLWATER_PORTAL]){
  const q=nearestTrainTrack(route,anchor.x,anchor.y),off=trainWorld(q,-120,-110);
  Object.assign(p,{x:off.x,y:off.y,room:null,swimming:false,trainDeck:false,trainVisualLift:0,hp:100});
  delete p.trainRide;
  withRailService(t,'B',()=>{
   t.distance=q.s-120;t.speed=90;t.throttle=.6;t.engine=true;t.driver=null;
   delete t.derailed;delete t.emergencyBrake;delete t.autoStationStop;delete t.serviceDepartAt;
  });
  const before=trainCarsForService(t,'B')[0];
  assert.ok(trainLocal(q,before).x<-100);
  let nearest=Infinity,passed=false;
  for(let i=0;i<100;i++){
   g.update(.05,{keyboard:{}});
   const car=trainCarsForService(t,'B')[0],local=trainLocal(q,car);
   nearest=Math.min(nearest,Math.abs(local.x));
   assert.ok(!t.railServiceState.B.derailed,'portal is not a physical obstacle');
   if(local.x>100){passed=true;break;}
  }
  assert.ok(nearest<8,'service traversed surveyed lip');
  assert.ok(passed,'service passed freely through this mouth');
 }
});
