const {app, BrowserWindow} = require('electron');
const {mkdirSync, mkdtempSync, writeFileSync} = require('node:fs');
const {tmpdir} = require('node:os');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const source = path.resolve(process.env.WILDBOUND_VERIFY_APP || root);
const baseline = process.env.WILDBOUND_BALCONY_BASELINE === '1';
const stage = baseline ? 'baseline' : source === root ? 'source' : 'packaged';
const output = path.join(root, 'test-output', 'hogwarts-balcony-pets', stage);
mkdirSync(output, {recursive: true});
app.setPath('userData', mkdtempSync(path.join(tmpdir(), 'wildbound-balcony-drop-')));
app.commandLine.appendSwitch('mute-audio');

app.whenReady().then(async () => {
  const win = new BrowserWindow({show: false, width: 1260, height: 820, useContentSize: true,
    webPreferences: {offscreen: true, backgroundThrottling: false}});
  win.webContents.setAudioMuted(true);
  const errors = [];
  win.webContents.on('console-message', event => {if (event.level === 'error') errors.push(event.message);});
  const watchdog = setTimeout(() => app.exit(2), 110000);
  try {
    await win.loadFile(path.join(source, 'index.html'), {query: {tools: '1'}});
    const run = expression => win.webContents.executeJavaScript(expression);
    const shot = async name => {
      await run('balconyQa.waitForPaint()');
      const png = await win.webContents.capturePage();
      writeFileSync(path.join(output, `${name}.png`), png.toPNG());
    };
    let failure;
    try {
      await run(`(${playtest})(${baseline})`);
      await shot('01-railing');
      if (!baseline) {
        await run('balconyQa.jumpMainHall()');
        await shot('02-vaulting-the-railing');
        await run('balconyQa.petsVaultMainHall()');
        await shot('05-pets-vaulting');
        await run('balconyQa.stationOwlDescent()');
        await shot('07-station-owl-descending');
        await run('balconyQa.landMainHall()');
        await shot('03-main-hall-split');
        await run('balconyQa.jumpLibrary()');
        await shot('06-owl-descending');
        await run('balconyQa.landLibrary()');
        await shot('04-library-landing');
      }
    } catch (error) {failure = error;}
    const report = {source, muted: win.webContents.isAudioMuted(), errors,
      ...(await run('window.balconyQa?.report() || {}')), ...(failure ? {failure: failure.message} : {})};
    writeFileSync(path.join(output, 'report.json'), JSON.stringify(report, null, 2));
    if (failure) throw failure;
    if (errors.length) throw Error(errors.join('\n'));
    console.log(JSON.stringify(report));
    app.exit(0);
  } catch (error) {
    console.error(error.stack, errors);
    app.exit(1);
  } finally {clearTimeout(watchdog);}
});

