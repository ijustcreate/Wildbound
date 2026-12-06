const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const root = path.resolve(__dirname, '..');

if (!process.versions.electron) {
  const env = {...process.env};
  delete env.ELECTRON_RUN_AS_NODE;
  const executable = require('electron');
  const child = require('node:child_process').spawnSync(
    executable, [__filename, '--mute-audio'], {cwd: root, env, stdio: 'inherit', timeout: 120000},
  );
  process.exit(child.status ?? 1);
}

const {app, BrowserWindow} = require('electron');
app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'wildbound-split-player-ui-')));
app.commandLine.appendSwitch('mute-audio');

async function verifySplitPlayerUI(diagonal, capture, stacked) {
  await wildboundBoot.ready;
  if (wildboundBoot.error) throw Error(wildboundBoot.error);
  const nativeFrame = window.splitTestNativeFrame ??= window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = () => 0;
  // The fixtures supply controller families. A physical pad connected while
  // this runs must not substitute a different family's prompts.
  Object.defineProperty(navigator, 'getGamepads', {configurable: true, value: () => []});

  const api = window.wildboundPolishTest;
  const {Game} = await import('./src/core.mjs');
  const {Renderer} = await import('./src/render.mjs');
  const {generateWorld} = await import('./src/world.mjs');
  const {centeredPopupBox,planPlayerPanels} = await import('./src/player-panel-layout.mjs');
  const {CAMERA_DEFAULTS, saveCameraSettings} = await import('./src/multiplayer-camera.mjs');
  saveCameraSettings({...CAMERA_DEFAULTS, enabled: true, dynamicSplit: true, reducedMotion: true});

  const game = new Game(() => .5);
  const first = game.addPlayer('keyboard', 'Alder');
  if (stacked) window.desktop = {};
  const second = game.addPlayer('pad:1', 'Birch');
  second.controllerFamily = 'playstation';
  game.start();
  Object.assign(game, generateWorld(42, 'house'), {
    seed: 42, generatedEnvironment: 'house', environment: 'house',
    phase: 'play', openingBoard: false, enemies: [], event: null, weather: null,
    spriteLibrary: api.assets.library,
  });
  Object.assign(first, {x: 250, y: 250});
  const secondStart = stacked ? {x: first.x, y: 1400} : {x: 1350, y: diagonal ? 1050 : 250};
  Object.assign(second, secondStart);
  api.game = game;
  game.persist = () => {};
  game.onSound = () => {};
  api.show('play');
  const canvas = document.getElementById('game-canvas');
  const overlay = document.getElementById('hero-overlays');
  const renderer = new Renderer(canvas, api.assets);
  renderer.setDynamicShadows(false);
  api.renderer = renderer;

  const checks = [];
  function check(condition, label, details) {
    if (!condition) throw Error(details ? label + ' ' + JSON.stringify(details()) : label);
    checks.push(label);
  }
  function frame(dt = 0) {
    renderer.draw(game, dt);
    api.heroUI.draw(game, renderer);
  }
  function screenPoint(x, y) {
    const rect = canvas.getBoundingClientRect();
    return [rect.x + x / renderer.viewport.w * rect.width, rect.y + y / renderer.viewport.h * rect.height];
  }
  function paneSamples(player) {
    const view = renderer.splitViews.find(cell => cell.players.includes(player));
    const {x, y} = view.centroid;
    return [screenPoint(x, y), ...view.poly.map(p => screenPoint(x + (p.x - x) * .88, y + (p.y - y) * .88))];
  }
  function menuFitsPane(player) {
    const panel = api.heroUI.panels.get(player.id);
    const rect = panel.getBoundingClientRect();
    const xs = [rect.left + 3, (rect.left + rect.right) / 2, rect.right - 3];
    const ys = [rect.top + 3, (rect.top + rect.bottom) / 2, rect.bottom - 3];
    return xs.every(x => ys.every(y => panel.contains(document.elementFromPoint(x, y))));
  }
  function checkInventoryShape(player) {
    const panel = api.heroUI.panels.get(player.id);
    const {width,height} = overlay.getBoundingClientRect();
    const natural = planPlayerPanels(game.players, [player], width, height).get(player.id);
    const rect = panel.getBoundingClientRect();
    check(Math.abs(panel.offsetWidth-natural.width)<1 && Math.abs(panel.offsetHeight-natural.height)<1 &&
      Math.abs(rect.width/natural.width-rect.height/natural.height)<.005 &&
      rect.width<=natural.width+.1 && rect.height<=natural.height+.1,
      player.name + ' inventory keeps its shared-screen dimensions and aspect ratio');
  }
  function paneStaysClear(player) {
    return paneSamples(player).every(point => !overlay.contains(document.elementFromPoint(...point)));
  }
  function describePaneHits(player) {
    return paneSamples(player).map(([x, y]) => {
      const hit = document.elementFromPoint(x, y);
      return {x, y, id: hit?.id, className: hit?.getAttribute('class')};
    });
  }
  function cameraLayout() {
    return JSON.stringify(renderer.splitViews.map(({key, poly, camera}) => ({key, poly, camera})));
  }
  function closeMenu(player) {
    const panel = api.heroUI.panels.get(player.id);
    const close = panel.querySelector('[data-action="close"]');
    const {x, y, width, height} = close.getBoundingClientRect();
    check(close.contains(document.elementFromPoint(x + width / 2, y + height / 2)),
      player.name + ' can reach the menu close button');
    close.click();
    frame();
    check(!player.ui && !api.heroUI.panels.has(player.id), player.name + ' closes their own menu');
  }

  for (let i = 0; i < 24; i++) frame(1 / 60);
  frame();
  check(renderer.splitViews?.length === 2, 'Two separated players get two camera panes');
  check(diagonal === renderer.splitSeams.some(({a, b}) => Math.abs(a.x - b.x) > 1 && Math.abs(a.y - b.y) > 1),
    'Renderer uses the expected split divider');
  const initialLayout = cameraLayout();
  game.openInventory(first);
  frame();
  frame();
  check(cameraLayout() === initialLayout, 'Opening the first menu preserves camera bounds and zoom');
  checkInventoryShape(first);
  if (stacked) {
    const panel = api.heroUI.panels.get(first.id);
    const pane = panel.parentElement;
    const rect = panel.getBoundingClientRect();
    const paneRect = pane.getBoundingClientRect();
    check(menuFitsPane(first) && rect.width <= 520 &&
      rect.height <= paneRect.height && rect.width < paneRect.width / 2,
      'A wide horizontal desktop split uses a bounded inventory panel',
      () => ({width: rect.width, height: rect.height, paneWidth: paneRect.width, paneHeight: paneRect.height}));
    const uncovered = document.elementFromPoint(paneRect.right - 80, rect.top + rect.height / 2);
    check(!overlay.contains(uncovered) && paneStaysClear(second),
      'A desktop inventory leaves the rest of both camera views visible');
    check(!panel.classList.contains('touch-hero-panel'), 'Electron keeps the desktop inventory layout');
    const slots = [...panel.querySelectorAll('.inventory-window .item-grid > button')];
    check(slots.length === 32, 'All 32 backpack slots are present in the compact inventory');
    first.ui.index = 31;
    frame();
    const lastSlot = panel.querySelector('.inventory-window .item-grid > button:last-child');
    const grid = lastSlot.parentElement;
    const slotRect = lastSlot.getBoundingClientRect();
    const gridRect = grid.getBoundingClientRect();
    check(lastSlot.classList.contains('selected') && slotRect.bottom <= gridRect.bottom + 1,
      'The last backpack slot is selected inside the visible grid');
    closeMenu(first);
    check(cameraLayout() === initialLayout, 'The horizontal split cameras remain stable');
    delete window.desktop;
    return checks;
  }
  check(menuFitsPane(first) && paneStaysClear(second),
    'First menu fits inside its own pane', () => [describePaneHits(first), describePaneHits(second)]);

  game.openInventory(second);
  frame();
  frame();
  check(cameraLayout() === initialLayout, 'Opening both menus preserves camera bounds and zoom');
  checkInventoryShape(second);
  check(menuFitsPane(first) && menuFitsPane(second), 'Both menus fit inside their own panes');
  check(api.heroUI.panels.get(first.id).dataset.ownerDevice === first.device &&
    api.heroUI.panels.get(second.id).dataset.ownerDevice === second.device, 'Menus keep their input owners');
  const keyboardHelp = api.heroUI.panels.get(first.id).querySelector('.inventory-help').textContent;
  const controllerHelp = api.heroUI.panels.get(second.id).querySelector('.inventory-help').textContent;
  if (!keyboardHelp.includes('Esc') || !controllerHelp.includes('Circle'))
    throw Error(`Unexpected keyboard or controller help: ${keyboardHelp} | ${controllerHelp}`);
  check(true, 'Menus display their owner’s control labels');
  game.inventoryAction(second, 'next');
  frame();
  check(second.ui.index === 1 && first.ui.index === 0, 'Changing selection affects only the second menu');
  closeMenu(first);
  check(paneStaysClear(first) && menuFitsPane(second), 'Second menu fits inside its own pane');
  check(cameraLayout() === initialLayout, 'Closing the first menu preserves both cameras');

  if (!diagonal) {
    Object.assign(second, {x: first.x + 20, y: first.y});
    for (let i = 0; i < 24; i++) frame(.1);
    const panel = api.heroUI.panels.get(second.id);
    check(!renderer.splitViews && panel?.getBoundingClientRect().width < canvas.getBoundingClientRect().width,
      'Players can regroup while the inventory returns to the shared-screen dock');
    check(renderer.uiPlayArea.width < 1, 'Shared-screen inventory reserves its normal dock space');
  }
  closeMenu(second);
  if (diagonal) {
    check(paneStaysClear(first) && paneStaysClear(second), 'Closing both menus restores both visible panes');
    check(cameraLayout() === initialLayout, 'Closing both menus preserves camera bounds and zoom');
    game.openInventory(first, 'starter');
    frame();
    check(api.heroUI.panels.get(first.id).classList.contains('chest-redesign'), 'The starter chest opens its real loot menu');
    check(menuFitsPane(first) && paneStaysClear(second), 'The chest stays inside its player’s pane');
    const chest=api.heroUI.panels.get(first.id).getBoundingClientRect();
    const {width,height}=overlay.getBoundingClientRect();
    const natural=centeredPopupBox(width,height,382,480,18);
    check(Math.abs(chest.width/chest.height-natural.width/natural.height)<.005,
      'The starter chest preserves its shape in the diagonal pane',()=>({chest:chest.toJSON(),natural}));
    check(cameraLayout() === initialLayout, 'Opening the chest preserves both camera panes');
    closeMenu(first);
  } else {
    const companion = game.addPlayer('pad:2', 'Cedar');
    Object.assign(companion, {x: first.x + 20, y: first.y});
    Object.assign(second, {x: 1350, y: first.y});
    frame(1 / 60);
    check(renderer.splitViews?.length === 2 &&
      renderer.splitViews.some(view => view.players.includes(first) && view.players.includes(companion)),
      'Two nearby players can share a pane while another player is split off');
    game.openInventory(first);
    game.openInventory(companion);
    frame();
    check(menuFitsPane(first) && menuFitsPane(companion) && paneStaysClear(second), 'Menus in a shared pane leave the remote pane clear');
    closeMenu(first);
    check(menuFitsPane(companion) && paneStaysClear(second), 'Closing one menu in the shared pane leaves the other open');
    closeMenu(companion);
  }
  if (capture) {
    game.players = [first, second];
    Object.assign(second, secondStart);
    game.openInventory(first);
    for (let i = 0; i < 16; i++) frame(1 / 60);
    await new Promise(resolve => nativeFrame(() => setTimeout(resolve, 400)));
  }
  return checks;
}

