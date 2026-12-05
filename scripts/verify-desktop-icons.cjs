const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { app, BrowserWindow, ipcMain, shell } = require('electron');
const { desktopRelease } = require('../desktop-release.cjs');
const { desktopShortcutIcons, registerShortcutIconHandlers } = require('../desktop-shortcut-icons.cjs');

const root = path.resolve(__dirname, '..');
const output = path.join(root, 'test-output');
fs.mkdirSync(output, { recursive: true });
const fixture = fs.mkdtempSync(path.join(output, 'desktop-icons-'));
const version = '1.2.345';
const release = desktopRelease(version);
const build = path.join(fixture, 'dist', version, 'Wildbound-win32-x64');
const appPath = path.join(build, 'resources', 'app');
const desktop = path.join(fixture, 'Desktop');
const exe = path.join(build, 'Wildbound.exe');
const shortcut = path.join(desktop, release.shortcutName + '.lnk');
const launcher = path.join(fixture, 'Play Wildbound.cmd');
app.disableHardwareAcceleration();
app.setPath('userData', path.join(fixture, 'profile'));

function createShortcut() {
  execFileSync('powershell.exe', [
    '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(fixture, 'scripts', 'create-desktop-shortcut.ps1'),
    '-DesktopPath', desktop, '-BuildDirectory', build,
  ]);
}

