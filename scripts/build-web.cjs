const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const {checkSyntax} = require('./check-syntax.cjs');
const { reserveBuildVersion } = require('./build-version.cjs');
const { bundleWeb } = require('./bundle-web.cjs');
const {addOfflineSettings,generateOfflineRelease}=require('./offline-release.cjs');
const {selectedBuildIcon}=require('../desktop-release.cjs');
const root = path.resolve(__dirname, '..');
// Publish only game files. Never include desktop saves, credentials, or tooling.
checkSyntax(root);
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
const sourceVersion = require('../package.json').version;
const sourceCommit = git('rev-parse', 'HEAD');
const sourceDirty = Boolean(git('status', '--porcelain'));
const version = reserveBuildVersion(root, sourceVersion);
const output = path.join(root, 'dist', 'web-' + version);
fs.mkdirSync(path.dirname(output), { recursive: true });
fs.mkdirSync(output);
const webIndex = path.join(output, 'index.html');
const iconSource='assets/'+selectedBuildIcon(root).replace(/\.ico$/,'.png');
const png=fs.readFileSync(path.join(root,iconSource));
const homeIcon = {src:iconSource, sizes:`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`, type:'image/png'};
const feedbackOrigin = 'https://wildbound-playtest-feedback.felix13.chatgpt.site';
const versioned = process.argv.includes('--versioned');
const updateMeta = versioned
  ? '\n    <meta name="wildbound-web-build" content="' + version + '" data-alpha-url="../../alpha/">'
  : '';
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8')
  .replace('initial-scale=1, viewport-fit=cover', 'initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover')
  .replace('assets/wildbound-icon.png',homeIcon.src)
  .replace('<head>', `<head>\n    <script src="src/web-storage.js"></script>\n    <meta name="wildbound-playtest-feedback" content="${feedbackOrigin}/api/feedback" data-version="${version}">${updateMeta}`)
  .replace('</head>', `  <link rel="manifest" href="wildbound.webmanifest">\n    <link rel="apple-touch-icon" sizes="${homeIcon.sizes}" href="${homeIcon.src}">\n    <meta name="apple-mobile-web-app-capable" content="yes">\n    <meta name="apple-mobile-web-app-title" content="Wildbound">\n  </head>`)
  .replace("connect-src 'self';", `connect-src 'self' ${feedbackOrigin};`)
  .replace(/(<title>[^<]*)(<\/title>)/, (_, title, close) => title + ' \u00b7 ' + version + close);
fs.writeFileSync(path.join(output, 'wildbound.webmanifest'), JSON.stringify({
  name: 'Wildbound',
  short_name: 'Wildbound',
  start_url: './',
  scope: './',
  display: 'standalone',
  orientation: 'any',
  theme_color: '#142820',
  background_color: '#142820',
  icons: [homeIcon],
}, null, 2) + '\n');
const excludedReferenceSoundFolder=path.join(root,'assets','sfx','dragon2');
for (const folder of ['src', 'assets', 'worlds', 'vendor/claude-pxl']) fs.cpSync(path.join(root, folder), path.join(output, folder), {recursive: true,filter:source=>source!==excludedReferenceSoundFolder&&!source.startsWith(excludedReferenceSoundFolder+path.sep)});
fs.mkdirSync(path.join(output, 'authored'));
if (fs.existsSync(path.join(root, 'authored', 'rigs.json'))) fs.copyFileSync(path.join(root, 'authored', 'rigs.json'), path.join(output, 'authored', 'rigs.json'));
fs.writeFileSync(path.join(output, '.nojekyll'), '');
bundleWeb(root, output, versioned ? addOfflineSettings(html) : html).then(bundledHtml => {
  if (git('rev-parse', 'HEAD') !== sourceCommit) throw Error('The checkout commit changed during packaging. Rebuild from the intended revision.');
  fs.writeFileSync(webIndex, bundledHtml);
  const manifest = {
    version,
    sourceVersion,
    sourceCommit,
    sourceDirty: sourceDirty || Boolean(git('status', '--porcelain')),
    builtAt: new Date().toISOString(),
    path: versioned ? `releases/${version}/` : null,
  };
  fs.writeFileSync(path.join(output, 'web-build.json'), JSON.stringify(manifest, null, 2) + '\n');
  if(versioned) console.log('Offline release',generateOfflineRelease(output,version));
  console.log(output);
}).catch(error => {
  console.error(error);
  process.exitCode = 1;
});
