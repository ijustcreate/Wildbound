const {app, BrowserWindow} = require('electron');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const base = process.env.WILDBOUND_VERIFY_APP || root;
const out = path.join(root, 'test-output', 'redwood-staff-and-reindeer');
app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'wildbound-redwood-qa-')));
app.commandLine.appendSwitch('enable-unsafe-swiftshader');
const deadline = setTimeout(() => app.exit(2), 90000);

async function verify() {
  await window.wildboundBoot.ready;
  const underlyingRaf = requestAnimationFrame;
  requestAnimationFrame = () => 0;
  await new Promise(underlyingRaf);
  const importGame = name => import('./src/' + name + '.mjs');
  const {Game} = await importGame('core');
  const {Assets} = await importGame('assets');
  const {Renderer} = await importGame('render');
  const {reindeerFrostAt} = await importGame('reindeer-frost');
  const {updateSwimSurface} = await importGame('swimming');
  const {useChristmasItem} = await importGame('christmas');
  const assets = new Assets();
  await assets.load();
  const game = new Game(() => .34);
  const owner = game.addPlayer('keyboard', 'Canopy guide');
  const partner = game.addPlayer('pad:0', 'Frost crossing');
  game.start();
  game.openingBoard = false;
  game.scenery = [];
  game.enemies = [];
  game.terrain.fill('grass');
  game.persist = () => {};
  game.spriteLibrary = assets.library;
  for (let row = 9; row < 22; row++) {
    for (let col = 17; col < 27; col++) game.terrain[row * 50 + col] = 'water';
  }
  game.time = 10;
  Object.assign(owner, {x: 523, y: 510, hp: owner.maxHp});
  owner.inventory = [{type: 'christmas_bell', qty: 1}];
  useChristmasItem(game, owner, 0);
  const deer = game.enemies.find(actor => actor.holidayReindeer);
  const checks = [];
  const check = (condition, description) => {
    if (!condition) throw new Error(description);
    checks.push(description);
  };
  check(!!deer, 'The bell summons the stag through the normal item action');
  Object.assign(partner, {x: deer.x, y: deer.y});
  game.tickCombatActors(.05);
  updateSwimSurface(game, partner);
  check(reindeerFrostAt(game, partner.x, partner.y) && !partner.swimming, 'The second player stands on the reindeer ice');

  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'width:900px;height:620px;position:fixed;inset:0';
  document.body.append(canvas);
  const renderer = new Renderer(canvas, assets);
  renderer.splitChild = true;
  renderer.cameraFollowSpeed = 12;
  renderer.grassField = {draw: () => false};
  const images = {};
  const capture = (name, x, y) => {
    renderer.cameraOverride = {x, y, zoom: 1.4};
    Object.assign(renderer.camera, renderer.cameraOverride);
    renderer.draw(game, .016);
    images[name] = canvas.toDataURL().split(',')[1];
  };
  owner.x = 708;
  for (let frame = 0; frame < 22; frame++) {
    game.time += .05;
    game.tickCombatActors(.05);
  }
  check(deer.x > 600 && !deer.swimming, 'The reindeer crosses deep water without switching to swimming');
  capture('reindeer-frost', 632, 510);
  game.time += 16;
  updateSwimSurface(game, partner);
  check(partner.swimming, 'The ice melts and the lower water becomes swimmable');

  const dummy = {id: 9991, kind: 'lion', faction: 'enemy', x: 509, y: 447,
    hp: 240, maxHp: 240, faceX: 0, faceY: 1, step: 0};
  game.enemies = [dummy];
  Object.assign(owner, {x: 420, y: 447, faceX: 1, faceY: 0, charge: .9, bowAiming: true,
    mana: 100, equipment: {hand1: 'redwood_starfall_staff'}, swimming: false, attack: 0, consumeInput: false});
  Object.assign(partner, {x: 386, y: 495, swimming: false});
  capture('staff-aim', 500, 445);
  check(game.attack(owner, .08) && !game.spells.length, 'A tap uses the staff without launching a horizontal bolt');
  owner.charge = 0;
  game.time += .31;
  game.tickProjectiles(.05);
  check(dummy.hp < 240, 'A falling tap shard damages the intended target');
  const before = dummy.hp;
  owner.attack = 0;
  owner.mana = 100;
  check(game.attack(owner, 1.2), 'A charged staff cast uses the ordinary attack entry point');
  game.time += .17;
  capture('staff-shower', 500, 445);
  for (let frame = 0; frame < 23; frame++) {
    game.time += .04;
    game.tickProjectiles(.04);
  }
  check(dummy.hp < before, 'Charged falling shards deal impact damage');
  return {checks, images};
}

app.whenReady().then(async () => {
  fs.mkdirSync(out, {recursive: true});
  const window = new BrowserWindow({show: false, width: 1050, height: 700, webPreferences: {backgroundThrottling: false}});
  const errors = [];
  window.webContents.setAudioMuted(true);
  window.webContents.on('console-message', event => {
    if (event.level === 'error') errors.push(event.message);
  });
  try {
    await window.loadFile(path.join(base, 'index.html'));
    const result = await window.webContents.executeJavaScript(
      '(' + verify.toString() + ')().catch(error => ({failure: error.stack || String(error)}))'
    );
    if (result.failure) throw new Error(result.failure);
    for (const [name, bytes] of Object.entries(result.images)) fs.writeFileSync(path.join(out, name + '.png'), Buffer.from(bytes, 'base64'));
    const report = {checks: result.checks, errors, muted: window.webContents.isAudioMuted()};
    fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 2));
    if (errors.length) throw new Error(errors.join('\n'));
    console.log(JSON.stringify(report));
    clearTimeout(deadline);
    app.exit(0);
  } catch (error) {
    console.error(error);
    app.exit(1);
  }
});
