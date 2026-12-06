const fs = require('node:fs');
const path = require('node:path');
const { desktopRelease, defaultIcon, iconPreferenceFile } = require('./desktop-release.cjs');

const icons = Object.entries({
  'leaf-w': 'Leaf W', 'infinity-crest': 'Infinity Crest', 'vine-infinity': 'Vine Infinity',
  'golden-beacon': 'Golden Beacon', 'golden-spiral': 'Golden Spiral', 'moss-portal': 'Moss Portal',
  'forest-beacon': 'Forest Beacon', 'stone-w': 'Stone W', 'moss-spiral': 'Moss Spiral',
  diamond: 'Diamond', 'floating-diamond': 'Floating Diamond', 'moss-diamond': 'Moss Diamond',
  'bubble-diamond': 'Bubble Diamond', 'laurel-diamond': 'Laurel Diamond', 'forest-door': 'Forest Door',
  'moon-infinity': 'Moon Infinity', 'portal-tree': 'Portal Tree', 'moon-w': 'Moon W',
  'fern-diamond': 'Fern Diamond', 'infinity-tree': 'Infinity Tree', 'emerald-spiral': 'Emerald Spiral',
  'tall-diamond': 'Tall Diamond', 'infinity-medallion': 'Infinity Medallion',
  'moon-medallion': 'Moon Medallion', 'vine-diamond': 'Vine Diamond', 'portal-w': 'Portal W',
  'reflected-infinity': 'Reflected Infinity', 'emerald-w': 'Emerald W',
}).map(([id, label]) => ({ id, label }));

function samePath(left, right) {
  return !!left && !!right && path.resolve(left).toLowerCase() === path.resolve(right).toLowerCase();
}

function desktopShortcutIcons({ version, exe, appPath, desktop, shell, appData=null }) {
  const release = desktopRelease(version);
  const buildFolder = path.dirname(exe);
  const root = path.resolve(buildFolder, '../../..');
  const relativeBuild = path.join('dist', version, 'Wildbound-win32-x64');
  const launcher = path.join(root, 'Play Wildbound.cmd');
  if (!release.name || !samePath(exe, path.join(root, relativeBuild, 'Wildbound.exe')) ||
      !samePath(appPath, path.join(buildFolder, 'resources', 'app')) || !fs.existsSync(launcher)) return null;

  const shortcut = path.join(desktop, release.shortcutName + '.lnk');
  const args = `-BuildDirectory "${relativeBuild}"`;
  const iconPath = id => path.join(appPath, 'assets', 'desktop-icons', id + '.ico');
  const readShortcut = () => {
    if (!fs.existsSync(shortcut)) return null;
    const link = shell.readShortcutLink(shortcut);
    if (!samePath(link.target, launcher) || link.args !== args) {
      throw Error('The desktop shortcut points to a different launcher or build.');
    }
    return link;
  };

  return {
    list() {
      const link = readShortcut();
      const active = link ? icons.find(({ id }) => link.iconIndex === 0 && samePath(link.icon, iconPath(id)))?.id : defaultIcon;
      return { icons, active, defaultIcon };
    },
    apply(id) {
      if (!icons.some(icon => icon.id === id)) throw Error('Unknown desktop icon.');
      const icon = iconPath(id);
      if (!fs.existsSync(icon)) throw Error('This desktop icon is missing from the game package.');
      const link = readShortcut();
      const updates = { icon, iconIndex: 0 };
      const details = link ? updates : {
        ...updates, target: launcher, args, cwd: root,
        description: `${release.name} - desktop build ${version}`,
      };
      if (!shell.writeShortcutLink(shortcut, link ? 'update' : 'create', details)) {
        throw Error('Windows could not save the desktop shortcut.');
      }
      const preference=iconPreferenceFile(appData);
      if(preference)fs.writeFileSync(preference,id+'\n');
      return id;
    },
  };
}

function registerShortcutIconHandlers(ipcMain, webContents, icons) {
  const handle = (channel, action) => ipcMain.handle(channel, (event, id) => {
    if (event.sender !== webContents || event.senderFrame !== webContents.mainFrame) {
      return { error: 'This window cannot edit the desktop shortcut.' };
    }
    try { return { value: action(id) }; }
    catch (error) { return { error: error.message }; }
  });
  handle('shortcut-icons-list', icons.list);
  handle('shortcut-icons-apply', icons.apply);
}

module.exports = { desktopShortcutIcons, registerShortcutIconHandlers };
