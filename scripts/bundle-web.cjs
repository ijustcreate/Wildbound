const fs = require('node:fs/promises');
const path = require('node:path');
const esbuild = require('esbuild');

const entries = [
  'app.mjs',
  'src/railway-stream-worker.mjs',
  'src/wildbound-world-worker.mjs',
  'src/wildbound-chess-worker.mjs',
];
const stylesheetTag = /<link rel="stylesheet" href="(src\/[^"]+\.css)"\s*\/?>/g;

async function bundleWeb(root, output, html) {
  const styles = [...html.matchAll(stylesheetTag)].map(([, file]) => file);
  if (!styles.length) throw new Error('Missing Wildbound stylesheets');
  const options = {absWorkingDir: root, bundle: true, target: 'safari16.4', logLevel: 'warning'};
  await Promise.all([
    ...entries.map(entry => esbuild.build({
      ...options,
      entryPoints: [entry],
      outfile: path.join(output, entry),
      format: 'esm',
      minify: true,
      keepNames: true,
      plugins: [{
        name: 'wildbound-module-urls',
        setup(build) {
          build.onLoad({filter: /\.mjs$/}, async ({path: filename}) => {
            const contents = await fs.readFile(filename, 'utf8');
            if (!contents.includes('import.meta.url')) return;
            const moduleUrl = path.relative(path.join(root, path.dirname(entry)), filename).split(path.sep).join('/');
            return {
              contents: contents.replaceAll('import.meta.url', `new URL(${JSON.stringify('./' + moduleUrl)}, import.meta.url).href`),
              resolveDir: path.dirname(filename),
            };
          });
        },
      }],
    })),
    esbuild.build({
      ...options,
      stdin: {
        contents: styles.map(file => `@import ${JSON.stringify('./' + file)};`).join('\n'),
        loader: 'css',
        resolveDir: root,
      },
      outfile: path.join(output, 'src', 'wildbound.css'),
      plugins: [{
        name: 'wildbound-style-assets',
        setup(build) {
          // All CSS files are siblings of the generated sheet. Keep their asset URLs.
          build.onResolve({filter: /.*/}, args => args.kind === 'url-token'
            ? {path: args.path, external: true}
            : undefined);
        },
      }],
    }),
  ]);
  let first = true;
  return html.replace(stylesheetTag, () => {
    if (!first) return '';
    first = false;
    return '<link rel="stylesheet" href="src/wildbound.css">';
  });
}

module.exports = {bundleWeb};
