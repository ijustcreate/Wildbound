const {app, BrowserWindow} = require('electron');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const source = path.resolve(process.env.WILDBOUND_VERIFY_APP || root);
const out = path.resolve(process.env.WILDBOUND_VERIFY_OUTPUT || path.join(root, 'test-output', 'museum-and-lockboxes'));
app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'wildbound-relics-qa-')));
app.commandLine.appendSwitch('enable-unsafe-swiftshader');
const timeout = setTimeout(() => app.exit(2), 100000);

async function verify() {
  await window.wildboundBoot.ready;
  const requestedFrame = requestAnimationFrame;
  requestAnimationFrame = () => 0;
  await new Promise(requestedFrame);
  window.Worker = undefined;
  const load = name => import('./src/' + name + '.mjs');
  const {Game} = await load('core');
  const {Assets} = await load('assets');
  const {Renderer} = await load('render');
  const {give} = await load('items');
  const {enterWildLands} = await load('wild-lands');
  const {switchAlleyLayer} = await load('diagon-alley');
  const {trainInteraction} = await load('train-test');
  const {bankCartPosition, BANK_LOCKBOX_ROOM, tickBankLockboxes} = await load('gringotts-lockbox');
  const {MUSEUM_FLOOR, MUSEUM_EXHIBITS, museumPresentation, tickMuseum} = await load('museum-exhibits');
  const {ASTRAL_BRIDLE} = await load('museum-relic-items');
  const {inventoryToolbar} = await load('inventory-toolbar');
  const {hovercarsFor, tickHovercars, tickHovercarPlayer} = await load('museum-hovercar');
  const assets = new Assets();
  await assets.load();
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'width:1000px;height:690px;position:fixed;inset:0';
  document.body.append(canvas);
  const renderer = new Renderer(canvas, assets);
  renderer.splitChild = true;
  renderer.cameraFollowSpeed = 12;
  const checks = [], images = {};
  const check = (condition, label) => {
    if (!condition) throw new Error(label);
    checks.push(label);
  };
  const capture = (name, game, x, y, zoom) => {
    renderer.cameraOverride = {x, y, zoom};
    Object.assign(renderer.camera, renderer.cameraOverride);
    renderer.draw(game, .02);
    images[name] = canvas.toDataURL().split(',')[1];
  };
  const makeGame = () => {
    const game = new Game(() => .43);
    game.addPlayer('keyboard', 'Finch');
    game.addPlayer('pad:0', 'Hawthorn');
    game.start();
    game.openingBoard = false;
    game.persist = () => {};
    game.spriteLibrary = assets.library;
    return game;
  };
  const bank = makeGame();
  check(enterWildLands(bank, {persistent: true}).ok, 'The bank loads through the Wild Lands entry');
  bank.trainTest.preparing = false;
  switchAlleyLayer(bank, 'diagon');
  const [owner, guest] = bank.players;
  Object.assign(owner, {x: 8000, y: 3854, inventory: []});
  check(trainInteraction(bank, owner), 'Interact speaks to Griphook');
  bank.inventoryAction(owner, 'lockbox');
  check(owner.inventory.some(item => item?.type === 'gringotts_lockbox_key'), 'The counter gives a character-specific lockbox key');
  Object.assign(owner, {x: 7957, y: 3804, ui: null});
  Object.assign(guest, {x: 7965, y: 3815, ui: null});
  check(trainInteraction(bank, owner) && bank.trainTest.design.activeRoom === BANK_LOCKBOX_ROOM, 'The rear carriage carries both nearby explorers');
  const advance = seconds => {
    for (let tick = 0; tick < Math.ceil(seconds / .05); tick++){
      if (bank.trainTest.design.activeRoom !== BANK_LOCKBOX_ROOM) break;
      tickBankLockboxes(bank, .05, {}, () => ({}), true);
    }
  };
  advance(2.4);
  const moving = bankCartPosition(bank);
  capture('minecart', bank, moving.x, moving.y, 1.4);
  advance(3.1);
  const {attendant, chest, dock} = bankCartPosition(bank);
  Object.assign(owner, attendant);
  check(trainInteraction(bank, owner), 'The platform attendant opens the lockbox dialogue');
  bank.inventoryAction(owner, 'open');
  advance(1);
  Object.assign(guest, chest);
  check(trainInteraction(bank, guest) && bank.storageFor(guest) === owner.npcQuests.gringottsLockbox.items, 'The guest can open the owner’s separate golden chest');
  capture('lockbox', bank, 8028, 4060, 1.65);
  Object.assign(owner, dock);
  check(trainInteraction(bank, owner) && !bank.gringottsLockbox.trip, 'An owner cannot leave while their guest is in the vault');

  const museum = makeGame();
  check(enterWildLands(museum, {persistent: true}).ok, 'The castle lower level is available in Wild Lands');
  museum.trainTest.preparing = false;
  museum.trainTest.design.activeRoom = MUSEUM_FLOOR;
  const explorer = museum.players[0], other = museum.players[1], crown = MUSEUM_EXHIBITS[0];
  Object.assign(explorer, {x: crown.x, y: crown.y + 23, ui: null, inventory: []});
  Object.assign(other, {x: crown.x + 38, y: crown.y + 53});
  const galleryCenter = MUSEUM_EXHIBITS[1];
  capture('museum-exhibits', museum, galleryCenter.x, galleryCenter.y + 22, 1.4);
  check(trainInteraction(museum, explorer), 'The player can examine the Crown from the gallery walkway');
  museum.inventoryAction(explorer, 'borrow');
  check(explorer.inventory.some(item => item?.type === crown.type), 'Borrowing the relic places it in the backpack');
  for (let tick = 0; tick < 140; tick++) tickMuseum(museum, .05);
  check(museumPresentation(museum).exhibits[0].labeled, 'The attendant physically discovers and labels an empty display');
  capture('museum-removed-label', museum, galleryCenter.x, galleryCenter.y + 22, 1.4);
  const bridle=MUSEUM_EXHIBITS.find(exhibit=>exhibit.type===ASTRAL_BRIDLE);
  Object.assign(explorer,{x:bridle.x,y:bridle.y+24,ui:null});
  capture('museum-astral-bridle',museum,bridle.x-23,bridle.y+4,2.2);
  check(trainInteraction(museum,explorer),'The Astral Bridle case opens through the normal gallery interaction');
  museum.inventoryAction(explorer,'claim-astral-bridle');
  const bridleIndex=explorer.inventory.findIndex(item=>item?.type===ASTRAL_BRIDLE);
  check(bridleIndex>=0,'The museum gifts a persistent Astral Bridle');
  explorer.ui={panel:'pack',index:bridleIndex};
  check(inventoryToolbar(museum,explorer,[]).options[0].label==='Summon steed','The backpack offers a dedicated Celestial Steed action');

  const coast = makeGame(), driver = coast.players[0];
  coast.scenery = [];
  coast.enemies = [];
  coast.terrain.fill('grass');
  for (let row = 12; row < 23; row++) for (let col = 17; col < 31; col++) coast.terrain[row * 50 + col] = 'water';
  Object.assign(driver, {x: 501, y: 501, faceX: 1, faceY: 0, inventory: []});
  Object.assign(coast.players[1], {x: 503, y: 544});
  give(driver.inventory, 'futuristic_briefcase');
  give(driver.inventory, 'magic_essence');
  coast.openInventory(driver);
  coast.inventoryAction(driver, 'use');
  check(hovercarsFor(coast).length === 1, 'The briefcase unfolds through its normal inventory action');
  check(tickHovercarPlayer(coast, driver, {}, true, 0), 'Interact boards the hover car');
  for (let tick = 0; tick < 22; tick++) tickHovercarPlayer(coast, driver, {y: -1}, false, .05);
  check(driver.x > 585 && !driver.swimming, 'The hover car rides beyond the shore without sinking');
  renderer.grassField = {draw: () => false};
  capture('hover-over-water', coast, driver.x, driver.y, 1.6);
  tickHovercars(coast, 30);
  check(driver.swimming && coast.loot.some(item => item.floatingBriefcase), 'The last essence ejects the driver and the folded case floats');
  capture('floating-briefcase', coast, driver.x, driver.y, 1.6);
  return {checks, images};
}

app.whenReady().then(async () => {
  fs.mkdirSync(out, {recursive: true});
  const window = new BrowserWindow({show: false, width: 1050, height: 720, webPreferences: {backgroundThrottling: false}});
  const errors = [];
  window.webContents.setAudioMuted(true);
  window.webContents.on('console-message', event => {
    if(event.level === 'error') errors.push(event.message);
  });
  try {
    await window.loadFile(path.join(source, 'index.html'));
    const result = await window.webContents.executeJavaScript(
      '(' + verify.toString() + ')().catch(error => ({failure: error.stack || String(error)}))'
    );
    if (result.failure) throw new Error(result.failure);
    for (const [name, bytes] of Object.entries(result.images)) fs.writeFileSync(path.join(out, name + '.png'), Buffer.from(bytes, 'base64'));
    const report = {source, checks: result.checks, muted: window.webContents.isAudioMuted(), errors};
    fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 2));
    if (errors.length) throw new Error(errors.join('\n'));
    console.log(JSON.stringify(report));
    clearTimeout(timeout);
    app.exit(0);
  } catch(error) {
    console.error(error);
    app.exit(1);
  }
});
