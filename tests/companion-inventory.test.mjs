import assert from 'node:assert/strict';
import test from 'node:test';
import {SLOTS} from '../src/items.mjs';
import {inventoryPetCareAction,inventoryPetCareAvailable} from '../src/inventory-input.mjs';

test('Up above Head selects Pets and Confirm requests care without using equipped gear',()=>{
 const ui={panel:'gear',index:SLOTS.indexOf('head'),ownerDevice:'pad:0'};
 assert.equal(inventoryPetCareAction(ui,'up'),true);
 assert.equal(ui.petCareSelected,true);
 assert.equal(inventoryPetCareAction(ui,'drop'),true);
 assert.equal(inventoryPetCareAction(ui,'use'),true);
 assert.equal(ui.petCareRequested,true);
 assert.equal(inventoryPetCareAction(ui,'down'),true);
 assert.equal(ui.petCareSelected,undefined);
 assert.equal(SLOTS[ui.index],'head');
});

test('the header opens from an empty backpack without changing the selected slot',()=>{
 const ui={panel:'pack',index:19};
 assert.equal(inventoryPetCareAction(ui,'pet-care'),true);
 assert.equal(ui.petCareRequested,true);
 assert.equal(ui.index,19);
 assert.equal(inventoryPetCareAction(ui,'select:2'),false);
 assert.equal(ui.petCareSelected,undefined);
});

test('chests, vendors, carried items and item popovers keep their own controls',()=>{
 for(const state of [{storage:0},{shop:'merchant'},{carry:{}},{split:{}},{bag:{}},{socket:{}},{wizardCards:{}},{loot:true}]){
  const ui={panel:'gear',index:SLOTS.indexOf('head'),...state};
  assert.equal(inventoryPetCareAvailable(ui),false);
  assert.equal(inventoryPetCareAction(ui,'up'),false);
  assert.equal(inventoryPetCareAction(ui,'pet-care'),false);
  assert.equal(ui.petCareRequested,undefined);
 }
});
