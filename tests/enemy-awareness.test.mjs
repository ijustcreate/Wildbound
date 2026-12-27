import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {MERLOCK_CAMPS} from '../src/wild-merlock-camps.mjs';
import {tickWildBiomeSpawns,wildBiomeTargets,tickWildBiomeLeash} from '../src/wild-biome-spawns.mjs';
import {damageEnemy} from '../src/enemy-damage.mjs';
import {observeEnemyAggro,enemyAlertVisible,drawEnemyAwareness,enemyStruckAlert} from '../src/enemy-awareness.mjs';
const actor=(id,kind,x,y,group='a',extra={})=>({id,kind,x,y,hp:100,maxHp:100,group,faction:'enemy',...extra});
test('actual first sight, half-second !, shared local alert and quiet reset without visual spam',()=>{
 const p=actor(1,'player',100,0),a=actor(2,'bullywug',0,0),b=actor(3,'bullywug',0,150),far=actor(4,'bullywug',280,0),wrong=actor(5,'bullywug',0,20,'b');
 for(const q of [a,b,far,wrong])q.wildSpawnKey='test:'+q.id;
 const g={time:0,players:[p],enemies:[a,b,far,wrong]};
 assert.equal(observeEnemyAggro(g,a,[p]),true);assert.equal(enemyAlertVisible(g,a),true);assert.equal(enemyAlertVisible(g,b),false);
 assert.equal(b.wildRetaliation.owner,p.id);assert.equal(far.wildRetaliation,undefined);assert.equal(wrong.wildRetaliation,undefined);
 assert.equal(observeEnemyAggro(g,b,[p]),false);g.time=.49;assert.equal(enemyAlertVisible(g,a),true);
 const calls=[],c={globalAlpha:1,save(){},restore(){},fillRect(...x){calls.push(x)}};assert.equal(drawEnemyAwareness(c,g,a,42),true);assert.equal(calls.length,5);
 g.time=.5;assert.equal(enemyAlertVisible(g,a),false);assert.equal(drawEnemyAwareness(c,g,a,42),false);
 g.time=1;assert.equal(observeEnemyAggro(g,a,[p]),false);g.time=5;assert.equal(observeEnemyAggro(g,a,[p]),true);
});
test('real Wilds camp arrow contact alerts nearby squad via actual native target filters and leash; no extra direct hit',()=>{
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Camp QA');g.phase='play';g.persist=g.onSound=()=>{};
 assert.ok(enterWildLands(g,{persistent:true}).ok);const t=g.trainTest,camp=MERLOCK_CAMPS.find(x=>x.key.endsWith('bullywug-northwest'));t.preparing=false;
 Object.assign(p,{x:camp.x,y:camp.y-240});for(let i=0;i<8;i++){t.time+=.36;tickWildBiomeSpawns(g);}
 const squad=g.enemies.filter(e=>e.merlockCamp===camp.key&&e.hp>0);assert.ok(squad.length>=2);
 const [a,...mates]=squad;for(const e of squad)delete e.wildAwareOf;
 const before=mates.map(x=>x.hp);assert.ok(damageEnemy(a,3,'physical',{g,shot:{owner:p.id,x:a.x,y:a.y}})>0);
 assert.equal(enemyAlertVisible(g,a),true);assert.ok(mates.every(e=>e.wildRetaliation?.owner===p.id&&!enemyAlertVisible(g,e)));assert.deepEqual(mates.map(x=>x.hp),before);
 assert.ok(mates.every(e=>wildBiomeTargets(g,e,[p]).includes(p)));
 assert.ok(mates.every(e=>!tickWildBiomeLeash(g,e,.05,[p])));
});
test('dumb zombie neighbors and unrelated, pet, controlled, different-tier actors ignore others being hit',()=>{
 const p=actor(1,'player',130,0),a=actor(2,'zombie',0,0),b=actor(3,'zombie',10,0),g={time:0,players:[p],enemies:[a,b]};
 for(const e of [a,b])e.wildSpawnKey='test:'+e.id;
 assert.equal(enemyStruckAlert(g,a,p),true);assert.equal(b.wildRetaliation,undefined);assert.equal(enemyAlertVisible(g,b),false);
 assert.equal(observeEnemyAggro(g,b,[p]),true);assert.equal(enemyAlertVisible(g,b),false);assert.equal(b.wildRetaliation,undefined);
 const c=actor(4,'bull'+'ywug',0,0),d=actor(5,'bullywug',1,0,'a',{faction:'ally'}),f=actor(6,'bullywug',1,0,'a',{controlledBy:1}),k=actor(7,'bullywug',1,0,'a',{redwoodTier:1});
 for(const e of [c,d,f,k])e.wildSpawnKey='test:'+e.id;g.enemies.push(c,d,f,k);
 assert.equal(enemyStruckAlert(g,c,p),true);assert.ok([d,f,k].every(e=>!e.wildRetaliation&&!enemyAlertVisible(g,e)));
 assert.equal(enemyStruckAlert(g,d,p),false);assert.equal(enemyStruckAlert(g,f,p),false);
});
