const fs = require('node:fs/promises');
const path = require('node:path');
const { BrowserWindow } = require('electron');

async function verifyControllerFocus(window, run) {
  let otherWindow;
  const originalBounds = window.getBounds();
  const waitFor = async (predicate, failure) => {
    for (let i = 0; i < 80; i++) {
      const result = await predicate();
      if (result) return result;
      await new Promise(resolve => setTimeout(resolve, 40));
    }
    throw Error(typeof failure === 'function' ? failure() : failure);
  };
  const snapshot = () => run('window.nothingFocusVerify.snapshot()');
  try {
    window.setSize(1000, 720);
    window.show();
    window.focus();
    await waitFor(() => window.isFocused(), 'Wildbound must have focus before testing background controls');
    await run(`(${prepareControllerExplorer})()`);
    const focused = await snapshot();
    if (!focused.focused || !focused.desktop) {
      throw Error('The focused Wildbound renderer must place the controller explorer on the desktop: ' + JSON.stringify(focused));
    }

    otherWindow = new BrowserWindow({ width: 360, height: 240, show: false, title: 'Wildbound focus test target' });
    otherWindow.webContents.setAudioMuted(true);
    await otherWindow.loadURL('data:text/html;charset=utf-8,<title>Wildbound focus test target</title>');
    otherWindow.show();
    otherWindow.focus();
    let focusState;
    await waitFor(async () => {
      const { focused } = await snapshot();
      focusState = { gameWindow: window.isFocused(), otherWindow: otherWindow.isFocused(), gameDocument: focused };
      return focusState.otherWindow && !focusState.gameWindow && !focusState.gameDocument;
    }, () => 'The second native window must take focus from Wildbound and its renderer: ' + JSON.stringify(focusState));

    const before = await snapshot();
    await run('window.nothingFocusVerify.moveController()');
    const after = await waitFor(async () => {
      const state = await snapshot();
      return state.desktop && Math.abs(state.x - before.x) >= 8 ? state : null;
    }, 'The normal game frame loop must move the desktop explorer using controller input while Wildbound is blurred');
    await run('window.nothingFocusVerify.stopController()');
    if (after.focused || !otherWindow.isFocused() || after.time <= before.time) {
      throw Error('Controller movement should keep the second window focused and advance the running simulation');
    }

    const sendDrag = (phase, point) => window.webContents.send('wildbound-nothing:drag', { playerId: before.id, phase, x: point.x, y: point.y });
    const movingFrom = await snapshot();
    sendDrag('start', movingFrom);
    await waitFor(async () => (await snapshot()).dragging, 'A native drag message should grab the desktop explorer');
    const drop = await run('window.nothingFocusVerify.returnPoint()');
    sendDrag('move', drop);
    await waitFor(async () => {
      const state = await snapshot();
      return state.dragging && Math.hypot(state.x - drop.x, state.y - drop.y) < 1;
    }, 'A grabbed desktop explorer should follow the desktop pointer');
    sendDrag('drop', drop);
    const returned = await waitFor(async () => {
      const state = await snapshot();
      return !state.desktop ? state : null;
    }, 'Releasing the explorer over Wildbound should return them to the game');
    if (Math.hypot(returned.x - drop.worldX, returned.y - drop.worldY) > 55) {
      throw Error('Releasing over the shore should land the explorer near the pointer: ' + JSON.stringify({ returned, drop }));
    }
    return { simulatedController: true, blurredMovement: Math.abs(after.x - before.x), secondWindowFocused: true, backgroundVisibility: after.visibility,
      draggedFromDesktop: true, returnDistance: Math.hypot(returned.x - drop.worldX, returned.y - drop.worldY) };
  } finally {
    await run('window.nothingFocusVerify?.dispose()');
    window.hide();
    window.setBounds(originalBounds);
    if (otherWindow && !otherWindow.isDestroyed()) otherWindow.destroy();
  }
}

