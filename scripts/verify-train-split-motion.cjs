
const { app, BrowserWindow } = require('electron');
const { mkdirSync, mkdtempSync, readFileSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const appPath = path.resolve(process.env.WILDBOUND_VERIFY_APP || root);
const build = appPath === root ? 'source' : JSON.parse(readFileSync(path.join(appPath, 'package.json'), 'utf8')).version;
const output = path.join(root, 'test-output', 'train-split-motion', build);
mkdirSync(output, { recursive: true });
app.setPath('userData', mkdtempSync(path.join(tmpdir(), 'wildbound-train-split-')));
app.commandLine.appendSwitch('mute-audio');
app.commandLine.appendSwitch('force-device-scale-factor', '1');

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    show: false,
    width: 1320,
    height: 816,
    useContentSize: true,
    webPreferences: { offscreen: true, backgroundThrottling: false },
  });
  win.webContents.setAudioMuted(true);
  const errors = [];
  win.webContents.on('console-message', event => {
    if (event.level === 'error') errors.push(event.message);
  });
  const deadline = setTimeout(() => app.exit(2), 155000);
  try {
    await win.loadFile(path.join(appPath, 'index.html'), { query: { tools: '1' } });
    const run = expression => win.webContents.executeJavaScript(expression);
    await run('(' + railwayReplay + ')()');
    const stages = ['approach', 'gangway', 'arrived'];
    for (const stage of stages) {
      await run('trainSplitQA.' + stage + '()');
      await run('trainSplitQA.waitForPaint()');
      const image = await win.webContents.capturePage();
      if (image.isEmpty()) throw Error(stage + ' returned an empty screen capture');
      writeFileSync(path.join(output, stage + '.png'), image.toPNG());
    }
    const result = await run('trainSplitQA.finish()');
    if (errors.length) throw Error(errors.join('\n'));
    const report = { build, appPath, muted: win.webContents.isAudioMuted(), ...result, errors };
    writeFileSync(path.join(output, 'report.json'), JSON.stringify(report, null, 2) + '\n');
    console.log(JSON.stringify(report));
    app.exit(0);
  } catch (error) {
    const report = { build, appPath, error: error.stack, errors };
    writeFileSync(path.join(output, 'failure.json'), JSON.stringify(report, null, 2) + '\n');
    console.error(error.stack, errors);
    app.exit(1);
  } finally {
    clearTimeout(deadline);
  }
});

