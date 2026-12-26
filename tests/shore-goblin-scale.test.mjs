import test from 'node:test';
import assert from 'node:assert/strict';
import {shoreGoblinScale} from '../src/shore-goblin-scale.mjs';
import {actorRenderSize,creatureRenderSize,PLAYER_RENDER_SIZE} from '../src/render-settings.mjs';
import {expeditionCreatureRenderSize} from '../src/expedition-render-size.mjs';
import {actorRadius} from '../src/navigation.mjs';
import {meleeBodyRadius} from '../src/melee-geometry.mjs';
test('shore goblins have stable 70% mean and 20% spread with matching hit footprints',()=>{
 const scales=Array.from({length:1000},(_,id)=>{
  const a={kind:'shore_goblin',id},s=shoreGoblinScale(a);
  assert.ok(s>=.63&&s<=.77);
  assert.equal(shoreGoblinScale({...a}),s);
  assert.equal(actorRenderSize(a),creatureRenderSize(a.kind)*s);
  assert.equal(expeditionCreatureRenderSize(a),PLAYER_RENDER_SIZE*s);
  assert.equal(actorRadius(a),8*s);assert.equal(meleeBodyRadius(a),14*s);
  return s;
 });
 assert.ok(Math.abs(scales.reduce((a,b)=>a+b,0)/scales.length-.7)<.004);
 assert.ok(Math.max(...scales)-Math.min(...scales)>.135);
 assert.equal(shoreGoblinScale({kind:'fox',id:2}),1);
});