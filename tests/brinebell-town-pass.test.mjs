import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {discoverFloo} from '../src/floo-knowledge.mjs';
import {give} from '../src/items.mjs';
import {enterWildLandsByFloo} from '../src/lobby-floo.mjs';
import {trainPrompt,trainWorldBlocked} from '../src/train-test.mjs';
import {beaconDeck,brinebellSurface,brinebellBuildings,brinebellHearth,brinebellBlocked} from '../src/brinebell-layout.mjs';

test('arrive by Floo, walk into the street and back inside the firebox',()=>{
 const g=new Game(()=>.42,{deferWorld:true}),p=g.addPlayer('keyboard');
 discoverFloo(g,p,'brinebell-sedge-salve');
 give(p.inventory,'floo_powder',3);
 assert.ok(enterWildLandsByFloo(g,p,'brinebell-sedge-salve').ok);
 const d=g.trainTest.design,h=brinebellBuildings(d)[2],fire=brinebellHearth(d);
 const walk=(x,y)=>{
  for(let j=0;j<100;j++){
   const dx=x-p.x,dy=y-p.y,d=Math.hypot(dx,dy);
   if(d<.02)return;
   const k=Math.min(1,4/d);g.moveActor(p,dx*k,dy*k);
  }
  assert.fail('stuck at '+[p.x-h.base.x,p.y-h.base.y]+' walking to '+[x-h.base.x,y-h.base.y]);
 };
 const route=[[fire.x,fire.y+40],[h.x,h.y-57],[h.x,h.y+84]];
 for(const point of [...route,...route.reverse()])walk(...point);
 walk(fire.x,fire.y+12);
 assert.match(trainPrompt(g,p),/FLOO/);
 assert.ok(trainWorldBlocked(g,fire.x,fire.y-5,8),'solid firebox cannot be entered');
 assert.ok(trainWorldBlocked(g,fire.x+20,fire.y-5,8));
 assert.ok(trainWorldBlocked(g,fire.x,fire.y-26,8));
 for(const f of h.furniture.filter(f=>f.brinebellPart==='herbbeds')){
  assert.ok(trainWorldBlocked(g,f.x+30,f.y+18,8));
 }
});

test('all fifteen doorways are walkable in both directions with the actual player collision path',()=>{
 const g=new Game(()=>.42,{deferWorld:true}),p=g.addPlayer('keyboard');
 discoverFloo(g,p,'brinebell-sedge-salve');
 give(p.inventory,'floo_powder',1);
 assert.ok(enterWildLandsByFloo(g,p,'brinebell-sedge-salve').ok);
 for(const h of brinebellBuildings(g.trainTest.design)){
  Object.assign(p,{x:h.x,y:h.y-32});
  for(const direction of [1,-1]){
   for(let i=0;i<17;i++)g.moveActor(p,0,4*direction);
   assert.ok(Math.abs(p.y-h.y-(direction===1?36:-32))<1,h.name+' stopped at '+(p.y-h.y));
  }
 }
});

test('each home has four individually editable original designs and no overlapping interior solids',()=>{
 const d={wildLands:true},all=new Set();
 for(const h of brinebellBuildings(d)){
  const own=h.furniture.filter(f=>f.harborTrade);
  assert.equal(own.length,4);
  own.forEach(o=>all.add(o.brinebellPart));
  const solids=h.furniture.filter(f=>f.solid&&f.brinebellHouse);
  for(const a of solids)for(const b of solids){
   if(a===b)continue;
   assert.ok(a.x+a.w<=b.x||b.x+b.w<=a.x||a.y+a.h<=b.y||b.y+b.h<=a.y,h.name+' '+a.kind+' '+b.kind);
  }
 }
 assert.equal(all.size,60);
});

import {brinebellPlacementClear} from '../src/brinebell-layout.mjs';
import {BRINEBELL_CAST} from '../src/brinebell-data.mjs';
import {householdStory} from '../src/brinebell-room-stories.mjs';
test('verge species avoid streets and buildings, and every villager has local history',()=>{
 const d={wildLands:true},plantings=brinebellBuildings(d).flatMap(h=>h.trees);
 for(const kind of ['tide_lavender','amber_bellflower','shell_poppy','short_grass','tall_grass','tree']){
  assert.ok(plantings.some(p=>p.kind===kind),kind);
 }
 for(const p of plantings)if(p.harborPlant||p.id.startsWith('garden-'))assert.ok(brinebellPlacementClear(p.x,p.rootY,12),p.id);
 for(const {key} of BRINEBELL_CAST)assert.ok(householdStory(key,{}),key);
 for(const key of ['pip','fenna','ada'])assert.notEqual(householdStory(key,{}),householdStory(key,{ship:'owned',lost:'done',crush:'done'}));
});

import {getPlacement,applyPlacement,placementOverride,restorePlacementOverrides} from '../src/live-edit-placement.mjs';
test('Edit selects the raised art, keeps rugs on the ground, and restores a moved spinning wheel',()=>{
 const open=()=>{
  const g=new Game(()=>.42,{deferWorld:true}),p=g.addPlayer('keyboard');
  discoverFloo(g,p,'brinebell-sedge-salve');
  give(p.inventory,'floo_powder',1);assert.ok(enterWildLandsByFloo(g,p,'brinebell-sedge-salve').ok);
  return g;
 };
 const g=open(),house=brinebellBuildings(g.trainTest.design).find(h=>h.key==='croft');
 const wheel=house.furniture.find(f=>f.brinebellPart==='spindleWheel');
 const id='furniture:'+house.id+':'+wheel.id,old=getPlacement(g,id);
 assert.equal(old.bounds.y,wheel.y-wheel.artLift);
 const rug=house.furniture.find(f=>f.ground);
 assert.equal(getPlacement(g,'furniture:'+house.id+':'+rug.id).groundLayer,true);
 const moved={x:old.x+8,y:old.y+2};assert.ok(applyPlacement(g,id,moved));
 assert.equal(getPlacement(g,id).x,moved.x);
 const saved=placementOverride(g,id,moved);
 const fresh=open();restorePlacementOverrides(fresh,{[id]:saved});
 assert.equal(getPlacement(fresh,id).x,moved.x);
});

test('Beacon bridge has an open walking line with moving water beneath',()=>{
 const {x,y,w,h}=beaconDeck;
 for(let u=x;u<x+w;u+=4){
  assert.equal(brinebellSurface(u,y+h/2),'grass');
  assert.equal(brinebellBlocked({},u,y+h/2,8),false);
 }
 assert.ok(['shallow','water'].includes(brinebellSurface(x+w/2,y+h/2,true)));
});
