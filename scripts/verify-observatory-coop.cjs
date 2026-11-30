const { app, BrowserWindow } = require('electron');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const runtime = path.resolve(process.env.WILDBOUND_VERIFY_APP || root);
const legacy = process.env.WILDBOUND_OBSERVATORY_EXPECT_LEGACY === '1';
const version = runtime === root ? 'source' : JSON.parse(fs.readFileSync(path.join(runtime, 'package.json'), 'utf8')).version;
const output = path.join(root, 'test-output', 'observatory-coop', version);
const legacySave = path.join(root, 'test-output', 'observatory-coop', '1.2.215', 'split-room-checkpoint.json');
fs.mkdirSync(output, { recursive: true });
app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'wildbound-observatory-coop-')));
app.commandLine.appendSwitch('mute-audio');

app.whenReady().then(async () => {
  const window = new BrowserWindow({ show: false, width: 1280, height: 800, useContentSize: true,
    webPreferences: { offscreen: true, backgroundThrottling: false } });
  window.webContents.setAudioMuted(true);
  const errors = [];
  window.webContents.on('console-message', event => { if (event.level === 'error') errors.push(event.message); });
  const watchdog = setTimeout(() => app.exit(2), 110000);
  const evaluate = source => window.webContents.executeJavaScript(source);
  const shot = async name => {
    for (let attempt = 0; attempt < 3; attempt++) {
      window.webContents.invalidate();
      await new Promise(resolve => setTimeout(resolve, 150));
      try {
        fs.writeFileSync(path.join(output, name + '.png'), (await window.webContents.capturePage()).toPNG());
        return;
      } catch (error) { if (attempt === 2) throw error; }
    }
  };
  try {
    await window.loadFile(path.join(runtime, 'index.html'), { query: { tools: '1' } });
    const prepared = await evaluate(`(${prepare})(${legacy})`);
    const checks = legacy ? prepared.checks : prepared;
    if (legacy) {
      fs.writeFileSync(legacySave, JSON.stringify(prepared.checkpoint));
    } else {
      await shot('01-split-stockton');
      window.setContentSize(760, 540);
      checks.push(...await evaluate(`(${resized})()`));
      await shot('02-compact-settings');
      const fixture = fs.existsSync(legacySave) ? fs.readFileSync(legacySave, 'utf8') : 'null';
      checks.push(...await evaluate(`(${finish})(${fixture})`));
    }
    const report = { version, legacy, audioMuted: window.webContents.isAudioMuted(), checks, errors };
    fs.writeFileSync(path.join(output, 'report.json'), JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report));
    app.exit(errors.length ? 1 : 0);
  } catch (error) {
    console.error(error, errors);
    await shot('failure').catch(() => {});
    app.exit(1);
  } finally { clearTimeout(watchdog); }
});

