import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {nightWildAnimal,nightWildAggro,nightWildDamage,wildNight} from '../src/night-wildlife.mjs';
import {tickWildBiomeSpawns,wildBiomeTargets,tickWildBiomeLeash,wildBiomeSafe} from '../src/wild-biome-spawns.mjs';
import {MERLOCK_CAMPS} from '../src/wild-merlock-camps.mjs';
function fixture(){
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Scout');
 g.phase='play';g.persist=g.onSound=()=>{};assert.ok(enterWildLands(g,{persistent:true}).ok);
 g.openingBoard=false;g.trainTest.preparing=false;g.trainTest.streamDisabled=true;
 return {g,p,t:g.trainTest};
}
const spawn=(g,p,t,n=24)=>{for(let i=0;i<n;i++){t.time+=.36;g.time+=.36;tickWildBiomeSpawns(g);}};
const place=(p,x,y)=>Object.assign(p,{x,y,invuln:0,room:null,ui:null});
test('night only changes actual animal hit power, not stored damage or friendly/Merlock stats',()=>{
 const {g,p,t}=fixture();place(p,6000,4800);
 const wolf={id:g.nextId++,kind:'wolf',faction:'enemy',hp:50,maxHp:50,damage:20,x:p.x+15,y:p.y,state:'hunt'};
 const before=wolf.damage,hit=elapsed=>{
  g.sky.elapsed=elapsed;p.hp=p.maxHp;p.invuln=0;g.hurt(p,20,wolf,{unmitigated:true,shieldChecked:true});return p.maxHp-p.hp;
 };
 const day=hit(120),night=hit(320),dawn=hit(460);
 assert.ok(day>0);assert.ok(Math.abs(night-day*1.15)<1e-6);assert.equal(day,dawn);assert.equal(wolf.damage,before);
 g.sky.elapsed=320;
 assert.ok(nightWildAnimal(g,wolf));assert.equal(nightWildDamage(g,wolf),1.15);assert.equal(nightWildAggro(g,wolf),1.1);
 for(const e of [{...wolf,kind:'shore_goblin'},{...wolf,faction:'ally'},{...wolf,pet:true},{...wolf,controlledBy:1},{...wolf,hp:0}])assert.equal(nightWildDamage(g,e),1);
 t.design.activeRoom='caverns';assert.equal(wildNight(g),false);
});
test('notice and pursuit ranges are 10 percent larger at night and return by dawn',()=>{
 const {g,p,t}=fixture();place(p,6000,4800);assert.equal(wildBiomeSafe(t,p.x,p.y),false);
 const e={id:55,kind:'wolf',faction:'enemy',hp:50,x:p.x-135,y:p.y,homeX:p.x-135,homeY:p.y,wildSpawnKey:'test',wildSpawnRoom:'surface'};
 g.sky.elapsed=120;assert.equal(wildBiomeTargets(g,e,[p]).length,0);
 g.sky.elapsed=320;assert.equal(wildBiomeTargets(g,e,[p]).length,1);
 e.x=p.x-222;e.homeX=e.x;assert.equal(wildBiomeTargets(g,e,[p]).length,1);
 g.sky.elapsed=455;assert.equal(wildBiomeTargets(g,e,[p]).length,0);
});
test('nocturnal roamers supplement forest spider populations without exceeding native cap',()=>{
 const {g,p,t}=fixture();place(p,6000,4800);
 g.sky.elapsed=120;spawn(g,p,t);assert.equal(g.enemies.some(e=>e.nocturnalForestSpider),false);
 const other=fixture();place(other.p,6000,4800);other.g.sky.elapsed=320;spawn(other.g,other.p,other.t);
 const extra=other.g.enemies.filter(e=>e.nocturnalForestSpider&&e.hp>0);
 assert.ok(extra.length>0,'night adds roaming spiders');
 assert.ok(other.g.enemies.filter(e=>e.wildSpawnKey&&e.hp>0).length<=24);
 assert.ok(extra.every(e=>e.kind==='spider'&&e.wildSpawnBiome==='forest'));
 other.g.sky.elapsed=460;spawn(other.g,other.p,other.t,3);
 assert.equal(other.g.enemies.some(e=>e.nocturnalForestSpider),false);
});
test('real camp night resting gathers around fire with one lookout, then wakes',()=>{
 const {g,p,t}=fixture(),camp=MERLOCK_CAMPS.find(c=>c.key.endsWith('emberbank'));
 place(p,camp.x,camp.y-300);g.sky.elapsed=320;spawn(g,p,t,5);
 const patrol=g.enemies.filter(e=>e.merlockCamp===camp.key);assert.equal(patrol.length,5);
 for(let i=0;i<120;i++){
  g.time+=.05;
  for(const e of patrol)tickWildBiomeLeash(g,e,.05,wildBiomeTargets(g,e,[p]));
 }
 assert.equal(patrol.filter(e=>e.merlockLookout).length,1);assert.equal(patrol.filter(e=>e.merlockSleeping).length,4);
 for(const e of patrol.filter(e=>e.merlockSleeping))assert.ok(Math.hypot(e.x-camp.x,e.y-camp.y)<38);
 place(p,camp.x,camp.y-75);g.time+=.1;
 for(const e of patrol)tickWildBiomeLeash(g,e,.05,wildBiomeTargets(g,e,[p]));
 assert.equal(patrol.some(e=>e.merlockSleeping),false);
 place(p,camp.x,camp.y-320);g.sky.elapsed=460;g.time+=.1;
 for(const e of patrol)tickWildBiomeLeash(g,e,.05,[]);
 assert.ok(patrol.every(e=>!e.merlockSleeping&&!e.merlockLookout));
});

