const fs = require('node:fs');
const path = require('node:path');
const {spawnSync} = require('node:child_process');
const root = path.resolve(__dirname, '../..');

// List stable entry points separately from internal implementation folders.
const areas = {
  characters: [['src/animation.mjs', 'src/explorer-outline.mjs', 'src/rendering/characters'], /^(explorer-|player-pose-|scene-reuse|approved-current-art|witch-hat)/],
  reedwatch: [['src/reedwatch-art.mjs', 'src/regions/reedwatch', 'src/regions/sister-temple'], /^(reedwatch|sister-|witch-hat)/],
  cemetery: [['src/cemetery-lighting.mjs', 'src/regions/cemetery'], /^cemetery-/],
  train: [['src/train-world-art.mjs', 'src/rendering/railway', 'src/railway-stream.mjs'], /^(train-|railway-stream)/],
  grass: [['src/grass-field.mjs', 'src/rendering/grass'], /^(grass-|tall-grass)/],
  content: [['authored/rigs.json', 'art/player', 'assets', 'docs/art', 'RIG_WORKFLOW.md'], /^(rig-|approved-current-art|explorer-head)/],
  performance: [['scripts/project/run-desktop.cjs','scripts/gameplay-fps.cjs', 'scripts/paint-lab.cjs','tests/compare-moving-cast.cjs','tests/summarize-gameplay.cjs'], /^(scene-reuse|cemetery-culling|explorer-outline|grass-batches|railway-stream|shoreline-work)/],
};
function select(name) {
  if (!Object.hasOwn(areas,name)) throw Error('Choose an area from '+Object.keys(areas).join(', '));
  const [paths, pattern] = areas[name];
  const tests = fs.readdirSync(path.join(root,'tests')).filter(f=>f.endsWith('.test.mjs') && pattern.test(f)).sort().map(f=>'tests/'+f);
  if (!tests.length) throw Error('No tests for '+name);
  return {paths, tests};
}
if (require.main === module) {
  const args = process.argv.slice(2);
  const run = args[0] === '--test';
  if (run) args.shift();
  if (run && !args.length) throw Error('Pass an area to test. Run npm run project for choices.');
  const files = new Set();
  for (const name of args.length ? args : Object.keys(areas)) {
    const {paths,tests} = select(name);
    console.log(name+' ('+tests.length+' test files)\n  '+paths.join('\n  '));
    if (args.length && !run) console.log('  '+tests.join('\n  '));
    for (const test of tests) files.add(test);
  }
  if (run) {
    const result = spawnSync(process.execPath,['--test',...files],{cwd:root,stdio:'inherit'});
    if (result.error) throw result.error;
    process.exitCode = result.status ?? 1;
  }
}
module.exports = {areas,select,root};
