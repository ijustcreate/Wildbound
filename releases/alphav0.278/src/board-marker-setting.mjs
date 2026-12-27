const key = 'wildbound-board-marker';
export let boardMarkerEnabled = true;
try { boardMarkerEnabled = globalThis.localStorage?.getItem(key) !== 'off'; } catch {}

export function setBoardMarkerEnabled(enabled) {
  boardMarkerEnabled = enabled;
  try { globalThis.localStorage?.setItem(key, enabled ? 'on' : 'off'); } catch {}
  const toggle = globalThis.document?.getElementById('board-marker-toggle');
  if (toggle) toggle.checked = enabled;
}
