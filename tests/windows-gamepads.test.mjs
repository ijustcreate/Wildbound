import assert from 'node:assert/strict';
import {test} from 'node:test';

test('Windows Switch Pro input keeps its slot and replaces the duplicate browser pad', async () => {
  const previousNavigator = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  const xbox = {id:'Xbox 360 Controller', index:0};
  const browserPro = {id:'Wireless Gamepad (STANDARD GAMEPAD Vendor: 057e Product: 2009)', index:1};
  const other = {id:'8BitDo Pro Controller', index:2};
  const nativePro = {id:'Nintendo Switch Pro Controller (057e/2009)', index:16};
  const browserPads = [xbox,browserPro,other];
  const disconnected = [];
  let receive;
  globalThis.desktop = {onNativeGamepads: callback => {receive = callback;}};
  Object.defineProperty(globalThis, 'navigator', {configurable:true, value:{getGamepads: () => browserPads}});
  globalThis.dispatchEvent = event => disconnected.push(event.detail);
  try {
    // Initialize the native callback after the desktop stub even in a shared test process.
    const {getGamepads} = await import('../src/gamepads.mjs?native-switch-test');
    assert.equal(getGamepads(), browserPads);
    receive([nativePro]);
    const pads = getGamepads();
    assert.equal(pads[0], xbox);
    assert.equal(pads[1], null);
    assert.equal(pads[2], other);
    assert.equal(pads[16], nativePro);
    receive([]);
    assert.deepEqual(disconnected, [16]);
    assert.equal(getGamepads(), browserPads);
  } finally {
    delete globalThis.dispatchEvent;
    delete globalThis.desktop;
    if (previousNavigator) Object.defineProperty(globalThis, 'navigator', previousNavigator);
    else delete globalThis.navigator;
  }
});
