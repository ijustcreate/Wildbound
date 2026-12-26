let nativePads = [];

function isSwitchPro(pad) {
  const id = pad?.id || '';
  return /057e[^a-z0-9]*(?:product[^a-z0-9]*)?2009/i.test(id) ||
    /^(?:(?:Nintendo )?Switch )?Pro Controller(?:\s+Extended Gamepad\b|\s*\(|$)/i.test(id);
}

function isAppleMobile(navigator) {
  return /iPad|iPhone|iPod/.test(navigator?.userAgent || '') ||
    (navigator?.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

export function normalizeAppleGamepad(pad, navigator) {
  if (!isAppleMobile(navigator) || !isSwitchPro(pad) || pad.buttons.length < 4) return pad;

  // iOS exposes the Pro Controller's printed A/B/X/Y labels in those slots.
  // Wildbound uses the standard physical order: bottom, right, left, top.
  const [a, b, x, y, ...rest] = pad.buttons;
  return {
    id: pad.id, index: pad.index, connected: pad.connected, mapping: pad.mapping,
    timestamp: pad.timestamp, axes: pad.axes, buttons: [b, a, y, x, ...rest],
    vibrationActuator: pad.vibrationActuator,
  };
}

globalThis.desktop?.onNativeGamepads?.(pads => {
  const disconnected = nativePads.filter(pad => !pads.some(next => next.index === pad.index));
  nativePads = pads;
  for (const pad of disconnected) {
    globalThis.dispatchEvent(new CustomEvent('wildbound-native-gamepad-disconnected', {detail: pad.index}));
  }
});

export function readBrowserGamepads(navigator) {
  // A denied Permissions Policy or disconnected browser input service must not
  // terminate requestAnimationFrame and make the entire title unresponsive.
  try { return navigator?.getGamepads?.() || []; }
  catch { return []; }
}

export function getGamepads() {
  const navigator = globalThis.navigator;
  const rawPads = readBrowserGamepads(navigator);
  const browserPads = isAppleMobile(navigator) && rawPads
    ? Array.from(rawPads, pad => pad ? normalizeAppleGamepad(pad, navigator) : pad)
    : rawPads;
  if (!nativePads.length) return browserPads;
  const pads = Array.from(browserPads || [], pad => isSwitchPro(pad) ? null : pad);
  for (const pad of nativePads) pads[pad.index] = pad;
  return pads;
}
