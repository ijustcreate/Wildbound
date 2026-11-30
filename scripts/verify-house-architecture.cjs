const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const { app, BrowserWindow } = require('electron');

const root = path.resolve(__dirname, '..');
const source = process.env.WILDBOUND_VERIFY_APP || root;
const baseline = process.argv.includes('--baseline');
const output = path.join(root, 'test-output', 'house-architecture', baseline ? 'baseline' : source === root ? 'source' : 'packaged');

app.whenReady().then(async () => {
  app.setPath('userData', await fs.mkdtemp(path.join(os.tmpdir(), 'wildbound-architecture-')));
  const win = new BrowserWindow({ width: 1280, height: 820, show: false,
    webPreferences: { offscreen: true, backgroundThrottling: false } });
  win.webContents.setAudioMuted(true);
  const errors = [];
  win.webContents.on('console-message', event => { if (event.level === 'error') errors.push(event.message); });
  try {
    await win.loadFile(path.join(source, 'index.html'), { query: { tools: '1' } });
    const result = await win.webContents.executeJavaScript(`(${inspectArchitecture})(${baseline})`);
    if (errors.length) throw Error(errors.join('\n'));
    await fs.mkdir(output, { recursive: true });
    for (const [name, data] of Object.entries(result.images)) {
      await fs.writeFile(path.join(output, name + '.png'), Buffer.from(data.split(',')[1], 'base64'));
    }
    const report = { ...result, images: Object.keys(result.images), muted: win.webContents.isAudioMuted(), errors };
    await fs.writeFile(path.join(output, 'report.json'), JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report));
    app.exit(0);
  } catch (error) {
    console.error(error.stack, errors);
    app.exit(1);
  }
});