async function playtest(baseline) {
  await wildboundBoot.ready;
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = () => 0;
  await new Promise(resolve => raf(resolve));
  const waitForPaint = () => new Promise(resolve => raf(() => raf(() => setTimeout(resolve, 90))));
  const loading = document.querySelector('#creature-motion-loading');
  if (loading && !loading.hidden) await new Promise(resolve => {
    const observer = new MutationObserver(() => {if (loading.hidden) {observer.disconnect();resolve();}});
    observer.observe(loading, {attributes: true, attributeFilter: ['hidden']});
  });
  const {Game} = await import('./src/core.mjs');
  const {Renderer} = await import('./src/render.mjs');
  const {Animator} = await import('./src/animation.mjs');
  const {enterWildLands} = await import('./src/wild-lands.mjs');
  const {switchWildLandsLayer} = await import('./src/wild-lands-world.mjs');
  const {hogwartsLocalPoint, hogwartsWorldPoint} = await import('./src/hogwarts-layout.mjs');
  const {hogwartsCastleBlocked, hogwartsCastleRoomAt} = await import('./src/hogwarts-castle.mjs');
  const {saveSession, restoreSession} = await import('./src/session.mjs');
  const {expeditionRoom, withExpeditionLayer} = await import('./src/expedition-player-layers.mjs');
  const {restoreHunterPet} = await import('./src/hunter-pets.mjs');
  const {give} = await import('./src/items.mjs');
  const {recruitScooby} = await import('./src/scooby-pet.mjs');
  const {releaseStationOwl} = await import('./src/station-owls.mjs');
  const balcony = baseline ? null : await import('./src/hogwarts-balcony-travel.mjs');
  const companions = baseline ? null : await import('./src/hogwarts-balcony-companions.mjs');

  const upper = 'hogwarts-floor-2';
  const lower = 'hogwarts-floor-1';
  const tools = wildboundPolishTest;
  const checks = [];
  const traces = {};
  const check = (condition, label) => {if (!condition) throw Error(label);checks.push(label);};
  let game, lead, peer, renderer;
  const pad = {id: 'Xbox Wireless Controller', index: 0, mapping: 'standard', connected: true,
    axes: [0, 0, 0, 0], buttons: Array.from({length: 17}, () => ({pressed: false, value: 0}))};
  Object.defineProperty(navigator, 'getGamepads', {configurable: true, value: () => peer || lead?.device === 'pad:0' ? [pad] : []});

  const update = (frames = 1) => {
    for (let frame = 0; frame < frames; frame++) game.update(1 / 60, tools.inputFrame());
  };
  const draw = (frames = 1) => {
    for (let frame = 0; frame < frames; frame++) renderer.draw(game, 1 / 30);
    tools.heroUI.draw(game, renderer);
  };
  const key = (pressed, code) => {
    const value = code.startsWith('Key') ? code.at(-1).toLowerCase() : code;
    document.body.dispatchEvent(new KeyboardEvent(pressed ? 'keydown' : 'keyup', {code, key: value, bubbles: true, cancelable: true}));
  };
  const keys = (pressed, ...codes) => {for (const code of codes) key(pressed, code);};
  const padJump = pressed => {pad.buttons[0] = {pressed, value: Number(pressed)};};
  const position = p => ({x: p.x, y: p.y});
  const distance = (a, b) => Math.hypot(a.x-b.x, a.y-b.y);
  const dropping = p => balcony?.isHogwartsBalconyDropping(game, p);
  const petPose = pet => companions?.hogwartsBalconyPetPose(game, pet);
  const rise = actor => Math.max(actor.jumpHeight || 0, actor.owlHeight || 0);
  const poseRecord = pose => ({room: pose.room, ...position(pose.actor), height: rise(pose.actor)});
  const mark = p => ({room: expeditionRoom(game, p), ...position(p), height: p.jumpHeight || 0});
  const report = () => ({checks, traces, explorers: game?.players.map(mark)});
  window.balconyQa = {waitForPaint, report};

  function petFor(owner, record, at) {
    return Object.assign(restoreHunterPet(record), {id: game.nextId++, owner: owner.id, ...hogwartsWorldPoint(at)});
  }

  function enter(name, launch, partner, device = 'keyboard') {
    renderer?.clearSplitRenderers();
    game = new Game(() => .42, {deferWorld: true});
    lead = game.addPlayer(device, name);
    peer = partner ? game.addPlayer('pad:0', 'Upper Balcony Observer') : null;
    game.phase = 'play';
    game.openingBoard = false;
    game.persist = () => {};
    game.spriteLibrary = tools.assets.library;
    check(enterWildLands(game, {persistent: true}).ok, 'The normal Wild Lands expedition boots in Electron.');
    const train = game.trainTest;
    train.terrainStream?.worker.terminate();
    delete train.terrainStream;
    train.streamDisabled = true;
    train.preparing = false;
    train.noticeUntil = 0;
    game.sky.elapsed = 314;
    tools.game = game;
    tools.show('play');
    renderer = new Renderer(document.querySelector('#game-canvas'), tools.assets);
    tools.renderer = renderer;
    switchWildLandsLayer(game, upper);
    Object.assign(lead, hogwartsWorldPoint(launch), {faceX: 1, faceY: 0});
    if (peer) {
      Object.assign(peer, hogwartsWorldPoint({x: 1330, y: 1306}));
      lead.hunterPet = petFor(lead, {kind: 'wolf', name: 'West Balcony Wolf'}, {x: 1320, y: 1260});
      lead.equipment.hand1 = 'ritual_dagger';
      lead.ritualPet = petFor(lead, {kind: 'tiger', name: 'Ghost Tiger', spiritGhost: true}, {x: 1324, y: 1282});
      lead.ritualPet.ritualPet = true;
      give(lead.inventory, 'scooby_snack');
      check(recruitScooby(game, lead), 'Scooby joins through the normal companion recruitment flow.');
      give(lead.inventory, 'caught_snowy_owl');
      const cage = lead.inventory.findIndex(item => item?.type === 'caught_snowy_owl');
      check(releaseStationOwl(game, lead, cage) && lead.npcQuests.snowy_owl.active,
        'The explorer releases a separate passive Snowy Owl through its station cage item.');
      peer.hunterPet = petFor(peer, {kind: 'tarantula', name: 'Observing Spider'}, {x: 1314, y: 1318});
    } else {
      lead.hunterPet = petFor(lead, {kind: 'great_owl', owlVariant: 'hedwig', name: 'Library Owl'}, {x: 1235, y: 463});
    }
    check(!hogwartsCastleBlocked(upper, launch.x, launch.y, 8), 'The explorer starts on clear upper-floor tiles.');
    update(2);
    draw(10);
  }

  function waitFor(predicate, label, maxFrames = 135, sample = null) {
    let frames = 0;
    while (!predicate() && frames < maxFrames) {update();frames++;sample?.();}
    check(predicate(), `${label} (${frames} input frames).`);
  }

  function showsPetPixels(pet, pose) {
    const {actor, room} = pose;
    draw(14);
    const {w, h} = renderer.viewport;
    const pane = renderer.splitViews?.find(view => view.players.some(p => expeditionRoom(game, p) === room));
    const view = pane || {x: 0, y: 0, w, h, camera: renderer.camera};
    const {x: vx, y: vy, zoom} = view.camera;
    const image = renderer.canvas;
    const density = image.width / w;
    const x = view.x + view.w/2 + (actor.x-vx)*zoom;
    const y = view.y + view.h/2 + (actor.y-rise(actor)-vy)*zoom;
    const left = Math.max(0, Math.floor((x-25*zoom)*density));
    const top = Math.max(0, Math.floor((y-28*zoom)*density));
    const width = Math.min(image.width-left, Math.ceil(50*zoom*density));
    const height = Math.min(image.height-top, Math.ceil(37*zoom*density));
    if (width <= 0 || height <= 0) return false;
    const read = () => renderer.ctx.getImageData(left, top, width, height).data;
    const shown = read();
    const original = pet.controlledBy;
    try {
      pet.controlledBy = -1;
      renderer.draw(game, 0);
      const hidden = read();
      let changed = 0;
      for (let i = 0; i < shown.length; i += 4)
        if (Math.abs(shown[i]-hidden[i])+Math.abs(shown[i+1]-hidden[i+1])+Math.abs(shown[i+2]-hidden[i+2]) > 32) changed++;
      return changed > 36;
    } finally {
      if (original === undefined) delete pet.controlledBy;
      else pet.controlledBy = original;
      draw();
    }
  }

  function stillPlayWalk(p) {
    const room = expeditionRoom(game, p);
    const before = position(p);
    const local = hogwartsLocalPoint(p);
    const direction = [[1, 0, 'KeyD'], [-1, 0, 'KeyA'], [0, 1, 'KeyS'], [0, -1, 'KeyW']].find(([dx, dy]) =>
      [4, 8, 12, 16, 20].every(step => !hogwartsCastleBlocked(room, local.x+dx*step, local.y+dy*step, 8)));
    if (!direction) return false;
    const [dx, dy, code] = direction;
    if (p.device === 'keyboard') key(true, code);
    else [pad.axes[0], pad.axes[1]] = [dx, dy];
    update(8);
    if (p.device === 'keyboard') key(false, code);
    else pad.axes[0] = pad.axes[1] = 0;
    update();
    return expeditionRoom(game, p) === room && distance(p, before) > 7;
  }

  enter('Main Hall Jumper', {x: 1350, y: 1280}, true);
  const mainStart = position(lead);
  const peerStart = position(peer);
  const health = lead.hp;
  const mainEdge = hogwartsWorldPoint({x: 1380, y: 1280}).x;
  const mainTrace = traces.mainHall = {start: mark(lead)};
  const stationOwl = game.stationOwls?.find(owl => owl.owner === lead.id);
  check(stationOwl?.kind === 'snowy_owl' && stationOwl !== lead.hunterPet, 'The station owl has its own pet actor.');
  const mainPets = [lead.hunterPet, lead.ritualPet, lead.scoobyPet, stationOwl];
  mainTrace.pets = mainPets.map(pet => ({name: pet.name || 'Station Snowy Owl', start: position(pet)}));
  function recordMainPets() {
    if (expeditionRoom(game, lead) === lower && dropping(lead) && lead.jumpHeight > 0) mainTrace.descent ||= mark(lead);
    for (const [index, pet] of mainPets.entries()) {
      const motion = mainTrace.pets[index];
      const pose = petPose(pet);
      if(pose?.room === upper && expeditionRoom(game, lead) === lower) motion.trailing ||= poseRecord(pose);
      if(pose?.room === upper && pose.phase === 'vault' && pose.actor.x > mainEdge && rise(pose.actor) > 3) motion.vault ||= poseRecord(pose);
      if(pose?.room === lower && pose.phase === 'fall' && rise(pose.actor) > 4) motion.descent ||= poseRecord(pose);
      if(!pose && motion.descent && !rise(pet)) motion.ground ||= position(pet);
    }
  }
  keys(true, 'KeyD');
  update(15);
  keys(false, 'KeyD');
  update();
  check(expeditionRoom(game, lead) === upper && lead.x < mainEdge && !lead.jumpHeight,
    'Walking into the Main Hall rail cannot cross the opening.');
  draw(8);
  if (baseline) return;

  window.balconyQa.jumpMainHall = () => {
    keys(true, 'KeyD', 'KeyJ');
    waitFor(() => dropping(lead), 'Normal right movement and J initiate the Main Hall jump');
    waitFor(() => {
      const pose = balcony.hogwartsBalconyPose(game, lead);
      return expeditionRoom(game, lead) === upper && pose.x > mainEdge + 5 && lead.jumpHeight > 0;
    }, 'The explorer moves visibly above the railing before changing floors', 50);
    check(mainPets.every(pet => pet.x < mainEdge), 'The Main Hall pets trail the explorer at takeoff.');
    keys(false, 'KeyD', 'KeyJ');
    mainTrace.vault = {...mark(lead), visual: position(balcony.hogwartsBalconyPose(game, lead))};
    const saved = restoreSession(JSON.parse(JSON.stringify(saveSession(game))));
    const savedLead = saved.players.find(p => p.id === lead.id);
    check(savedLead.x < mainEdge && expeditionRoom(saved, savedLead) === upper && !saved.blocked(savedLead.x, savedLead.y, 8),
      'A checkpoint during takeoff keeps the explorer on the walkable upper gallery.');
    check(distance(peer, peerStart) < .1 && expeditionRoom(game, peer) === upper,
      'Another explorer standing on Floor 2 is unaffected during the takeoff.');
    draw(12);
  };

  window.balconyQa.petsVaultMainHall = () => {
    recordMainPets();
    const scooby = lead.scoobyPet;
    waitFor(() => mainTrace.pets[2].vault,
      'Scooby moves airborne beyond the Main Hall railing on Floor 2', 100, recordMainPets);
    check(showsPetPixels(scooby, petPose(scooby)), 'Scooby’s native leap is visible in the upper-floor vault.');
  };

  window.balconyQa.stationOwlDescent = () => {
    const stationTrace = mainTrace.pets[3];
    waitFor(() => stationTrace.descent, 'The station Snowy Owl reaches the lower-floor descent', 100, recordMainPets);
    check(showsPetPixels(stationOwl, petPose(stationOwl)), 'The station Snowy Owl visibly descends alongside the active companions.');
  };

  window.balconyQa.landMainHall = () => {
    waitFor(() => expeditionRoom(game, lead) === lower, 'The jumper crosses to Floor 1', 135, recordMainPets);
    recordMainPets();
    check(mainTrace.descent?.height > 0, 'The native game shows a descent on the lower floor.');
    waitFor(() => !dropping(lead) && lead.jumpHeight === 0, 'The descent completes on solid ground', 135, recordMainPets);
    mainTrace.landing = mark(lead);
    const landing = hogwartsLocalPoint(lead);
    check(hogwartsCastleRoomAt(lower, landing.x, landing.y) === 'Main Entry', 'The lower landing is in the Main Entry beneath the hall.');
    check(withExpeditionLayer(game, lower, () => !game.blocked(lead.x, lead.y, 8)),
      'The landing passes ordinary collision clearance.');
    check(lead.hp === health && distance(mainStart, lead) < 260, 'Landing at the hall is safe and near the original balcony.');
    check(expeditionRoom(game, peer) === upper && distance(peer, peerStart) < .1,
      'The other player stays at their original Floor 2 position.');
    waitFor(() => mainTrace.pets.every(pet => pet.trailing && pet.vault && pet.descent && pet.ground),
      'All four Main Hall companions vault the rail, fall in the lower scene, and land', 125, recordMainPets);
    check(mainPets.every(pet => distance(lead, pet) >= 10 && distance(lead, pet) <= 72 &&
      withExpeditionLayer(game, lower, () => !game.blocked(pet.x, pet.y, 8))),
      'All four companions land beside the explorer on walkable tiles.');
    check(mainPets.every((pet, index) => mainPets.slice(index+1).every(other => distance(pet, other) >= 9)),
      'The wolf, ghost tiger, Scooby, and station owl use separate landing spots.');
    check(!petPose(peer.hunterPet) && distance(peer, peer.hunterPet) < 90 &&
      showsPetPixels(peer.hunterPet, {room: upper, actor: peer.hunterPet}), 'The observer’s companion remains visible on Floor 2.');
    check(stillPlayWalk(lead) && stillPlayWalk(peer), 'Both input devices can keep walking on their respective floors.');
    const saved = restoreSession(JSON.parse(JSON.stringify(saveSession(game))));
    check(saved.players.every(p => {
      const original = game.players.find(hero => hero.id === p.id);
      return expeditionRoom(saved, p) === expeditionRoom(game, original) && distance(p, original) < .1;
    }), 'Checkpoint restore preserves both players on their separate floors.');
    draw(25);
    check(renderer.splitViews?.length === 2 && renderer.splitViews.every(view => view.players.length === 1),
      'The split-screen resolves one correctly sized pane per floor.');
    const draws = new Set();
    const originalDraw = Animator.prototype.draw;
    try {
      Animator.prototype.draw = function(ctx, actor, ...args) {
        draws.add(`${actor.id}:${this.liveHeadwearGame?.trainTest?.design.activeRoom}`);
        return originalDraw.call(this, ctx, actor, ...args);
      };
      draw();
    } finally {Animator.prototype.draw = originalDraw;}
    check(game.players.every(p => draws.has(`${p.id}:${expeditionRoom(game, p)}`)),
      'The renderer draws each explorer only in their correct floor context.');
  };

  let libraryTrace, owlTrace;
  function recordOwl() {
    const pose = petPose(lead.hunterPet);
    if(pose?.room === upper && expeditionRoom(game, lead) === lower) owlTrace.trailing ||= poseRecord(pose);
    if(pose?.room === upper && pose.phase === 'vault') owlTrace.vault ||= poseRecord(pose);
    if(pose?.room === lower && pose.phase === 'fall' && rise(pose.actor) > 4) owlTrace.descent ||= poseRecord(pose);
  }

  window.balconyQa.jumpLibrary = () => {
    enter('Library Jumper', {x: 1260, y: 454}, false, 'pad:0');
    libraryTrace = traces.library = {start: mark(lead)};
    const start = position(lead);
    pad.axes[0] = -1;
    padJump(true);
    update(22);
    pad.axes[0] = 0;
    padJump(false);
    waitFor(() => lead.jumpHeight === 0, 'An ordinary jump away from the railing lands on Floor 2');
    check(expeditionRoom(game, lead) === upper && !dropping(lead), 'Facing away from an opening never triggers a drop.');
    Object.assign(lead, start, {faceX: 1, faceY: 0});
    const owl = lead.hunterPet;
    Object.assign(owl, hogwartsWorldPoint({x: 1235, y: 463}));
    owlTrace = libraryTrace.pet = {name: owl.name, start: position(owl)};
    padJump(true);
    waitFor(() => dropping(lead), 'Controller Jump alone while facing the Library railing vaults it');
    padJump(false);
    waitFor(() => owlTrace.descent, 'The Library owl descends in the lower-floor scene', 135, recordOwl);
    check(showsPetPixels(owl, petPose(owl)), 'The owl’s native flying sprite is visible during its descent.');
  };

  window.balconyQa.landLibrary = () => {
    const owl = lead.hunterPet;
    waitFor(() => expeditionRoom(game, lead) === lower && !dropping(lead) && lead.jumpHeight === 0,
      'The Library jump lands on Floor 1', 135, recordOwl);
    libraryTrace.landing = mark(lead);
    const point = hogwartsLocalPoint(lead);
    check(['Library', 'Library Corridor'].includes(hogwartsCastleRoomAt(lower, point.x, point.y)) && !game.blocked(lead.x, lead.y, 8),
      'The Library landing is clear and inside the lower Library.');
    waitFor(() => owlTrace.trailing && owlTrace.vault && owlTrace.descent && !petPose(owl) &&
        distance(lead, owl) >= 10 && distance(lead, owl) <= 70 && !game.blocked(owl.x, owl.y, 8),
      'The Library owl trails the explorer, flies down, and reaches clear floor beside the explorer', 125, recordOwl);
    owlTrace.landing = position(owl);
    check(stillPlayWalk(lead), 'Library gameplay resumes after touchdown.');
    draw(20);
  };
}
