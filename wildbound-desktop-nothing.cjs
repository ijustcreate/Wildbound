const path = require('node:path');
const { release } = require('node:os');
const {createNothingBackdrop}=require('./wildbound-desktop-blur.cjs');
const { createDesktopIconBounds } = require('./wildbound-desktop-icon-bounds.cjs');
const { createDesktopWindowBounds } = require('./wildbound-desktop-window-bounds.cjs');

const CHANNEL = 'wildbound-nothing';
const MAX_CUTOUTS = 12;
const MAX_CUTOUT_BANDS = 720;
const MAX_CUTOUT_POINTS = 128;
const MAX_PROTECTED_RECTS = 96;
const MAX_WINDOW_ACTORS = 4;
const MAX_WINDOW_ITEMS = 28;
const MAX_WINDOW_PROJECTILES = 112;
const MAX_WINDOW_GHOSTS = 24;
const MAX_WINDOW_GHOST_LOOT = 28;
const MAX_WINDOW_BREACHES = 8;
const BREACH_SIDES = new Set(['left', 'right', 'top', 'bottom']);

function subtractSpan(spans, start, end) {
  return spans.flatMap(([left, right]) => {
    if (left >= end || right <= start) return [[left, right]];
    return [[left, start], [end, right]].filter(([x, x2]) => x2 > x);
  });
}

function validProtectedRects(rects) {
  return (Array.isArray(rects) ? rects.slice(0, MAX_PROTECTED_RECTS) : []).filter(rect =>
    rect && [rect.x, rect.y, rect.width, rect.height].every(Number.isFinite) && rect.width > 0 && rect.height > 0);
}

// Chromium projects device-independent content coordinates. The mask covers
// the outer window as well as those content pixels so the title stays intact.
function createNothingWindowMask(frame, content, holes, protectedRects) {
  const viewport = { x: content.x - frame.x, y: content.y - frame.y, width: content.width, height: content.height };
  const ui = validProtectedRects(protectedRects);
  // The content bounds also limit world-space polygons in maximized windows.
  const bandHeight = Math.max(1, Math.ceil(viewport.height / MAX_CUTOUT_BANDS));
  const bands = new Map();
  for (const raw of Array.isArray(holes) ? holes.slice(0, MAX_CUTOUTS) : []) {
    if (!Array.isArray(raw) || raw.length < 3 || raw.length > MAX_CUTOUT_POINTS ||
        raw.some(point => !Array.isArray(point) || point.length !== 2 || !point.every(Number.isFinite))) continue;
    const first = Math.max(0, Math.floor(Math.min(...raw.map(([, y]) => y)) / bandHeight) * bandHeight);
    const last = Math.min(viewport.height, Math.ceil(Math.max(...raw.map(([, y]) => y)) / bandHeight) * bandHeight);
    for (let y = first; y < last; y += bandHeight) {
      const row = (y + Math.min(y + bandHeight, viewport.height)) / 2;
      const hits = [];
      for (let i = 0; i < raw.length; i++) {
        const [x1, y1] = raw[i];
        const [x2, y2] = raw[(i + 1) % raw.length];
        if ((y1 > row) !== (y2 > row)) hits.push(x1 + (row - y1) * (x2 - x1) / (y2 - y1));
      }
      hits.sort((a, b) => a - b);
      // The islet is a nested contour joined to the rim by a doubled edge.
      // Cancel coincident crossings before rounding or the join leaves a slit.
      let count = 0;
      for (let i = 0; i < hits.length;) {
        let next = i + 1;
        while (next < hits.length && Math.abs(hits[next] - hits[i]) < 1e-7) next++;
        if ((next - i) % 2) hits[count++] = hits[i];
        i = next;
      }
      hits.length = count;
      for (let i = 0; i + 1 < hits.length; i += 2) {
        const left = Math.max(0, Math.ceil(hits[i]));
        const right = Math.min(viewport.width, Math.floor(hits[i + 1]));
        if (right <= left) continue;
        const rowSpans = bands.get(y) || [];
        rowSpans.push([left + viewport.x, right + viewport.x]);
        bands.set(y, rowSpans);
      }
    }
  }
  const solid = [], openings = [];
  if (!bands.size) return { solid, openings };
  let covered = 0;
  const keep = (x, y, width, height) => {
    if (width > 0 && height > 0) solid.push({ x, y, width, height });
  };
  for (const [y, holeSpans] of [...bands.entries()].sort((a, b) => a[0] - b[0])) {
    const top = Math.max(0, y + viewport.y);
    const bottom = Math.min(frame.height, top + bandHeight, viewport.y + viewport.height);
    keep(0, covered, frame.width, top - covered);
    const protectedSpans = ui.filter(rect => rect.y < y + bandHeight && rect.y + rect.height > y);
    let spans = [[0, frame.width]];
    for (const hole of holeSpans) {
      let cuts = [hole];
      for (const rect of protectedSpans) {
        const left = Math.floor(rect.x) + viewport.x;
        const right = Math.ceil(rect.x + rect.width) + viewport.x;
        cuts = subtractSpan(cuts, left, right);
      }
      for (const [left, right] of cuts) spans = subtractSpan(spans, left, right);
    }
    let x = 0;
    for (const [left, right] of spans) {
      keep(left, top, right - left, bottom - top);
      if (left > x) openings.push({ x: x - viewport.x, y, width: left - x, height: bottom - top });
      x = right;
    }
    if (frame.width > x) openings.push({ x: x - viewport.x, y, width: frame.width - x, height: bottom - top });
    covered = bottom;
  }
  keep(0, covered, frame.width, frame.height - covered);
  return { solid: openings.length ? solid : [], openings };
}