async function inspectArchitecture(baseline) {
  await wildboundBoot.ready;
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = () => 0;
  await new Promise(resolve => raf(resolve));
  const { Game } = await import('./src/core.mjs');
  const { Renderer } = await import('./src/render.mjs');
  const { defaultHouse } = await import('./src/house-design.mjs');
  const { structureBlocked, toggleDoor } = await import('./src/expansion.mjs');
  const { toggleGarageDoor } = await import('./src/house-vehicles.mjs');
  const assets = wildboundPolishTest.assets;
  const game = new Game(() => .42);
  const explorer = game.addPlayer('keyboard', 'Garden Visitor');
  game.environment = 'house';
  game.start();
  game.house = defaultHouse();
  game.generatedEnvironment = 'house';
  game.weather = null;
  game.event = null;
  game.enemies = [];
  game.openingBoard = false;
  game.onSound = () => {};
  game.persist = () => {};
  game.spriteLibrary = assets.library;
  game.time = 2;
  game.sky.elapsed = 100;
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'width:1280px;height:820px';
  document.body.replaceChildren(canvas);
  const renderer = new Renderer(canvas, assets);
  renderer.dynamicShadows = false;
  const checks = [], images = {};
  const check = (value, label) => { if (!value) throw Error(label); checks.push(label); };
  const shot = (label, x, y, zoom) => {
    renderer.cameraOverride = { x, y, zoom };
    renderer.camera = { x, y, zoom };
    renderer.draw(game, 0);
    images[label] = canvas.toDataURL();
  };
  const place = (x, y, faceX = 0, faceY = -1) => Object.assign(explorer, { x, y, faceX, faceY });
  const center = shape => ({ x: shape.x + shape.w / 2, y: shape.y + shape.h / 2 });
  const gate = game.house.doors.find(d => d.kind === 'gate');
  const door = game.house.doors.find(d => d.kind === 'door' && d.y === 480 && d.x > 700);
  const side = game.house.doors.find(d => d.kind === 'door' && d.h > d.w);
  const garage = game.house.doors.find(d => d.kind === 'garage');
  const button = game.house.furniture.find(f => f.kind === 'garage_button');
  const fixtures = [[gate, 'backyard', { x: 800, y: 286, zoom: 1 }, 43],
    [door, 'main-door', { x: 800, y: 499, zoom: 1.34 }, 51],
    [side, 'side-door', { x: 1094, y: 600, zoom: 1.34 }, 51],
    [garage, 'garage', { x: 456, y: 1308, zoom: 1.34 }, 50]];
  for (const [fixture, name, view, reach] of fixtures) {
    const p = center(fixture);
    const fromSide = fixture === side;
    const garageButton = fixture === garage;
    place(p.x - (fromSide ? reach : 0), p.y + (fromSide ? 0 : reach), fromSide ? 1 : 0, fromSide ? 0 : -1);
    if (garageButton) place(p.x - 80, p.y - 42, 1, 0);
    shot(name + '-closed', view.x, view.y, view.zoom);
    check(structureBlocked(game, p.x, p.y, 7), name + ' is solid when closed');
    if (garageButton) place(center(button).x, center(button).y);
    check((garageButton ? toggleGarageDoor : toggleDoor)(game, explorer) && fixture.open, name + ' opens through the normal interaction');
    if (garageButton) place(p.x - 80, p.y - 42, 1, 0);
    if (!baseline) {
      game.time += .13;
      shot(name + '-moving', view.x, view.y, view.zoom);
    }
    game.time += 1;
    shot(name + '-open', view.x, view.y, view.zoom);
    check(!structureBlocked(game, p.x, p.y, 7), name + ' opening is walkable');
    if (garageButton) place(center(button).x, center(button).y);
    const close = garageButton ? toggleGarageDoor : toggleDoor;
    check(close(game, explorer) && !fixture.open, name + ' closes from a clear threshold');
    if (garageButton) place(p.x - 80, p.y - 42, 1, 0);
    game.time += 1;
    shot(name + '-reclosed', view.x, view.y, view.zoom);
    check(structureBlocked(game, p.x, p.y, 7), name + ' is solid again after closing');
  }
  if (!baseline) {
    const { drawHouseWall, drawHouseDoor } = await import('./src/house-architecture-art.mjs');
    const { houseDoorProgress } = await import('./src/house-door-motion.mjs');
    const { enterWildLands } = await import('./src/wild-lands.mjs');
    const { wildHomestead } = await import('./src/wild-homestead-layout.mjs');
    const marker = document.createElement('canvas');
    marker.width = 170; marker.height = 108;
    const paint = marker.getContext('2d', { willReadFrequently: true });
    const cell = { x: 20, y: 60, w: 120, h: 16, sectionDamage: { 1: { broken: true, damage: 300 } } };
    const count = (x, y, width, height) => [...paint.getImageData(x, y, width, height).data]
      .filter((value, index) => index % 4 === 3 && value > 180).length;
    for (const [kind, draw] of [['fence', drawHouseWall], ['gate', drawHouseDoor]]) {
      paint.clearRect(0, 0, marker.width, marker.height);
      draw(paint, { ...cell, kind });
      check(count(32, 55, 12, 6) > 0 && count(73, 55, 15, 6) === 0,
        'An intact ' + kind + ' has a vertical face while a broken cell stays open above ground');
    }

    const guest = game.addPlayer('pad:0', 'Second Visitor');
    Object.assign(guest, { x: 1184, y: 1112 });
    place(800, 195);
    toggleDoor(game, explorer);
    game.time += .12;
    const step = houseDoorProgress(gate, game.time);
    const splitRenderer = new Renderer(canvas, assets);
    splitRenderer.dynamicShadows = false;
    for (let n = 0; n < 4; n++) splitRenderer.draw(game, .22);
    check(splitRenderer.splitViews?.length === 2 && step > 0 && step < 1 && houseDoorProgress(gate, game.time) === step,
      'Two local views sample the same moving gate without advancing its animation twice');
    images['split-gate-moving'] = canvas.toDataURL();
    game.players = [explorer];

    window.Worker = undefined;
    check(enterWildLands(game, { persistent: true, homeStart: true }).ok, 'The normal Homestead expedition starts');
    const home = wildHomestead(game.trainTest.design);
    game.house = home;
    const wildGate = home.doors.find(d => d.kind === 'gate');
    const point = center(wildGate);
    place(point.x, point.y + 43);
    shot('homestead-closed', point.x, point.y + 25, 1.3);
    check(toggleDoor(game, explorer) && wildGate.open, 'The Homestead gate opens through the normal door command');
    game.time += .14;
    const visual = houseDoorProgress(wildGate, game.time);
    shot('homestead-moving', point.x, point.y + 25, 1.3);
    check(visual > 0 && visual < 1, 'The Homestead renderer receives the in-progress gate pose');
    game.time += 1;
    shot('homestead-open', point.x, point.y + 25, 1.3);
    check(game.trainTest.design.wildLands && houseDoorProgress(wildGate, game.time) === 1 &&
      !structureBlocked({ house: home }, point.x, point.y, 7), 'The Homestead gate clears its collision after opening');
    game.sky.elapsed = 370;
    shot('homestead-night-open', point.x, point.y + 25, 1.3);
  }
  return { checks, images };
}