async function prepare(legacy) {
  await wildboundBoot.ready;
  const [{ Game }, { enterWildLands }, layers, holiday, { trainInteraction, trainPrompt }, room,
    { hogwartsThemedProps }, { hogwartsWorldPoint }, save, { Renderer }, { saveCameraSettings }] = await Promise.all([
    import('./src/core.mjs'), import('./src/wild-lands.mjs'), import('./src/expedition-player-layers.mjs'),
    import('./src/holiday-layout.mjs'), import('./src/train-test.mjs'), import('./src/hogwarts-observatory-room.mjs'),
    import('./src/hogwarts-castle.mjs'), import('./src/hogwarts-layout.mjs'), import('./src/session.mjs'),
    import('./src/render.mjs'), import('./src/multiplayer-camera.mjs'),
  ]);
  const check = (value, text) => { if (!value) throw Error(text); checks.push(text); };
  const checks = [];
  const qa = wildboundPolishTest;
  const game = new Game(() => .5, { deferWorld: true });
  const host = game.addPlayer('keyboard', 'Meadow Explorer');
  const guest = game.addPlayer('pad:0', 'Sky Explorer');
  game.persist = () => {};
  game.onSound = () => {};
  check(enterWildLands(game, { persistent: true }).ok, 'A fresh Wild Lands expedition opens.');
  game.openingBoard = false;
  qa.game = game;
  qa.renderer = new Renderer(document.querySelector('#game-canvas'), qa.assets);
  qa.show('play');
  const door = holiday.HOLIDAY_DOORS.find(entry => entry.id === 'easter');
  const at = (actor, point) => Object.assign(actor, point, { ui: null, consumeInput: false, swimming: false, jumpHeight: 0 });
  at(host, holiday.holidayDoorArrival(door));
  check(layers.withExpeditionPlayer(game, host, () => trainInteraction(game, host)), 'The host enters Easter Town through its portal.');
  const tower = room.HOGWARTS_OBSERVATORY_FLOOR;
  const physical = hogwartsThemedProps(tower).find(prop => prop.id === room.HOGWARTS_OBSERVATORY_TELESCOPE);
  const anchor = hogwartsWorldPoint(physical.anchor);
  guest.wildLandsRoom = tower;
  at(guest, anchor);
  layers.focusExpeditionLayer(game);
  const open = (world, player) => layers.withExpeditionPlayer(world, player, () => trainInteraction(world, player));
  const dialog = () => document.querySelector('#observatory-dialog[open]');
  const wait = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));
  const until = async (condition, description = 'the observatory state') => {
    for (let attempt = 0; attempt < 100; attempt++) {
      const result = condition();
      if (result) return result;
      await wait(40);
    }
    throw Error(`Timed out waiting for ${description}.`);
  };
  await until(() => qa.renderer.splitViews?.find(view => view.players.includes(guest)));
  check(/telescope/i.test(layers.withExpeditionPlayer(game, guest, () => trainPrompt(game, guest))), 'Player two can use the physical telescope prompt.');
  check(open(game, guest) && dialog(), 'The real room interaction opens the observatory.');
  await wait(220);
  if (legacy) {
    check(!dialog(), 'The packaged legacy dialog closes even though player two stays beside the telescope.');
    return { checks, checkpoint: save.saveSession(game) };
  }
  check(dialog()?.dataset.ownerDevice === 'pad:0', 'The observatory stays open after the frame returns to player one’s room.');
  const stockton = [...dialog().querySelectorAll('.observatory-city-list button')].find(button => button.textContent.includes('Stockton'));
  stockton.click();
  await until(() => dialog()?.querySelector('.observatory-view')?.textContent);
  check(dialog().querySelector('.observatory-context').textContent.includes('Stockton'), 'The owner can choose the Stockton sky.');
  const pad = { index: 0, id: 'Xbox Controller', mapping: 'standard', connected: true, axes: [0, 0, 0, 0],
    buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
  Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [pad] });
  const view = () => dialog()?.querySelector('.observatory-view')?.textContent;
  const before = view();
  pad.axes[0] = 1;
  await until(() => view() && view() !== before);
  pad.axes[0] = 0;
  check(view() !== before, 'Player two pans with the normal controller router.');
  const hostBefore = { x: host.x, y: host.y };
  const guestBefore = { x: guest.x, y: guest.y };
  dialog().querySelector('canvas').dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', key: 'w', bubbles: true, cancelable: true }));
  try { await until(() => Math.hypot(host.x - hostBefore.x, host.y - hostBefore.y) > 4); }
  finally { window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', key: 'w', bubbles: true })); }
  check(dialog()?.open && guest.x === guestBefore.x && guest.y === guestBefore.y, 'The host walks in Easter Town while the guest stays at the eyepiece.');
  const hostPad = { ...pad, index: 1, axes: [0, 0, 0, 0], buttons: pad.buttons.map(button => ({ ...button })) };
  Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [pad, hostPad] });
  const pastHost = { x: host.x, y: host.y };
  host.device = 'pad:1';
  hostPad.axes[1] = 1;
  try { await until(() => Math.hypot(host.x - pastHost.x, host.y - pastHost.y) > 4); }
  finally { hostPad.axes[1] = 0; host.device = 'keyboard'; }
  check(dialog()?.open && guest.x === guestBefore.x && guest.y === guestBefore.y, 'A second controller can also walk in the other room.');
  Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [pad] });
  const insidePane = player => {
    const pane = qa.renderer.splitViews?.find(view => view.players.includes(player));
    if (!pane || !dialog()) return false;
    const { w, h } = qa.renderer.viewport, canvas = qa.renderer.canvas.getBoundingClientRect();
    const rect = dialog().getBoundingClientRect();
    return rect.left >= canvas.left + pane.x / w * canvas.width &&
      rect.right <= canvas.left + (pane.x + pane.w) / w * canvas.width &&
      rect.top >= canvas.top + pane.y / h * canvas.height &&
      rect.bottom <= canvas.top + (pane.y + pane.h) / h * canvas.height;
  };
  check(insidePane(guest), 'The instrument is contained within the second explorer’s view.');
  saveCameraSettings({ twoLayout: 'horizontal' });
  await until(() => insidePane(guest) && qa.renderer.splitViews[0].h < qa.renderer.viewport.h * .65);
  dialog().querySelector('[data-observatory-action=settings]').click();
  const field = dialog().querySelector('.observatory-calendar input');
  field.value = '2026-11-25 20:00';
  field.form.requestSubmit();
  await until(() => dialog().querySelector('.observatory-time').textContent.includes('Preview'));
  check(/8:00\s?PM\sPST/i.test(dialog().querySelector('.observatory-time').textContent), 'The owner can preview the correct Stockton local time.');
  dialog().querySelector('[data-observatory-action=settings]').click();
  const originalWidth = window.innerWidth;
  // Subsequent phases resize and restore this same native world in the real frame loop.
  window.observatoryQA = { qa, game, host, guest, tower, anchor, open, dialog, check, checks, until, insidePane, layers, save, originalWidth };
  return checks;
}

