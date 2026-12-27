// Immutable offline package manifest derived from the exact published build.
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const versionPattern = /^alphav0\.[1-9]\d{0,4}$/;
function alphaShell(indexHtml, version) {
  if (!versionPattern.test(version)) throw Error('Invalid offline release');
  const target = '../releases/' + version + '/';
  return indexHtml
    .replace('<head>', '<head>\n    <base href="' + target + '">')
    .replace("base-uri 'none'", "base-uri 'self'")
    .replace('data-alpha-url="../../alpha/"', 'data-alpha-url="./"')
    .replace('rel="manifest" href="wildbound.webmanifest"', 'rel="manifest" href="../../alpha/wildbound.webmanifest"');
}
function alphaManifest(manifest, version) {
  const target = '../releases/' + version + '/';
  return {...manifest, icons: manifest.icons.map(icon => ({...icon, src: target + icon.src}))};
}
function generateOfflineRelease(build, version) {
  if (!versionPattern.test(version)) throw Error('Invalid offline release');
  fs.writeFileSync(path.join(build, 'offline-shell.html'), alphaShell(fs.readFileSync(path.join(build, 'index.html'), 'utf8'), version));
  fs.writeFileSync(path.join(build, 'offline.webmanifest'), JSON.stringify(alphaManifest(JSON.parse(fs.readFileSync(path.join(build,'wildbound.webmanifest'))), version),null,2)+'\n');
  const files = [];
  function walk(dir) {
    for (const entry of fs.readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))) {
      const file=path.join(dir,entry.name);
      const rel=path.relative(build,file).split(path.sep).join('/');
      if (rel==='offline-files.json'||rel==='.nojekyll') continue;
      if (rel.startsWith('assets/sfx/dragon2/')) throw Error('Reference-only dragon recordings must not enter offline release');
      if (entry.isDirectory()) walk(file);
      else {
        if (!entry.isFile() || fs.lstatSync(file).nlink < 1) throw Error('Unexpected offline path: '+rel);
        const data=fs.readFileSync(file);
        files.push({path:rel,bytes:data.length,sha256:crypto.createHash('sha256').update(data).digest('hex')});
      }
    }
  }
  walk(build);
  const bytes=files.reduce((sum,f)=>sum+f.bytes,0);
  const manifest={schema:1,version,bytes,files};
  fs.writeFileSync(path.join(build,'offline-files.json'),JSON.stringify(manifest)+'\n');
  return {files:files.length,bytes};
}
function addOfflineSettings(html) {
  const marker=/<\/section>\s*<section id="settings-graphics"/;
  if(!marker.test(html))throw Error('Missing Interface panel for Offline settings');
  return html.replace(marker,`<div id="web-offline" aria-labelledby="offline-label">
            <div id="offline-label" class="field-label">OFFLINE PLAY</div>
            <p class="subtle" data-offline-summary>Checking offline availability…</p>
            <button class="small-button full" type="button" data-offline-download disabled>Download for offline play</button>
            <button class="small-button full" type="button" data-offline-cancel hidden>Cancel download</button>
            <progress aria-label="Offline download progress" hidden max="1" value="0" style="width:100%"></progress>
            <p class="subtle" data-offline-status role="status" aria-live="polite">Download once on Wi-Fi.</p>
          </div>
        </section>
        <section id="settings-graphics"`).replace('</head>','    <script type="module" src="src/web-offline.mjs"></script>\n  </head>');
}
module.exports={alphaShell,alphaManifest,generateOfflineRelease,addOfflineSettings};
