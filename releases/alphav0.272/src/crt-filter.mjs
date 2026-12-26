// Display preference only; never changes a character or renderer state.
const KEY = 'wildbound-crt-filter';
export function bindCrtFilter(toggle, overlay, storage) {
  if (!toggle || !overlay) return;
  let enabled = false;
  try {
    storage ??= globalThis.localStorage;
    enabled = storage?.getItem(KEY) === 'on';
  } catch {}
  toggle.checked = enabled;
  overlay.hidden = !enabled;
  toggle.onchange = () => {
    enabled = toggle.checked;
    overlay.hidden = !enabled;
    try { storage?.setItem(KEY, enabled ? 'on' : 'off'); } catch {}
  };
}