async function resized() {
  const { guest, dialog, check, checks, until, insidePane, originalWidth } = observatoryQA;
  const start = checks.length;
  await until(() => innerWidth < originalWidth && insidePane(guest), 'the resized guest pane');
  dialog().querySelector('[data-observatory-action=settings]').click();
  check(dialog().querySelector('.observatory-time').textContent.includes('Preview'), 'Changing pane shape and shrinking the window keeps the chosen observing time.');
  check(dialog().querySelector('canvas').clientWidth > 100, 'The compact owner pane keeps a usable eyepiece.');
  const time = dialog().querySelector('.observatory-time');
  dialog().querySelector('[data-observatory-action=later]').click();
  await until(() => /9:00\s?PM\sPST/i.test(time.textContent), 'the compact time preview');
  check(time.textContent.includes('Preview'), 'The smaller pane still accepts a change to the Stockton observing time.');
  dialog().querySelector('.observatory-calendar input').scrollIntoView({ block: 'nearest' });
  return checks.slice(start);
}

async function finish(legacyCheckpoint) {
  const { qa, game, guest, host, open, dialog, check, checks, until, tower, anchor, layers, save } = observatoryQA;
  const start = checks.length;
  const pad = navigator.getGamepads()[0];
  pad.buttons[1] = { pressed: true, value: 1 };
  await until(() => !dialog(), 'the controller to close the telescope');
  pad.buttons[1] = { pressed: false, value: 0 };
  check(!dialog(), 'Player two closes the instrument with the controller.');
  const saved = legacyCheckpoint || JSON.parse(JSON.stringify(save.saveSession(game)));
  const restored = save.restoreSession(saved);
  check(restored, 'A checkpoint saves and reloads while the explorers are in separate rooms.');
  qa.game = restored;
  const reopened = restored.players.find(player => player.id === guest.id);
  const partner = restored.players.find(player => player.id === host.id);
  check(layers.expeditionRoom(restored, reopened) === tower && layers.expeditionRoom(restored, partner) !== tower,
    'The restored party keeps its split-room placement.');
  Object.assign(reopened, anchor);
  check(open(restored, reopened), 'A previously affected split-room checkpoint can reopen the physical telescope.');
  await until(() => dialog()?.querySelector('.observatory-view')?.textContent, 'the restored telescope view');
  check(dialog().querySelector('.observatory-context').textContent.includes('Stockton'), 'The selected city survives reopening after a checkpoint.');
  reopened.wildLandsRoom = partner.wildLandsRoom;
  await until(() => !dialog(), 'the owner’s departure to close the telescope');
  check(!dialog(), 'The telescope closes when its actual owner leaves the room.');
  reopened.wildLandsRoom = tower;
  Object.assign(reopened, anchor, { ui: null, jumpHeight: 0, consumeInput: false });
  check(open(restored, reopened), 'The telescope can reopen after the owner returns.');
  reopened.hp = 0;
  await until(() => !dialog(), 'the owner’s defeat to close the telescope');
  check(!dialog(), 'The telescope closes when the owner is defeated.');
  reopened.hp = 100;
  reopened.device = 'keyboard';
  partner.device = 'pad:1';
  Object.assign(reopened, anchor, { ui: null, jumpHeight: 0, consumeInput: false });
  window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE', key: 'e', bubbles: true, cancelable: true }));
  try {
    await until(() => dialog()?.dataset.ownerDevice === 'keyboard', 'the keyboard Interact to open the eyepiece');
    await new Promise(resolve => setTimeout(resolve, 200));
    dialog().querySelector('[data-observatory-action=close]').click();
    await new Promise(resolve => setTimeout(resolve, 250));
    check(!dialog(), 'A held Interact key does not reopen the telescope after closing it.');
  } finally { window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyE', key: 'e', bubbles: true })); }
  return checks.slice(start);
}
