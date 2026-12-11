const { alphaNumber, parseVersion, compareVersions } = require('./scripts/build-version.cjs');
const fs=require('node:fs');
const path=require('node:path');

const alphaBuild = parseVersion('1.2.345');
const alphaName = 'Wildbound (alpha_v0.1)';
const defaultIcon = 'golden-spiral';

const defaultIconPath=`desktop-icons/${defaultIcon}.ico`;
const iconPreferenceFile=appData=>appData&&path.join(appData,'wildbound-desktop-icon.txt');
function selectedBuildIcon(root,appData=process.env.APPDATA) {
  const file=iconPreferenceFile(appData);
  const name=file&&fs.existsSync(file)?fs.readFileSync(file,'utf8').trim():'';
  const icon=`desktop-icons/${name}.ico`;
  return /^[a-z0-9-]+$/.test(name)&&fs.existsSync(path.join(root,'assets',icon))?icon:defaultIconPath;
}
function desktopRelease(version,iconOverride) {
  const build = parseVersion(version);
  if(alphaNumber(version))return {name:`Wildbound (${version})`,icon:iconOverride||defaultIconPath,shortcutName:`Wildbound (${version})`};
  const alpha = build && compareVersions(build, alphaBuild) >= 0;
  const name = alpha ? alphaName : null;
  const icon = defaultIconPath;
  const shortcutName = alpha ? `${name} [${version}]` : `Wildbound Worlds (${version})`;
  return { name, icon, shortcutName };
}

module.exports = { desktopRelease, defaultIcon, iconPreferenceFile, selectedBuildIcon };