async function verifyHudOverPortal(window, run) {
  let nativeCutout = false;
  const setShape = window.setShape;
  window.setShape = function (rectangles) {
    setShape.call(this, rectangles);
    nativeCutout ||= rectangles.length > 0;
  };
  try {
    const points = await run('window.nothingVerify.overlayProbePoints()');
    await pollLake();
    const original = window.getBounds();
    const positions = [], crops = [];
    const hasWallpaper = await run('desktop.nothingDesktop.backdrop().then(sample => !!sample)');

    try {
      for (const dx of [0, 16, 32, 48, 64]) {
        window.setPosition(original.x + dx, original.y);
        await run('window.nothingVerify.draw()');
        positions.push((await run('desktop.nothingDesktop.geometry()')).content.x);
        if (hasWallpaper) crops.push(await run('window.nothingVerify.crop()'));
        if (nativeCutout) throw Error('Moving the window changed its input region');
      }
      if (hasWallpaper && crops.some((x,i) => x === null || Math.abs(x - crops[0] + positions[i] - positions[0]) > 1))
        throw Error('Wallpaper lost screen alignment: ' + JSON.stringify({positions,crops}));
      if (new Set(positions).size < 3) throw Error('Window move replay did not move');
    } finally {
      window.setBounds(original);
    }
    const panCameras = [];
    for (const offset of [24, 48, -24, 0]) {
      const camera = await run(`window.nothingVerify.panLake(${offset})`);
      if (nativeCutout) throw Error('A moving lake must be clipped by the same canvas frame as the rim: ' + JSON.stringify({offset, camera}));
      panCameras.push(camera.x);
    }
    if (new Set(panCameras).size !== panCameras.length) throw Error('The replay must reach four distinct camera positions');
    await pollLake();
    async function pollLake() {
      for (let i = 0; i < 4; i++) {
        await new Promise(resolve => setTimeout(resolve, 50));
        await run('window.nothingVerify.draw()');
      }
      if (nativeCutout) throw Error('The lake changed the game window region');
    }
    const checkHud = async kind => {
      await run('window.nothingVerify.draw()');
      const layers = await run(`window.nothingVerify.portalHudLayers(${JSON.stringify(points)})`);
      if (nativeCutout || layers[0] !== kind || layers[1] !== 'world') {
        throw Error('The lake must stay inside the canvas while the adjacent HUD stays in the game surface: ' +
          JSON.stringify({ expected: kind, layers, nativeCutout }));
      }
    };
    await checkHud('world');
    await run(`window.nothingVerify.placeOverlay('roster', ${JSON.stringify(points[0])})`);
    await checkHud('roster');
    await run(`window.nothingVerify.placeOverlay('popup', ${JSON.stringify(points[0])})`);
    await checkHud('popup');
    await run('window.nothingVerify.placeOverlay(null, null, true)');
    await checkHud('world');
    return { playerCard: true, popup: true, adjacentOpening: true, restored: true, composited: true, nativeDesktopOpening: false, positions, crops, panCameras };
  } finally {
    window.setShape = setShape;
    await run('window.nothingVerify.placeOverlay(null)');
  }
}

async function prepareControllerExplorer() {
  await wildboundBoot.ready;
  const { Game } = await import('./src/core.mjs');
  const { Renderer } = await import('./src/render.mjs');
  const { enterWildLands } = await import('./src/wild-lands.mjs');
  const { NOTHING_SHORE } = await import('./src/wildbound-desktop-portal.mjs');
  const tools = wildboundPolishTest;
  const game = new Game(() => .42, { deferWorld: true });
  const pad = { index: 0, id: 'Xbox Wireless Controller', mapping: 'standard', connected: true, axes: [0, 0, 0, 0],
    buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
  const originalGamepads = Object.getOwnPropertyDescriptor(navigator, 'getGamepads');
  Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [pad] });
  const player = game.addPlayer('pad:0', 'Desktop Controller Explorer');
  let geometry;
  window.nothingFocusVerify = {
    snapshot: () => ({ focused: document.hasFocus(), visibility: document.visibilityState,
      desktop: !!player.nothingDesktop, dragging: !!player.nothingDesktop?.drag,
      id: player.id, x: player.nothingDesktop?.drag?.x ?? player.nothingDesktop?.x ?? player.x,
      y: player.nothingDesktop?.drag?.y ?? player.nothingDesktop?.y ?? player.y, time: game.time }),
    moveController: () => {
      const state = player.nothingDesktop;
      const display = geometry.displays.find(({ x, y, width, height }) => state.x >= x && state.x < x + width && state.y >= y && state.y < y + height);
      pad.axes[0] = !display || state.x <= display.x + display.width / 2 ? 1 : -1;
    },
    stopController: () => { pad.axes[0] = 0; },
    returnPoint: async () => {
      const { content } = await desktop.nothingDesktop.geometry();
      const { viewport, camera, canvas } = tools.renderer;
      const rect = canvas.getBoundingClientRect();
      return { x: content.x + rect.left + (viewport.w / 2 + (NOTHING_SHORE.x - camera.x) * camera.zoom) * rect.width / viewport.w,
        y: content.y + rect.top + (viewport.h / 2 + (NOTHING_SHORE.y - camera.y) * camera.zoom) * rect.height / viewport.h,
        worldX: NOTHING_SHORE.x, worldY: NOTHING_SHORE.y };
    },
    dispose: () => {
      if (originalGamepads) Object.defineProperty(navigator, 'getGamepads', originalGamepads);
      else delete navigator.getGamepads;
    },
  };
  game.spriteLibrary = tools.assets.library;
  game.phase = 'play';
  game.openingBoard = false;
  game.persist = () => {};
  if (!enterWildLands(game, { persistent: true }).ok) throw Error('The controller fixture must initialize the normal Wild Lands');
  game.trainTest.streamDisabled = true;
  game.trainTest.preparing = false;
  game.trainTest.noticeUntil = 0;
  Object.assign(player, NOTHING_SHORE);
  tools.game = game;
  tools.show('play');
  game.persist = () => {};
  tools.renderer = new Renderer(document.querySelector('#game-canvas'), tools.assets);
  tools.renderer.cameraOverride = { ...NOTHING_SHORE, zoom: 1.15 };
  const loading = document.querySelector('#creature-motion-loading');
  if (!loading.hidden) await new Promise(resolve => {
    const observer = new MutationObserver(() => {
      if (loading.hidden) {
        observer.disconnect();
        resolve();
      }
    });
    observer.observe(loading, { attributes: true, attributeFilter: ['hidden'] });
  });
  geometry = await desktop.nothingDesktop.geometry();
  for (let i = 0; i < 4; i++) await new Promise(resolve => requestAnimationFrame(resolve));
  const { content, displays } = geometry;
  const display = displays.find(({ x, y, width, height }) => content.x + content.width / 2 >= x &&
    content.x + content.width / 2 < x + width && content.y + content.height / 2 >= y &&
    content.y + content.height / 2 < y + height) || displays[0];
  // The offscreen scene checks the portal entry. Start on the desktop here to isolate native focus changes.
  Object.defineProperty(player, 'nothingDesktop', { configurable: true, value: {
    x: Math.min(content.x + content.width + 40, display.x + display.width - 45),
    y: Math.min(content.y + content.height / 2, display.y + display.height - 45),
    home: NOTHING_SHORE, landedAt: performance.now() / 1000, faceX: 0, faceY: 1, step: 0,
  } });
}

