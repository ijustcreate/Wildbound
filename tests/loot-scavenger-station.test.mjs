import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {railwayStations} from '../src/railway-station.mjs';
import {stationEntrance} from '../src/station-building.mjs';
import {enableExpeditionLayers,withExpeditionPlayer} from '../src/expedition-player-layers.mjs';
import {lootScavengerSubjects,lootScavengerHoles,scavengerEligible,lootScavengerPresentation} from '../src/loot-scavengers.mjs';
function stationGame(){const g=new Game(()=>.5);g.addPlayer('keyboard');g.start();g.openingBoard=false;g.persist=()=>{};assert(enterWildLands(g).ok);let p=g.players[0];g.trainTest.preparing=false;g.openingBoard=false;g.enemies=[];const s=railwayStations(g.trainTest.design).find(w=>!w.station.platformOnly&&w.station.visualId==='house').station,e=stationEntrance(s);Object.assign(p,{x:e.x+e.nx*42,y:e.y+e.ny*42,name:'DAD',equipment:{hand1:'sword'}});g.update(.02,{keyboard:{}});return {g,p,s};}
function step(g,seconds){let end=g.time+seconds;while(g.time<end-.00001){const dt=Math.min(.05,end-g.time);g.time+=dt;g.tickWorldLoot(dt);}}
test('actual Wild Lands station: inventory roses and two filled bags removed in hidden ordinary cleanup',()=>{
 const {g,p,s}=stationGame();g.loot=[];
 p.inventory=[{type:'rose',qty:5},{type:'crafting_bag',qty:1,contents:[{type:'stone',qty:8}]},{type:'armor_bag',qty:1,contents:[{type:'sword',qty:1}]},{type:'pumpkin',qty:3}];
 p.ui={panel:'pack',index:0};for(let i=0;i<4;i++){p.ui.index=i;g.inventoryAction(p,'drop');}
 const actual=g.loot.filter(l=>l.playerDropped);assert.deepEqual(actual.map(l=>[l.type,l.qty]),[['rose',5],['crafting_bag',1],['armor_bag',1],['pumpkin',3]]);assert(actual.every(l=>Math.hypot(l.x-p.x,l.y-p.y)<100&&scavengerEligible(l)));assert.deepEqual(actual[1].contents,[{type:'stone',qty:8}]);assert.deepEqual(actual[2].contents,[{type:'sword',qty:1}]);assert(p.inventory.every(l=>!l));
 g.tickWorldLoot(0);step(g,59.9);assert(actual.every(l=>!l.scavenger&&g.loot.includes(l)));step(g,.3);assert(actual.some(l=>l.scavenger));assert.equal(lootScavengerSubjects(g).length,0);assert.equal(lootScavengerHoles(g).length,0);step(g,12);assert(actual.every(l=>!g.loot.includes(l)),JSON.stringify(actual.map(l=>[l.type,l.scavenger?.phase,l.x,l.y])));console.log('Verified station',s.name,'time',g.time,'removed',actual.map(l=>[l.type,l.qty]));
});

test('actual station late fade pickup is a single award and dropping again restarts 60 seconds',()=>{
 const {g,p}=stationGame();g.loot=[];p.inventory=[{type:'rose',qty:5}];p.ui={panel:'pack',index:0};g.inventoryAction(p,'drop');p.ui=null;const first=g.loot.find(l=>l.type==='rose');const origin={x:first.x,y:first.y};g.tickWorldLoot(0);step(g,69.8);assert.equal(first.scavenger.phase,'carry');const look=lootScavengerPresentation(g,first);assert(look.alpha>0&&look.alpha<.3,JSON.stringify(look));Object.assign(p,origin);assert.equal(g.nearbyLoot(p),first);assert.equal(g.collect(p,first),true);assert.equal(g.collect(p,first),false);assert.equal(p.inventory.filter(Boolean).reduce((n,l)=>n+(l.type==='rose'?l.qty:0),0),5);assert(!g.loot.includes(first));p.ui={panel:'pack',index:p.inventory.findIndex(l=>l?.type==='rose')};g.inventoryAction(p,'drop');p.ui=null;const next=g.loot.find(l=>l.type==='rose');assert(next&&next.id!==first.id&&!next.scavenger&&next.scavengeSince===undefined);g.tickWorldLoot(0);step(g,59.9);assert(g.loot.includes(next)&&!next.scavenger);step(g,12);assert(!g.loot.includes(next));assert(!p.inventory.some(l=>l?.type==='rose'));
});

test('actual Twilight station player drops become visible at ten seconds and can be collected from a carrying rat',()=>{
 const {g,p}=stationGame();enableExpeditionLayers(g);p.twilightReality=true;withExpeditionPlayer(g,p,()=>{
  g.loot=[];p.inventory=[{type:'rose',qty:5}];p.ui={panel:'pack',index:0};g.inventoryAction(p,'drop');p.ui=null;const l=g.loot.find(x=>x.type==='rose');assert(l);g.tickWorldLoot(0);step(g,9.9);assert(!l.scavenger);step(g,.3);assert(l.scavenger&&l.scavenger.realm==='void');assert(lootScavengerSubjects(g).length>0);assert.equal(lootScavengerHoles(g).length,0);let elapsed=0;while(l.scavenger?.phase!=='carry'&&elapsed<25){step(g,.1);elapsed+=.1;}assert.equal(l.scavenger?.phase,'carry');step(g,Math.max(0,l.scavenger.duration-.2));Object.assign(p,{x:l.x,y:l.y});assert.equal(g.nearbyLoot(p),l);assert.equal(g.collect(p,l),true);assert.equal(g.collect(p,l),false);assert.equal(p.inventory.find(i=>i?.type==='rose').qty,5);assert(!g.loot.includes(l));
 });
});
