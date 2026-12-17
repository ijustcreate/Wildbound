const { app, BrowserWindow } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const root = path.resolve(__dirname, '..');
const base = process.env.WILDBOUND_VERIFY_APP || root;
const output = path.join(root, 'test-output', 'lobby-settings-controller');
app.disableHardwareAcceleration();
app.setPath('userData', path.join(root, 'test-output', 'lobby-settings-controller-profile-' + Date.now()));

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    show: false, width: 1280, height: 850, useContentSize: true,
    webPreferences: { backgroundThrottling: false },
  });
  win.webContents.setAudioMuted(true);
  const errors = [];
  win.webContents.on('console-message', event => {
    if (event.level === 'error') errors.push(event.message);
  });
  const run = source => win.webContents.executeJavaScript(`(async()=>{
    try { return await (${source}); } catch(error) { return { verificationError: error.stack }; }
  })()`).then(result => {
    if (result?.verificationError) throw Error(result.verificationError);
    return result;
  });
  try {
    await win.loadURL('about:blank');
    // Capture the existing debug context at installation; no runtime source edits.
    win.webContents.debugger.attach('1.3');
    await win.webContents.debugger.sendCommand('Debugger.enable');
    await win.webContents.debugger.sendCommand('Debugger.setBreakpointByUrl', {
      urlRegex: 'src/debug-tools\\.mjs$', lineNumber: 3,
      condition: '(window.lobbySettingsControllerContext = ctx, false)',
    });
    await win.loadFile(path.join(base, 'index.html'), { query: { tools: '1' } });
    await run('window.wildboundBoot.ready');
    console.log('Booted application for synthetic lobby settings controller QA');
    await run(`(async()=>{
      if (!window.lobbySettingsControllerContext) throw Error('Existing debug context was not captured');
      const raf = window.requestAnimationFrame.bind(window);
      window.lobbySettingsControllerRAF = raf;
      window.requestAnimationFrame = () => 0;
      await new Promise(raf);
      return true;
    })()`);
    win.webContents.debugger.detach();
    console.log('Captured the existing application debug context');
    const result = await run(`(async()=>{
      const ctx = window.lobbySettingsControllerContext;
      const checks = [], assert = (value, message) => { if (!value) throw Error(message); checks.push(message); };
      const $ = id => document.getElementById(id), dialog = $('settings-dialog');
      const pads = ['Xbox Wireless Controller', 'Nintendo Switch Pro Controller'].map((id, index) => ({
        index, id, mapping: 'standard', connected: true, axes: [0, 0, 0, 0],
        buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
      }));
      Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => pads });
      ctx.previousPads.clear(); ctx.keys.clear();
      const neutral = () => pads.forEach(pad => {
        pad.axes.fill(0); pad.buttons.forEach(button => { button.pressed = false; button.value = 0; });
      });
      const set = (index, ...buttons) => buttons.forEach(button => { pads[index].buttons[button].pressed = true; pads[index].buttons[button].value = 1; });
      const step = () => {
        const wasBlocked = ctx.paused || !!document.querySelector('dialog[open]');
        const inputs = ctx.inputFrame();
        if (ctx.screen === 'lobby') ctx.playableLobby.update(.05, inputs,
          wasBlocked || ctx.paused || !!document.querySelector('dialog[open]'));
        return inputs;
      };
      const release = () => { neutral(); step(); };
      const press = (index, ...buttons) => { set(index, ...buttons); const input = step(); release(); return input; };
      const selectedTab = () => dialog.querySelector('[data-settings-tab][aria-selected="true"]').dataset.settingsTab;
      const verifyOpen = (owner, family) => {
        assert(dialog.open && dialog.dataset.ownerDevice === 'pad:' + owner, 'Settings records opening owner ' + owner);
        assert(dialog.dataset.controllerFamily === family, 'Settings detects ' + family + ' family');
        const panels = [...dialog.querySelectorAll('[data-settings-panel]')].filter(panel => panel.getClientRects().length);
        assert(panels.length === 1 && panels[0].dataset.settingsPanel === (dialog.dataset.pauseMenu?'camp':'interface'), 'Only the correct initial panel is rendered');
        assert(dialog.contains(document.activeElement) && document.activeElement.getClientRects().length, 'Opening focuses a rendered settings control');
      };

      ctx.screen='play';
      const invertAim=$('invert-aim-y');
      invertAim.click();pads[1].axes[3]=.8;
      assert(ctx.inputFrame()['pad:1'].aimY<0,'Same-window preference immediately inverts aim');
      const peer=document.createElement('iframe'),key='wildbound-camp-input';
      peer.hidden=true;document.body.append(peer);
      const changed=new Promise((resolve,reject)=>{
        const timeout=setTimeout(()=>{window.removeEventListener('storage',onStorage);reject(Error('Peer preference change timed out'));},3000);
        function onStorage(event){
          if(event.key!==key)return;
          clearTimeout(timeout);window.removeEventListener('storage',onStorage);resolve();
        }
        window.addEventListener('storage',onStorage);
      });
      peer.contentWindow.localStorage.setItem(key,JSON.stringify({...JSON.parse(localStorage.getItem(key)),invertY:false}));
      await changed;peer.remove();
      assert(!invertAim.checked&&ctx.inputFrame()['pad:1'].aimY>0,'Peer preference change updates the control and active pad');
      let reads=0;const getItem=Storage.prototype.getItem;
      Storage.prototype.getItem=function(name){if(name===key)reads++;return getItem.call(this,name);};
      try{for(let i=0;i<60;i++)ctx.inputFrame();}finally{Storage.prototype.getItem=getItem;}
      assert(reads===0,'Sixty two-pad input frames perform zero synchronous controller-preference reads');
      pads[1].axes[3]=0;

      // show('home') normally redirects to the playable lobby; use its existing
      // debug setter to exercise the retained main/home input branch as well.
      ctx.screen = 'home'; document.body.dataset.screen = 'home';
      document.querySelectorAll('.screen').forEach(screen => screen.classList.toggle('active', screen.id === 'home'));
      ctx.game.players = [];
      set(0, 9, 0, 5, 13); pads[0].axes[0] = 1;
      const opening = step(); verifyOpen(0, 'xbox');
      assert(ctx.game.players.length === 0 && Object.keys(opening['pad:0']).length === 0, 'Home Start plus face/direction input does not join or leak actions');
      for (let frame = 0; frame < 12; frame++) step();
      assert(dialog.open && selectedTab() === 'interface', 'Holding Start with face/shoulder/stick input does not activate settings controls');
      release();
      $('close-settings').focus(); const outsiderFocus = document.activeElement;
      press(1, 0, 1, 5, 9, 13);
      assert(dialog.open && document.activeElement === outsiderFocus && selectedTab() === 'interface', 'Non-owner cannot accept, back, toggle, change tabs or move focus');
      press(0, 4);
      assert(selectedTab() === 'controls', 'Opening owner can navigate settings tabs');
      const mappingText = $('player-mappings').textContent;
      assert(mappingText.includes('Xbox / Xbox 360') && mappingText.includes('Nintendo Switch') && mappingText.includes('+ · 9'), 'Rendered controller cards contain detected Xbox/Switch labels');
      set(0, 9, 0); step();
      assert(!dialog.open && !dialog.dataset.ownerDevice && ctx.game.players.length === 0, 'Fresh owner Start closes home settings and clears ownership without joining');
      for (let frame = 0; frame < 12; frame++) step();
      assert(!dialog.open && ctx.game.players.length === 0, 'Held closing Start does not reopen settings or join');
      release(); press(1, 9); verifyOpen(1, 'switch');
      press(0, 9, 1, 5);
      assert(dialog.open && dialog.dataset.ownerDevice === 'pad:1', 'Switch opener retains ownership against Xbox input');
      const switchSoundTab = dialog.querySelector('[data-settings-tab="audio"]');
      switchSoundTab.focus(); press(1, 0);
      assert(dialog.open && selectedTab()==='audio','Switch bottom-face B confirms in Settings as it does in the lobby');
      press(1, 1);
      assert(!dialog.open, 'Switch opener can close settings with its back button');
      $('settings-button').click();
      assert(dialog.dataset.ownerDevice === 'keyboard', 'Mouse/keyboard opening has explicit keyboard ownership');
      press(0, 9, 1, 5);
      assert(dialog.open && selectedTab() === 'interface', 'A controller cannot take over keyboard-owned settings');
      $('close-settings').click(); release();

      ctx.newLobby();
      press(1, 9);
      assert(!dialog.open&&ctx.game.players.length===1&&ctx.game.players[0].device==='pad:1','On the title screen, Start joins like other controller buttons');
      ctx.newLobby();
      press(0, 0);
      assert(ctx.game.players.length === 1 && ctx.game.players[0].device === 'pad:0', 'Ordinary face input still joins the lobby');
      press(1, 9); verifyOpen(1, 'switch');
      assert(ctx.game.players.length === 1 && ctx.screen === 'lobby', 'After leaving the title, an unassigned Start opens settings without another player');
      press(1, 9); assert(!dialog.open, 'Unassigned lobby opener toggles settings closed');
      const p = ctx.game.players[0], q = ctx.game.addPlayer('pad:1', 'Switch QA');
      ctx.playableLobby.sync();
      for (const player of [p, q]) {
        player.profileId = 'lobby-settings-qa-' + player.id; player.ready = false;
        Object.assign(ctx.playableLobby.state.members.get(player.id), { spawned: true, panel: null, x: 770, y: 420 });
        ctx.playableLobby.close(player);
      }
      ctx.playableLobby.open(p, 'board');
      ctx.game.openInventory(q); const otherUI = q.ui;
      const count = ctx.game.players.length, panelBefore = ctx.playableLobby.state.members.get(p.id).panel;
      set(0, 9, 0, 5, 13); step();
      assert(ctx.paused && $('pause-dialog').open && dialog.dataset.pauseMenu==='true','Selected lobby Start opens the Camp pause menu');
      assert(!p.ready && q.ui === otherUI && ctx.game.players.length === count, 'Lobby Pause preserves board selection and another inventory');
      for(let n=0;n<12;n++)step();
      assert(ctx.paused && $('pause-dialog').open, 'Holding right menu does not resume lobby');
      release(); verifyOpen(0,'xbox');
      press(1,9,1,5,13); assert(dialog.open && q.ui===otherUI,'Second controller cannot disturb lobby pause settings');
      press(0,5); assert(selectedTab()==='interface','Pause settings owner can change tabs');
      press(0,9); assert(!dialog.open && !ctx.paused && !$('pause-dialog').open,'Fresh Start resumes the lobby from Camp');
      assert(ctx.playableLobby.state.members.get(p.id).panel===panelBefore && q.ui===otherUI,'Resume preserves both lobby panels');
      q.ui=null;p.ready=q.ready=true;ctx.playableLobby.close(p);ctx.playableLobby.close(q);ctx.playableLobby.state.countdown=.025;
      set(0,9);step();for(let n=0;n<12;n++)step();
      assert(ctx.screen==='lobby'&&ctx.playableLobby.state.countdown===.025,'Lobby Pause blocks expedition countdown');
      p.ready=q.ready=false;release();press(0,9);

      ctx.game = new ctx.Game(); ctx.wireGame();
      ctx.game.addPlayer('pad:0', 'Xbox QA'); ctx.game.addPlayer('pad:1', 'Switch QA');
      ctx.game.start(); ctx.show('play'); ctx.paused = false; release();
      set(0, 9); step();
      assert(ctx.paused && $('pause-dialog').open && dialog.dataset.pauseMenu==='true', 'Expedition Start opens Camp');
      for (let frame = 0; frame < 12; frame++) step();
      assert(ctx.paused && $('pause-dialog').open, 'Held expedition Start does not resume');
      release(); press(0, 9);
      assert(!ctx.paused && !$('pause-dialog').open, 'Fresh expedition Start still resumes');
      press(0, 9);
      verifyOpen(0, 'xbox');
      press(1, 9, 1);
      assert(ctx.paused && dialog.open, 'Another controller cannot close expedition settings or resume through it');
      set(0, 9); step();
      assert(!dialog.open && !$('pause-dialog').open && !ctx.paused,'Owner Start resumes the expedition from Camp');
      for(let frame=0;frame<12;frame++)step();
      assert(!ctx.paused && !dialog.open,'Holding Start after closing Camp cannot reopen it');
      release();

      // Desktop claim callbacks are synthetic and never touch real shared claim files.
      ctx.game.phase = 'lobby'; ctx.newLobby(); ctx.game.addPlayer('keyboard','Claim observer'); release();
      const requests = [];
      Object.defineProperty(document, 'hasFocus', { configurable: true, value: () => true });
      window.desktop = {
        testMode: false,
        claimController: key => new Promise(resolve => requests.push({ key, resolve })),
        releaseController: () => Promise.resolve(true),
        saveProfiles: () => Promise.resolve(),
      };
      const settle = async claimed => { requests.at(-1).resolve(claimed); await new Promise(resolve => setTimeout(resolve, 0)); };
      set(0, 9, 0); step(); step();
      assert(requests.length === 1 && !dialog.open && ctx.game.players.length === 1, 'First Start waits for a desktop claim without joining');
      await settle(true); step(); verifyOpen(0, 'xbox');
      assert(ctx.game.players.length === 1 && requests.length === 1, 'Delayed claim opens settings once and never schedules a lobby join');
      for (let frame = 0; frame < 12; frame++) step();
      assert(dialog.open && selectedTab() === 'interface', 'Held input stays consumed after a delayed desktop claim');
      release(); press(0, 9);
      pads[0].id = 'Xbox Wireless Controller QA pending-upgrade'; ctx.previousPads.clear();
      set(0, 0); step(); neutral(); step(); set(0, 9); step();
      await settle(true); step();
      assert(dialog.open && ctx.game.players.length === 1, 'Start during a pending face-button claim replaces its join intent');
      release(); press(0, 9);
      set(1, 9); step(); await settle(false); step();
      assert(!dialog.open && ctx.game.players.length === 1, 'A denied controller claim cannot open settings or join');
      for (let frame = 0; frame < 12; frame++) step();
      assert(!dialog.open, 'A held denied Start cannot bypass controller claiming');
      release(); set(1, 9); step();
      ctx.screen = 'workshop'; await settle(true); ctx.screen = 'lobby'; step();
      assert(!dialog.open && ctx.game.players.length === 1, 'A late claim does not open settings after its source screen changed');
      release();
      pads[1].id = 'Nintendo Switch Pro Controller QA ordinary-join';
      set(1, 0); step(); await settle(true); step();
      assert(ctx.game.players.length === 2 && ctx.game.players.some(p=>p.device==='pad:1'), 'Desktop claim still retains an ordinary face-button join');
      release();
      delete window.desktop; delete document.hasFocus;
      press(1, 9); verifyOpen(1, 'switch');
      press(1, 5); press(1, 5);
      dialog.querySelector('[data-settings-tab="audio"]').click();
      const volume=$('music-volume');volume.focus();const oldVolume=Number(volume.value);
      press(1,15);assert(Number(volume.value)>oldVolume,'Controller Right raises the focused real volume slider');
      press(1,14);assert(Math.abs(Number(volume.value)-oldVolume)<.001,'Controller Left lowers the focused real volume slider');
      press(1,13);assert(document.activeElement===dialog.querySelector('.music-picker>summary'),'Controller Down skips slider arrow buttons and reaches the next setting');
      dialog.querySelector('[data-settings-tab="controls"]').click();
      $('camp-sensitivity').open=true;const invert=$('invert-aim-y');invert.focus();press(1,15);
      assert(invert.checked&&JSON.parse(localStorage.getItem('wildbound-camp-input')).invertY,'Controller Right enables and persists an input toggle');
      press(1,14);assert(!invert.checked,'Controller Left disables the input toggle');
      return { checks, passed: checks.length, synthetic: true, physicalControllersTested: false };
    })()`);
    await run(`(()=>{
      document.getElementById('close-settings').focus();
      window.lobbySettingsKeyboardFocus = document.activeElement;
      window.lobbySettingsNativeKeys = [];
      document.addEventListener('keydown', event => window.lobbySettingsNativeKeys.push(event.key), true);
      return true;
    })()`);
    win.webContents.focus();
    for (const keyCode of ['Tab', 'Down', 'Enter', 'Space', 'Escape']) {
      win.webContents.sendInputEvent({ type: 'keyDown', keyCode });
      win.webContents.sendInputEvent({ type: 'keyUp', keyCode });
    }
    await new Promise(resolve => setTimeout(resolve, 150));
    await run(`(()=>{
      const dialog = document.getElementById('settings-dialog');
      if (window.lobbySettingsNativeKeys.length !== 5) throw Error('Native keyboard events were not delivered: ' + JSON.stringify(window.lobbySettingsNativeKeys));
      if (!dialog.open || dialog.dataset.ownerDevice !== 'pad:1' ||
          document.activeElement !== window.lobbySettingsKeyboardFocus ||
          dialog.querySelector('[aria-selected="true"]').dataset.settingsTab !== 'controls')
        throw Error('Native keyboard input bypassed controller-owned settings');
      document.getElementById('close-settings').click();
      document.getElementById('settings-button').click();
      if (dialog.dataset.ownerDevice !== 'keyboard') throw Error('Keyboard opening lost ownership');
      return true;
    })()`);
    win.webContents.sendInputEvent({ type: 'keyDown', keyCode: 'Escape' });
    win.webContents.sendInputEvent({ type: 'keyUp', keyCode: 'Escape' });
    // Native dialog close is an animation task; pump it after the QA frame freeze.
    await run('new Promise(resolve => window.lobbySettingsControllerRAF(() => window.lobbySettingsControllerRAF(resolve)))');
    await run(`(()=>{
      const dialog = document.getElementById('settings-dialog');
      if (dialog.open || dialog.dataset.ownerDevice) throw Error('Keyboard owner cannot cancel settings or ownership was retained: ' + JSON.stringify({open:dialog.open,owner:dialog.dataset.ownerDevice,keys:window.lobbySettingsNativeKeys}));
      const ctx = window.lobbySettingsControllerContext, pads = navigator.getGamepads();
      const press = button => {
        pads[1].buttons[button].pressed = true; ctx.inputFrame();
        pads[1].buttons[button].pressed = false; ctx.inputFrame();
      };
      if(document.getElementById('pause-dialog').open)document.getElementById('resume-button').click();
       ctx.inputFrame();press(9); if(document.getElementById('pause-dialog').open){document.getElementById('pause-settings').focus();press(1);} press(5); press(5);
      if (!dialog.open || dialog.dataset.ownerDevice !== 'pad:1') throw Error('Keyboard cancellation left stale controller ownership');
      return true;
    })()`);
    result.checks.push('Native keyboard Tab/arrows/accept/Space/Escape cannot navigate or close controller-owned settings',
      'Keyboard-owned settings still cancels with native Escape and permits a new controller opener');
    result.passed = result.checks.length;
    console.log('Passed ' + result.passed + ' actual inputFrame and ownership checks');
    const layouts = [];
    for (const [width, height] of [[1280, 850], [600, 430]]) {
      win.setContentSize(width, height);
      await new Promise(resolve => setTimeout(resolve, 250));
      const layout = await run(`(()=>{
        const dialog = document.getElementById('settings-dialog'), rect = dialog.getBoundingClientRect();
        const panels = [...dialog.querySelectorAll('[data-settings-panel]')].filter(panel => panel.getClientRects().length);
        if (!dialog.open || rect.width <= 0 || rect.height <= 0 || rect.left < -1 || rect.top < -1 ||
            rect.right > innerWidth + 1 || rect.bottom > innerHeight + 1 || panels.length !== 1)
          throw Error('Settings is not rendered within the resized viewport');
        const done = document.getElementById('close-settings').getBoundingClientRect();
        if (done.height <= 0 || done.bottom > rect.bottom + 1) throw Error('Settings close control is clipped');
        return { viewport: [innerWidth, innerHeight], dialog: [rect.width, rect.height], visiblePanel: panels[0].dataset.settingsPanel };
      })()`);
      layouts.push(layout);
      fs.mkdirSync(output, { recursive: true });
      fs.writeFileSync(path.join(output, `settings-${width}x${height}.png`), (await win.webContents.capturePage()).toPNG());
    }
    win.setContentSize(1280, 850);
    for (const tab of ['interface', 'graphics', 'audio', 'controls']) {
      const panel = await run(`(()=>{
        const dialog = document.getElementById('settings-dialog');
        dialog.querySelector('[data-settings-tab="${tab}"]').click();
        const visible = [...dialog.querySelectorAll('[data-settings-panel]')].filter(item => item.getClientRects().length);
        if (visible.length !== 1 || visible[0].dataset.settingsPanel !== '${tab}') throw Error('Settings tab ${tab} does not show exactly its matching panel');
        return visible[0].id;
      })()`);
      await new Promise(resolve => setTimeout(resolve, 100));
      fs.writeFileSync(path.join(output, `settings-${tab}.png`), (await win.webContents.capturePage()).toPNG());
      result.checks.push(`Tab ${tab} shows only ${panel}`);
      result.passed++;
    }
    if (errors.length) throw Error('Renderer errors: ' + errors.join('\n'));
    const report = { ...result, layouts, rendererErrors: errors };
    fs.writeFileSync(path.join(output, 'report.json'), JSON.stringify(report, null, 2) + '\n');
    console.log(JSON.stringify(report, null, 2));
    app.exit(0);
  } catch (error) {
    console.error(error);
    if (win.webContents.debugger.isAttached()) win.webContents.debugger.detach();
    app.exit(1);
  }
}).catch(error => { console.error(error); app.exit(1); });
