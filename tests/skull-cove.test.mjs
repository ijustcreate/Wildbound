import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {wildLandsInteract,wildLandsGatePrompt} from '../src/wild-lands-world.mjs';
import {trainInteraction,trainWorldBlocked} from '../src/train-test.mjs';
import {startDig,tickDig} from '../src/digging.mjs';
import {restoreSession,saveSession} from '../src/session.mjs';
import {ring,cache,castaway,ladder,ownsRing,tickCove,COVE,ringType} from '../src/skull-cove.mjs';
function start(){
 const g=new Game(()=>.5);g.addPlayer('keyboard');g.persist=()=>{};
 enterWildLands(g,{persistent:true});g.trainTest.preparing=false;
 const p=g.players[0];p.inventory=[];Object.assign(p,{x:ladder.x,y:ladder.y+35});
 assert.match(wildLandsGatePrompt(g,p),/CLIMB DOWN/);
 assert.ok(trainInteraction(g,p));assert.equal(g.trainTest.design.activeRoom,COVE);
 return {g,p};
}
test('Take the sword and dig once, reload and climb back out',()=>{
 const {g,p}=start();Object.assign(p,{x:castaway.x,y:castaway.y+47});
 assert.ok(trainInteraction(g,p));assert.equal(p.inventory[0].type,'sword');assert.ok(!wildLandsInteract(g,p));
 Object.assign(p,{x:cache.x,y:cache.y+21,faceY:-1,faceX:0});
 p.equipment.hand1='shovel';assert.ok(startDig(g,p));p.attack=.2;tickDig(g,p);
 assert.equal(g.loot.filter(x=>x.type==='sapphire').length,1);
 const saved=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));
 assert.ok(saved.trainTest.cove.dug);assert.ok(saved.trainTest.cove.freedAt!=null);
 const hero=saved.players[0];Object.assign(hero,{x:8000,y:5595});
 assert.ok(wildLandsInteract(saved,hero));assert.equal(hero.x,ladder.x);
 assert.ok(!trainWorldBlocked(saved,hero.x,hero.y,7,false,false,0,false,hero));
});
test('The ring requires diving, room and no stored duplicate',()=>{
 const {g,p}=start();Object.assign(p,ring);
 for(let i=0;i<5;i++)g.update(.05,{keyboard:{}});
 assert.ok(p.swimming);assert.ok(!ownsRing(g));
 p.diveDepth=.95;p.inventory=Array.from({length:64},()=>({type:'sword',qty:1}));
 tickCove(g);assert.ok(!ownsRing(g));
 p.inventory=[];tickCove(g);assert.equal(p.inventory[0].type,ringType);
 p.chests=[p.inventory];p.inventory=[];tickCove(g);assert.equal(p.inventory.length,0);
 g.sharedStash=p.chests.pop();tickCove(g);assert.equal(p.inventory.length,0);
});

test('Real attack input retrieves the ring underwater and digs the dry cache',()=>{
 const {g,p}=start();
 const step=input=>g.update(.05,{keyboard:input});
 Object.assign(p,ring);
 for(let i=0;i<35;i++)step({attack:true});
 assert.equal(p.inventory[0]?.type,ringType);
 p.inventory=[{type:'bag',contents:p.inventory}];assert.ok(ownsRing(g));
 Object.assign(p,{x:cache.x,y:cache.y+21,faceY:-1,faceX:0});p.equipment.hand1='shovel';
 for(let i=0;i<12;i++)step({});
 for(let i=0;i<4;i++)step({attack:true});
 for(let i=0;i<22;i++)step({});
 assert.ok(g.trainTest.cove.dug);
});

test('Stored rings suppress the glint and reward across containers, including another owner',()=>{
 const {g,p}=start();Object.assign(p,ring,{swimming:true,diveDepth:1});
 const items=[{type:ringType,qty:1}];
 for(const props of [{chests:[items]},{starterChest:items},{inventory:[{type:'bag',contents:items}]},{npcQuests:{gringottsLockbox:{items}}}]){
  g.players.push(props);assert.equal(ownsRing(g),true);tickCove(g);g.players.pop();
  assert.equal(p.inventory.length,0);
 }
 g.portals=[{well:{chest:{items}}}];assert.ok(ownsRing(g));g.portals=[];
 g.supplyChests=[{loot:items}];assert.ok(ownsRing(g));g.supplyChests=[];
 assert.ok(!ownsRing(g));
});
