import test from 'node:test';
import assert from 'node:assert/strict';
import {paidArcadeStart,arcadeGold} from '../src/felix-arcade-credit.mjs';
import {Game} from '../src/core.mjs';
import {enterWildLandsByFloo} from '../src/lobby-floo.mjs';
import {give} from '../src/items.mjs';
import {saveSession,restoreSession} from '../src/session.mjs';

test('one credit owns exact live player purse and persists once; rejection and reentry are free',()=>{
 const owner={id:1,device:'keyboard',hp:100,coins:2},guest={id:2,device:'pad:1',hp:100,coins:8};
 const world={players:[owner,guest],persisted:0,persist(){this.persisted++}};
 let denied=0,started=0;
 assert.equal(paidArcadeStart(world,{...owner},()=>{started++}),false);
 assert.equal(paidArcadeStart(world,owner,()=>{started++;assert.equal(paidArcadeStart(world,owner,()=>{started++}),false);return true}),true);
 assert.equal(owner.coins,1);assert.equal(guest.coins,8);assert.equal(started,1);assert.equal(world.persisted,1);
 assert.equal(paidArcadeStart(world,owner,()=>false),false);assert.equal(owner.coins,1);assert.equal(world.persisted,1);
 assert.throws(()=>paidArcadeStart(world,owner,()=>{throw Error('failed start')}));assert.equal(owner.coins,1);
 assert.equal(paidArcadeStart(world,owner,()=>true),true);assert.equal(owner.coins,0);
 assert.equal(paidArcadeStart(world,owner,()=>{started++},{onDenied:()=>denied++}),false);
 assert.equal(denied,1);assert.equal(started,1);assert.equal(world.persisted,2);assert.equal(arcadeGold({coins:Infinity}),0);
});
test('native expedition checkpoint contains spent gold and preserves exact owner after reload',()=>{
 const g=new Game(()=>.42,{deferWorld:true}),p=g.addPlayer('keyboard','Credit owner'),q=g.addPlayer('pad:1','Guest');
 give(p.inventory,'floo_powder',1);p.coins=3;q.coins=5;g.persist=()=>{};
 give(p.inventory,'real_world_pixel');give(q.inventory,'real_world_pixel');
 assert.ok(enterWildLandsByFloo(g,p,'felix-arcade',[p,q]).ok);g.trainTest.preparing=false;
 let recorded;g.persist=()=>{recorded=JSON.parse(JSON.stringify(saveSession(g)))};
 assert.equal(paidArcadeStart(g,p,()=>true),true);assert(recorded);
 const restored=restoreSession(recorded),r=restored.players.find(v=>v.id===p.id),s=restored.players.find(v=>v.id===q.id);
 assert.equal(r.coins,2);assert.equal(s.coins,5);
});