import test from 'node:test';
import assert from 'node:assert/strict';
import {treasureSites} from '../src/treasure-sites.mjs';
import {tickDiagonCritters,visitDiagonCritters,catchDiagonCritter,diagonCritterPrompt} from '../src/diagon-critters.mjs';
import {ITEMS} from '../src/items.mjs';

function world(){
 return {players:[],trainTest:{time:0,design:{wildLands:true}},blocked:()=>false};
}
function advance(g,dt){
 g.trainTest.time+=dt;
 tickDiagonCritters(g,dt);
 const markers=new Map();
 visitDiagonCritters(g,a=>{if(a.siteId)markers.set(a.siteId,a);});
 return markers;
}
test('custom homes still have Wild Lands clues and patrols fit within shovel reach',()=>{
 const g=world(),sites=treasureSites(g),markers=advance(g,.1);
 assert.equal(markers.size,22);
 for(const s of sites){
  assert.ok(ITEMS[s.item]);
  for(const [x,y] of markers.get(s.id).stops){
   assert.ok(Math.hypot(x-s.x,y-s.y)+21<Math.min(s.rx,s.ry));
  }
 }
});

test('two remote players skip all terrain queries until a camera sees a patrol stop',()=>{
 const g=world(),sites=treasureSites(g),[first,last]=[sites[0],sites.at(-1)];
 g.players=[{x:460,y:-6800,hp:100},{x:19450,y:9000,hp:100}];
 const queries=[];
 g.blocked=(x,y)=>{queries.push([x,y]);return queries.length===1;};
 tickDiagonCritters(g,.016);
 function camera(site){
  const animals=[];
  visitDiagonCritters(g,a=>animals.push(a),(point,pad)=>Math.abs(point.x-site.x)<pad&&Math.abs(point.y-site.y)<pad);
  return animals;
 }
 assert.deepEqual(camera(g.players[0]),[]);
 assert.deepEqual(camera(g.players[1]),[]);
 assert.equal(queries.length,0);
 // Only the outer edge of a potential stop is visible. The first stop is blocked.
 const [a]=camera({x:first.x+51,y:first.y});
 assert.deepEqual([a.siteId,a.x,a.y],[first.id,first.x+12,first.y-16]);
 const [same,b]=camera(last);
 assert.equal(same,a);
 assert.equal(b.siteId,last.id);
 assert.equal(b.phase,1+(sites.length-1)*.93);
 assert.equal(queries.length,3);
 camera(last);
 assert.equal(queries.length,3);
});

test('either player wakes a deferred patrol immediately, can catch it and must wait to recatch',()=>{
 const g=world(),site=treasureSites(g).at(-1);
 g.phase='play';g.persist=g.message=()=>{};
 const p={hp:100,x:0,y:0,id:2,equipment:{hand1:'critter_net'},inventory:[{type:'empty_jar',qty:1}],faceX:1,faceY:0};
 g.players=[{hp:100,x:0,y:0},p];
 tickDiagonCritters(g,.01);
 Object.assign(p,{x:site.x-26,y:site.y-10});
 g.trainTest.time=.02;tickDiagonCritters(g,.01);
 assert.match(diagonCritterPrompt(g,p),/MONARCH/);
 assert.ok(catchDiagonCritter(g,p));
 assert.ok(p.inventory.some(item=>item?.type==='caught_monarch_butterfly'));
 g.trainTest.time=359;tickDiagonCritters(g,.01);
 assert.equal(diagonCritterPrompt(g,p),'');
 g.trainTest.time=361;tickDiagonCritters(g,.01);
 assert.match(diagonCritterPrompt(g,p),/MONARCH/);
});

test('a remote discovery cancels pending placement and blocked terrain retries just once per refresh',()=>{
 const g=world(),[first,second]=treasureSites(g);
 let calls=0;
 g.blocked=()=>++calls<=5;
 tickDiagonCritters(g,.01);
 g.trainTest.digging={found:{[first.id]:true}};
 const view=()=>{
  const seen=[];
  visitDiagonCritters(g,a=>seen.push(a.siteId),s=>s===first||s===second);
  return seen;
 };
 assert.deepEqual(view(),[]);
 assert.deepEqual(view(),[]);
 assert.equal(calls,5);
 g.trainTest.time=1.1;tickDiagonCritters(g,.01);
 assert.deepEqual(view(),[second.id]);
 assert.equal(calls,6);
});