function createNothingWindowShape(frame, content, holes, protectedRects) {
  return createNothingWindowMask(frame, content, holes, protectedRects).solid;
}

function installWildboundDesktopNothing({ gameWindow, BrowserWindow, screen, ipcMain, platform = process.platform, loadNothingWallpaper }) {
  const supported = platform === 'win32' && typeof gameWindow.setShape === 'function';
  // On Windows 11 the system backdrop can fill even an excluded HWND region
  // with charcoal. Let the compositor show the actual windows underneath.
  if (supported && Number(release().split('.')[2]) >= 22621) gameWindow.setBackgroundMaterial('none');
  const backdrop=supported?createNothingBackdrop({gameWindow,screen,loadWallpaper:loadNothingWallpaper}):null;
  const icons = supported ? createDesktopIconBounds(screen, () => {
    if (!gameWindow.isDestroyed()) gameWindow.webContents.send(`${CHANNEL}:geometry`, geometry());
  }) : null;
  const windows = supported ? createDesktopWindowBounds(screen, () => {
    if (disposed || gameWindow.isDestroyed()) return;
    gameWindow.webContents.send(`${CHANNEL}:geometry`, geometry());
    publishOverlayFrame();
  }) : null;
  let holeKey = '';
  const emptyFrame = () => ({ actors: [], items: [], shots: [], impacts: [], ghosts: [], ghostLoot: [], breaches: [], holes: [], protectedRects: [] });
  let latestFrame = emptyFrame();
  let disposed = false;
  const overlays = new Map();
  const pointerTargets = new WeakMap();
  const pointerGrips = new WeakMap();
  let drag = null;
  let pointerTimer = null;

  function visibleActors() {
    return gameWindow.isFocused() ? latestFrame.actors : latestFrame.actors.filter(actor => actor.controller);
  }

  function setPointerTarget(overlay, target) {
    if (pointerTargets.get(overlay) === target || overlay.isDestroyed()) return;
    pointerTargets.set(overlay, target);
    overlay.setIgnoreMouseEvents(target === null);
  }

  function refreshPointerTargets() {
    if (drag || disposed || pointerTimer === null) return;
    // Windows does not consistently forward mouse moves into a click-through
    // overlay. Use native screen coordinates and the renderer's painted grips.
    const cursor = screen.getCursorScreenPoint();
    const actors = visibleActors();
    for (const overlay of overlays.values()) {
      if (overlay.isDestroyed() || !overlay.isVisible()) continue;
      const data = pointerGrips.get(overlay);
      if (!data) continue;
      const x = cursor.x - data.bounds.x, y = cursor.y - data.bounds.y;
      const inside = x >= 0 && y >= 0 && x < data.bounds.width && y < data.bounds.height;
      const overHud = data.protectedRects.some(rect => x >= rect.x && y >= rect.y &&
        x < rect.x + rect.width && y < rect.y + rect.height);
      const grip = inside && !overHud && data.grips.findLast(rect => x >= rect.x - rect.width && x <= rect.x + rect.width &&
        y >= rect.y - rect.height && y <= rect.y + 4 &&
        actors.some(actor => actor.controller && actor.playerId === rect.playerId));
      setPointerTarget(overlay, grip?.playerId ?? null);
    }
  }

  function stopPointerPolling() {
    if (pointerTimer !== null) clearInterval(pointerTimer);
    pointerTimer = null;
    for (const overlay of overlays.values()) setPointerTarget(overlay, null);
  }

  function sendDrag(phase, point) {
    if (!gameWindow.isDestroyed()) {
      gameWindow.webContents.send(`${CHANNEL}:drag`, { playerId: drag.playerId, phase, ...point });
    }
  }

  function finishDrag(phase, point = drag?.point) {
    if (!drag) return;
    sendDrag(phase, point);
    const { overlay } = drag;
    drag = null;
    setPointerTarget(overlay, null);
    if (!overlay.isDestroyed() && phase === 'cancel') overlay.webContents.send(`${CHANNEL}:cancel-pointer`);
  }
  function geometry() {
    return { supported, frame: gameWindow.getBounds(), content: gameWindow.getContentBounds(),
      displays: screen.getAllDisplays().map(({ id, bounds }) => ({ id, ...bounds })),
      icons: icons?.rectangles || [], windows: windows?.rectangles || [] };
  }

  function clearShape() {
    if (holeKey && !gameWindow.isDestroyed()) gameWindow.setShape([]);
    holeKey = '';
  }

  function publishOverlayFrame() {
    const active = { ...latestFrame, actors: visibleActors(), frame: gameWindow.getBounds(), content: gameWindow.getContentBounds(),
      windows: windows?.rectangles || [] };
    for (const overlay of overlays.values()) {
      if (!overlay.isDestroyed() && !overlay.webContents.isLoadingMainFrame()) {
        overlay.webContents.send(`${CHANNEL}:paint`, { ...active, bounds: overlay.getBounds() });
      }
    }
  }

  function hideOverlays() {
    stopPointerPolling();
    finishDrag('cancel');
    for (const overlay of overlays.values()) if (!overlay.isDestroyed()) {
      overlay.hide();
    }
  }

  function closeOverlays() {
    stopPointerPolling();
    finishDrag('cancel');
    for (const overlay of overlays.values()) if (!overlay.isDestroyed()) overlay.destroy();
    overlays.clear();
  }

  function refreshOverlays() {
    if (!supported || disposed || gameWindow.isDestroyed()) return;
    const actors = visibleActors();
    const active = actors.length > 0 && gameWindow.isVisible() && !gameWindow.isMinimized();
    windows?.setActive(active);
    if (!active) return hideOverlays();
    if (actors.some(actor => actor.controller)) {
      if (pointerTimer === null) pointerTimer = setInterval(refreshPointerTargets, 16);
    } else stopPointerPolling();
    if (drag && !actors.some(actor => actor.controller && actor.playerId === drag.playerId)) finishDrag('cancel');
    const visible=[...actors,...latestFrame.items,...latestFrame.shots,...latestFrame.impacts,
      ...latestFrame.ghosts,...latestFrame.ghostLoot,...latestFrame.breaches];
    const displays = geometry().displays.filter(bounds => (drag && overlays.get(bounds.id) === drag.overlay) || visible.some(({x,y,heldLights,sizeFactor})=>{
      const reach=Math.max(64,...(heldLights||[]).map(light=>(Math.max(Math.abs(light.x),Math.abs(light.y))+96*light.scale)*(sizeFactor??1)));
      return x>=bounds.x-reach&&x<bounds.x+bounds.width+reach&&y>=bounds.y-reach&&y<bounds.y+bounds.height+reach;
    }));
    for (const [id, overlay] of overlays) {
      if (displays.some(display => display.id === id)) continue;
      if (drag?.overlay === overlay) finishDrag('cancel');
      if (!overlay.isDestroyed()) overlay.destroy();
      overlays.delete(id);
    }
    for (const { id, ...bounds } of displays) {
      let overlay = overlays.get(id);
      if (overlay && !overlay.isDestroyed()) {
        const current = overlay.getBounds();
        if (Object.keys(bounds).some(key => current[key] !== bounds[key])) overlay.setBounds(bounds);
        if (!overlay.isVisible()) overlay.showInactive();
        continue;
      }
      overlay = new BrowserWindow({
        ...bounds, frame: false, transparent: true, backgroundColor: '#00000000', show: false,
        focusable: false, skipTaskbar: true, resizable: false, movable: false, roundedCorners: false,
        minimizable: false, maximizable: false, fullscreenable: false, hasShadow: false,
        webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true,
          preload: path.join(__dirname, 'wildbound-desktop-overlay-preload.cjs'), backgroundThrottling: false },
      });
      overlays.set(id, overlay);
      setPointerTarget(overlay, null);
      overlay.setAlwaysOnTop(true, 'floating');
      overlay.webContents.setAudioMuted(true);
      overlay.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
      overlay.webContents.on('will-navigate', event => event.preventDefault());
      overlay.webContents.once('did-finish-load', () => {
        if (!disposed && gameWindow.isVisible() && !gameWindow.isMinimized() && visibleActors().length) {
          publishOverlayFrame();
          overlay.showInactive();
        }
      });
      overlay.loadFile(path.join(__dirname, 'src', 'wildbound-desktop-overlay.html')).catch(() => {
        if (!overlay.isDestroyed()) overlay.destroy();
        if (overlays.get(id) === overlay) overlays.delete(id);
      });
    }
    publishOverlayFrame();
  }

  function updateGeometry() {
    if (gameWindow.isDestroyed()) return;
    clearShape();
    windows?.refreshProjection();
    gameWindow.webContents.send(`${CHANNEL}:geometry`, geometry());
    refreshOverlays();
  }

  const isGame = event => event.sender === gameWindow.webContents && event.senderFrame === gameWindow.webContents.mainFrame;
  ipcMain.handle(`${CHANNEL}:geometry`, event => isGame(event) ? geometry() : null);
  ipcMain.handle(`${CHANNEL}:backdrop`, event => isGame(event) ? backdrop?.() ?? null : null);

  function updatePointer(event, pointer) {
    const overlay = [...overlays.values()].find(window => !window.isDestroyed() && window.webContents === event.sender);
    if (!overlay || event.senderFrame !== overlay.webContents.mainFrame) return;
    const { phase, playerId, x, y } = pointer || {};
    if (phase === 'grips') {
      const grips = (Array.isArray(pointer.grips) ? pointer.grips.slice(0, MAX_WINDOW_ACTORS) : []).filter(rect =>
        rect && [rect.x, rect.y, rect.width, rect.height].every(Number.isFinite) && rect.width > 0 && rect.height > 0);
      pointerGrips.set(overlay, { grips, protectedRects: validProtectedRects(pointer.protectedRects), bounds: overlay.getContentBounds() });
      refreshPointerTargets();
      return;
    }
    if (!overlay.isVisible()) return;
    const eligible = gameWindow.isVisible() && !gameWindow.isMinimized() &&
      visibleActors().some(actor => actor.controller && actor.playerId === playerId);
    const bounds = overlay.getContentBounds();
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    const point = { x: bounds.x + x, y: bounds.y + y };
    if (phase === 'start' && !drag && eligible && pointerTargets.get(overlay) === playerId) {
      drag = { overlay, playerId, origin: point, point };
      sendDrag('start', point);
    } else if (drag?.overlay === overlay && drag.playerId === playerId) {
      if (phase === 'move') {
        drag.point = point;
        sendDrag('move', point);
      } else if (phase === 'drop') {
        const moved = Math.hypot(point.x - drag.origin.x, point.y - drag.origin.y) >= 4;
        finishDrag(moved ? 'drop' : 'cancel', point);
      } else if (phase === 'cancel') finishDrag('cancel', point);
    }
  }
  ipcMain.on(`${CHANNEL}:pointer`, updatePointer);
  function updateShape(event, holes, protectedRects) {
    if (!supported || !isGame(event)) return;
    if (!Array.isArray(holes) || !holes.length) return clearShape();
    const frame = gameWindow.getBounds();
    const content = gameWindow.getContentBounds();
    const solid = createNothingWindowShape(frame, content, holes, protectedRects);
    if (!solid.length) return clearShape();
    const key = JSON.stringify([content, solid]);
    if (key !== holeKey) {
      // Electron's Windows widget converts these device-independent rectangles
      // to native pixels using the window's current DPI.
      gameWindow.setShape(solid);
      holeKey = key;
      icons?.refresh();
    }
  }
  ipcMain.on(`${CHANNEL}:shape`, updateShape);

  function updateOverlay(event, frame) {
    if (!supported || !isGame(event)) return;
    const visible = point => point && Number.isFinite(point.x) && Number.isFinite(point.y);
    latestFrame = {
      actors: (Array.isArray(frame?.actors) ? frame.actors.slice(0, MAX_WINDOW_ACTORS) : []).filter(visible)
        .map(actor => ({ ...actor, controller: actor.controller === true &&
          (typeof actor.playerId === 'string' || Number.isSafeInteger(actor.playerId)) })),
      items: (Array.isArray(frame?.items) ? frame.items.slice(0, MAX_WINDOW_ITEMS) : []).filter(visible),
      shots: (Array.isArray(frame?.shots) ? frame.shots.slice(0,MAX_WINDOW_PROJECTILES) : []).filter(visible),
      impacts: (Array.isArray(frame?.impacts) ? frame.impacts.slice(0,MAX_WINDOW_PROJECTILES) : []).filter(visible),
      ghosts: (Array.isArray(frame?.ghosts) ? frame.ghosts.slice(0, MAX_WINDOW_GHOSTS) : []).filter(visible),
      ghostLoot: (Array.isArray(frame?.ghostLoot) ? frame.ghostLoot.slice(0, MAX_WINDOW_GHOST_LOOT) : []).filter(visible),
      breaches: (Array.isArray(frame?.breaches) ? frame.breaches.slice(0, MAX_WINDOW_BREACHES) : [])
        .filter(breach => visible(breach) && BREACH_SIDES.has(breach.side) && Number.isFinite(breach.progress))
        .map(({x, y, side, progress, open}) => ({x, y, side, progress: Math.max(0, Math.min(1, progress)), open: open === true})),
      holes: Array.isArray(frame?.holes) ? frame.holes.slice(0, MAX_CUTOUTS) : [],
      protectedRects: validProtectedRects(frame?.protectedRects),
    };
    if (!latestFrame.actors.length) {
      windows?.setActive(false);
      return closeOverlays();
    }
    refreshOverlays();
  }
  ipcMain.on(`${CHANNEL}:overlay`, updateOverlay);
  function refreshDesktopIcons(event) {
    if (isGame(event) && visibleActors().length && gameWindow.isVisible() && !gameWindow.isMinimized()) icons?.refresh();
  }
  ipcMain.on(`${CHANNEL}:overlay`, refreshDesktopIcons);

  const displayEvents = ['display-added', 'display-removed', 'display-metrics-changed'];
  for (const name of displayEvents) screen.on(name, updateGeometry);
  for (const name of ['move', 'resize', 'enter-full-screen', 'leave-full-screen']) gameWindow.on(name, updateGeometry);
  gameWindow.on('blur', refreshOverlays);
  for (const name of ['minimize', 'hide']) gameWindow.on(name, () => {
    windows?.setActive(false);
    hideOverlays();
  });
  for (const name of ['focus', 'restore', 'show']) gameWindow.on(name, refreshOverlays);
  gameWindow.webContents.on('render-process-gone', () => {
    clearShape();
    latestFrame = emptyFrame();
    windows?.setActive(false);
    closeOverlays();
  });
  gameWindow.once('closed', () => {
    disposed = true;
    icons?.dispose();
    windows?.dispose();
    closeOverlays();
    for (const name of displayEvents) screen.removeListener(name, updateGeometry);
    ipcMain.removeHandler(`${CHANNEL}:geometry`);
    ipcMain.removeHandler(`${CHANNEL}:backdrop`);
    ipcMain.removeListener(`${CHANNEL}:shape`, updateShape);
    ipcMain.removeListener(`${CHANNEL}:overlay`, updateOverlay);
    ipcMain.removeListener(`${CHANNEL}:overlay`, refreshDesktopIcons);
    ipcMain.removeListener(`${CHANNEL}:pointer`, updatePointer);
  });
}

module.exports = { createNothingWindowMask, createNothingWindowShape, installWildboundDesktopNothing };
