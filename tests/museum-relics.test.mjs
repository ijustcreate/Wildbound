import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {give} from '../src/items.mjs';
import {saveSession,restoreSession} from '../src/session.mjs';
import {MUSEUM_EXHIBITS,MUSEUM_FLOOR,interactMuseum,museumDialogue,museumPresentation,tickMuseum} from '../src/museum-exhibits.mjs';
import {hovercarsFor,tickHovercars,tickHovercarPlayer} from '../src/museum-hovercar.mjs';
import {ARTHUR_CROWN,ASTRAL_BRIDLE,EXCALIBUR,HOVER_BRIEFCASE} from '../src/museum-relic-items.mjs';
import {inventoryToolbar} from '../src/inventory-toolbar.mjs';
import {separateActorBodies} from '../src/enemy-separation.mjs';

function game(){
  const g=new Game(()=>.35),p=g.addPlayer('keyboard','Finch');
  g.start();
  g.openingBoard=false;
  g.enemies=[];
  g.scenery=[];
  p.inventory=[];
  return {g,p};
}

test('museum exhibit is unique, labeled by the attendant, and returned from equipped gear after reload',()=>{
  const {g,p}=game();
  assert.equal(enterWildLands(g,{persistent:true}).ok,true);
  g.trainTest.design.activeRoom=MUSEUM_FLOOR;
  const crown=MUSEUM_EXHIBITS[0];
  Object.assign(p,{x:crown.x,y:crown.y+19,room:null,ui:null});
  assert.equal(interactMuseum(g,p),true);
  g.inventoryAction(p,'choice:0');
  assert.equal(p.inventory[0].type,ARTHUR_CROWN);
  assert.ok(museumPresentation(g).exhibits[0].holder);
  for(let i=0;i<180;i++)tickMuseum(g,.05);
  assert.equal(museumPresentation(g).exhibits[0].labeled,true);
  p.inventory=[];
  p.equipment.head=ARTHUR_CROWN;
  const reloaded=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));
  const restored=reloaded.players[0],attendant=museumPresentation(reloaded).attendant;
  Object.assign(restored,{x:attendant.x+13,y:attendant.y+19,ui:null});
  assert.equal(interactMuseum(reloaded,restored),true);
  assert.equal(restored.ui.museumExhibit,-1);
  reloaded.inventoryAction(restored,'choice:0');
  assert.equal(restored.equipment.head,null);
  assert.equal(museumPresentation(reloaded).exhibits[0].holder,'attendant');
  for(let i=0;i<180;i++)tickMuseum(reloaded,.05);
  assert.equal(museumPresentation(reloaded).exhibits[0].holder,null);
  assert.equal(museumPresentation(reloaded).exhibits[0].labeled,false);
});

test('Astral Bridle display upgrades an existing gallery and grants each explorer one lasting item',()=>{
  const {g,p}=game();
  const guest=g.addPlayer('pad:0','Juniper');
  assert.equal(enterWildLands(g,{persistent:true}).ok,true);
  g.trainTest.design.activeRoom=MUSEUM_FLOOR;
  const exhibit=MUSEUM_EXHIBITS.find(entry=>entry.type===ASTRAL_BRIDLE);
  const gallery=museumPresentation(g);
  g.museumExhibits.exhibits.length=2;
  assert.equal(gallery.exhibits.length,museumPresentation(g).exhibits.length);
  const atDisplay=explorer=>Object.assign(explorer,{x:exhibit.x,y:exhibit.y+19,room:null,ui:null});
  atDisplay(p);
  p.inventory=Array.from({length:32},()=>({type:'potion',qty:1}));
  assert.equal(interactMuseum(g,p),true);
  assert.equal(museumDialogue(g,p).npc.name,'Astral Bridle');
  g.inventoryAction(p,'choice:0');
  assert.match(p.ui.notice,/Make room/);
  assert.equal(p.npcQuests?.museumGifts?.astralBridle,undefined);
  p.inventory.pop();
  g.inventoryAction(p,'choice:0');
  assert.equal(p.inventory[31].type,ASTRAL_BRIDLE);
  assert.equal(p.ui,null);
  atDisplay(guest);
  assert.equal(interactMuseum(g,guest),true);
  g.inventoryAction(guest,'choice:0');
  assert.ok(guest.inventory.some(item=>item?.type===ASTRAL_BRIDLE));
  assert.equal(museumPresentation(g).exhibits.find(entry=>entry.type===ASTRAL_BRIDLE).holder,null);
  const resumed=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));
  const restored=resumed.players[0];
  atDisplay(restored);
  assert.equal(interactMuseum(resumed,restored),true);
  assert.deepEqual(museumDialogue(resumed,restored).choices.map(choice=>choice.action),['close']);
  assert.equal(restored.inventory.filter(item=>item?.type===ASTRAL_BRIDLE).length,1);
  restored.ui={panel:'pack',index:restored.inventory.findIndex(item=>item?.type===ASTRAL_BRIDLE)};
  assert.equal(inventoryToolbar(resumed,restored,[]).options[0].action,'summon-astral-steed');
});

