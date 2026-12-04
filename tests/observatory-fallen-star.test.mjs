import test from 'node:test';
import assert from 'node:assert/strict';
import {observeSky} from '../src/observatory-sky.mjs';
import {meteorFrame,observatoryWeather,witnessMeteor} from '../src/observatory-meteors.mjs';
import {beachPrompt,searchFallenStar,impactBlocked,STAR_BEACH} from '../src/fallen-star-beach.mjs';
import {wildLandsGround,wildLandsSurface} from '../src/wild-lands-world.mjs';
import {figurePins} from '../src/observatory-figure-pins.mjs';

test('the reticle resolves the actual constellation of Castor, Pollux and Alcyone',()=>{
 const sky=observeSky({date:'2026-12-04T07:43:00Z',latitude:37.99,longitude:-121.35,apparent:true});
 for(const [hip,symbol] of [[36850,'Gem'],[37826,'Gem'],[17702,'Tau']]){
  const s=sky.starById.get(hip);assert.equal(sky.regionAt(s.az,s.alt).symbol,symbol);
 }
 for(const pins of Object.values(figurePins))for(const [,,id] of pins)assert.ok(sky.starById.has(id),String(id));
});

test('shower trails come in separate bursts from the announced patch of sky',()=>{
 const t={observatoryMeteors:{epoch:0,seed:41,observers:{}}};
 let previous=false,bursts=0,sawFinal=false;
 for(let tick=0;tick<3000;tick++){
  t.time=tick/10;
  const w=observatoryWeather(t),streak=meteorFrame(t);
  if(streak&&!streak.final){
   assert.ok(Math.abs((streak.az-w.az+540)%360-180)<27);
   if(!previous)bursts++;
  }
  if(streak?.final)sawFinal=true;
  previous=!!streak;
 }
 assert.ok(bursts>100&&sawFinal);
 t.time=330;assert.equal(observatoryWeather(t).active,false);
 t.time=1081;assert.equal(observatoryWeather(t).active,true);
});

test('a five-minute shower only unlocks the beach when its final strike is witnessed',()=>{
 const p={id:1,hp:10,inventory:[],...STAR_BEACH},other={...p,id:2};
 const t={time:100,design:{wildLands:true}},g={trainTest:t,players:[p,other]};
 const {q}=observatoryWeather(t);assert.equal(impactBlocked(t,p.x,p.y),false);
 assert.equal(wildLandsSurface(t.design,p.x,p.y),'grass');
 assert.equal(wildLandsGround(t.design,p.x,p.y),'beach');
 t.time=q.epoch+40;assert.equal(witnessMeteor(g,p),false);
 t.time=q.epoch+299.8;assert.equal(meteorFrame(t).impact,true);
 assert.equal(witnessMeteor(g,p),true);assert.equal(witnessMeteor(g,p),false);
 assert.equal(impactBlocked(t,p.x,p.y),true);assert.equal(impactBlocked(t,p.x+1,p.y,7,p),false);assert.equal(beachPrompt(g,p),'');
 q.observers[p.id]='assigned';assert.equal(beachPrompt(g,other),'');
 assert.ok(beachPrompt(g,p));p.inventory=Array.from({length:100},()=>({type:'fallen_star_chunk',qty:1}));
 searchFallenStar(g,p);assert.equal(q.observers[p.id],'assigned');
 p.inventory=[];assert.equal(searchFallenStar(g,p),true);assert.equal(p.inventory[0].type,'fallen_star_chunk');
 assert.equal(searchFallenStar(g,p),false);
 t.time=q.epoch+300;assert.equal(observatoryWeather(t).active,false);assert.equal(witnessMeteor(g,other),false);
});

