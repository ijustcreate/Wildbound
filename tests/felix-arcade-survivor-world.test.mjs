import test from 'node:test';
import assert from 'node:assert/strict';
import {createSurvivorGame,SURVIVOR_ENEMIES} from '../src/felix-arcade-survivor.mjs';
import {survivorLayout} from '../src/felix-arcade-survivor-layout.mjs';
import {huntClimate,huntWater,huntBuildings,huntInside,huntSolid,huntLocalTypes} from '../src/felix-arcade-survivor-world.mjs';
const near=(a,b,r=6)=>Math.hypot(a.x-b.x,a.y-b.y)<r;
function fixture(seed,x,y){
 const g=createSurvivorGame({seed});g.start();const d=g.exportSave();
 Object.assign(d.p,{x,y,hp:100,maxHp:100});d.enemies=[];d.spawnClock=99;d.burstClock=99;d.waveBanner=0;
 assert(g.importSave(d));return g;
}
function travel(g,x,y,frames=480){
 for(let i=0;i<frames;i++){
  const p=g.inspect().player;if(near(p,{x,y},2))break;
  const a=Math.atan2(y-p.y,x-p.x);
  g.update(1/60,{x:Math.cos(a),y:Math.sin(a)});
 }
 return g.inspect().player;
}
test('all ten layouts have forest, marsh, desert, snow, connected shallow bank and deep lake',()=>{
 for(let seed=0;seed<10;seed++){
  const b=huntBuildings(survivorLayout(seed));assert.equal(b.length,5);assert.equal(new Set(b.map(a=>a.id)).size,5);
  for(const h of b){const x=h.x+h.w/2,y=h.y+h.h/2;assert(!huntSolid(b,x,y));assert(huntInside(h,x,y));assert(huntSolid(b,h.x+2,y));assert(!huntSolid(b,x,h.y+h.h));}
 }
 assert.equal(huntClimate(500,350),'forest');assert.equal(huntClimate(1900,160),'snow');assert.equal(huntClimate(1900,1100),'desert');
 assert.equal(huntWater(560,926),'deep');assert.equal(huntWater(740,920),'shallow');assert.equal(huntWater(900,926),'land');
});
test('actual player cannot cross side wall but enters and exits every door and resumes from inside',()=>{
 for(const h of huntBuildings(survivorLayout(17))){
  const x=h.x+h.w/2,y=h.y+h.h;
  let g=fixture(17,h.x-12,h.y+h.h/2);
  assert(!travel(g,h.x+12,h.y+h.h/2,180).inside);
  g=fixture(17,x,y+15);
  assert.equal(travel(g,x,y-14).inside,h.id);
  const d=g.exportSave(),b=createSurvivorGame({seed:17});assert(b.importSave(d));assert.equal(b.inspect().player.inside,h.id);
  assert.equal(travel(b,x,y+16).inside,null);
 }
});
test('shallows and deep water set movement mode and slow actual movement before returning to land',()=>{
 let g=fixture(17,835,926);
 const land=travel(g,790,926,24);const shallow=travel(g,710,926);assert.equal(shallow.water,'shallow');
 const deep=travel(g,560,926,700);assert.equal(deep.water,'deep');
 const from=g.inspect().player;g.update(1/60,{x:1});assert(g.inspect().player.x-from.x<1.0);
 assert.equal(travel(g,835,926,900).water,'land');assert(land.x<835);
});
test('local ecology keeps exact enemy pool valid at spawn location and repeats beside unchanged wave pressure',()=>{
 const pools=[huntLocalTypes(500,350,12),huntLocalTypes(1900,150,12),huntLocalTypes(1900,1100,12)];
 assert.notDeepEqual(pools[0],pools[1]);assert.notDeepEqual(pools[1],pools[2]);
 for(const p of pools)assert(p.every(i=>SURVIVOR_ENEMIES[i]&&i<12));
 const g=fixture(17,500,350);const save=g.exportSave();save.time=47.95;save.wave=2;save.spawnClock=.02;
 assert(g.importSave(save));g.update(.1,{});const foes=g.inspect().enemies;
 assert(foes.some(e=>!e.local));assert(foes.some(e=>e.local));
 for(const e of foes.filter(e=>e.local))assert(huntLocalTypes(e.x,e.y,2).includes(SURVIVOR_ENEMIES.findIndex(a=>a.id===e.id)));
});
test('native tree trunks and tombstone bases obstruct the actual player but can be walked around',()=>{
 const g=fixture(17,1120,704);
 for(const kind of ['tree','grave']){
   const o=g.inspect().footprints.find(v=>v.kind===kind&&v.x>20&&v.y>40&&v.y<660);
   assert(o);
   const p=fixture(17,o.x-11,o.y),approach=travel(p,o.x,o.y,60);
   assert(approach.x<o.x-3,kind+' blocked');
   travel(p,approach.x,o.y+14,180);
   const around=travel(p,o.x+10,o.y+14,180);
   assert(around.x>o.x+3,kind+' walked around');
 }
});
