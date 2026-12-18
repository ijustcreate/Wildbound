const { packager } = require("@electron/packager");
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { alphaNumber, reserveBuildVersion } = require('./build-version.cjs');
const { desktopRelease, selectedBuildIcon } = require('../desktop-release.cjs');
const root = path.resolve(__dirname, '..');
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();

async function buildDesktop() {
  require('./check-syntax.cjs').checkSyntax(root);
  const sourceVersion = require('../package.json').version;
  const sourceCommit = git('rev-parse', 'HEAD');
  const sourceDirty = Boolean(git('status', '--porcelain'));
  const preview = process.argv.includes('--preview');
  const prepareStock=process.argv.includes('--prepare-stock-rig');
  const bundleTerrain=process.argv.includes('--bundle-terrain')&&require('./project/bundle-terrain.cjs');
  const version = reserveBuildVersion(root, sourceVersion);
  const release = desktopRelease(version,selectedBuildIcon(root));
  const packages = await packager({
    tmpdir: fs.mkdtempSync(path.join(os.tmpdir(), 'wildbound-worlds-package-')),
    dir: root,
    out: path.join(root, 'dist', version),
    appVersion: `0.${alphaNumber(version)}.0`,
    name: 'Wildbound',
    icon: path.join(root, 'assets', release.icon),
    ...(release.name && { win32metadata: { ProductName: release.name, FileDescription: release.name } }),
    platform: 'win32',
    arch: 'x64',
    // The renderer imports app.mjs through Electron's file:// module loader.
    asar: false,
    overwrite: false,
    // Stage production packages from npm or pnpm without the packager's pruning step.
    prune: false,
    afterCopy: [({ buildPath }) => require('./copy-runtime-dependencies.cjs')(root, buildPath)],
    ignore: [
      /^\/atlas\/review(?:\/|$)/,
      /^\/(?:art-audit|shield-review|sword-review)(?:\/|$)/,
      /^\/feedback\/node_modules/,
      /^\/\.migration-backups(?:\/|$)/,
      /^\/node_modules/,
      /^\/Progress pictures/,
      /^\/docs/,
      /^\/public/,
      /^\/\.openai/,
      /^\/drizzle/,
      /^\/db/,
      /^\/design/,
      /^\/scripts\/(upgrade|integrate|extract|fix|finish|optimize|polish|cleanup)/,
      /^\/\.tools/,
      /^\/test-output/,
      /^\/(?:output|tmp)(?:\/|$)/,
      /^\/server-data/,
      /^\/server-config\.local\.json/,
      /\.log$/,
      /\.(?:bak|tmp)$/i,
      /^\/assets\/shore-goblin\/source/,
      /^\/assets\/(?:spider|boar|elephant)-wow\//,
      /^\/art\/player\/detail-native-v[234]/,
      /^\/tests/,
      /^\/dist/,
      /^\/\.git/,
    ],
  });
  if (git('rev-parse', 'HEAD') !== sourceCommit) {
    throw Error('The checkout commit changed during packaging. Rebuild from the intended revision.');
  }
  const build = {
    version,
    sourceVersion,
    sourceCommit,
    sourceDirty: sourceDirty || Boolean(git('status', '--porcelain')),
    builtAt: new Date().toISOString(),
    preview,
    ...(prepareStock&&{preparedStockRig:true}),
    ...(bundleTerrain&&{terrainBundle:true}),
    shortcutIcon: release.icon,
    ...(release.name && { releaseName: release.name, shortcutName: release.shortcutName }),
  };
  for (const packageDir of packages) {
    if(prepareStock){
      const app=path.join(packageDir,'resources','app');
      await require('./project/prepare-stock-rig.cjs').prepareStockRig(app);
    }
    if(bundleTerrain){
      // Package the staged files, never a newer version of the working tree.
      // Keep the unbundled worker available for the paired integrity check.
      const app=path.join(packageDir,'resources','app');
      const stream=path.join(app,'src','railway-stream.mjs');
      const original=fs.readFileSync(stream,'utf8');
      const bundled=original.replace("new URL('./railway-stream-worker.mjs',","new URL('./prepared-terrain/worker.mjs',");
      if(original===bundled)throw Error('Cannot locate the terrain worker entry point.');
      await bundleTerrain(app,path.join(app,'src','prepared-terrain','worker.mjs'),true);
      fs.writeFileSync(stream,bundled);
    }
    const runtimePackage=path.join(packageDir,'resources','app','package.json');
    const runtimeMetadata=JSON.parse(fs.readFileSync(runtimePackage,'utf8'));
    fs.writeFileSync(runtimePackage,JSON.stringify({...runtimeMetadata,version},null,2)+'\n');
    const manifest = path.join(packageDir, 'wildbound-build.json');
    fs.writeFileSync(manifest + '.tmp', JSON.stringify(build, null, 2) + '\n');
    fs.renameSync(manifest + '.tmp', manifest);
    console.log(`Packaged ${packageDir} from ${sourceCommit.slice(0, 12)}${build.sourceDirty ? ' (modified source)' : ''}`);
  }
}

buildDesktop().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
