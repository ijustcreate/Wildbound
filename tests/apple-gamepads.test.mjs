import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeAppleGamepad} from '../src/gamepads.mjs';
import {controllerButtonNames, DEFAULT_MAPPING} from '../src/controls.mjs';

function makePad(id, labels) {
  return {id, mapping:'standard', index:2, connected:true, axes:[.5,0,0,0],
    buttons:labels.map(label => ({label, pressed:label==='X', value:Number(label==='X')}))};
}

test('iPhone Pro Controller input matches printed Switch button prompts', () => {
  const raw = makePad('Pro Controller Extended Gamepad', ['A','B','X','Y','L','R']);
  const pad = normalizeAppleGamepad(raw, {userAgent:'Mozilla/5.0 (iPhone)'});
  assert.deepEqual(pad.buttons.map(button => button.label), ['B','A','Y','X','L','R']);
  assert.equal(pad.buttons[DEFAULT_MAPPING.interact].pressed, true);
  assert.equal(pad.buttons[DEFAULT_MAPPING.attack].pressed, false);
  assert.equal(controllerButtonNames(pad)[DEFAULT_MAPPING.interact], 'X');
  assert.equal(pad.index, raw.index);
  assert.equal(pad.axes, raw.axes);
  assert.deepEqual(raw.buttons.slice(0,4).map(button => button.label), ['A','B','X','Y']);
});

test('desktop Switch pads and other iPhone controllers keep browser button order', () => {
  const pro = makePad('Nintendo Switch Pro Controller', ['B','A','Y','X']);
  const xbox = makePad('Xbox Wireless Controller', ['A','B','X','Y']);
  assert.equal(normalizeAppleGamepad(pro, {userAgent:'Windows'}), pro);
  assert.equal(normalizeAppleGamepad(xbox, {userAgent:'iPhone'}), xbox);
});
