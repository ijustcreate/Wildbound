import test from 'node:test';
import assert from 'node:assert/strict';
import {treasureSites} from '../src/treasure-sites.mjs';
import {tickDiagonCritters,visitDiagonCritters} from '../src/diagon-critters.mjs';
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
 assert.equal(markers.size,16);
 for(const s of sites){
  assert.ok(ITEMS[s.item]);
  for(const [x,y] of markers.get(s.id).stops){
   assert.ok(Math.hypot(x-s.x,y-s.y)+21<Math.min(s.rx,s.ry));
  }
 }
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
 assert.equal(wild.size,16);
 assert.ok(!wild.has('garden-oaks'));
 t.design.activeRoom='diagon';
 assert.equal(advance(g,.1).size,0);
});
