const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const {bundleWeb}=require('./bundle-web.cjs');
const root=path.resolve(__dirname,'..');
const opt=(name)=>{let i=process.argv.indexOf(name);return i<0?null:process.argv[i+1]};
const output=path.resolve(opt('--output')||path.join(root,'dist','handheld-h700-alpha1'));
const runtime=opt('--runtime')&&path.resolve(opt('--runtime'));
const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim();
const sourceCommit=git('rev-parse','HEAD');
const sourceBranch=git('branch','--show-current');
const sourceDirty=!!git('status','--porcelain');
const sha=(file)=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const expected='3dfce1d53957e387169d9b4a56f59a88d655ecfc21b08fa1be83d5f18c378a84';
if(!sourceBranch.startsWith('wildbound-handheld/'))throw Error('Build only from isolated wildbound-handheld/* branch');
if(!runtime||!fs.existsSync(runtime)||sha(runtime)!==expected)throw Error('Pass checksummed upstream retsurf-portmaster.zip as --runtime');
if(fs.existsSync(output))throw Error('New output directory required (existing builds/saves untouched): '+output);
const apps=path.join(output,'Roms','APPS');const app=path.join(apps,'WildboundHandheld');const game=path.join(app,'wildbound-handheld');
fs.mkdirSync(game,{recursive:true});
const reference=path.join(root,'assets','sfx','dragon2');
for(const folder of ['src','assets','worlds','vendor/claude-pxl']){
 const source=path.join(root,folder);fs.cpSync(source,path.join(game,folder),{recursive:true,filter:s=>s!==reference&&!s.startsWith(reference+path.sep)});
}
fs.mkdirSync(path.join(game,'authored'));
if(fs.existsSync(path.join(root,'authored','rigs.json')))fs.copyFileSync(path.join(root,'authored','rigs.json'),path.join(game,'authored','rigs.json'));
const handheld=path.join(root,'handheld');
for(const file of ['controller-check.html','controller-check.css','controller-check.js'])fs.copyFileSync(path.join(handheld,file),path.join(game,file));
for(const file of ['launch.sh','retsurf-default.toml','lan-keys.toml'])fs.copyFileSync(path.join(handheld,file),path.join(app,file));
fs.copyFileSync(path.join(handheld,'Wildbound-Handheld.sh'),path.join(apps,'Wildbound Handheld.sh'));
fs.copyFileSync(path.join(handheld,'Wildbound-Controller-Check.sh'),path.join(apps,'Wildbound Controller Check.sh'));
fs.copyFileSync(path.join(handheld,'Wildbound-LAN-Join.sh'),path.join(apps,'Wildbound LAN Join.sh'));
fs.mkdirSync(path.join(apps,'Imgs'));
for(const label of ['Wildbound Handheld','Wildbound Controller Check','Wildbound LAN Join'])fs.copyFileSync(path.join(root,'assets','wildbound-icon.png'),path.join(apps,'Imgs',label+'.png'));
fs.copyFileSync(path.join(handheld,'README.md'),path.join(output,'START-HERE.md'));
const extracted=path.join(output,'.upstream-runtime');
fs.mkdirSync(extracted);
execFileSync('unzip',['-q',runtime,'-d',extracted]);
fs.renameSync(path.join(extracted,'retsurf'),path.join(app,'runtime'));
// The original launcher is not used on stock OS. It remains in the exact
// upstream ZIP; retain notices and README with the unmodified runtime.
fs.unlinkSync(path.join(extracted,'Retsurf.sh'));fs.rmdirSync(extracted);
for(const file of [path.join(apps,'Wildbound Handheld.sh'),path.join(apps,'Wildbound Controller Check.sh'),path.join(apps,'Wildbound LAN Join.sh'),path.join(app,'launch.sh'),path.join(app,'runtime','retsurf.aarch64')])fs.chmodSync(file,0o755);
let html=fs.readFileSync(path.join(root,'index.html'),'utf8')
 .replace('<head>','<head>\n    <script src="src/handheld-preflight.js"></script>\n    <meta name="wildbound-handheld-build" content="H700-Alpha1">\n    <link rel="icon" href="assets/wildbound-icon.png">')
 .replace('<title>Wildbound — The Living Board</title>','<title>Wildbound Handheld · H700 Alpha 1</title>')
 .replace('<option value="auto">Automatic detection</option><option value="xbox">','<option value="auto">Automatic detection</option><option value="handheld">Anbernic handheld (B A Y X)</option><option value="xbox">')
 .replace('Press A to join · Enter for keyboard','Press B to join · Enter for keyboard')
 .replace('A · Choose / Ready &nbsp; B · Leave / Back','B · Choose / Ready &nbsp; A · Leave / Back')
 .replace('1–6 LOCAL PLAYERS','HANDHELD EDITION')
 .replace('CONTROLLER + KEYBOARD','720×480 · GAMEPAD');
(async()=>{
 html=await bundleWeb(root,game,html);
 // The native test runner hung compiling the 26 MB monolithic app bundle.
 // Its original module graph reached the real lobby at a 256 MB heap ceiling.
 // Preserve the exact tested native module entry + workers, while retaining
 // the game's existing stylesheet bundling. The desktop/web builder is untouched.
 for(const file of ['app.mjs','src/railway-stream-worker.mjs','src/wildbound-world-worker.mjs','src/wildbound-chess-worker.mjs'])fs.copyFileSync(path.join(root,file),path.join(game,file));
 // Bundle order: handheld display overrides must come after stock rules.
 html=html.replace('</head>','  <link rel="stylesheet" href="src/handheld.css">\n  </head>');
 fs.writeFileSync(path.join(game,'index.html'),html);
 if(git('rev-parse','HEAD')!==sourceCommit)throw Error('Source changed during build; use pinned commit.');
 const manifest={edition:'H700-Alpha1',sourceBranch,sourceCommit,sourceVersion:require('../package.json').version,sourceDirty:sourceDirty||!!git('status','--porcelain'),builtAt:new Date().toISOString(),resolution:[720,480],worldRaster:[360,240],targetFps:30,startupStrategy:'native-es-modules',heapCeilingMB:256,runtime:{name:'RetSurf',version:'0.14.0',architecture:'aarch64',upstreamZipSha256:expected,binarySha256:sha(path.join(app,'runtime','retsurf.aarch64'))},verifiedDeviceBoot:false};
 fs.writeFileSync(path.join(output,'handheld-build.json'),JSON.stringify(manifest,null,2)+'\n');
 const files=[];
 const walk=(dir)=>{for(const name of fs.readdirSync(dir).sort()){
  const file=path.join(dir,name),stat=fs.lstatSync(file);
  if(stat.isDirectory())walk(file);
  else if(stat.isFile())files.push({path:path.relative(output,file).split(path.sep).join('/'),bytes:stat.size,sha256:sha(file)});
  else throw Error('Unexpected non-file install payload: '+file);
 }};
 walk(apps);
 fs.writeFileSync(path.join(output,'install-manifest.json'),JSON.stringify({schema:1,edition:'H700-Alpha1',files},null,2)+'\n');
 console.log(output);
})().catch(e=>{console.error(e);process.exitCode=1});