async function verifyProjectedLayers(app, stamp, output) {
  const root = app.getAppPath();
  const overlay = new BrowserWindow({ width: 600, height: 226, transparent: true, frame: false, show: false,
    backgroundColor: '#00000000', webPreferences: { offscreen: true, nodeIntegration: false, contextIsolation: true,
      sandbox: true, preload: path.join(root, 'wildbound-desktop-overlay-preload.cjs') } });
  overlay.setIgnoreMouseEvents(true);
  overlay.webContents.setAudioMuted(true);
  try {
    await overlay.loadFile(path.join(root, 'src', 'wildbound-desktop-overlay.html'));
    const points = [70, 219, 368, 515];
    overlay.webContents.send('wildbound-nothing:paint', {
      bounds: { x: 0, y: 0 }, content: { x: 120, y: 0, width: 480, height: 226 },
      holes: [[[217, 45], [287, 45], [287, 163], [217, 163]]],
      actors: points.map((x, index) => ({ x, y: 135, landingAge: 2, stamp, occluded: index === 3 })), items: [],
    });
    const read = () => overlay.webContents.executeJavaScript(`(${({points}) => {
      const canvas = document.querySelector('canvas'), ctx = canvas.getContext('2d'), density = devicePixelRatio;
      return points.map(x => {
        const paint = ctx.getImageData(Math.round((x - 45) * density), Math.round(45 * density), Math.round(90 * density), Math.round(104 * density)).data;
        let visible = 0, opacity = 0, peak = 0;
        for (let i = 3; i < paint.length; i += 4) {
          if (paint[i]) visible++;
          opacity += paint[i];
          peak = Math.max(peak, paint[i]);
        }
        return { visible, opacity, peak };
      });
    }})(${JSON.stringify({points})})`);
    let samples;
    for (let i = 0; i < 20; i++) {
      samples = await read();
      if (samples[0].visible) break;
      await new Promise(resolve => setTimeout(resolve, 35));
    }
    const [outside, outline, aperture, opaqueTree] = samples;
    if (!(outside.visible > outline.visible && outline.visible > 0 && outside.peak > aperture.peak && aperture.peak > outline.peak && opaqueTree.visible === 0)) {
      throw Error('Desktop compositing did not produce separate exterior, silhouette, aperture and opaque-tree pixels: ' + JSON.stringify(samples));
    }
    const { desktopExplorerScale, DESKTOP_ENTRY_FALL_SECONDS } = await import('../src/wildbound-desktop-platforms.mjs');
    const factors = [0,.35,.7,1].map(progress => desktopExplorerScale({fallTime:progress*DESKTOP_ENTRY_FALL_SECONDS}));
    overlay.webContents.send('wildbound-nothing:paint', {
      bounds: {x:0,y:0}, content: {x:700,y:0,width:100,height:226}, holes: [], items: [],
      actors: points.map((x,i) => ({x,y:135,landingAge:2,stamp,sizeFactor:factors[i]})),
    });
    let sizes;
    for (let i=0; i<30; i++) {
      await new Promise(resolve => setTimeout(resolve,35));
      sizes=(await read()).map(sample=>sample.visible);
      if(sizes[3])break;
    }
    if (!(sizes[0]>sizes[1] && sizes[1]>sizes[2] && sizes[2]>=sizes[3]))
      throw Error('Unexpected desktop size progression '+JSON.stringify(sizes));
    await overlay.webContents.executeJavaScript(`(${({points}) => {
      document.body.style.background = '#273239';
      const labels = ['Surface entry', 'Descending', 'Nearing desktop', 'Landed'];
      labels.forEach((label, index) => {
        const caption = document.createElement('span');
        caption.textContent = label;
        caption.style.cssText = 'position:absolute;top:166px;transform:translateX(-50%);color:#c9e2dc;font:600 12px system-ui;white-space:nowrap;left:' + points[index] + 'px';
        document.body.append(caption);
      });
    }})(${JSON.stringify({points})})`);
    const image = await overlay.webContents.capturePage();
    if (!image.isEmpty()) await fs.writeFile(path.join(output, '06-desktop-projection.png'), image.toPNG());
    return { outside, outline, aperture, opaqueTree, sizes, capture: !image.isEmpty() };
  } finally { if (!overlay.isDestroyed()) overlay.destroy(); }
}

