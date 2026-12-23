import test from 'node:test';
import assert from 'node:assert/strict';
import {WARDROBE_WILDS_SITE as S,WARDROBE_TUMNUS as T,wardrobeWildsSiteActive,wardrobeWildsPortalVisible,wardrobeWildsPortalNear,wardrobeWildsSiteBlocked,wardrobeTumnusNear,wardrobeTumnusPrompt,interactWardrobeTumnus,wardrobeTumnusDialogueView,wardrobeTumnusDialogueAction,wardrobeWildsLights} from '../src/wardrobe-wilds-site.mjs';
import {wardrobeWildsDrawables} from '../src/wardrobe-wilds-art.mjs';
import {wildLandsDesign,ensureNorthernRailStops} from '../src/wild-lands.mjs';
import {buildTrainRoute,nearestTrainTrack} from '../src/train-track.mjs';
import {wildLandsSurfaceAt,wildLandsGround} from '../src/wild-lands-world.mjs';
import {nativeWildBiome,nativeWildTile,nativeWildBlocked} from '../src/wild-native-biomes.mjs';
import {wildLandsPathAt,wildLandsTrailDistance} from '../src/wild-lands-geography.mjs';
const g=()=>({trainTest:{design:{wildLands:true}},sky:{elapsed:30},players:[]});
const at=(o)=>({x:o.x,y:o.y,hp:10,device:'keyboard'});
test('portal is visible at exact dawn/day/dusk boundaries and vanishes fully at night',()=>{
 const a=g(),p=at(S);
 for(const elapsed of [0,239.999,240,299.99,450,479.9,480]){
  a.sky.elapsed=elapsed;assert.equal(wardrobeWildsPortalVisible(a),true);assert.equal(wardrobeWildsPortalNear(a,p),true);
 }
 for(const elapsed of [300,390,449.99]){
  a.sky.elapsed=elapsed;assert.equal(wardrobeWildsPortalVisible(a),false);assert.equal(wardrobeWildsPortalNear(a,p),false);
 }
 assert.equal(wardrobeWildsPortalNear(a,{...p,trainRide:{}}),false);
});
test('indoor, starting Maple, overview and Twilight views cannot reveal the clearing',()=>{
 for(const t of [{design:{wildLands:false}},{design:{wildLands:true,activeRoom:'attic'}},{design:{wildLands:true},wildLandsOverview:true},{design:{wildLands:true},activeTwilightReality:true},{design:{wildLands:true},finalGame:{neighborhood:true,opened:false}}]){
  const a={trainTest:t,sky:{elapsed:0}};assert.equal(wardrobeWildsSiteActive(a),false);assert.equal(wardrobeWildsDrawables(a).length,0);assert.equal(wardrobeWildsLights(a).length,0);
 }
});
test('site has persistent fixtures and NPC at night, portal only non-night, and view culling',()=>{
 const a=g();assert.equal(wardrobeWildsDrawables(a).length,7);assert.equal(wardrobeWildsLights(a).length,2);
 a.sky.elapsed=350;assert.equal(wardrobeWildsDrawables(a).length,6);assert.equal(wardrobeWildsLights(a).length,1);assert.equal(wardrobeTumnusNear(a,at(T)),true);
 assert.equal(wardrobeWildsDrawables(a,{left:0,right:100,top:0,bottom:100}).length,0);
});
test('footprint collision is bounded, entrance and south lane stay open, existing overlaps can leave',()=>{
 assert.equal(wardrobeWildsSiteBlocked(S.x,S.y),false);
 assert.equal(wardrobeWildsSiteBlocked(S.arrival.x,S.arrival.y),false);
 for(let y=S.y;y<=S.y+140;y+=10)assert.equal(wardrobeWildsSiteBlocked(S.x,y,10),false);
 for(const o of [S.lamp,...S.trees,T])assert.equal(wardrobeWildsSiteBlocked(o.x,o.y,8),true);
 assert.equal(wardrobeWildsSiteBlocked(S.lamp.x+8,S.lamp.y,8,S.lamp),false);
 assert.equal(wardrobeWildsSiteBlocked(0,0),false);
});
test('Mr Tumnus dialogue uses owner per player, controller next/use and friendly answers after sunset',()=>{
 const a=g();a.sky.elapsed=350;const p=at(T);
 assert.equal(wardrobeTumnusPrompt(a,p),'TALK TO MR TUMNUS');
 assert.equal(interactWardrobeTumnus(a,p),true);
 assert.equal(p.ui.shop,'npc-dialogue');
 assert.equal(wardrobeTumnusDialogueAction(a,p,'next'),true);
 assert.equal(p.ui.index,1);wardrobeTumnusDialogueAction(a,p,'use');
 assert.match(wardrobeTumnusDialogueView(a,p).text,/night falls/);
 wardrobeTumnusDialogueAction(a,p,'greeting');
 wardrobeTumnusDialogueAction(a,p,'choice:2');
 assert.match(wardrobeTumnusDialogueView(a,p).text,/snow/);
 wardrobeTumnusDialogueAction(a,p,'close');assert.equal(p.ui,null);
});
test('real Frostmere native surface, terrain, rail and generated props leave safe arrival and promenade',()=>{
 const design=wildLandsDesign(),t={design,route:buildTrainRoute(design),otherRoutes:design.routes.filter(r=>r.id!==design.activeRoute).map(r=>buildTrainRoute(design,r.id)),streamDisabled:true,prepareWorkerRegions:true};ensureNorthernRailStops(t);
 for(const [dx,dy] of [[0,0],[0,62],[62,24],[-64,24],[0,130],[-20,80],[20,80]]){
  const x=S.x+dx,y=S.y+dy;assert.equal(wildLandsSurfaceAt(design,x,y),'grass');assert.equal(nativeWildBiome(design,x,y),'ice');assert.equal(nativeWildTile(t,x,y),'snow');assert.equal(nativeWildBlocked(t,x,y,12),false);
 }
 for(const p of S.trees)assert.equal(nativeWildTile(t,p.x,p.y),'snow');
 assert.ok(wildLandsTrailDistance(S.x,S.y)>200);
 for(const p of [S,S.arrival,S.lamp,T,...S.trees]){assert.equal(wildLandsPathAt(p.x,p.y),false);assert.ok(wildLandsTrailDistance(p.x,p.y)>100);}
 assert.equal(wardrobeWildsPortalNear(g(),at({x:9584,y:4832})),false);
 for(const r of [t.route,...t.otherRoutes])assert.ok(nearestTrainTrack(r,S.x,S.y).distance>500);
});


test('Tumnus waits at the lamppost through the entire day and gives exact actual dawn timing on greeting',async()=>{
 const {wardrobeSecondsUntilDawn}=await import('../src/wardrobe-wilds-site.mjs');
 const a=g(),p=at(T);
 assert.ok(Math.hypot(T.x-S.lamp.x,T.y-S.lamp.y)<45);
 for(const [elapsed,wait] of [[0,0],[240,0],[299.99,0],[300,150],[350,100],[449.01,1],[450,0],[479.9,0],[830,100]]){
  a.sky.elapsed=elapsed;
  assert.equal(wardrobeSecondsUntilDawn(a),wait);assert.ok(wardrobeTumnusNear(a,p));
  assert.ok(interactWardrobeTumnus(a,p));const view=wardrobeTumnusDialogueView(a,p);
  if(wait)assert.match(view.text,/at dawn|At dawn/);else assert.doesNotMatch(view.text,/returns \(in about/);
  if(wait===100)assert.match(view.text,/1 minute and 40 seconds/);
  if(wait===1)assert.match(view.text,/1 second\)/);
  wardrobeTumnusDialogueAction(a,p,'close');
 }
});
