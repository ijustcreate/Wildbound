import test from 'node:test';
import assert from 'node:assert/strict';
import {TvWildbound,TV_BOARD_X} from '../src/tv-wildbound.mjs';
import {BOSSES,currentBoss,bossAvailable,tickBoss,awakenBoss} from '../src/tv-bosses.mjs';
import {startEncounter} from '../src/tv-arena-run.mjs';
function arena(n=1){
 const m=new TvWildbound(Array.from({length:n},(_,id)=>({id:id+1,name:'Scout',equipment:{},inventory:[]})),42);
 m.intro=3;
 for(const p of m.players.values())Object.assign(p,{x:TV_BOARD_X,y:437,grounded:true,invulnerable:100});
 return m;
}
function tick(m,n){for(let i=0;i<n;i++)m.step(1/60,{});}
test('explicit challenge rotates without moving the token or stacking guardians',()=>{
 const m=arena(2);assert.equal(startEncounter(m,0,1),false);
 m.rollsTaken=2;
 m.step(.016,{1:{down:true,loot:true},2:{down:true,loot:true}});
 assert.equal(m.progress,0);assert.equal(m.rollsTaken,2);assert.equal(m.waveQueue.filter(q=>q.boss).length,1);
 assert.equal(startEncounter(m,0,1),false);
 tick(m,78);
 const e=currentBoss(m),p=m.players.get(1);assert.equal(e.boss.id,'rootmaw');assert.equal(e.maxHp,24);
 p.hp=1;
 for(const hp of [16,8,0]){
  m.damageEnemy(e,100);m.damageEnemy(e,100);assert.equal(e.hp,hp);
  if(hp)tick(m,68);
 }
 assert.equal(p.hp,2);assert.equal(m.bossKills,1);assert.ok(bossAvailable(m));
 for(const id of ['vesper','kiln','rootmaw']){
  assert.ok(startEncounter(m,0,1));tick(m,78);
  const b=currentBoss(m);assert.equal(b.boss.id,id);
  for(let j=0;j<3;j++){m.damageEnemy(b,100);tick(m,68);}
 }
 assert.equal(m.bossKills,4);assert.equal(p.hp,3);
});
test('natural six, solo scaling and finish cleanup',()=>{
 const m=arena();m.rollsTaken=2;
 for(m.seed=0;((Math.imul(m.seed,1664525)+1013904223)>>>0)%6!==5;m.seed++){}
 assert.ok(m.roll());assert.equal(m.progress,6);tick(m,130);
 assert.equal(currentBoss(m).maxHp,18);
 m.progress=48;tick(m,1);assert.ok(m.won);assert.equal(currentBoss(m),undefined);assert.equal(m.encounter,null);
});
for(const boss of BOSSES)test(boss.name+' locks warnings before firing each attack',()=>{
 const m=arena(),p=m.players.get(1),e=m.spawnAt({x:TV_BOARD_X-200,y:437,face:1},'mossback');
 awakenBoss(m,e,boss);
 const attacks=new Set();
 for(let i=0;i<3;i++){
  for(const kind of boss.patterns[i]){
   const advance=()=>tickBoss(m,e,1/60);
   for(let n=0;n<200&&e.state!=='warn';n++)advance();
   assert.equal(e.attack.kind,kind);attacks.add(kind);
   const target=structuredClone(e.attack);p.x+=30;
   for(let n=0;n<100&&e.state==='warn';n++)advance();
   assert.deepEqual(e.attack,target);assert.equal(e.state,'strike');p.x-=30;
   for(let n=0;n<100&&e.state==='strike';n++)advance();
   assert.equal(e.state,'rest');
  }
  m.damageEnemy(e,100);assert.ok(!m.projectiles.some(s=>s.source===e.id));
 }
 assert.equal(attacks.size,3);assert.equal(e.alive,false);
});
