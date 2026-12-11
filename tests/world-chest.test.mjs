import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {openHouseChest} from '../src/house-vehicles.mjs';
import {interactOverlookChest,overlookMazeFor} from '../src/overlook-maze.mjs';
import {openSupplyChest} from '../src/supply-chests.mjs';

test('House loot stays shared between players, retains metadata, and does not refill',()=>{
 const g=new Game(()=>.5),p=g.addPlayer('keyboard'),q=g.addPlayer('pad:0');
 Object.assign(p,{x:100,y:100});Object.assign(q,{x:100,y:100});p.inventory=[];q.inventory=[];
 const loot=[{type:'sword',qty:1,sockets:['azure_bead']}];
 g.house={furniture:[{kind:'chest',x:80,y:80,w:40,h:40,loot}]};
 openHouseChest(g,p);openHouseChest(g,q);assert.deepEqual(p.inventory,[]);assert.equal(g.storageFor(p),g.storageFor(q));
 g.inventoryAction(p,'use');assert.deepEqual(p.inventory[0].sockets,['azure_bead']);assert.equal(g.storageFor(q).some(Boolean),false);
 g.inventoryAction(q,'use');assert.deepEqual(q.inventory,[]);openHouseChest(g,p);assert.equal(g.storageFor(p).some(Boolean),false);
});
test('Legacy opened house and supply chests do not duplicate previously released loot',()=>{
 const g=new Game(()=>.5),p=g.addPlayer('keyboard');Object.assign(p,{x:100,y:100});
 g.house={furniture:[{kind:'chest',x:80,y:80,w:40,h:40,opened:true,loot:[{type:'car_key',qty:1}]}]};
 openHouseChest(g,p);assert.deepEqual(g.storageFor(p),[]);
 g.supplyChests=[{x:100,y:100,opened:true,potions:3,reward:'sword'}];openSupplyChest(g,p);assert.deepEqual(g.storageFor(p),[]);
});
test('Overlook chest presents its axe and remains empty after taking it',()=>{
 const g=new Game(()=>.5),p=g.addPlayer('keyboard');g.trainTest={design:{wildLands:true}};
 const maze=overlookMazeFor(g);Object.assign(p,{x:maze.chest.x,y:maze.chest.y});p.inventory=[];
 assert.equal(interactOverlookChest(g,p),true);assert.deepEqual(p.inventory,[]);assert.equal(g.storageFor(p).length,1);
 g.inventoryAction(p,'use');assert.equal(p.inventory.length,1);assert.equal(interactOverlookChest(g,p),true);assert.equal(g.storageFor(p).some(Boolean),false);
});