module.exports = async ({ window, testOutput, app, focusOnly }) => {
  const output = path.join(testOutput, 'nothing-game');
  await fs.mkdir(output, { recursive: true });
  const report = { failed: 0, muted: window.webContents.isAudioMuted(), exe: app.getPath('exe'), version: app.getVersion() };
  const errors = [];
  window.webContents.on('console-message', event => { if (event.level === 'error') errors.push(event.message); });
  const run = async script => {
    const result = await window.webContents.executeJavaScript(`(async () => {
      try { return { value: await (${script.replace(/;$/, '')}) }; }
      catch (error) { return { error: error.stack || String(error) }; }
    })()`);
    if (result.error) throw Error(result.error);
    return result.value;
  };
  const shot = async name => {
    let png;
    try {
      const image = await window.webContents.capturePage();
      if (!image.isEmpty()) png = image.toPNG();
    } catch (error) {
      if (!String(error.message).includes('UnknownVizError')) throw error;
      const canvas = await run("document.querySelector('#game-canvas')?.toDataURL()?.split(',')[1]");
      if (canvas) {
        png = Buffer.from(canvas, 'base64');
        (report.rendererCaptureFallbacks ??= []).push(name);
      }
    }
    if (png) await fs.writeFile(path.join(output, `${name}.png`), png);
    return Boolean(png);
  };
  const watchdog = setTimeout(() => app.exit(2), 110000);
  try {
    if (focusOnly) {
      report.controller = await verifyControllerFocus(window, run);
      report.failed = Number(errors.length > 0);
      return;
    }
    report.world = await run(`(${verifyScene})()`);
    report.wide = await shot('01-portal-1500');
    if (process.argv.includes('--profile-lake')) {
      await run('window.nothingVerify.overlayProbePoints()');
      const profiler = window.webContents.debugger;
      profiler.attach();
      await profiler.sendCommand('Profiler.enable');
      await profiler.sendCommand('Profiler.start');
      report.timing = await run('window.nothingVerify.sample()');
      const {profile} = await profiler.sendCommand('Profiler.stop');
      profiler.detach();
      report.hot = profile.nodes.sort((a,b)=>b.hitCount-a.hitCount).slice(0,12).map(n=>[n.callFrame.functionName,n.hitCount]);
      await shot('lake-profile');
      return;
    }
    report.hudOverPortal = await verifyHudOverPortal(window, run);
    window.setSize(1000, 720);
    await new Promise(resolve => setTimeout(resolve, 250));
    await run('window.nothingVerify.draw();');
    await run('window.nothingVerify.draw();');
    report.compact = await shot('02-portal-1000');
    report.island = await run('window.nothingVerify.island()');
    await shot('02b-lighthouse-shore');
    await run('window.nothingVerify.clearCamera()');
    report.lighthouse = await run('window.nothingVerify.lighthouse();');
    report.mechanicalRoom = await shot('03-lighthouse-machinery');
    report.beacon = await run('window.nothingVerify.testBeacon();');
    report.lanternRoom = await shot('04-lighthouse-beacon');
    await run('window.nothingVerify.galleryView()');
    await shot('04b-lighthouse-day');
    await run('window.nothingVerify.clearCamera()');
    report.desert = await run('window.nothingVerify.desert();');
    report.buriedPyramid = await shot('05-buried-pyramid');
    report.desertCameras = {};
    report.desertCameras.pyramid = await run('window.nothingVerify.desertView("pyramid");');
    report.desertWide = await shot('05b-pyramid-native-desert');
    report.desertCameras.mainland = await run('window.nothingVerify.desertView("mainland");');
    report.desertApproach = await shot('05c-desert-mainland-transition');
    report.desertCameras.coast = await run('window.nothingVerify.desertView("coast");');
    report.desertCoast = await shot('05d-desert-coast-transition');
    report.desertCameras.east = await run('window.nothingVerify.desertView("east");');
    report.desertEast = await shot('05e-desert-east-woodland');
    const desertMap = await run('window.nothingVerify.desertMap();');
    await fs.writeFile(path.join(output, '05f-desert-map.png'), Buffer.from(desertMap, 'base64'));
    report.desertMap = true;
    report.projection = await verifyProjectedLayers(app, await run('window.nothingVerify.stamp();'), output);
    report.errors = errors;
    report.failed = Number(errors.length > 0);
    if (report.failed) console.error(errors);
  } catch (error) {
    report.failed = 1;
    report.error = error.stack;
  } finally {
    clearTimeout(watchdog);
    report.errors = errors;
    await fs.writeFile(path.join(output, focusOnly ? 'controller-focus.json' : 'report.json'), JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report));
    app.exit(report.failed);
  }
};

