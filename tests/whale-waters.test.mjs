import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {whaleDeepWater,whaleWaterRegion,randomWhaleShore,isWhaleShore,WHALE_WATERS} from '../src/whale-waters.mjs';
import {enterWhale,washAshore,oceanWhaleEligible} from '../src/whale.mjs';
import {trainWorldBlocked} from '../src/train-test.mjs';
function setup(){const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard');g.persist=()=>{};enterWildLands(g,{persistent:true});g.trainTest.preparing=false;return {g,p};}
test('marked northern waters admit deep swimmers and exclude unrelated seas, land and vehicles',()=>{
 const {g,p}=setup();
 for(const [x,y]of [[3400,-1600],[10800,-4300],[15700,-1600]]){
  assert.ok(whaleWaterRegion(x,y));assert.ok(whaleDeepWater(g.trainTest.design,x,y),[x,y].join(','));
  Object.assign(p,{x,y,swimming:true,hp:100,room:null});assert.equal(oceanWhaleEligible(g,p),true);
  p.swimming=false;assert.equal(oceanWhaleEligible(g,p),false);
 }
 for(const [x,y]of [[500,-8000],[19000,6000],[3500,-5000],[7000,5000]])assert.equal(whaleDeepWater(g.trainTest.design,x,y),false);
 Object.assign(p,{x:3400,y:-1600,swimming:true,broomMount:{}});assert.equal(oceanWhaleEligible(g,p),false);
});
test('random shores sample all three areas and remain clear coastal ground',()=>{
 const {g,p}=setup(),found=new Set();
 for(let i=0;i<3;i++)for(const fraction of [.13,.78]){
  let call=0;g.random=()=>call++===0?(i+.1)/3:fraction;
  const shore=randomWhaleShore(g,p);assert.ok(shore);assert.equal(shore.whaleRegion,WHALE_WATERS[i].id);
  assert.ok(isWhaleShore(g.trainTest.design,shore));assert.equal(trainWorldBlocked(g,shore.x,shore.y,9),false);found.add(shore.x+','+shore.y);
 }
 assert.ok(found.size>=5);
});
test('fatal stomach washout rerolls instead of reusing the remembered beach, persists and heals',()=>{
 const {g,p}=setup();let persisted=0;g.persist=()=>persisted++;
 p.whaleShore={x:1200,y:-800};enterWhale(g,p);p.hp=0;
 let call=0;g.random=()=>call++===0?.9:.3;assert.equal(washAshore(g,p,true),true);
 assert.equal(p.room,null);assert.ok(p.hp>0);assert.equal(p.swimming,false);assert.equal(p.field.whaleWashouts,1);
 assert.ok(isWhaleShore(g.trainTest.design,p));assert.notDeepEqual(p.whaleShore,{x:1200,y:-800});assert.ok(persisted>=2);
});
