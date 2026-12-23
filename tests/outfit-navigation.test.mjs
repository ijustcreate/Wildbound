import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {SLOTS} from '../src/items.mjs';
import {equipmentNeighbor,gridNeighbor,EQUIPMENT_LAYOUT} from '../src/equipment-navigation.mjs';

const steps=['prev','next','up','down'];
const setup=()=>{
 const g=new Game(()=>.37),p=g.addPlayer('pad:0');g.start();g.openingBoard=false;g.scenery=[];g.terrain.fill('grass');p.x=p.y=400;g.portal(p);
 const door=g.portals.find(d=>d.owner===p.id);p.x=door.x;p.y=door.y;g.enterRoom(p,door);p.inventory=Array(32).fill(null);p.inventory[4]={type:'legendary_essence',qty:2};
 return {g,p};
};
test('Paper doll navigation follows the rendered body-shaped rows, not storage order or wrapping',()=>{
 assert.deepEqual(EQUIPMENT_LAYOUT.flat().filter(Boolean).sort(),[...SLOTS].sort());
 for(const row of EQUIPMENT_LAYOUT.slice(1,4)){
  assert.equal(equipmentNeighbor(row[0],'prev'),row[0]);
  assert.equal(equipmentNeighbor(row[2],'next'),row[2]);
  assert.equal(equipmentNeighbor(row[0],'next'),row[1]);
  assert.equal(equipmentNeighbor(row[1],'prev'),row[0]);
  assert.equal(equipmentNeighbor(row[1],'next'),row[2]);
  assert.equal(equipmentNeighbor(row[2],'prev'),row[1]);
 }
 for(let r=0;r<4;r++)for(let c=0;c<3;c++){
  const a=EQUIPMENT_LAYOUT[r][c],b=EQUIPMENT_LAYOUT[r+1][c];
  if(a&&b){assert.equal(equipmentNeighbor(a,'down'),b);assert.equal(equipmentNeighbor(b,'up'),a);}
 }
 assert.equal(equipmentNeighbor('cape','up'),'head');
 assert.equal(equipmentNeighbor('hand1','down'),'feet');
 assert.equal(equipmentNeighbor('hand2','down'),'feet');
 assert.equal(equipmentNeighbor('head','up'),'head');
 assert.equal(equipmentNeighbor('feet','down'),'feet');
});
test('Eight-column backpack edges hold without moving diagonally',()=>{
 for(let i=0;i<32;i++){
  assert.equal(gridNeighbor(i,'prev',8,32),i%8===0?i:i-1);
  assert.equal(gridNeighbor(i,'next',8,32),i%8===7?i:i+1);
  assert.equal(gridNeighbor(i,'up',8,32),i<8?i:i-8);
  assert.equal(gridNeighbor(i,'down',8,32),i>=24?i:i+8);
 }
});
test('Hemming and regular inventory share directional navigation through the controller input path',()=>{
 const {g,p}=setup(),press=action=>{g.update(.016,{[p.device]:{[action]:true}});g.update(.016,{[p.device]:{}});};
 assert(g.openOutfitKeeper(p));press('use');assert.equal(p.ui.shop,'outfit');
 press('down');assert.equal(p.ui.outfitFocus,'gear');assert.equal(SLOTS[p.ui.outfitGearIndex],'head');
 const eq=()=>SLOTS[p.ui.outfitGearIndex];
 for(const [d,s] of [['down','neck'],['next','cape'],['next','cape'],['down','shoulders'],['prev','chest'],['down','pants'],['prev','hand1'],['prev','hand1'],['down','feet']]){press(d);assert.equal(eq(),s,d);}
 press('down');assert.equal(p.ui.outfitFocus,'pack');
 g.inventoryAction(p,'outfitPack:7');press('next');assert.equal(p.ui.outfitPackIndex,7);
 press('down');assert.equal(p.ui.outfitPackIndex,15);press('up');assert.equal(p.ui.outfitPackIndex,7);
 press('up');assert.equal(p.ui.outfitFocus,'gear');assert.equal(eq(),'feet');
 press('down');assert.equal(p.ui.outfitPackIndex,7);press('prev');assert.equal(p.ui.outfitPackIndex,6);
 g.inventoryAction(p,'outfitPack:27');press('down');assert.equal(p.ui.outfitFocus,'actions');press('up');assert.equal(p.ui.outfitPackIndex,27);
 press('panel');assert.equal(p.ui.outfitFocus,'actions');press('panel');assert.equal(p.ui.outfitFocus,'tabs');
 press('next');assert.equal(p.ui.outfitIndex,1);press('panel');assert.equal(p.ui.outfitFocus,'actions');press('up');assert.equal(p.ui.outfitFocus,'tabs');
 press('close');g.openInventory(p);
 g.inventoryAction(p,'panel:gear');g.inventoryAction(p,'select:'+SLOTS.indexOf('neck'));
 for(const [d,s] of [['next','cape'],['next','cape'],['down','shoulders'],['prev','chest'],['down','pants'],['down','feet']]){press(d);assert.equal(SLOTS[p.ui.index],s,d);}
 press('down');assert.equal(p.ui.panel,'pack');g.inventoryAction(p,'select:7');press('next');assert.equal(p.ui.index,7);
 press('up');assert.equal(SLOTS[p.ui.index],'feet');press('down');assert.equal(p.ui.index,7);
 g.inventoryAction(p,'select:31');press('down');assert.equal(p.ui.index,31);
});
test('Regular outfit strip is accessible with one, two or three sets, skips locked sets, and returns through Pets or Head',()=>{
 const {g,p}=setup(),press=action=>{g.update(.016,{[p.device]:{[action]:true}});g.update(.016,{[p.device]:{}});};
 const unlock=i=>{p.inventory[4]={type:'legendary_essence',qty:2};assert(g.openOutfitKeeper(p));press('use');g.inventoryAction(p,'outfitSelect:'+i);g.inventoryAction(p,'outfitUnlock');g.inventoryAction(p,'outfitUnlockConfirm');press('close');};
 for(const [n,expected] of [[1,[0]],[2,[0,2]],[3,[0,1,2]]]){
  if(n===2)unlock(2);if(n===3)unlock(1);
  g.openInventory(p);g.inventoryAction(p,'outfitSwitch:0');g.inventoryAction(p,'panel:gear');g.inventoryAction(p,'select:'+SLOTS.indexOf('head'));
  press('up');assert(p.ui.outfitSwitchFocus);assert.equal(p.ui.outfitSwitchIndex,0);
  for(const set of expected.slice(1)){press('next');assert.equal(p.ui.outfitSwitchIndex,set);}
  press('next');assert.equal(p.ui.outfitSwitchIndex,expected.at(-1));press('use');assert.equal(p.activeOutfit,expected.at(-1));
  press('up');assert(p.ui.petCareSelected);assert(!p.ui.outfitSwitchFocus);
  press('down');assert(p.ui.outfitSwitchFocus);assert.equal(p.ui.outfitSwitchIndex,p.activeOutfit);
  for(const set of expected.slice(0,-1).reverse()){press('prev');assert.equal(p.ui.outfitSwitchIndex,set);}
  press('prev');assert.equal(p.ui.outfitSwitchIndex,0);press('use');assert.equal(p.activeOutfit,0);
  press('down');assert(!p.ui.outfitSwitchFocus);assert.equal(p.ui.panel,'gear');assert.equal(SLOTS[p.ui.index],'head');
  press('close');
 }
});
