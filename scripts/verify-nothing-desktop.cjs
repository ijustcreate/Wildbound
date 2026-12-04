const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFile, spawn, spawnSync } = require('node:child_process');
const { promisify } = require('node:util');
const { app, BrowserWindow, screen, ipcMain } = require('electron');

const root = path.resolve(__dirname, '..');
const source = path.resolve(process.env.WILDBOUND_VERIFY_APP || root);
const { installWildboundDesktopNothing } = require(path.join(source,'wildbound-desktop-nothing.cjs'));
app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'wildbound-native-cutout-test-')));
const poll = (milliseconds = 70) => new Promise(resolve => setTimeout(resolve, milliseconds));

async function until(read, message) {
  const deadline = Date.now() + 6000;
  do {
    const value = await read();
    if (value) return value;
    await poll();
  } while (Date.now() < deadline);
  assert.fail(typeof message === 'function' ? message() : message);
}

const powershellArgs = script => ['-NoProfile', '-NonInteractive', '-EncodedCommand',
  Buffer.from(`$ErrorActionPreference='Stop'\n${script}`, 'utf16le').toString('base64')];
const runPowerShell = promisify(execFile);

function nativeQuery(script) {
  const result = spawnSync('powershell.exe', powershellArgs(script),
    { encoding: 'utf8', windowsHide: true, timeout: 10000 });
  assert.equal(result.status, 0, result.stderr || result.error?.stack);
  return JSON.parse(result.stdout);
}

function verifyWindowsRegion(window, holePoint, titlePoint, edgePoints = []) {
  const code = `
    using System;
    using System.Runtime.InteropServices;
    public static class WildboundRegion {
      [StructLayout(LayoutKind.Sequential)] public struct Rect { public int Left, Top, Right, Bottom; }
      [DllImport("user32.dll")] public static extern IntPtr SetThreadDpiAwarenessContext(IntPtr context);
      [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr window, out Rect bounds);
      [DllImport("user32.dll")] public static extern int GetWindowRgn(IntPtr window, IntPtr region);
      [DllImport("user32.dll")] public static extern uint GetDpiForWindow(IntPtr window);
      [DllImport("gdi32.dll")] public static extern IntPtr CreateRectRgn(int l,int t,int r,int b);
      [DllImport("gdi32.dll")] public static extern bool PtInRegion(IntPtr region,int x,int y);
      [DllImport("gdi32.dll")] public static extern int GetRgnBox(IntPtr region, out Rect bounds);
      [DllImport("gdi32.dll")] public static extern bool DeleteObject(IntPtr item);
    }`;
  const handle = window.getNativeWindowHandle().readBigUInt64LE();
  const edgeTests = edgePoints.map(({x, y}) => `[WildboundRegion]::PtInRegion($region,${x},${y})`);
  const runner = `Add-Type -TypeDefinition @'\n${code}\n'@\n[void][WildboundRegion]::SetThreadDpiAwarenessContext([IntPtr](-4))\n` +
    `$region=[WildboundRegion]::CreateRectRgn(0,0,0,0)\ntry {\n` +
    `$window=[IntPtr][Int64]${handle}\n$type=[WildboundRegion]::GetWindowRgn($window,$region)\n` +
    `$rect=New-Object WildboundRegion+Rect\n$bounds=New-Object WildboundRegion+Rect\n` +
    `[void][WildboundRegion]::GetWindowRect($window,[ref]$bounds)\n[void][WildboundRegion]::GetRgnBox($region,[ref]$rect)\n` +
    `@{type=$type; dpi=[WildboundRegion]::GetDpiForWindow($window); window=$bounds; region=$rect; ` +
    `opening=[WildboundRegion]::PtInRegion($region,${holePoint.x},${holePoint.y}); ` +
    `title=[WildboundRegion]::PtInRegion($region,${titlePoint.x},${titlePoint.y}); ` +
    `edges=@(${edgeTests.join(',')})}|ConvertTo-Json -Compress\n` +
    `} finally { [void][WildboundRegion]::DeleteObject($region) }`;
  return nativeQuery(runner);
}