async function verifyFinalBoard() {
  const api = window.wildboundPolishTest;
  const {Game} = await import('./src/core.mjs');
  const {Renderer} = await import('./src/render.mjs');
  const {enterWildLands} = await import('./src/wild-lands.mjs');
  const {wildHomesteadBoardTable} = await import('./src/wild-homestead-layout.mjs');
  const {homesteadBoardSuction} = await import('./src/homestead-board.mjs');
  const {drawTrainTestMap} = await import('./src/train-world-art.mjs');
  const {finalGroundExplored} = await import('./src/final-expedition.mjs');
  const {trainPrompt} = await import('./src/train-test.mjs');
  const game = new Game(() => .1, {deferWorld: true});
  const lead = game.addPlayer('keyboard','Alder');
  const follower = game.addPlayer('pad:1','Birch');
  const jumper = game.addPlayer('pad:2','Cedar');
  game.persist = game.onSound = () => {};
  game.spriteLibrary = api.assets.library;
  const checks = [];
  function check(condition, label, details) {
    if (!condition) throw Error(label + (details ? ' ' + JSON.stringify(details) : ''));
    checks.push(label);
  }
  check(enterWildLands(game, {persistent:true, homeStart:true, finalGame:true}).ok, 'Final Game opens at the homestead');
  const t = game.trainTest, table = wildHomesteadBoardTable(t.design);
  t.preparing=false;
  t.streamDisabled=true;
  const x = table.x + table.w / 2, y = table.y + table.h / 2;
  const near = {x, y:table.y+table.h+15};
  Object.assign(lead, near);
  Object.assign(follower, near, {x:x-12});
  Object.assign(jumper, near, {x:x+12});
  game.eventDuration = 1;
  const dice = [.25,.42,.2,.15];
  game.random = () => dice.shift() ?? .1;
  function step(n, input = {}) {
    for (let i=0;i<n;i++) game.update(.05, input);
  }
  step(1, {[lead.device]:{interact:true}});
  step(117);
  const board = t.homesteadBoard, ring = board?.follow;
  const quest = board?.quests?.find(q => q.group === ring?.group);
  check(t.finalGame.opened && quest?.travelers.includes(lead.id), 'A transport roll opens the mist and takes the roller to Fern Glade');

  api.game = game;
  const renderer = new Renderer(document.getElementById('game-canvas'), api.assets);
  renderer.setDynamicShadows(false);
  api.renderer = renderer;
  for(let i=0;i<10;i++)renderer.draw(game,.05);
  const boardLabels=renderer.playHudBounds.filter(mark => mark.kind==='board-direction');
  check(boardLabels.length===1, 'Only the split view away from home shows a Board direction marker', boardLabels);

  const mapCanvas = document.createElement('canvas');
  mapCanvas.width=760;mapCanvas.height=520;
  const ctx=mapCanvas.getContext('2d'),labels=[],arcs=[];
  const fillText=ctx.fillText.bind(ctx),arc=ctx.arc.bind(ctx);
  ctx.fillText=(label,...args)=>{labels.push(label);fillText(label,...args);};
  ctx.arc=(...args)=>{arcs.push(args);arc(...args);};
  const mapRenderer={ctx};
  drawTrainTestMap(mapRenderer,game,760,520);
  const map=mapRenderer.minimapTravelTargets[0];
  const mapX=wx=>map.x+(wx-map.world.left)*map.w/map.world.width;
  const mapY=wy=>map.y+(wy-map.world.top)*map.h/map.world.height;
  const gap={x:(x+quest.x)/2,y:(y+quest.y)/2};
  const ink=[...ctx.getImageData(Math.floor(mapX(gap.x)),Math.floor(mapY(gap.y)),1,1).data];
  check(!finalGroundExplored(t,gap.x,gap.y)&&ink[0]===38&&ink[1]===52&&ink[2]===49,
    'The map links the two revealed areas with dark ink and keeps the gap unexplored',ink);
  check(labels.includes('Map'), 'The minimap renders a Map label below its terrain');

  step(1,{[follower.device]:{interact:true}});
  check(!homesteadBoardSuction(game,follower.id),'Roll does not enter the follow portal');
  step(1,{[follower.device]:{portal:true}});
  check(homesteadBoardSuction(game,follower.id)?.playerId===follower.id,'Follow starts suction from beside the table');
  step(8,{[jumper.device]:{jump:true,y:-1}});
  check(homesteadBoardSuction(game,jumper.id)?.playerId===jumper.id,'An actual jump from the floor onto the table starts suction',
    {x:jumper.x-x,y:jumper.y-y,height:jumper.jumpHeight,ground:jumper.groundHeight});
  step(18);
  check(quest.travelers.includes(jumper.id)&&quest.travelers.includes(follower.id),'Both followers arrive at the active encounter');

  delete board.follow;
  Object.assign(lead,near);
  Object.assign(board,{locked:true,turn:1,turnOrder:[lead.id,follower.id,jumper.id]});
  follower.hp=0;
  check(/Birch’s turn.*resurrection/.test(trainPrompt(game,lead)), 'The board names the fallen player whose turn is waiting');
  step(1,{[lead.device]:{interact:true}});
  check(board.turn===1&&!board.roll, 'The surviving player cannot roll during the fallen player’s turn');
  function pulseRadius(){
    arcs.length=0;
    drawTrainTestMap(mapRenderer,game,760,520);
    return arcs.find(([cx,cy,r])=>Math.abs(cx-mapX(follower.x))<.01&&Math.abs(cy-mapY(follower.y))<.01&&r>=5&&r<=12)?.[2];
  }
  const before=pulseRadius();
  step(4);
  check(before!==undefined&&pulseRadius()!==before&&pulseRadius()!==undefined, 'The fallen roller’s minimap marker pulses');
  return checks;
}

