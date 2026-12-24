// Run against a checkout of gh-pages. Existing snapshots are never overwritten.
const fs = require('node:fs'), path = require('node:path');
const [pagesArg, buildArg] = process.argv.slice(2);
if (!pagesArg || !buildArg) throw Error('Usage: node scripts/assemble-web-pages.cjs <gh-pages checkout> <web build>');
const pages = path.resolve(pagesArg), build = path.resolve(buildArg);
const metadata = JSON.parse(fs.readFileSync(path.join(build, 'web-build.json')));
if (!require('./build-version.cjs').alphaNumber(metadata.version)) throw Error('Expected a numbered alpha web release.');
const original = path.join(pages, 'original');
if (!fs.existsSync(original)) {
  fs.mkdirSync(original);
  for (const entry of ['index.html', 'app.mjs', 'src', 'assets', 'authored']) {
    fs.cpSync(path.join(pages, entry), path.join(original, entry), {recursive: true});
  }
}
const release = path.join(pages, 'releases', metadata.version);
if (fs.existsSync(release)) throw Error('Preserving existing release: ' + release);
fs.cpSync(build, release, {recursive: true});
const root = path.resolve(__dirname, '..');
const chooser = fs.readFileSync(path.join(root, 'docs/web-index.html'), 'utf8');
fs.writeFileSync(path.join(pages, 'index.html'), chooser.replaceAll('{{version}}', metadata.version));
const target = `../releases/${metadata.version}/`;
const redirect = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta http-equiv="refresh" content="0;url=${target}"><title>Play Wildbound ${metadata.version}</title><a href="${target}">Play Wildbound ${metadata.version}</a></html>`;
const latest = path.join(pages, 'latest');
fs.mkdirSync(latest, {recursive: true});
fs.writeFileSync(path.join(latest, 'index.html'), redirect);

// Alpha stays inside one install scope while asset URLs point to the immutable snapshot.
const alpha = path.join(pages, 'alpha');
fs.mkdirSync(alpha, {recursive: true});
const alphaHtml = fs.readFileSync(path.join(build, 'index.html'), 'utf8')
  .replace('<head>', '<head>\n    <base href="' + target + '">')
  .replace("base-uri 'none'", "base-uri 'self'")
  .replace('data-alpha-url="../../alpha/"', 'data-alpha-url="./"')
  .replace('rel="manifest" href="wildbound.webmanifest"', 'rel="manifest" href="../../alpha/wildbound.webmanifest"');
const alphaManifest = JSON.parse(fs.readFileSync(path.join(build, 'wildbound.webmanifest')));
alphaManifest.icons = alphaManifest.icons.map(icon => ({...icon, src: target + icon.src}));
fs.writeFileSync(path.join(alpha, 'index.html'), alphaHtml);
fs.writeFileSync(path.join(alpha, 'wildbound.webmanifest'), JSON.stringify(alphaManifest, null, 2) + '\n');
fs.copyFileSync(path.join(build, 'web-build.json'), path.join(alpha, 'web-build.json'));
// The stable offline shell is generated from the exact same release HTML and
// manifest; publish it verbatim so foreground download and online launch agree.
if (fs.existsSync(path.join(build,'offline-files.json'))) {
  fs.copyFileSync(path.join(build,'offline-shell.html'),path.join(alpha,'index.html'));
  fs.copyFileSync(path.join(build,'offline.webmanifest'),path.join(alpha,'wildbound.webmanifest'));
  fs.copyFileSync(path.join(build,'src/offline-worker.js'),path.join(pages,'offline-worker.js'));
}
const feedback = path.join(pages, 'feedback');
fs.mkdirSync(feedback,{recursive:true});
const feedbackPage=fs.readFileSync(path.join(root,'docs/web-feedback.html'),'utf8');
fs.writeFileSync(path.join(feedback,'index.html'),feedbackPage.replaceAll('{{version}}',metadata.version));
fs.writeFileSync(path.join(pages, '.nojekyll'), '');
console.log(JSON.stringify({pages, original, release, metadata}, null, 2));
