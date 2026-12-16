import test from 'node:test';
import assert from 'node:assert/strict';
import {ITEMS} from '../src/items.mjs';
import {SCOOBY_CASES} from '../src/scooby-case-layout.mjs';
import {costumedActor,drawCostumeDisplay,revealedSuspect} from '../src/case-characters.mjs';
import {PLAYER_RENDER_SIZE} from '../src/render-settings.mjs';

for(const room of Object.values(SCOOBY_CASES)){
 test(room.name+' uses native rigs and valid gear through chase, capture and reveal',()=>{
  const enemy=Object.freeze({id:7,kind:'ghost',step:4,moving:true,attack:.1});
  const chase=costumedActor(room,enemy),npc=revealedSuspect(room,5);
  assert.equal(chase.sprite,room.theme==='keep'?'ghost':'player');
  assert.equal(chase.scoobyCaseCostume,({museum:'knight',harbor:'diver'})[room.theme]);
  assert.equal(chase.step,4);
  assert.equal(chase.attack,.1);
  assert.equal(npc.sprite,'player');
  for(const actor of [npc,chase]){
   for(const [slot,item] of Object.entries(actor.equipment||{}))assert.equal(ITEMS[item]?.slot,slot,item);
  }
  let captured;
  drawCostumeDisplay(null,{draw(c,actor,time,size){
   assert.equal(size,PLAYER_RENDER_SIZE);captured=actor;
  }},room,5,'caught');
  assert.equal(captured.sprite,chase.sprite);
  assert.deepEqual(captured.equipment,chase.equipment);
  assert.equal(captured.scoobyCaseCostume,chase.scoobyCaseCostume);
 });
}