const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const {SourceTextModule} = require('node:vm');
const {findPackageJSON} = require('node:module');
const {pathToFileURL} = require('node:url');
function checkSyntax(root = path.resolve(__dirname, '..')) {
  const files = [];
  function collect(directory, recursive) {
    for (const entry of fs.readdirSync(directory, {withFileTypes: true})) {
      const file = path.join(directory, entry.name);
      if (entry.isDirectory() && recursive) collect(file, true);
      else if (entry.isFile() && /\.(?:mjs|cjs|js)$/.test(entry.name)) files.push(file);
    }
  }
  collect(root, false);
  collect(path.join(root, 'src'), true);
  if (fs.existsSync(path.join(root, 'server'))) collect(path.join(root, 'server'), true);
  // With --experimental-vm-modules V8 can parse module sources without
  // evaluating or linking them, avoiding a Node startup per renderer file.
  const types = new Map();
  function isModule(file) {
    if (file.endsWith('.mjs')) return true;
    if (!file.endsWith('.js') || !findPackageJSON) return false;
    const manifest = findPackageJSON(pathToFileURL(file));
    if (!manifest) return false;
    if (!types.has(manifest)) types.set(manifest, JSON.parse(fs.readFileSync(manifest,'utf8')).type);
    return types.get(manifest) === 'module';
  }
  const known = new Set(files);
  let imports = 0;
  for (const file of files) {
    if (SourceTextModule && isModule(file)) {
      try {
        const mod = new SourceTextModule(fs.readFileSync(file, 'utf8'), {identifier:file});
        for (const spec of mod.dependencySpecifiers) {
          if (!spec.startsWith('.')) continue;
          const target = path.resolve(path.dirname(file),spec.split(/[?#]/)[0]);
          if (!known.has(target) && (!fs.existsSync(target) ||
              path.relative(root,target).split(path.sep).reduce((dir,part) =>
                dir && fs.readdirSync(dir).includes(part) ? path.join(dir,part) : null,root) === null))
            throw Error('Missing or mis-cased import '+spec);
          imports++;
        }
      } catch (error) {
        throw new Error(`Syntax check failed in ${file}: ${error.message}`, {cause:error});
      }
    } else execFileSync(process.execPath, ['--check', file], {stdio: 'inherit'});
  }
  console.log(`Syntax checked ${files.length} runtime files.`);
  if (SourceTextModule) console.log(`Checked ${imports} relative static imports.`);
}
module.exports = {checkSyntax};
if (require.main === module) checkSyntax();