app.whenReady().then(async () => {
  const errors = [];
  const checks = [];
  const capture = process.env.WILDBOUND_VERIFY_CAPTURE === '1';
  const output = path.join(root, 'test-output', 'split-player-ui');
  fs.mkdirSync(output, {recursive: true});
  let failure, audioMuted = true;
  try {
    const base = process.env.WILDBOUND_VERIFY_APP || root;
    for (const [width, height] of [[1280, 800], [640, 640], [1906, 1050]]) {
      const win = new BrowserWindow({
        show: false, width, height, useContentSize: true,
        webPreferences: {backgroundThrottling: false},
      });
      win.webContents.setAudioMuted(true);
      win.webContents.on('console-message', event => {
        if (event.level === 'error') errors.push(event.message);
      });
      win.webContents.on('render-process-gone', (_event, details) => errors.push(details.reason));
      await win.loadFile(path.join(base, 'index.html'), {query: {tools: '1'}});
      await win.webContents.executeJavaScript(`(async () => {
        await wildboundBoot.ready;
        window.dispatchEvent(new KeyboardEvent('keydown', {key: ' ', code: 'Space', bubbles: true}));
        window.dispatchEvent(new KeyboardEvent('keyup', {key: ' ', code: 'Space', bubbles: true}));
        await new Promise(resolve => setTimeout(resolve, 350));
      })()`);
      if (capture) win.showInactive();
      const result = await win.webContents.executeJavaScript(
        `(${verifySplitPlayerUI})(${width === 640}, ${capture}, ${width === 1906}).then(checks => ({checks}), error => ({error: error.stack}))`,
      );
      if (result.error) throw Error(width + 'x' + height + ': ' + result.error);
      checks.push(...result.checks.map(label => width + 'x' + height + ' ' + label));
      audioMuted &&= win.webContents.isAudioMuted();
      if (capture) {
        const image = await win.webContents.capturePage(undefined, {stayHidden: true, stayAwake: true});
        fs.writeFileSync(path.join(output, width + 'x' + height + '.png'), image.toPNG());
        win.hide();
      }
      if(width===1280){
        const final=await win.webContents.executeJavaScript(
          `(${verifyFinalBoard})().then(checks => ({checks}), error => ({error: error.stack}))`,
        );
        if(final.error)throw Error('Final Game: '+final.error);
        checks.push(...final.checks.map(label => 'Final Game ' + label));
      }
    }
  } catch (error) {
    failure = error.stack;
  }
  const report = {checks, errors, failure, audioMuted};
  fs.writeFileSync(path.join(output, 'report.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report));
  app.exit(failure || errors.length || !report.audioMuted ? 1 : 0);
});
