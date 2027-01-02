const hudContainers = '.game-top, .game-top-right, #roster, #hero-overlays';
const floatingHud = 'dialog[open], :popover-open, [role="tooltip"], .item-tooltip, .field-card-tooltip, .wizard-card-popover';

export function recordPlayHud(renderer, x, y, width, height, kind) {
  (renderer.playHudBounds ??= []).push({ x, y, width, height, kind });
}

// Canvas notices sit below the actual top chrome on portrait touch screens.
export function portraitTouchHudBottom(renderer, height) {
  const canvas = renderer.canvas, doc = canvas?.ownerDocument;
  if (!canvas?.clientHeight || !doc?.body?.classList.contains('touch-input-playing')) return null;
  const view = canvas.getBoundingClientRect();
  if (view.width >= view.height) return null;
  let bottom = view.top;
  for (const element of doc.querySelectorAll('#play > #roster, #play > .game-top, #play > .field-status, #play > #event-card, .touch-utilities [data-touch-action]')) {
    if (element.hidden || element.checkVisibility?.({checkVisibilityCSS:true}) === false) continue;
    const rect = element.getBoundingClientRect();
    if (rect.width && rect.height) bottom = Math.max(bottom, rect.bottom);
  }
  // The portrait map now lives in the upper HUD too. Reserve its actual
  // painted rectangle and the separate 30px expand/collapse button.
  if(doc.body.classList.contains('portrait-web-game')){
    const ratio=view.height/height;
    // Special-area renderers can paint their map after the notice. Read the
    // last actual button position too, so no transient notice hides the map.
    for(const button of doc.querySelectorAll('.play-map-toggle')){
      if(button.hidden||button.checkVisibility?.({checkVisibilityCSS:true})===false)continue;
      const rect=button.getBoundingClientRect();
      if(rect.width&&rect.height&&rect.top<view.top+view.height*.5)bottom=Math.max(bottom,rect.bottom);
    }
    for(const rect of renderer.playHudBounds||[]){
      if(rect.kind==='map'||rect.kind==='radar')bottom=Math.max(bottom,view.top+(rect.y+rect.height)*ratio+34);
      else if(rect.kind==='clock')bottom=Math.max(bottom,view.top+(rect.y+rect.height)*ratio);
    }
  }
  return Math.ceil((bottom - view.top + 10) * height / view.height);
}

export function touchHudClearance(renderer, height) {
  const canvas = renderer.canvas;
  const doc = canvas?.ownerDocument;
  if (!canvas?.clientHeight || !doc?.body?.classList.contains('touch-input-playing')) return 0;
  const actions = doc.querySelector('.touch-controls:not([hidden]) .touch-actions:not([hidden])');
  if (!actions) return 0;
  const view = canvas.getBoundingClientRect();
  return Math.max(0, Math.ceil((view.bottom - actions.getBoundingClientRect().top) * height / view.height));
}

export function collectPlayHudBounds(renderer, canvas = renderer.canvas.getBoundingClientRect()) {
  const widthLimit = globalThis.innerWidth ?? canvas.left + canvas.width;
  const heightLimit = globalThis.innerHeight ?? canvas.top + canvas.height;
  const rects = [];
  function add(left, top, right, bottom, padding = 0) {
    const x = Math.max(0, Math.floor(left - padding));
    const y = Math.max(0, Math.floor(top - padding));
    const x2 = Math.min(widthLimit, Math.ceil(right + padding));
    const y2 = Math.min(heightLimit, Math.ceil(bottom + padding));
    if (x2 > x && y2 > y) rects.push({ x, y, width: x2 - x, height: y2 - y });
  }
  const sx = canvas.width / renderer.viewport.w;
  const sy = canvas.height / renderer.viewport.h;
  for (const { x, y, width, height } of renderer.playHudBounds || []) {
    add(canvas.left + x * sx, canvas.top + y * sy,
      canvas.left + (x + width) * sx, canvas.top + (y + height) * sy);
  }
  const document = renderer.canvas.ownerDocument;
  if (!document) return rects;
  const play = document.getElementById('play');
  const measured = new Set();
  function addElement(element) {
    if (element === renderer.canvas || element.id === 'crt-screen-effect' || element.hidden || measured.has(element)) return;
    measured.add(element);
    if (element.matches(hudContainers)) {
      for (const child of element.children) addElement(child);
      return;
    }
    if (element.checkVisibility?.({ checkOpacity: true, checkVisibilityCSS: true }) === false) return;
    const { left, top, width, height, right, bottom } = element.getBoundingClientRect();
    if (width > 0 && height > 0) add(left, top, right, bottom, 4);
  }
  for (const child of play?.children || []) addElement(child);
  for (const popup of document.querySelectorAll(floatingHud)) addElement(popup);
  return rects;
}

export function playHudCovers(rects, x, y) {
  return rects?.some(rect => x >= rect.x && x < rect.x + rect.width &&
    y >= rect.y && y < rect.y + rect.height);
}