test('discovering an earlier treasure preserves the resting phases of distant butterflies',()=>{
 const g=world(),sites=treasureSites(g);
 tickDiagonCritters(g,.01);
 g.trainTest.digging={found:{[sites[0].id]:true}};
 const after=advance(g,1.1);
 assert.equal(after.size,sites.length-1);
 assert.equal(after.get(sites.at(-1).id).phase,1+(sites.length-1)*.93);
});
test('one discovery leaves the other patrols alone and cannot respawn on the catch timer',()=>{
 const g=world(),before=advance(g,.1),[id,a]=before.entries().next().value;
 g.trainTest.digging={holes:[],found:{[id]:true}};
 const first=advance(g,.4);
 assert.equal(first.get(id),a);
 assert.ok(a.moving&&a.altitude>0);
 const lift=a.altitude;
 advance(g,1);
 assert.ok(a.altitude>lift);
 assert.equal(advance(g,.7).size,before.size-1);
 assert.ok(!advance(g,361).has(id));
});
test('court and wilds share Villa discovery while outdoor coordinates stay separate',()=>{
 const g=world(),t=g.trainTest;
 g.house={name:'The Garden Villa',floors:[{x:1000,y:2000}]};
 t.finalGame={neighborhood:true,opened:false};
 assert.deepEqual([...advance(g,.1).keys()],['garden-oaks']);
 assert.equal(treasureSites(g)[0].x,964);
 t.digging={holes:[],found:{'garden-oaks':true}};
 t.finalGame.opened=true;
 const wild=advance(g,.1);
 assert.equal(wild.size,22);
 assert.ok(!wild.has('garden-oaks'));
 t.design.activeRoom='diagon';
 assert.equal(advance(g,.1).size,0);
});

test('six new Wild Lands treasure IDs and the seed-random penny remain stable across save and discovery',async()=>{
 const {Game}=await import('../src/core.mjs'),{enterWildLands}=await import('../src/wild-lands.mjs');
 const {saveSession,restoreSession}=await import('../src/session.mjs');
 const {tickDig}=await import('../src/digging.mjs');
 const {footstepMaterial}=await import('../src/audio.mjs');
 const g=new Game(()=>.5,{deferWorld:true});g.addPlayer('keyboard');g.start();g.persist=()=>{};assert.ok(enterWildLands(g,{persistent:true}).ok);
 g.trainTest.preparing=false;g.trainTest.streamDisabled=true;
 const p=g.players[0];p.equipment.hand1='shovel';
 const sites=treasureSites(g).filter(s=>s.item.startsWith('buried_'));assert.equal(sites.length,6);
 const ids=sites.map(s=>s.id);assert.equal(new Set(ids).size,6);
 const penny=sites.find(s=>s.item==='buried_wishing_penny');
 assert.equal(treasureSites(g).find(s=>s.id===penny.id),penny);
 const randomPositions=new Set(Array.from({length:30},(_,seed)=>treasureSites({...g,seed}).find(s=>s.id===penny.id)).map(s=>s.x+','+s.y));
 assert.ok(randomPositions.size>2);
 for(const site of sites){
  const dig=()=>{Object.assign(p,{x:site.x,y:site.y+21,faceX:0,faceY:-1,attack:0,stun:0,swimming:false,jumpHeight:0,groundHeight:0,bedRest:null,trainRide:null,room:null,vehicleId:null,broomMount:null,pirateRide:null});
   assert.ok(!g.blocked(p.x,p.y,5)&&!g.blocked(site.x,site.y,5),site.id+' is reachable');
   assert.ok(['grass','dirt','mud','sand'].includes(footstepMaterial(g,p)),site.id+' is on diggable ground');
   g.attack(p);assert.ok(p.digTarget,site.id+' starts real shovel swing');p.attack=.29;tickDig(g,p);
  };
  g.trainTest.time+=1.1;tickDiagonCritters(g,.016);
  let marker;visitDiagonCritters(g,a=>{if(a.siteId===site.id)marker=a},a=>Math.hypot(a.x-site.x,a.y-site.y)<80);
  assert.equal(marker?.kind,'monarch_butterfly',site.id+' clue');
  assert.ok(marker.stops.every(([x,y])=>!g.blocked(x,y,3)));
  const count=()=>g.loot.filter(l=>l.type===site.item).length;const before=count();
  dig();assert.equal(count(),before+1,site.id+' drops exactly one treasure');assert.ok(g.trainTest.digging.found[site.id]);
  dig();assert.equal(count(),before+1,site.id+' cannot duplicate');
  g.trainTest.time+=2.1;tickDiagonCritters(g,2.1);marker=null;visitDiagonCritters(g,a=>{if(a.siteId===site.id)marker=a},a=>Math.hypot(a.x-site.x,a.y-site.y)<80);assert.equal(marker,null,site.id+' monarch departs');
 }
 const saved=JSON.parse(JSON.stringify(saveSession(g))),restored=restoreSession(saved);
 assert.deepEqual(treasureSites(restored).find(s=>s.id===penny.id),penny);
 assert.ok(ids.every(id=>restored.trainTest.digging.found[id]));
 assert.ok(sites.every(s=>restored.loot.some(l=>l.type===s.item)));
});
