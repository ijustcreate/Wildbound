import test from 'node:test';
import assert from 'node:assert/strict';
import {costumeFor} from '../src/reedwatch-costume-art.mjs';
import {REEDWATCH_COSTUMES} from '../src/reedwatch-gear.mjs';
import {drawPlayer,directionVector} from '../src/player-motion.mjs';
import {DEFAULT_APPEARANCE} from '../src/appearance.mjs';
test('all outfits and Old face support the editor pixel collector in eight directions',()=>{
 for(const {head,chest,shoulders} of Object.values(REEDWATCH_COSTUMES))for(let d=0;d<8;d++){
  const [faceX,faceY]=directionVector(d);
  let pixels=0;
  drawPlayer({fillRect(){pixels++;}},{hp:100,faceX,faceY,equipment:{head,chest,shoulders},appearance:{...DEFAULT_APPEARANCE,face:'old'}},0);
  assert.ok(pixels>0);
 }
});
test('spirit robe transformation is temporary and respects authored gear',()=>{
 const actor={appearance:{skin:'#765432'},equipment:{...REEDWATCH_COSTUMES.spirit,feet:'boots'}};
 const original=structuredClone(actor);
 const dressed=costumeFor(actor,{},{});
 assert.equal(dressed.appearance.skin,'#abe3ae');assert.equal(dressed.equipment.feet,null);
 assert.deepEqual(actor,original);
 assert.ok(!costumeFor(actor,{wearables:{reedwatch_spirit_robe:{}}},{}).reedwatchKit.spirit);
});
test('fan replaces only the stock headwear and leaves the Atelier robes alone',()=>{
 const actor={equipment:REEDWATCH_COSTUMES.daka};
 assert.equal(costumeFor(actor,{},{}).equipment.head,null);
 assert.equal(actor.equipment.head,'reedwatch_daka_crown');
 const atelier={equipment:{chest:'reedwatch_lakesis_robe'}};
 assert.equal(costumeFor(atelier,{},{}),atelier);
});