// GetWindowRgn can report a perfect opening even while DWM paints it charcoal.
// Sample two known pixels on the composed screen over a changing test window.
async function verifyVisibleOpening(window, setAperture) {
  const backing = new BrowserWindow({ ...window.getBounds(), frame: false, show: false,
    focusable: false, skipTaskbar: true, alwaysOnTop: true, webPreferences: { sandbox: true } });
  backing.webContents.setAudioMuted(true);
  try {
    await backing.loadURL('data:text/html,<title>Wildbound portal color check</title>');
    await window.webContents.executeJavaScript("document.body.style.background = 'rgb(29,210,90)'");
    backing.showInactive();
    window.setAlwaysOnTop(true);
    window.showInactive();
    window.moveTop();
    await setAperture([[[70,70],[220,70],[220,180],[70,180]]], [{x:160,y:95,width:36,height:48}]);
    const content = window.getContentBounds();
    const points = [110, 180].map(x => screen.dipToScreenPoint({x:content.x+x, y:content.y+120}));
    const samples = [];
    for (const [r, g, b] of [[220,30,68], [20,100,229]]) {
      await backing.webContents.executeJavaScript(`document.body.style.background='rgb(${r},${g},${b})'`);
      await poll(150);
      const rgb = nativeQuery(`
        Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class PortalScreen {
  [DllImport("user32.dll")] public static extern IntPtr SetThreadDpiAwarenessContext(IntPtr context);
  [DllImport("user32.dll")] public static extern IntPtr GetDC(IntPtr window);
  [DllImport("user32.dll")] public static extern int ReleaseDC(IntPtr window, IntPtr dc);
  [DllImport("gdi32.dll")] public static extern uint GetPixel(IntPtr dc, int x, int y);
}
'@
        [void][PortalScreen]::SetThreadDpiAwarenessContext([IntPtr](-4))
        $dc = [PortalScreen]::GetDC([IntPtr]::Zero)
        try { @(${points.map(p => `[PortalScreen]::GetPixel($dc,${p.x},${p.y})`).join('\n')}) | ConvertTo-Json -Compress }
        finally { [void][PortalScreen]::ReleaseDC([IntPtr]::Zero,$dc) }`);
      const [opening, hud] = rgb.map(value => [value & 255, (value >> 8) & 255, (value >> 16) & 255]);
      const matches = (actual, wanted) => actual.every((value,i) => Math.abs(value-wanted[i]) <= 4);
      assert.ok(matches(opening, [r,g,b]), `Composed portal RGB ${opening} should follow the backing window ${[r,g,b]}`);
      assert.ok(matches(hud, [29,210,90]), `Protected game pixels changed to ${hud}`);
      samples.push({ opening, hud });
    }
    return samples;
  } finally {
    window.hide();
    window.setAlwaysOnTop(false);
    backing.destroy();
    await setAperture([]);
  }
}