app.whenReady().then(async () => {
  assert.equal(desktopRelease('1.2.344').icon, 'desktop-icons/golden-spiral.ico');
  assert.equal(desktopRelease('1.2.344').name, null);
  assert.equal(release.name, 'Wildbound (alpha_v0.1)');
  assert.equal(release.icon, 'desktop-icons/golden-spiral.ico');
  assert.equal(desktopRelease('1.2.346').name, release.name);
  const sourceCommit = '1'.repeat(40);
  fs.mkdirSync(path.join(fixture, '.git'));
  fs.writeFileSync(path.join(fixture, '.git', 'HEAD'), sourceCommit);
  fs.mkdirSync(path.join(fixture, 'scripts'));
  for (const script of ['create-desktop-shortcut.ps1', 'desktop-build.ps1', 'checkout-identity.ps1']) {
    fs.copyFileSync(path.join(root, 'scripts', script), path.join(fixture, 'scripts', script));
  }
  fs.writeFileSync(launcher, '');
  fs.cpSync(path.join(root, 'assets', 'desktop-icons'), path.join(appPath, 'assets', 'desktop-icons'), { recursive: true });
  fs.writeFileSync(exe, '');
  fs.writeFileSync(path.join(build, 'wildbound-build.json'), JSON.stringify({
    version, sourceCommit, preview: false, shortcutName: release.shortcutName, shortcutIcon: release.icon,
  }));
  createShortcut();
  const original = shell.readShortcutLink(shortcut);
  assert.equal(original.target, launcher);
  assert.equal(original.args, `-BuildDirectory "${path.relative(fixture, build)}"`);
  assert.equal(original.icon, path.join(appPath, 'assets', 'desktop-icons', 'golden-spiral.ico'));

  const icons = desktopShortcutIcons({ version, exe, appPath, desktop, shell });
  assert.equal(icons.list().active, 'golden-spiral');
  assert.throws(() => icons.apply('../wildbound-icon'), /Unknown desktop icon/);
  for (const { id } of icons.list().icons) {
    const icon = fs.readFileSync(path.join(appPath, 'assets', 'desktop-icons', id + '.ico'));
    assert.equal(icon.readUInt16LE(2), 1);
    assert.equal(icon.readUInt16LE(4), 10);
  }
  const win = new BrowserWindow({
    width: 1000, height: 700, show: false,
    webPreferences: {
      preload: path.join(root, 'preload.cjs'), additionalArguments: ['--wildbound-shortcut-icons', '--wildbound-test'],
      offscreen: true, backgroundThrottling: false,
    },
  });
  win.webContents.setAudioMuted(true);
  win.webContents.on('console-message', event => {
    if (event.level === 'error') console.error(event.message);
  });
  registerShortcutIconHandlers(ipcMain, win.webContents, icons);
  for (const channel of ['project-rigs-load', 'profiles-load', 'session-load', 'house-designs-load',
    'location-designs-load', 'live-edits-load', 'worlds-list', 'world-packs-list', 'wildbound-nothing:geometry']) {
    ipcMain.handle(channel, () => null);
  }
  await win.loadFile(path.join(root, 'index.html'));
  const result = await win.webContents.executeJavaScript(`(async () => {
    await window.wildboundBoot.ready;
    const assert = (condition, message) => { if (!condition) throw Error(message); };
    assert(!window.wildboundBoot.error, window.wildboundBoot.error);
    async function waitFor(check, message = 'Shortcut picker timed out') {
      for (let i = 0; i < 120; i++) {
        if (check()) return;
        await new Promise(resolve => setTimeout(resolve, 25));
      }
      throw Error(message);
    }
    document.getElementById('settings-button').click();
    const trigger = document.getElementById('desktop-icon-open');
    const picker = document.getElementById('desktop-icon-picker');
    const active = () => picker.querySelector('[aria-pressed="true"]');
    assert(!trigger.hidden, 'Settings action is visible');
    trigger.click();
    await waitFor(() => active());
    assert(picker.open, 'Icon picker opens');
    assert(picker.querySelectorAll('.desktop-icon-grid button').length === 28, 'Every icon is selectable');
    await Promise.all(Array.from(picker.querySelectorAll('img'), img => img.decode()));
    assert(active().dataset.icon === 'golden-spiral', 'Golden Spiral starts selected');
    const initial = document.activeElement;
    initial.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    assert(document.activeElement !== initial, 'Arrow keys move through the icon grid');
    const tile = picker.querySelector('[data-icon="moon-w"]');
    tile.click();
    await waitFor(() => active() === tile);
    picker.querySelector('footer button').click();
    await waitFor(() => document.activeElement === trigger);
    assert(!picker.open && document.getElementById('settings-dialog').open, 'Done returns focus to Camp Settings');
    trigger.click();
    await waitFor(() => active() === picker.querySelector('[data-icon="moon-w"]') && active());
    const box = picker.getBoundingClientRect();
    assert(box.top >= 0 && box.bottom <= innerHeight && box.left >= 0 && box.right <= innerWidth, 'Picker fits the window');
    const settings = document.getElementById('settings-dialog');
    const pad = {
      id: 'Xbox Wireless Controller', index: 0, connected: true, mapping: 'standard',
      axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
    };
    Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [pad] });
    async function press(index, check) {
      pad.buttons[index].pressed = true;
      await waitFor(check, 'Controller button ' + index + ' timed out at ' + document.activeElement?.outerHTML);
      pad.buttons[index].pressed = false;
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    }
    settings.dataset.ownerDevice = picker.dataset.ownerDevice = 'pad:0';
    await press(15, () => document.activeElement?.dataset.icon === 'fern-diamond');
    await press(1, () => !picker.open);
    assert(settings.open, 'Controller Back closes only the picker');
    await waitFor(() => document.activeElement === trigger);
    await press(0, () => picker.open && active()?.dataset.icon === 'moon-w');
    assert((await window.desktop.shortcutIcons.apply('../wildbound-icon')).error === 'Unknown desktop icon.',
      'The native bridge rejects unknown icons');
    return { width: innerWidth, height: innerHeight, active: active().dataset.icon };
  })()`);
  const updated = shell.readShortcutLink(shortcut);
  assert.deepEqual(updated, { ...original, icon: path.join(appPath, 'assets', 'desktop-icons', 'moon-w.ico') });
  createShortcut();
  assert.equal(icons.list().active, 'moon-w');
  shell.writeShortcutLink(shortcut, 'update', { args: '--wrong-build' });
  assert.throws(() => icons.apply('golden-spiral'), /different launcher or build/);
  assert.equal(shell.readShortcutLink(shortcut).args, '--wrong-build');
  fs.unlinkSync(shortcut);
  assert.equal(icons.apply('golden-spiral'), 'golden-spiral');
  assert.equal(shell.readShortcutLink(shortcut).args, original.args);
  const screenshot = await win.webContents.capturePage();
  fs.writeFileSync(path.join(fixture, 'picker.png'), screenshot.toPNG());
  console.log(JSON.stringify({ ...result, shortcut, screenshot: path.join(fixture, 'picker.png') }));
  app.exit(0);
}).catch(error => {
  console.error(error);
  app.exit(1);
});