async function verifyScene() {
  await wildboundBoot.ready;
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = () => 0;
  await new Promise(resolve => raf(resolve));
  const { Game } = await import('./src/core.mjs');
  const { Renderer } = await import('./src/render.mjs');
  const { enterWildLands } = await import('./src/wild-lands.mjs');
  const { saveSession, restoreSession } = await import('./src/session.mjs');
  const { NOTHING_PORTAL, NOTHING_SHORE, NOTHING_EMPRESS, NOTHING_EMPRESS_ARRIVAL, NOTHING_HOLE_ISLET_WORLD,
    nothingHoleAt, syncNothingDesktopFrame } = await import('./src/wildbound-desktop-portal.mjs');
  const { pointInsideNothingShape } = await import('./src/wildbound-desktop-traversal.mjs');
  const { EMPRESS_PEARL, MOONWALKER_SHOES } = await import('./src/wildbound-desktop-items.mjs');
  const { TWILIGHT_LIGHTHOUSE } = await import('./src/wildbound-twilight-edge.mjs');
  const { NORTH_PYRAMID } = await import('./src/wildbound-north-desert.mjs');
  const { wildLandsGround, wildLandsSurface, wildLandsTravel } = await import('./src/wild-lands-world.mjs');
  const { drawWildLandsMap } = await import('./src/wild-lands-art.mjs');
  const { wildLandsTop } = await import('./src/wild-north-geography.mjs');
  const { northDesertProps } = await import('./src/wildbound-north-desert-art.mjs');
  const { drawItem } = await import('./src/item-art.mjs');
  const { give, SLOTS } = await import('./src/items.mjs');
  const { allContainers, transferBatch } = await import('./src/field-systems.mjs');
  const { lighthousePeople, interactLighthouse, nothingDialogueView } = await import('./src/wildbound-twilight-lighthouse.mjs');
  const { drawTwilightIslandPeople } = await import('./src/wildbound-twilight-lighthouse-art.mjs');
  const check = (condition, label) => { if (!condition) throw Error(label); };
  const pause = () => new Promise(resolve => setTimeout(resolve, 40));
  const tools = wildboundPolishTest;
  const game = new Game(() => .42, { deferWorld: true });
  const player = game.addPlayer('keyboard', 'Portal Test Explorer');
  game.spriteLibrary = tools.assets.library;
  game.phase = 'play';
  game.openingBoard = false;
  game.persist = () => {};
  check(enterWildLands(game, { persistent: true }).ok, 'The normal Wild Lands must initialize');
  game.trainTest.streamDisabled = true;
  game.trainTest.preparing = false;
  game.trainTest.noticeUntil = 0;
  game.sky.elapsed = 353;
  tools.game = game;
  tools.show('play');
  game.persist = () => {};
  const renderer = new Renderer(document.querySelector('#game-canvas'), tools.assets);
  tools.renderer = renderer;
  const time = 1 / 60;
  const draw = async () => {
    for (let i = 0; i < 3; i++) {
      renderer.draw(game, 1 / 30);
      syncNothingDesktopFrame(game, renderer, true, drawItem);
    }
    await pause();
  };
  Object.assign(player, NOTHING_SHORE);
  await draw();
  await draw();
  const witnesses = lighthousePeople(game).filter(actor => actor.id.startsWith('nothing-witness-'));
  check(witnesses.length === 3 && witnesses.every(actor => actor.sprite === 'player'), 'Three distinct visible witnesses watch the lake');
  const measuring = document.createElement('canvas');
  measuring.width = measuring.height = 128;
  const origin = {x: NOTHING_EMPRESS.x - 64, y: NOTHING_EMPRESS.y - 84};
  const measure = measuring.getContext('2d');
  measure.translate(-origin.x, -origin.y);
  const empressFrames = [];
  const animationStart = game.time;
  for(const elapsed of [0, .18, .41, .73]){
    game.time = animationStart + elapsed;
    measure.clearRect(origin.x, origin.y, 128, 128);
    drawTwilightIslandPeople(measure, game, {
      left: NOTHING_EMPRESS.x - 1, right: NOTHING_EMPRESS.x + 1, top: NOTHING_EMPRESS.y - 1, bottom: NOTHING_EMPRESS.y + 1,
    }, renderer.animator);
    const pixels = measure.getImageData(0, 0, 128, 128).data;
    let painted = 0, outside = 0, first = 128, last = 0;
    for(let i=0;i<128*128;i++){
      if(pixels[i*4+3]<128)continue;
      const x=i%128,y=Math.floor(i/128);
      first=Math.min(first,y);last=Math.max(last,y);painted++;
      if(!pointInsideNothingShape(NOTHING_HOLE_ISLET_WORLD,origin.x+x+.5,origin.y+y+.5))outside++;
    }
    empressFrames.push({ height: last-first+1, painted, outside });
  }
  game.time = animationStart;
  check(empressFrames.every(frame => frame.height>=29&&frame.painted>=150&&frame.outside===0),
    'The full-size Empress must remain inside the opaque native islet throughout idle motion: '+JSON.stringify(empressFrames));
  const geometry = await desktop.nothingDesktop.geometry();
  check(geometry.displays.length && geometry.supported, 'The Windows compositor must report a display and shape support');
  const jumpX = NOTHING_PORTAL.x - 93;
  let bankY = NOTHING_SHORE.y;
  while (bankY > NOTHING_PORTAL.y && !nothingHoleAt(jumpX, bankY - 1)) bankY--;
  Object.assign(player, {x:jumpX, y:bankY+2, faceX:0, faceY:-1});
  await draw();
  for (let i = 0; i < 75 && !player.nothingDesktop; i++) {
    game.update(time, { [player.device]: { jump: i < 20, y: -1 } });
  }
  check(player.nothingDesktop && player.nothingDesktop.mode !== 'below',
    'A normal jump from the bank must land on the native desktop: ' + JSON.stringify({
    x: player.x, y: player.y, z: player.jumpHeight, v: player.jumpVelocity, phase: game.phase, activeRoom: game.trainTest.design.activeRoom,
    preparing: game.trainTest.preparing, camera: renderer.camera, bounds: renderer.canvas.getBoundingClientRect().toJSON(), geometry,
  }));
  const [desktopX, desktopY] = [player.nothingDesktop.x, player.nothingDesktop.y];
  game.update(time, { [player.device]: { x: 1, y: 0 } });
  check(player.nothingDesktop.x > desktopX && player.nothingDesktop.y === desktopY, 'The active desktop explorer should move on the monitor');
  const display = geometry.displays.find(r => desktopX >= r.x && desktopX < r.x+r.width && desktopY >= r.y && desktopY < r.y+r.height);
  const frame = geometry.frame;
  const routes = [
    {x:1,y:0,space:display.x+display.width-frame.x-frame.width,distance:frame.x+frame.width-desktopX},
    {x:-1,y:0,space:frame.x-display.x,distance:desktopX-frame.x},
    {x:0,y:1,space:display.y+display.height-frame.y-frame.height,distance:frame.y+frame.height-desktopY},
    {x:0,y:-1,space:frame.y-display.y,distance:desktopY-frame.y},
  ].filter(route => route.space > 8).sort((a,b) => a.distance-b.distance);
  check(routes.length, 'The windowed replay needs an exposed strip of desktop');
  const route = routes[0];
  for (let i = 0; i < Math.ceil((route.distance+16)/(162*time)); i++) {
    game.update(time, { [player.device]: {x:route.x,y:route.y} });
  }
  const outside = player.nothingDesktop;
  check(outside && (outside.x < frame.x || outside.x >= frame.x+frame.width ||
    outside.y < frame.y || outside.y >= frame.y+frame.height), 'Desktop movement must cross the actual game window boundary');
  const checkpoint = JSON.parse(JSON.stringify(saveSession(game)));
  const parked = checkpoint.state.players[0];
  check(!Object.hasOwn(parked, 'nothingDesktop') && parked.x === NOTHING_SHORE.x && parked.y === NOTHING_SHORE.y,
    'Autosaving during desktop travel should write a legal Wild Lands checkpoint');
  give(player.inventory, 'potion', 2);
  game.openInventory(player);
  player.ui.panel = 'pack';
  player.ui.index = player.inventory.findIndex(item => item?.type === 'potion');
  const droppedStack = player.inventory[player.ui.index];
  const qty = droppedStack.qty;
  droppedStack.dye = '#947ab1';
  game.inventoryAction(player, 'dropOne');
  check((player.inventory[player.ui.index]?.qty || 0) === qty - 1 && !player.ui.notice, 'Desktop drop must remove one item with no prompt');
  const restored = restoreSession(JSON.parse(JSON.stringify(saveSession(game))));
  const reopened = restored.players[0];
  const recovery = allContainers(restored, reopened).find(container => container.name === 'Recovery').list;
  check(recovery.length === 1 && recovery[0].qty === 1 && recovery[0].dye === '#947ab1', 'Save and reopen must preserve precisely one dropped copy and its metadata in Recovery');
  const before = reopened.inventory.filter(Boolean).length;
  transferBatch(reopened, recovery, reopened.inventory, 24, item => item === recovery[0]);
  check(!recovery.length && reopened.inventory.filter(Boolean).length === before + 1 &&
    reopened.inventory.some(item => item?.qty === 1 && item.dye === '#947ab1' && !item.desktopDropRecovery), 'Taking Recovery must restore the exact metadata without retaining a duplicate');
  give(player.inventory, EMPRESS_PEARL, 1);
  player.ui.index = player.inventory.findIndex(item => item?.type === EMPRESS_PEARL);
  game.inventoryAction(player, 'drop');
  check(player.inventory[player.ui.index]?.type === EMPRESS_PEARL && player.field.overflow.length === 1, 'A Pearl remains usable and cannot be dropped below the window');
  game.inventoryAction(player, 'use');
  check(!player.nothingDesktop && player.x === NOTHING_EMPRESS_ARRIVAL.x && player.y === NOTHING_EMPRESS_ARRIVAL.y &&
    player.inventory.some(item => item?.type === EMPRESS_PEARL), 'Pearl should safely return the explorer and remain available');
  await draw();
  const roster = document.querySelector('#roster');
  const dialog = document.querySelector('#info-dialog');
  const rosterStyle = roster.style.cssText;
  const dialogStyle = dialog.style.cssText;
  const panOrigin = player.x;
  tools.updateHud();
  window.nothingVerify = { draw,
    async crop() {
      const {drawNothingBackdrop} = await import('./src/wildbound-nothing-backdrop.mjs');
      const {width,height} = renderer.canvas.getBoundingClientRect();
      let left = null;
      drawNothingBackdrop({save(){},restore(){},drawImage(image,x){left=x;}},
        {left:0,right:width,top:0,bottom:height},renderer);
      return left;
    },
    async sample() {
      const frames = [], render = [], sync = [];
      let last = performance.now();
      for(let i=0;i<120;i++){
        await new Promise(resolve => raf(resolve));
        const start = performance.now();
        frames.push(start-last);
        last=start;
        game.trainTest.time += 1/60;
        renderer.draw(game, 1/60);
        const drawn = performance.now();
        syncNothingDesktopFrame(game, renderer, true, drawItem);
        render.push(drawn-start);
        sync.push(performance.now()-drawn);
      }
      function stats(values){
        values.sort((a,b)=>a-b);
        return [values[60],values[113],values[119]].map(x=>+x.toFixed(2));
      }
      return {frames:stats(frames),render:stats(render),sync:stats(sync),size:[innerWidth,innerHeight]};
    }, overlayProbePoints: async () => {
    syncNothingDesktopFrame(game, renderer, false, drawItem);
    renderer.cameraOverride = { ...NOTHING_PORTAL, zoom: 1.35 };
    Object.assign(renderer.camera, renderer.cameraOverride);
    await draw();
    const rect = renderer.canvas.getBoundingClientRect();
    const { camera, viewport } = renderer;
    return [-93, 93].map(dx => ({
      x: rect.left + (viewport.w / 2 + (NOTHING_PORTAL.x + dx - camera.x) * camera.zoom) * rect.width / viewport.w,
      y: rect.top + (viewport.h / 2 + (NOTHING_PORTAL.y + 11 - camera.y) * camera.zoom) * rect.height / viewport.h,
    }));
  }, panLake: async offset => {
    player.x = panOrigin + offset;
    renderer.cameraOverride = { ...NOTHING_PORTAL, x: NOTHING_PORTAL.x + offset, zoom: 1.35 };
    Object.assign(renderer.camera, renderer.cameraOverride);
    renderer.draw(game, 1 / 30);
    syncNothingDesktopFrame(game, renderer, true, drawItem);
    await pause();
    return {...renderer.camera};
  }, portalHudLayers: points => points.map(({ x, y }) => {
    const covers = element => {
      const rect = element?.getBoundingClientRect();
      return rect && x >= rect.left && x < rect.right && y >= rect.top && y < rect.bottom &&
        getComputedStyle(element).visibility === 'visible';
    };
    if (dialog.open && covers(dialog)) return 'popup';
    if (covers(roster.querySelector('.roster-card'))) return 'roster';
    return 'world';
  }), placeOverlay: (kind, point, keepCamera = false) => {
    roster.style.cssText = rosterStyle;
    if (dialog.open) dialog.close();
    dialog.style.cssText = dialogStyle;
    if (!kind) {
      if (!keepCamera) renderer.cameraOverride = null;
      return;
    }
    if (kind === 'popup') {
      Object.assign(dialog.style, { position: 'fixed', inset: 'auto', left: `${point.x - 58}px`, top: `${point.y - 32}px`,
        margin: '0', width: '116px', minWidth: '0', height: '64px', overflow: 'hidden' });
      dialog.show();
      return dialog.getBoundingClientRect().toJSON();
    }
    const card = roster.querySelector('.roster-card');
    const rect = card.getBoundingClientRect();
    roster.style.transform = `translate(${point.x - rect.left - rect.width / 2}px,${point.y - rect.top - rect.height / 2}px)`;
    return card.getBoundingClientRect().toJSON();
  }, clearCamera: () => { renderer.cameraOverride=null; }, island: async () => {
    const {x,y}=TWILIGHT_LIGHTHOUSE;
    Object.assign(player,{x:x+52,y:y+68});
    renderer.cameraOverride={x:x+12,y:y-30,zoom:1};
    Object.assign(renderer.camera,renderer.cameraOverride);
    await draw();
    await draw();
    check(wildLandsSurface(game.trainTest.design,x+256,y-52)==='grass','Expanded dock is walkable');
    check(wildLandsSurface(game.trainTest.design,x+256,y-39)!=='grass','Water begins beside the dock');
    check((game.trainTest.visibleForest||[]).some(p=>p.beachCliff&&p.x===x-136),'Sea stack clears the lighthouse door');
    return (game.trainTest.visibleForest||[]).filter(p=>Math.abs(p.x-x)<260&&Math.abs(p.y-y)<200)
      .map(({id,kind,x,y,rootY,size})=>({id,kind,x,y,rootY,size}));
  }, lighthouse: async () => {
    const elf = lighthousePeople(game).find(actor => actor.id === 'void-elf');
    Object.assign(player, { x: elf.x, y: elf.y, coins: 100 });
    check(interactLighthouse(game, player), 'Void Elf conversation should open');
    check(nothingDialogueView(game, player).choices[0].action === 'buy-shoes', 'Merchant should offer the shoes');
    game.inventoryAction(player, 'use');
    check(player.coins === 40 && player.inventory.some(item => item?.type === MOONWALKER_SHOES), 'The sale must charge exactly once');
    player.ui = null;
    game.openInventory(player);
    player.ui.panel = 'pack';
    player.ui.index = player.inventory.findIndex(item => item?.type === MOONWALKER_SHOES);
    game.inventoryAction(player, 'equip');
    player.ui.panel = 'gear';
    player.ui.index = SLOTS.indexOf('feet');
    game.inventoryAction(player, 'use');
    check(player.nothingMoonwalk && player.equipment.feet === MOONWALKER_SHOES, 'The normal equipped use action activates Moonwalk through the inventory route');
    for (let tick = 0; tick < 55; tick++) game.update(time, {});
    check(!player.nothingMoonwalk && player.equipment.feet === MOONWALKER_SHOES, 'The completed Moonwalk keeps the shoes equipped');
    Object.assign(player, { x: TWILIGHT_LIGHTHOUSE.x, y: TWILIGHT_LIGHTHOUSE.y + 41 });
    check(interactLighthouse(game, player) && game.trainTest.design.activeRoom.endsWith('machine'), 'The lighthouse door should enter its lowest level');
    check(game.trainTest.twilightLighthouse.lit === false, 'The light must start dark');
    await draw();
    return { room: game.trainTest.design.activeRoom, lit: game.trainTest.twilightLighthouse.lit, shoes: true, moonwalkFromGear: true };
  }, testBeacon: async () => {
    const visit = (dx, dy, expectation) => {
      Object.assign(player, { x: TWILIGHT_LIGHTHOUSE.x + dx, y: TWILIGHT_LIGHTHOUSE.y + dy });
      check(interactLighthouse(game, player), expectation);
    };
    visit(-30, -9, 'The generator can be repaired from the machine room');
    check(game.trainTest.twilightLighthouse.powered && !game.trainTest.twilightLighthouse.lit, 'Repair alone should not light the beacon');
    visit(57, -35, 'A hatch connects to the keeper’s room');
    check(game.trainTest.design.activeRoom.endsWith('keeper'), 'The middle level belongs to the lighthouse keeper');
    visit(57, -35, 'A second hatch connects to the top floor');
    check(game.trainTest.design.activeRoom.endsWith('lantern'), 'The top level contains the lantern');
    visit(0, -22, 'The repaired lighthouse can be lit manually');
    check(game.trainTest.twilightLighthouse.lit, 'The roof beacon lighting follows saved generator progress');
    await draw();
    return { powered: true, lit: true, levels: 3 };
  }, galleryView: async () => {
    game.sky.elapsed=43;
    Object.assign(player,{x:TWILIGHT_LIGHTHOUSE.x+65,y:TWILIGHT_LIGHTHOUSE.y+28});
    renderer.cameraOverride={...TWILIGHT_LIGHTHOUSE,y:TWILIGHT_LIGHTHOUSE.y+35,zoom:.84};
    Object.assign(renderer.camera,renderer.cameraOverride);
    await draw();
  }, desert: async () => {
    check(wildLandsTravel(game, 'buried-pyramid').ok, 'The buried pyramid is reachable on the Wild Lands surface');
    check(wildLandsGround(game.trainTest.design, player.x, player.y) === 'desert', 'The pyramid approach carries the desert classification');
    check(game.blocked(NORTH_PYRAMID.x, NORTH_PYRAMID.y, 7), 'The exposed masonry crown is solid');
    check(!game.blocked(player.x, player.y, 7), 'A player can walk around the partly-buried crown');
    game.sky.elapsed = 43;
    await draw();
    const props = northDesertProps(game.trainTest);
    const kinds = [...new Set(props.map(prop => prop.kind))].sort();
    check(['cactus', 'dune', 'palm', 'rock'].every(kind => kinds.includes(kind)), 'The northern desert uses the four original desert scenery forms');
    const palm = props.find(prop => prop.kind === 'palm' && Math.hypot(prop.x - player.x, prop.rootY - player.y) < 380);
    check(palm && game.blocked(palm.x, palm.rootY, 8), 'A staged palm renders with its native solid trunk footprint');
    const dry = [[7930,616],[10613,36]],sand = [[9070,-2310],[8430,-1880],[10048,-1905]];
    const design = game.trainTest.design;
    check(dry.every(([x,y])=>wildLandsGround(design,x,y)==='forest'&&wildLandsSurface(design,x,y)==='grass'),
      'Both marked woodland shoulders are dry native forest');
    check(sand.every(([x,y])=>wildLandsGround(design,x,y)==='beach'),
      'North, west and east desert water approaches share the beach biome');
    const tree = props.find(prop=>prop.kind==='tree');
    check(tree&&game.blocked(tree.x,tree.rootY,8),'The forest fill includes native collision at tree trunks');
    return { ground: 'desert', solidCap: true, dryApproach: true, kinds, props: props.length, forest: dry, beach: sand };
  }, desertView: async kind => {
    const views = {
      pyramid: { x: 9080, y: -1668, zoom: 1.33, playerX: 9070, playerY: -1635 },
      mainland: { x: 8072, y: 356, zoom: .86, playerX: 8130, playerY: 376 },
      coast: { x: 8410, y: -1870, zoom: 1.12, playerX: 8470, playerY: -1840 },
      east: { x: 10222, y: -192, zoom: .88, playerX: 10373, playerY: -133 },
    };
    const view = views[kind];
    Object.assign(player, { x: view.playerX, y: view.playerY, swimming: wildLandsSurface(game.trainTest.design, view.playerX, view.playerY) !== 'grass' });
    game.sky.elapsed = 126;
    renderer.camera = { x: view.x, y: view.y, zoom: view.zoom };
    renderer.cameraOverride = { ...renderer.camera };
    renderer.cameraZoomFloor = .25;
    game.trainTest.noticeUntil = 0;
    for (let i = 0; i < 3; i++) renderer.draw(game, 1 / 30, { sealCapture: true });
    await pause();
    return { ...renderer.camera };
  }, desertMap: () => {
    const map=document.createElement('canvas'),t=game.trainTest,d=t.design;
    map.width=720;map.height=Math.ceil(map.width*(d.height-wildLandsTop(d))/d.width);
    const c=map.getContext('2d');c.imageSmoothingEnabled=false;
    drawWildLandsMap(c,t,0,0,map.width,map.height);
    return map.toDataURL('image/png').split(',')[1];
  }, stamp: () => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 120;
    renderer.animator.draw(canvas.getContext('2d'), { ...player, x: 60, y: 80, id: -461, faceX: 0, faceY: 1 }, game.time, 48);
    return canvas.toDataURL('image/png');
  } };
  return { desktop: geometry.supported, monitors: geometry.displays.length, witnesses: witnesses.length, empressFrames, jumpedFromBank:true, movedOutsideWindow:true, checkpointAtShore: true,
    promptlessDrop: true, exactRecoveryAfterReload: true, pearlReturns: true };
}