function startFocusPeer(point) {
  const script = `
    Add-Type -AssemblyName System.Windows.Forms
    $form = New-Object System.Windows.Forms.Form
    $form.Text = 'Wildbound Nothing focus test peer'
    $form.StartPosition = 'Manual'
    $form.Location = New-Object System.Drawing.Point(${point.x},${point.y})
    $form.Size = New-Object System.Drawing.Size(220,120)
    $form.Add_Shown({ [Console]::WriteLine('window=' + $form.Handle.ToInt64()); $form.Activate() })
    $form.Add_Click({ [Console]::WriteLine('click') })
    [void]$form.ShowDialog()
  `;
  return spawn('powershell.exe', ['-STA', ...powershellArgs(script)], { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
}

function readNativeWindow(handle = null) {
  return nativeQuery(`
    Add-Type -TypeDefinition @'
    using System;
    using System.Runtime.InteropServices;
    public static class WildboundFocus {
      [StructLayout(LayoutKind.Sequential)] public struct Rect { public int Left, Top, Right, Bottom; }
      [StructLayout(LayoutKind.Sequential)] public struct Point { public int X, Y; }
      [DllImport("user32.dll")] public static extern IntPtr SetThreadDpiAwarenessContext(IntPtr context);
      [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
      [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr window, out uint processId);
      [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr window, out Rect bounds);
      [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr window);
      [DllImport("user32.dll")] public static extern IntPtr WindowFromPoint(Point point);
    }
'@
    [void][WildboundFocus]::SetThreadDpiAwarenessContext([IntPtr](-4))
    $foreground = ${handle === null ? '[WildboundFocus]::GetForegroundWindow()' : `[IntPtr][Int64]${handle}`}
    [uint32]$owner = 0
    [uint32]$hitOwner = 0
    $bounds = New-Object WildboundFocus+Rect
    [void][WildboundFocus]::GetWindowThreadProcessId($foreground,[ref]$owner)
    [void][WildboundFocus]::GetWindowRect($foreground,[ref]$bounds)
    $point = New-Object WildboundFocus+Point
    $point.X = $bounds.Left + 70
    $point.Y = $bounds.Top + 70
    [void][WildboundFocus]::GetWindowThreadProcessId([WildboundFocus]::WindowFromPoint($point),[ref]$hitOwner)
    @{ pid=$owner; x=$bounds.Left; y=$bounds.Top; visible=[WildboundFocus]::IsWindowVisible($foreground); hitPid=$hitOwner } | ConvertTo-Json -Compress
  `);
}

function showNativeWindow(handle) {
  return nativeQuery(`
    Add-Type -TypeDefinition @'
    using System;
    using System.Runtime.InteropServices;
    public static class WildboundShow {
      [DllImport("user32.dll")] public static extern bool ShowWindowAsync(IntPtr window, int command);
    }
'@
    [WildboundShow]::ShowWindowAsync([IntPtr][Int64]${handle}, 9) | ConvertTo-Json -Compress
  `);
}

async function nativeMouse(steps) {
  const script = `
    Add-Type -TypeDefinition @'
    using System;
    using System.Runtime.InteropServices;
    public static class WildboundMouse {
      [StructLayout(LayoutKind.Sequential)] public struct Point { public int X, Y; }
      [DllImport("user32.dll")] public static extern IntPtr SetThreadDpiAwarenessContext(IntPtr context);
      [DllImport("user32.dll")] public static extern bool GetCursorPos(out Point point);
      [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
      [DllImport("user32.dll")] public static extern IntPtr WindowFromPoint(Point point);
      [DllImport("user32.dll")] public static extern IntPtr GetAncestor(IntPtr window, uint flags);
      [DllImport("user32.dll")] public static extern void mouse_event(uint flags, uint dx, uint dy, uint data, UIntPtr extraInfo);
    }
'@
    [void][WildboundMouse]::SetThreadDpiAwarenessContext([IntPtr](-4))
    $original = New-Object WildboundMouse+Point
    if (![WildboundMouse]::GetCursorPos([ref]$original)) { throw 'Cannot read the desktop pointer' }
    $pressed = $false
    try {
      ${steps.map(({ x, y, button, target }) => `
        if (![WildboundMouse]::SetCursorPos(${x},${y})) { throw 'Cannot move the desktop pointer' }
        Start-Sleep -Milliseconds 240
        ${target ? `$point = New-Object WildboundMouse+Point
          $point.X = ${x}
          $point.Y = ${y}
          $hit = [WildboundMouse]::GetAncestor([WildboundMouse]::WindowFromPoint($point),2).ToInt64()
          if ($hit -ne ${target}) { throw "Unable to click the test window. Expected ${target}, found $hit" }` : ''}
        ${button === 'down' ? '[WildboundMouse]::mouse_event(2,0,0,0,[UIntPtr]::Zero)\n$pressed = $true' : ''}
        ${button === 'up' ? '[WildboundMouse]::mouse_event(4,0,0,0,[UIntPtr]::Zero)\n$pressed = $false' : ''}
        Start-Sleep -Milliseconds 100
      `).join('\n')}
    } finally {
      if ($pressed) { [WildboundMouse]::mouse_event(4,0,0,0,[UIntPtr]::Zero) }
      [void][WildboundMouse]::SetCursorPos($original.X,$original.Y)
    }
  `;
  try {
    await runPowerShell('powershell.exe', powershellArgs(script), { windowsHide: true, timeout: 15000 });
  } catch (error) {
    throw Error(error.stderr || error.message);
  }
}

function readActorPixel(overlay, actor) {
  const bounds = overlay.getContentBounds();
  return overlay.webContents.executeJavaScript(`(() => {
    const density = devicePixelRatio;
    const canvas = document.querySelector('canvas');
    return canvas.getContext('2d').getImageData(Math.round(${actor.x - bounds.x} * density),
      Math.round(${actor.y - bounds.y - 8} * density), 1, 1).data[3];
  })()`);
}

async function verifyBackgroundActors(window) {
  const area = screen.getDisplayMatching(window.getBounds()).workArea;
  const width = Math.floor(area.width * .54);
  window.setSize(width, Math.min(450, area.height));
  window.show();
  if (!window.isVisible()) showNativeWindow(window.getNativeWindowHandle().readBigUInt64LE());
  window.focus();
  await until(() => window.isVisible() && window.isFocused(),
    `The isolated Wildbound window did not become visible and focused (${window.isVisible()}, ${window.isFocused()})`);
  const exteriorX = window.getBounds().x + window.getBounds().width;
  const stamp = await window.webContents.executeJavaScript(`(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 16;
    canvas.height = 16;
    const context = canvas.getContext('2d');
    context.fillStyle = '#f5c34f';
    context.fillRect(0, 0, 16, 16);
    return canvas.toDataURL();
  })()`);
  await window.webContents.executeJavaScript(`
    globalThis.testDrags = [];
    void desktop.nothingDesktop.onDrag(drag => testDrags.push(drag));
  `);
  const actor = { playerId: 1, controller: true, gripSize: 48, x: exteriorX + 64, y: area.y + 120,
    stamp, anchorX: 8, anchorY: 16, landingAge: 2, height: 1000 };
  const paint = actors => window.webContents.executeJavaScript(`desktop.nothingDesktop.overlay(${JSON.stringify({ actors })})`);
  const findOverlay = () => BrowserWindow.getAllWindows().find(candidate =>
    candidate.isVisible() && candidate.webContents.getURL().endsWith('/wildbound-desktop-overlay.html'));
  let overlay;
  try {
    overlay = await until(async () => {
      const candidate = findOverlay();
      if (!candidate) await paint([actor]);
      return candidate;
    }, 'The desktop actor overlay did not open');
  } catch (error) {
    const candidates = BrowserWindow.getAllWindows().map(candidate => ({
      bounds: candidate.getBounds(), url: candidate.webContents.getURL(), visible: candidate.isVisible(),
    }));
    throw Error(`${error.message}. ${JSON.stringify({ x: actor.x, y: actor.y, area, focused: window.isFocused(), candidates })}`);
  }
  await until(async () => {
    await paint([actor]);
    return readActorPixel(overlay, actor);
  }, 'The focused game did not draw the desktop explorer');
  const peer = startFocusPeer(screen.dipToScreenPoint({ x: exteriorX + 24, y: area.y + 220 }));
  let peerClicks = '', peerErrors = '';
  peer.stdout.on('data', data => { peerClicks += data; });
  peer.stderr.on('data', data => { peerErrors += data; });
  peer.on('error', error => { peerErrors += error.message; });
  try {
    const handle = await until(() => peerClicks.match(/window=(\d+)/)?.[1] || peer.exitCode, 'The separate application did not open a window');
    assert.equal(peer.exitCode, null, peerErrors);
    showNativeWindow(handle);
    await poll();
    const peerWindow = readNativeWindow(handle);
    assert.equal(peerWindow.pid, peer.pid, 'The separate application should own the native window');
    assert.ok(peerWindow.visible && [peer.pid, process.pid].includes(peerWindow.hitPid),
      `The injected click requires an unobscured test window: ${JSON.stringify(peerWindow)}`);
    const peerPoint = { x: peerWindow.x + 70, y: peerWindow.y + 70 };
    for (let attempt = 0; attempt < 2 && !peerClicks.includes('click'); attempt++) {
      await nativeMouse([{ ...peerPoint, button: 'down', target: handle }, { ...peerPoint, button: 'up' }]);
    }
    await until(() => peerClicks.includes('click'),
      () => `A normal click through the overlay did not reach the other application: ${JSON.stringify(readNativeWindow())}`);
    const foreground = readNativeWindow();
    assert.equal(foreground.pid, peer.pid, 'The separate Windows application should own foreground focus');
    const electronBlurReported = !window.isFocused();
    assert.ok(overlay.isVisible() && !overlay.isFocused(), 'The controller explorer stays visible without taking focus');
    const moved = { ...actor, x: actor.x + 35 };
    await paint([moved]);
    await until(() => readActorPixel(overlay, moved), 'The background overlay did not paint the new actor position');
    assert.equal(await readActorPixel(overlay, actor), 0, 'A new background frame clears the prior actor position');
    await overlay.webContents.executeJavaScript(`(() => {
      globalThis.testPointerEvents = [];
      for (const type of ['mousemove', 'pointermove', 'pointerenter', 'pointerleave', 'pointerdown', 'pointerup', 'lostpointercapture']) {
        document.addEventListener(type, event => testPointerEvents.push({
          type, x: event.clientX, y: event.clientY, pointer: event.pointerType, trusted: event.isTrusted,
        }), true);
      }
    })()`);
    const pickup = screen.dipToScreenPoint({ x: moved.x, y: moved.y - 8 });
    const content = window.getContentBounds();
    const destination = { x: content.x + content.width - 70, y: content.y + 180 };
    const drop = screen.dipToScreenPoint(destination);
    await nativeMouse([{ ...pickup, button: 'down', target: overlay.getNativeWindowHandle().readBigUInt64LE() }, drop, { ...drop, button: 'up' }]);
    const drags = await window.webContents.executeJavaScript('testDrags');
    const received = await overlay.webContents.executeJavaScript('testPointerEvents');
    assert.equal(drags[0]?.phase, 'start', `A desktop actor click should start a drag: ${JSON.stringify({ drags, pickup, received })}`);
    assert.ok(drags.some(event => event.phase === 'move'), 'The drag should follow the native mouse after leaving the sprite');
    assert.ok(drags.every(event => event.playerId === actor.playerId), 'Drag messages must identify the grabbed explorer');
    assert.equal(drags.at(-1)?.phase, 'drop', 'Mouse release over Wildbound should send a drop');
    assert.ok(Math.abs(drags.at(-1).x - destination.x) < 2 && Math.abs(drags.at(-1).y - destination.y) < 2,
      'The drop should use desktop coordinates even while the game is blurred');
    const foregroundAfterDrop = readNativeWindow();
    assert.ok(foregroundAfterDrop.pid && foregroundAfterDrop.pid !== process.pid,
      'Dragging the test explorer should leave foreground with another application');
    if (electronBlurReported) {
      await paint([{ ...moved, controller: false }]);
      await until(() => overlay.isDestroyed() || !overlay.isVisible(),
        'Keyboard explorers must remain hidden while another application is focused');
    }
    await paint([]);
    await until(() => overlay.isDestroyed(), 'The overlay did not close after the excursion cleared');
    return { foregroundPeer: true, electronBlurReported, movedActor: true, mouseClickThrough: true, dragPhases: drags.map(event => event.phase),
      foregroundRetainedByAnotherApp: true,
      keyboardHidden: electronBlurReported ? true : null, cleared: true };
  } finally {
    peer.kill();
  }
}

app.whenReady().then(async () => {
  const createWindow = () => {
    const {x,y,width}=screen.getPrimaryDisplay().workArea;
    const window = new BrowserWindow({ x:x+Math.floor((width-840)/2), y:y+24, width:840, height:600, show:false, autoHideMenuBar:true,
      webPreferences: { backgroundThrottling: false, contextIsolation: true, nodeIntegration: false, sandbox: true,
        preload: path.join(source, 'preload.cjs') } });
    window.webContents.setAudioMuted(true);
    return window;
  };
  const loadFixture = window => window.loadURL('data:text/html;charset=utf-8,' +
    encodeURIComponent('<!doctype html><title>Muted Wildbound Nothing validation</title><main>Wildbound Nothing validation</main>'));
  const window = createWindow();
  let wallpaperLoads = 0;
  installWildboundDesktopNothing({ gameWindow: window, BrowserWindow, screen, ipcMain,
    loadNothingWallpaper() {
      wallpaperLoads++;
      return { width: 1, height: 1, bytes: Buffer.from([45, 91, 132, 255]) };
    },
  });
  try {
    await loadFixture(window);
    if (process.argv.includes('--pointer-only')) {
      const background = await verifyBackgroundActors(window);
      const report = JSON.stringify({ failed: 0, mute: window.webContents.isAudioMuted(), background });
      const output = path.join(root, 'test-output', 'nothing-game');
      fs.mkdirSync(output, { recursive: true });
      fs.writeFileSync(path.join(output, 'native-pointer.json'), report + '\n');
      return process.stdout.write(report + '\n', () => app.exit(0));
    }
    const geometry = await window.webContents.executeJavaScript('desktop.nothingDesktop.geometry()');
    assert.ok(geometry?.supported && geometry.displays.length);
    const setAperture = async (holes, hud) => {
      const before = window.getContentBounds();
      const configure = () => window.webContents.executeJavaScript(
        `desktop.nothingDesktop.shape(${JSON.stringify(holes)},${JSON.stringify(hud)})`);
      await configure();
      await poll();
      // Windows can finish placing a hidden window's client area on the first
      // region update. Republish against those settled bounds.
      const after = window.getContentBounds();
      if (Object.keys(after).some(key => before[key] !== after[key])) { await configure(); await poll(); }
    };
    const pixel = (x, y) => {
      const frame = window.getBounds(), content = window.getContentBounds();
      const origin = screen.dipToScreenPoint({ x: frame.x, y: frame.y });
      const point = screen.dipToScreenPoint({ x: content.x + x, y: content.y + y });
      return { x: point.x - origin.x, y: point.y - origin.y };
    };
    await setAperture([[[80,80],[200,80],[200,150],[80,150]]]);
    const frame = window.getBounds();
    const scale = screen.getDisplayMatching(frame).scaleFactor;
    const shaped = verifyWindowsRegion(window, pixel(110, 130),
      { x: Math.round((frame.width - 18) * scale), y: Math.round(14 * scale) },
      [[74,115],[86,115],[194,115],[206,115],[140,74],[140,86],[140,144],[140,156]].map(([x,y]) => pixel(x,y)));
    assert.ok(shaped.type > 0, 'Windows should own a native region after canvas cutout');
    assert.equal(shaped.opening, false, 'Windows should leave the portal opening physically unpainted: ' +
      JSON.stringify({ shaped, pixel: pixel(110, 130), frame, content: window.getContentBounds(), scale }));
    assert.equal(shaped.title, true, 'Windows should keep the normal title area across the scaled window width');
    assert.deepEqual(shaped.edges, [true,false,false,true,true,false,false,true],
      'The native region must follow all four CSS aperture edges at the monitor DPI');
    const bottom = window.getContentBounds().height - 20;
    assert.ok(bottom - 28 > 420, 'Validation window has room for a tall cutout');
    await setAperture([[[80,28],[200,28],[200,bottom],[80,bottom]]]);
    const tall = verifyWindowsRegion(window, pixel(110, bottom - 10), pixel(30, 30));
    assert.ok(tall.type > 0 && !tall.opening && tall.title, 'A tall opening remains shaped without cutting the adjacent game');
    await setAperture([[
      [60,30],[360,30],[360,bottom],[60,bottom],[60,30],
      [145,115],[255,115],[255,220],[145,220],[145,115],[60,30]
    ]]);
    const donut = verifyWindowsRegion(window, pixel(95, 180), pixel(195, 165));
    assert.ok(donut.type > 0 && !donut.opening && donut.title, 'The native window retains the center islet inside the opening');
    const committed = [];
    const setShape = window.setShape.bind(window);
    window.setShape = mask => { committed.push(mask); return setShape(mask); };
    await setAperture([[[80,80],[320,80],[320,150],[80,150]]], [{x:105,y:90,width:50,height:32}]);
    const updatedGeometry = await window.webContents.executeJavaScript('desktop.nothingDesktop.geometry()');
    const protectedHud = verifyWindowsRegion(window, pixel(240, 105), pixel(120, 105));
    const hole = pixel(240, 105), hud = pixel(120, 105);
    const hits = point => committed.map(mask => mask.some(rect => point.x >= rect.x && point.x < rect.x + rect.width &&
      point.y >= rect.y && point.y < rect.y + rect.height));
    assert.ok(protectedHud.type > 0 && !protectedHud.opening && protectedHud.title,
      `The native region keeps HUD pixels while the adjacent aperture remains open: ${JSON.stringify({ protectedHud, scale,
        hole, hud, before: geometry.content, after: updatedGeometry.content, rendererHole: hits(hole), rendererHud: hits(hud) })}`);
    await window.webContents.executeJavaScript('desktop.nothingDesktop.shape([])');
    await poll();
    const restored = verifyWindowsRegion(window, pixel(110, 110), pixel(30, 30));
    assert.ok(restored.type === 0 || restored.opening, 'closed portal must restore the ordinary window');
    const readBackdrop = () => window.webContents.executeJavaScript('desktop.nothingDesktop.backdrop()');
    const backdrop = await readBackdrop();
    assert.deepEqual(backdrop.bounds, window.getContentBounds());
    assert.ok(backdrop.width > 0 && backdrop.height > 0);
    const texels = Buffer.from(backdrop.data, 'base64');
    assert.equal(texels.length, backdrop.width * backdrop.height * 4);
    assert.deepEqual([...texels.subarray(0, 4)], [132, 91, 45, 255], 'Wallpaper data is sampled as RGBA');
    assert.deepEqual(await readBackdrop(), backdrop, 'Matching content bounds reuse the backdrop');
    const oldFrame = window.getBounds();
    window.setBounds({ ...oldFrame, x: oldFrame.x + 11, width: oldFrame.width - 60 });
    await poll();
    const movedBackdrop = await readBackdrop();
    assert.deepEqual(movedBackdrop.bounds, window.getContentBounds());
    assert.notDeepEqual(movedBackdrop.bounds, backdrop.bounds, 'Changed bounds invalidate the cached projection');
    assert.equal(wallpaperLoads, 1, 'Repositioning samples the same local wallpaper');
    assert.equal(BrowserWindow.getAllWindows().length, 1, 'The wallpaper does not add a separate backdrop window');
    const composedScreen = await verifyVisibleOpening(window, setAperture);
    process.stdout.write(JSON.stringify({ failed: 0, mute: window.webContents.isAudioMuted(), displays: geometry.displays.length, composedScreen,
      shaped, tall, donut, protectedHud, restored, backdrop: { rgba: true, cached: true, projectionUpdated: true, separateWindow: false } }) + '\n', () => app.exit(0));
  } catch (error) {
    console.error(error.stack);
    app.exit(1);
  }
});
