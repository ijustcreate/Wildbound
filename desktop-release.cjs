const { parseVersion, compareVersions } = require('./scripts/build-version.cjs');

const alphaBuild = parseVersion('1.2.345');
const alphaName = 'Wildbound (alpha_v0.1)';
const defaultIcon = 'golden-spiral';

function desktopRelease(version) {
  const build = parseVersion(version);
  const alpha = build && compareVersions(build, alphaBuild) >= 0;
  const name = alpha ? alphaName : null;
  const icon = `desktop-icons/${defaultIcon}.ico`;
  const shortcutName = alpha ? `${name} [${version}]` : `Wildbound Worlds (${version})`;
  return { name, icon, shortcutName };
}

module.exports = { desktopRelease, defaultIcon };