async function railwayReplay() {
  await wildboundBoot.ready;
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = () => 0;
  await new Promise(resolve => raf(resolve));
  const [
    { Game }, { Renderer }, { enterWildLands },
    { nearestTrainTrack, trainGangwayEnds, trainRiderWorld, trainWorld },
    { railwayServiceCars, railStateFor, withRailService },
    { CAMERA_DEFAULTS, saveCameraSettings }, { pointInCell },
    { captureTrainRenderStep, prepareTrainRenderFrame, presentTrainActor },
    { trainRoofForView },
  ] = await Promise.all([
    import('./src/core.mjs'), import('./src/render.mjs'), import('./src/wild-lands.mjs'),
    import('./src/train-track.mjs'), import('./src/railway-dual-service.mjs'),
    import('./src/multiplayer-camera.mjs'), import('./src/split-screen-motion.mjs'),
    import('./src/train-render-motion.mjs'), import('./src/train-view-cutaway.mjs'),
  ]);

  const checks = [];
  const check = (value, label, details) => {
    if (!value) throw Error(label + (details ? ' ' + JSON.stringify(details) : ''));
    checks.push(label);
  };
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const tick = 1 / 60;
  const wait = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));

  let seed = 870674;
  const game = new Game(() => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }, { deferWorld: true });
  const rider = game.addPlayer('keyboard', 'Rider');
  const platform = game.addPlayer('pad:0', 'Platform');
  game.start();
  const tools = wildboundPolishTest;
  Object.assign(game, {
    seed: 870674, phase: 'play', openingBoard: false, bloom: 3,
    time: 148, sky: { elapsed: 148 }, spriteLibrary: tools.assets.library, enemies: [], weather: null,
  });
  check(enterWildLands(game, { persistent: true }).ok, 'Entered the native Wild Lands railway.');
  tools.game = game;
  game.persist = () => {};
  game.onSound = () => {};
  tools.show('play');
  const loading = document.querySelector('#creature-motion-loading');
  for (let i = 0; loading && !loading.hidden && i < 150; i++) await wait(40);
  check(!loading || loading.hidden, 'Native player motion is ready.');

  const train = game.trainTest;
  train.streamDisabled = true;
  train.preparing = false;
  train.noticeUntil = 0;
  train.time = game.time;
  const canvas = document.querySelector('#game-canvas');
  const renderer = new Renderer(canvas, tools.assets);
  tools.renderer = renderer;
  renderer.setDynamicShadows(true);
  saveCameraSettings(CAMERA_DEFAULTS);

  function addMotion(engineX, engineY, speed) {
    withRailService(train, 'A', state => {
      state.distance = nearestTrainTrack(state.route, engineX, engineY).s;
      state.speed = speed;
      state.throttle = speed / train.design.maxSpeed;
      state.engine = true;
      state.serviceDepartAt = -1;
      state.noticeUntil = 0;
      state.roof = {};
    });
  }

  addMotion(7560, 7800, 96);
  const cars = () => railwayServiceCars(train).A;
  const coachIndex = cars().find(car => car.kind === 'compartments').index;
  const receivingIndex = coachIndex + 1;
  function placeAboard(player, index, x, y) {
    player.trainRide = { service: 'A', car: index, x, y };
    Object.assign(player, trainWorld(cars()[index], x, y), {
      jumpHeight: 0, jumpVelocity: 0, groundHeight: 0, swimming: false,
      room: null, wildLandsRoom: null, invulnerable: 999,
    });
  }
  placeAboard(rider, coachIndex, -cars()[coachIndex].length / 2 + 15, 0);
  Object.assign(platform, {
    x: 8005, y: 7941, trainRide: null, jumpHeight: 0, jumpVelocity: 0,
    groundHeight: 0, swimming: false, room: null, wildLandsRoom: null, invulnerable: 999,
  });
  const platformStart = { x: platform.x, y: platform.y };
  const scenery = { buildViewport: [1320, 816], railService: 'A', platformStart };
  let startDistance;
  let previous;
  let lastCamera;
  let gangwayFirstProgress;
  const samples = [];
  const paneText = {};

  function simulate(input = {}) {
    previous = captureTrainRenderStep(game);
    game.update(tick, { keyboard: input, 'pad:0': {} });
  }

  function render(alpha = .5, dt = tick) {
    renderer.trainMotionFrame = prepareTrainRenderFrame(game, previous, alpha);
    renderer.draw(game, dt);
    tools.heroUI.draw(game, renderer);
  }

  function viewFor(player) {
    const cell = renderer.splitViews?.find(view => view.players.some(actor => actor.id === player.id));
    const child = cell && renderer.splitRenderers.get(cell.key);
    if (!cell || !child) throw Error('Missing native pane for player ' + player.id);
    return { cell, child };
  }

  function alphaFor(player, index) {
    return trainRoofForView(viewFor(player).child, cars()[index], railStateFor(train, 'A'));
  }

  function assertPaneVisibility(label) {
    check(renderer.splitViews?.length === 2, label + ' uses two real split panes.');
    check(viewFor(rider).child.cameraOwnerIds.length === 1 && viewFor(rider).child.cameraOwnerIds.includes(rider.id) &&
      viewFor(platform).child.cameraOwnerIds.length === 1 && viewFor(platform).child.cameraOwnerIds.includes(platform.id),
    label + ' keeps rider and platform camera ownership separate.');
  }

  function assertOnScreen(player, label) {
    const { cell } = viewFor(player);
    const actor = presentTrainActor(renderer.trainMotionFrame, player);
    const x = cell.x + cell.w / 2 + (actor.x - cell.camera.x) * cell.camera.zoom;
    const y = cell.y + cell.h / 2 + (actor.y - cell.camera.y - 30) * cell.camera.zoom;
    check(pointInCell(x, y, cell.poly), label + ' is inside the actual pane clip.', { x, y, cell: cell.key });
  }

  function checkPaneText(stage, prompt) {
    const text = new Map([[rider.id, []], [platform.id, []]]);
    const nativeDraw = Renderer.prototype.draw;
    const nativeFillText = CanvasRenderingContext2D.prototype.fillText;
    let owner;
    // Observe the same text calls that reach the real child canvas. Roof
    // decisions alone do not catch a prompt drawn in the wrong pane.
    Renderer.prototype.draw = function (...args) {
      const previousOwner = owner;
      owner = this.splitChild ? this.cameraOwnerIds[0] : undefined;
      try { return nativeDraw.apply(this, args); }
      finally { owner = previousOwner; }
    };
    CanvasRenderingContext2D.prototype.fillText = function (value, ...args) {
      text.get(owner)?.push(String(value));
      return nativeFillText.call(this, value, ...args);
    };
    try { render(.5, 0); }
    finally {
      Renderer.prototype.draw = nativeDraw;
      CanvasRenderingContext2D.prototype.fillText = nativeFillText;
    }
    const riderText = text.get(rider.id);
    const platformText = text.get(platform.id);
    paneText[stage] = { rider: riderText, platform: platformText };
    check(riderText.some(line => line.includes(prompt)), 'The rider retains the native ' + stage + ' prompt.', paneText[stage]);
    check(!platformText.some(line => /WALK OUT|JUMP OFF|GANGWAY/.test(line)),
      'The exterior pane receives no other player’s train prompt.', paneText[stage]);
    const passenger = line => /Harry|A quiet train ride|nice change, honestly/.test(line);
    if (stage === 'approach') check(riderText.some(passenger), 'Nearby passenger speech remains visible in the rider pane.', paneText[stage]);
    check(!platformText.some(passenger), 'The exterior pane receives no coach passenger speech.', paneText[stage]);
  }

  function snapshot() {
    return JSON.stringify({
      time: game.time, distance: railStateFor(train, 'A').distance,
      rider: [rider.x, rider.y, rider.trainRide], platform: [platform.x, platform.y, platform.trainRide],
    });
  }

  function sampleWalk(step) {
    const ride = rider.trainRide;
    const coaches = cars();
    const coach = coaches[ride.car];
    let input;
    if (ride.gangway) {
      const [a, b] = trainGangwayEnds(coaches, ride);
      const span = distance(a, b);
      input = { x: (b.x - a.x) / span, y: (b.y - a.y) / span };
    } else {
      input = { x: -Math.cos(coach.a), y: -Math.sin(coach.a) };
    }
    const before = { x: rider.x, y: rider.y };
    simulate(input);
    if (!rider.trainRide) throw Error('Rider detached from the train.');
    const anchor = trainRiderWorld(cars(), rider.trainRide);
    const after = { x: rider.x, y: rider.y };
    const state = snapshot();
    const frames = [0, .5, 1].map(alpha => prepareTrainRenderFrame(game, previous, alpha));
    const actors = frames.map(frame => presentTrainActor(frame, rider));
    if (!actors.every(actor => Number.isFinite(actor.x) && Number.isFinite(actor.y))) {
      throw Error('Rider render pose became invalid.');
    }
    if (!frames.every(frame => frame.groups.A.length === cars().length)) {
      throw Error('Coach render pose lost a car.');
    }
    render(.5);
    if (snapshot() !== state) throw Error('Rendering mutated authoritative train or player position.');
    const { cell } = viewFor(rider);
    const cameraTravel = lastCamera ? distance(cell.camera, lastCamera) : 0;
    lastCamera = { ...cell.camera };
    const sample = {
      step,
      coach: rider.trainRide.car,
      progress: rider.trainRide.gangway?.progress ?? null,
      anchorError: distance(anchor, after),
      tickTravel: distance(before, after),
      startError: distance(actors[0], before),
      endError: distance(actors[2], after),
      halfTravel: distance(actors[0], actors[1]),
      fullTravel: distance(actors[0], actors[2]),
      cameraTravel,
      roofFrom: alphaFor(rider, coachIndex),
      roofTo: alphaFor(rider, receivingIndex),
      outsideFrom: alphaFor(platform, coachIndex),
      outsideTo: alphaFor(platform, receivingIndex),
    };
    samples.push(sample);
    return sample;
  }

  window.trainSplitQA = {
    waitForPaint: () => new Promise(resolve => raf(() => raf(() => setTimeout(resolve, 30)))),
    approach() {
      for (let i = 0; i < 42; i++) {
        simulate();
        render();
      }
      assertPaneVisibility('Platform beside occupied coach');
      check(distance(rider, platform) < 420, 'Fixture keeps the two teammates near the very same coach.');
      check(rider.trainRide?.car === coachIndex && !platform.trainRide, 'Only the rider is aboard.');
      check(alphaFor(rider, coachIndex) < .15 && alphaFor(platform, coachIndex) > .97,
        'The rider sees an open coach while the platform pane sees its closed roof.',
        { inside: alphaFor(rider, coachIndex), outside: alphaFor(platform, coachIndex) });
      assertOnScreen(rider, 'The rider before the gangway');
      assertOnScreen(platform, 'The teammate waiting on the platform');
      checkPaneText('approach', 'WALK OUT');
      lastCamera = { ...viewFor(rider).cell.camera };
      startDistance = railStateFor(train, 'A').distance;
      Object.assign(scenery, { coachIndex, receivingIndex, cameraSettings: CAMERA_DEFAULTS, startDistance });
    },
    gangway() {
      for (let i = 0; i < 70; i++) {
        const sample = sampleWalk(i);
        if (sample.progress !== null && gangwayFirstProgress === undefined) gangwayFirstProgress = sample.progress;
        if (sample.progress > .44 && sample.progress < .75) {
          assertPaneVisibility('Rider mid-crossing');
          check(sample.roofFrom < .3 && sample.roofTo < .92, 'Both thresholds are revealed in the rider pane during the crossing.', sample);
          check(sample.outsideFrom > .97 && sample.outsideTo > .97, 'Both roofs remain closed in the platform pane.', sample);
          assertOnScreen(rider, 'The rider on the moving gangway');
          checkPaneText('gangway', 'GANGWAY');
          return;
        }
      }
      throw Error('Actual walking input failed to enter the coach-to-coach gangway.');
    },
    arrived() {
      for (let i = 0; i < 65 && rider.trainRide.car !== receivingIndex; i++) sampleWalk(samples.length);
      check(rider.trainRide.car === receivingIndex && !rider.trainRide.gangway,
        'Actual walking input completes the move into the receiving coach.');
      for (let i = 0; i < 43; i++) {
        simulate();
        render();
      }
      assertPaneVisibility('Rider after gangway crossing');
      check(alphaFor(rider, coachIndex) > .85 && alphaFor(rider, receivingIndex) < .15,
        'The former coach closes and the receiving coach stays open in the rider pane.',
        { from: alphaFor(rider, coachIndex), to: alphaFor(rider, receivingIndex) });
      check(alphaFor(platform, coachIndex) > .97 && alphaFor(platform, receivingIndex) > .97,
        'The platform view still shows two closed roofs.');
      assertOnScreen(rider, 'The rider after entering the next coach');
      checkPaneText('arrived', 'WALK OUT');
    },
    finish() {
      const max = key => Math.max(...samples.map(sample => sample[key]));
      const traversed = samples.filter(sample => sample.progress !== null);
      const maxAnchorError = max('anchorError');
      const maxTickTravel = max('tickTravel');
      const maxCameraTravel = max('cameraTravel');
      const trainTravel = railStateFor(train, 'A').distance - startDistance;
      check(traversed.length >= 8, 'Gangway progress is observed across multiple native fixed steps.', { frames: traversed.length });
      check(traversed.every((sample, i) => !i || sample.progress > traversed[i - 1].progress),
        'Gangway walking progress is monotonic under continuous forward input.');
      check(maxAnchorError < .01 && maxTickTravel < 8, 'Physical rider stays attached without a crossing teleport.',
        { maxAnchorError, maxTickTravel });
      check(traversed.slice(1, -1).every(sample => sample.startError < .1 && sample.endError < .1 &&
        sample.halfTravel > 0 && sample.halfTravel < sample.fullTravel),
      'Intermediate train and rider poses stay between the native fixed-step anchors.', traversed);
      check(maxCameraTravel < 20, 'The live rider camera follows the gangway without a large discontinuity.', { maxCameraTravel });
      check(trainTravel > 45 && distance(platformStart, platform) < .1,
        'The train moves while the exterior teammate remains on the platform.', { trainTravel, platform: [platform.x, platform.y] });
      return {
        checks, scenery, screenshots: ['approach', 'gangway', 'arrived'], trainTravel, maxAnchorError, maxTickTravel,
        maxCameraTravel, gangwayFirstProgress, gangwaySteps: traversed.length, samples, paneText,
      };
    },
  };
}
