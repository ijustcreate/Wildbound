// Windows can deliver Switch Pro input even when Chromium's Nintendo HID
// initialization fails. Give those controllers one Windows-backed gamepad slot.
const {createHash} = require('node:crypto');

const switchVendor = 0x057e;
const switchProProduct = 0x2009;
const buttonOrder = [
  'a', 'b', 'x', 'y', 'leftShoulder', 'rightShoulder', 'leftTrigger', 'rightTrigger',
  'back', 'start', 'leftStick', 'rightStick', 'dpadUp', 'dpadDown', 'dpadLeft', 'dpadRight', 'guide',
];
const stickAxes = ['leftStickX', 'leftStickY', 'rightStickX', 'rightStickY'];

function controllerState(controller, index, key) {
  const {axes, buttons} = controller;
  return {
    id: 'Nintendo Switch Pro Controller (057e/2009)',
    index,
    nativeKey: key,
    hasRumble: !!controller.hasRumble,
    connected: true,
    mapping: 'standard',
    axes: stickAxes.map(axis => axes[axis]),
    buttons: buttonOrder.map(button => {
      const value = typeof axes[button] === 'number' ? axes[button] : Number(buttons[button]);
      return {value, pressed: value > 0.5};
    }),
  };
}

function readWindowsGamepads(send) {
  let controller;
  try {
    // Use SDL's Nintendo HID reader and map buttons by physical position.
    process.env.SDL_JOYSTICK_HIDAPI_SWITCH = '1';
    process.env.SDL_GAMECONTROLLER_USE_BUTTON_LABELS = '0';
    process.env.SDL_JOYSTICK_ALLOW_BACKGROUND_EVENTS = '1';
    controller = require('@kmamal/sdl').controller;
  } catch (error) {
    console.warn('Windows controller fallback unavailable:', error.message);
    return;
  }

  const devices = new Map();
  const slots = new Map();
  let previous = '';
  function publish() {
    const pads = [...devices.values()].map(({instance, index, key}) => controllerState(instance, index, key));
    const state = JSON.stringify(pads);
    if (previous === state) return;
    previous = state;
    send(pads);
  }

  function add(device) {
    if (device.vendor !== switchVendor || device.product !== switchProProduct || devices.has(device.id)) return;
    const identity = device.path?.toLowerCase() || `${device.guid}:${device.id}`;
    const key = 'windows:' + createHash('sha256').update(identity).digest('hex');
    try {
      const instance = controller.openDevice(device);
      // Chromium's physical pads occupy the low slots. Preserve Windows slots
      // across a disconnect so an explorer can reclaim the same controller.
      if (!slots.has(key)) slots.set(key, 16 + slots.size);
      devices.set(device.id, {instance, index: slots.get(key), key});
      for (const event of ['axisMotion', 'buttonDown', 'buttonUp']) instance.on(event, publish);
      instance.on('close', () => {
        devices.delete(device.id);
        publish();
      });
      publish();
    } catch (error) {
      console.warn('Could not open Switch Pro Controller:', error.message);
    }
  }

  process.on('message',request=>{
    if(request?.type!=='rumble')return;
    const pad=[...devices.values()].find(v=>v.index===request.index);
    if(!pad?.instance.hasRumble)return;
    try{if(!request.duration)pad.instance.stopRumble();else pad.instance.rumble(request.strong,request.weak,request.duration);}catch{}
  });
  controller.on('deviceAdd', event => add(event.device));
  for (const device of controller.devices) add(device);
  publish();
}

process.on('disconnect', () => process.exit());
readWindowsGamepads(pads => process.send(pads));
