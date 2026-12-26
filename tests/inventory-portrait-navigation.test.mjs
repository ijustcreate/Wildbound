import {test} from 'node:test';
import assert from 'node:assert/strict';
import {inventoryPackColumns,gridNeighbor} from '../src/equipment-navigation.mjs';
test('portrait workbench has six columns; desktop and missing state remain eight',()=>{
 assert.equal(inventoryPackColumns({inventoryColumns:6}),6);
 for(const u of [undefined,{}, {inventoryColumns:8},{inventoryColumns:4},{inventoryColumns:'6'}])assert.equal(inventoryPackColumns(u),8);
});
test('portrait backpack moves by six and does not wrap into another row',()=>{
 const cols=inventoryPackColumns({inventoryColumns:6});
 assert.equal(gridNeighbor(0,'down',cols,32),6);
 assert.equal(gridNeighbor(24,'down',cols,32),30);
 assert.equal(gridNeighbor(25,'down',cols,32),31);
 assert.equal(gridNeighbor(26,'down',cols,32),26);
 assert.equal(gridNeighbor(5,'next',cols,32),5);
 assert.equal(gridNeighbor(6,'prev',cols,32),6);
 assert.equal(gridNeighbor(31,'up',cols,32),25);
 assert.equal(gridNeighbor(31,'next',cols,32),31);
});
test('desktop grid still moves by eight across all thirty-two slots',()=>{
 const cols=inventoryPackColumns({});
 assert.equal(gridNeighbor(0,'down',cols,32),8);
 assert.equal(gridNeighbor(23,'down',cols,32),31);
 assert.equal(gridNeighbor(31,'down',cols,32),31);
 assert.equal(gridNeighbor(7,'next',cols,32),7);
});
