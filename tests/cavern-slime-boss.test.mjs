
import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {wildLandsTravel,wildLandsInteract} from '../src/wild-lands-world.mjs';
import {CAVERN_SLIME_BASIN as site,WILD_SLIME_HOLLOW} from '../src/wild-slime-hollow-site.mjs';
import {damageEnemy} from '../src/enemy-damage.mjs';
import {waterAt} from '../src/environment.mjs';
import {saveSession,restoreSession} from '../src/session.mjs';

function setup(){
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Cave explorer');
 assert.ok(enterWildLands(g,{persistent:true}).ok);
 assert.ok(wildLandsTravel(g,'caverns').ok);
 wildLandsInteract(g,p);
 assert.equal(g.trainTest.design.activeRoom,'caverns');
 g.trainTest.preparing=false;p.x=site.x;p.y=site.y+150;
 p.hp=p.maxHp=500;
 g.update(.05,{});
 const members=()=>g.enemies.filter(e=>e.group===site.id);
 const boss=members().find(e=>e.boss);
 assert.ok(boss,'Basin boss appears in real cave room');
 return {g,p,boss,members};
}
function until(g,fn,max=140){for(let i=0;i<max&&!fn();i++)g.update(.05,{});assert.ok(fn());}

test('Gloamheart spawns once on dry clear cavern terrain, with 4 adds and entrance protection',()=>{
 const {g,p,boss,members}=setup();
 assert.equal(boss.name,'Gloamheart');assert.equal(members().length,5);
 assert.ok(members().every(e=>!['water','shallow'].includes(waterAt(g,e.x,e.y))));
 assert.equal(damageEnemy(boss,50,'fire'),0);
 until(g,()=>boss.wildSlimeMove.phase==='ready');
 assert.ok(!boss.unattackable);
 until(g,()=>boss.wildSlimeMove.phase==='windup');
 const aim={...boss.wildSlimeMove.target};
 Object.assign(p,aim);p.invuln=0;
 const before=p.hp;
 until(g,()=>boss.wildSlimeMove.phase==='recover');
 assert.ok(p.hp<before);
 assert.equal(members().length,5);assert.equal(g.trainTest.wildSlimeHollow,undefined);
});
test('Defeat awards crystals once and persists independently of Mossbell',()=>{
 const {g,p,boss,members}=setup();
 until(g,()=>boss.wildSlimeMove.phase==='ready');
 for(const e of members())damageEnemy(e,10000,'physical',{g,p,secondary:true});
 until(g,()=>g.trainTest.cavernSlimeBasin.cleared);
 assert.equal(g.loot.filter(l=>l.source==='Echo Slime Basin reward').length,1);
 const saved=JSON.parse(JSON.stringify(saveSession(g))),next=restoreSession(saved);
 assert.equal(next.trainTest.cavernSlimeBasin.cleared,true);
 assert.equal(next.trainTest.wildSlimeHollow,undefined);
 next.trainTest.preparing=false;
 next.update(.05,{});
 assert.equal(next.enemies.filter(e=>e.group===site.id&&e.hp>0).length,0);
});