test('Excalibur fires light from a completed swing only at full health',()=>{
  const {g,p}=game();
  p.equipment={hand1:EXCALIBUR};
  Object.assign(p,{x:500,y:500,faceX:1,faceY:0,hp:p.maxHp});
  g.resolveMelee(p,0,{damage:1});
  assert.equal(g.spells.length,1);
  assert.equal(g.spells[0].excaliburLight,true);
  g.spells.length=0;
  p.hp-=1;
  g.resolveMelee(p,0,{damage:1});
  assert.equal(g.spells.length,0);
});

test('briefcase uses blue essence each thirty seconds and folds into retrievable floating loot',()=>{
  const {g,p}=game();
  g.terrain.fill('grass');
  Object.assign(p,{x:500,y:500,faceX:1,faceY:0,room:null});
  give(p.inventory,HOVER_BRIEFCASE);
  g.openInventory(p);
  g.inventoryAction(p,'use');
  assert.equal(hovercarsFor(g).length,0);
  assert.match(p.ui.notice,/Blue Magic Essence/i);
  give(p.inventory,'magic_essence',2);
  g.inventoryAction(p,'use');
  const car=hovercarsFor(g)[0];
  assert.ok(car&&car.hover);
  assert.equal(tickHovercarPlayer(g,p,{},true,0),true);
  assert.equal(p.vehicleId,car.id);
  g.terrain.fill('water');
  for(let i=0;i<20;i++)tickHovercarPlayer(g,p,{y:-1},false,.05);
  assert.ok(car.speed>70);
  tickHovercars(g,29);
  assert.equal(p.inventory.find(item=>item?.type==='magic_essence').qty,2);
  tickHovercars(g,1);
  assert.equal(p.inventory.find(item=>item?.type==='magic_essence').qty,1);
  tickHovercars(g,30);
  assert.equal(p.inventory.some(item=>item?.type==='magic_essence'),false);
  assert.equal(p.vehicleId,null);
  assert.equal(p.swimming,true);
  assert.equal(hovercarsFor(g).length,0);
  const floating=g.loot.find(item=>item.type===HOVER_BRIEFCASE);
  assert.equal(floating.floatingBriefcase,true);
  assert.equal(g.collect(p,floating),true);
  assert.ok(p.inventory.some(item=>item?.type===HOVER_BRIEFCASE));
});

test('four hovercar riders share the carrier without drifting during body separation',()=>{
  const {g,p}=game();
  const passengers=['pad:0','pad:1','pad:2'].map((device,index)=>g.addPlayer(device,'Guest '+index));
  g.terrain.fill('grass');
  Object.assign(p,{x:500,y:500,faceX:1,faceY:0,room:null});
  give(p.inventory,HOVER_BRIEFCASE);
  give(p.inventory,'magic_essence');
  g.openInventory(p);
  g.inventoryAction(p,'use');
  const car=hovercarsFor(g)[0];
  for(const rider of [p,...passengers]){
    Object.assign(rider,{x:car.x,y:car.y,room:null,ui:null});
    assert.equal(tickHovercarPlayer(g,rider,{},true,0),true);
  }
  assert.equal(new Set([p,...passengers].map(rider=>rider.vehicleSeat)).size,4);
  const parked={x:car.x,y:car.y};
  for(let i=0;i<4;i++){
    separateActorBodies(g,.05);
    tickHovercarPlayer(g,p,{},false,.05);
  }
  for(const rider of [p,...passengers])assert.deepEqual({x:rider.x,y:rider.y},parked);
  assert.deepEqual({x:car.x,y:car.y},parked);
});

test('the jewel grants one Beholder and reserves the previous pet across reload',()=>{
 const {g,p}=game();
 enterWildLands(g,{persistent:true});
 g.trainTest.design.activeRoom=MUSEUM_FLOOR;
 const {x,y}=MUSEUM_EXHIBITS.find(e=>e.type==='beholder_jewel');
 Object.assign(p,{x,y:y+22,hunterPet:{kind:'wolf',name:'Fern',hp:60}});
 assert.ok(interactMuseum(g,p));
 g.inventoryAction(p,'choice:0');
 assert.equal(p.hunterPet.kind,'beholder');
 const restored=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));
 const owner=restored.players[0];
 assert.equal(owner.hunterPet.kind,'beholder');
 assert.equal(owner.npcQuests.owl_emporium.companions[0].name,'Fern');
 assert.ok(interactMuseum(restored,owner));
 assert.deepEqual(museumDialogue(restored,owner).choices.map(c=>c.action),['close']);
});
