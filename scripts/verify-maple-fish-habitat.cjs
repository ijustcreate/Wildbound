const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {spawnSync} = require('node:child_process');

const root = path.resolve(__dirname, '..');
const base = path.resolve(process.env.WILDBOUND_VERIFY_APP || root);
const baseline = process.argv.includes('--baseline');

if (!process.versions.electron) {
 const env = {...process.env};
 delete env.ELECTRON_RUN_AS_NODE;
 const electron = path.join(root, '..', '..', 'node_modules', 'electron', 'dist', process.platform === 'win32' ? 'electron.exe' : 'electron');
 const child = spawnSync(electron, [__filename, ...process.argv.slice(2), '--mute-audio'], {
  cwd: root, env, encoding: 'utf8', timeout: 1200000, windowsHide: true,
 });
 process.stdout.write(child.stdout || '');
 process.stderr.write(child.stderr || '');
 if (child.error) console.error(child.error);
 process.exit(child.status ?? 1);
}

const {app, BrowserWindow} = require('electron');
const output = path.join(root, 'test-output', 'maple-fish-habitat', baseline ? 'lighting-before' : base === root ? 'source' : 'packaged');
fs.mkdirSync(output, {recursive: true});
app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'wildbound-terrain-')));
app.commandLine.appendSwitch('mute-audio');
const timer = setTimeout(() => app.exit(1), 1190000);

app.whenReady().then(async () => {
 const win = new BrowserWindow({show: false, width: 1240, height: 780, webPreferences: {backgroundThrottling: false}});
 win.webContents.setAudioMuted(true);
 const errors = [];
 win.webContents.session.webRequest.onErrorOccurred(info=>{if(info.url.endsWith('.mjs'))errors.push(info.error+' '+info.url);});
 win.webContents.on('console-message', event => {
  if (event.level === 'error') errors.push(event.message);
 });
 try {
  await win.loadFile(path.join(base, 'index.html'), {query: {tools: '1'}});
  const {images, ...result} = await win.webContents.executeJavaScript(`(${verify})()`);
  for (const [name, image] of Object.entries(images)) {
   fs.writeFileSync(path.join(output, name + '.png'), Buffer.from(image.split(',')[1], 'base64'));
  }
  const report = {base, baseline, ...result, errors, muted: win.webContents.isAudioMuted()};
  fs.writeFileSync(path.join(output, 'report.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report));
  app.exit(report.failure || errors.length || !report.muted ? 1 : 0);
 } catch (error) {
  console.error(error.stack,errors);
  app.exit(1);
 } finally {
  clearTimeout(timer);
 }
});


async function verify(){
 await wildboundBoot.ready;const tools=wildboundPolishTest;
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const [{Game},{Renderer},{enterWildLands},{X,Y,courtWater},{wildCoastalAnimals,tickWildCoastalCritters,mapleFishHabitat,wildCoastalReleaseSpot,releaseWildCoastalCritter},{crossTimeSpeed},{saveSession,restoreSession},{fishAt,MAPLE_FISH_COUNT}]=await Promise.all([
 import('./src/core.mjs'),import('./src/render.mjs'),import('./src/wild-lands.mjs'),import('./src/maple-court.mjs'),import('./src/wild-coastal-critters.mjs'),import('./src/car-time.mjs'),import('./src/session.mjs'),import('./src/maple-wildlife.mjs')]);
 let g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Maple explorer');
 const canvas=document.getElementById('game-canvas'),r=new Renderer(canvas,tools.assets),checks=[],images={};
 const check=(v,label)=>{if(!v)throw Error(label);checks.push(label);};
 const use=()=>{tools.game=g;tools.renderer=r;tools.show('play');g.persist=g.onSound=()=>{};g.spriteLibrary=tools.assets.library;if(tools.paused)tools.resume();};
 const tick=(n=1)=>{for(let i=0;i<n;i++)g.update(.05,{keyboard:{}});};
 const place=(u,v)=>Object.assign(p,{x:X(u),y:Y(v),trainGround:0,trainVisualLift:0,groundHeight:0,jumpHeight:0,jumpVelocity:0,swimming:false,underBridge:false,invuln:999,ui:null});
 const frame=(name,u,v)=>{r.trainScene=null;r.cameraOverride={x:X(u),y:Y(v),zoom:1};r.draw(g,.05,{sealCapture:true});images[name]=canvas.toDataURL();};
 const fish=()=>wildCoastalAnimals(g).filter(a=>a.kind==='fish');
 use();check(enterWildLands(g,{persistent:true,homeStart:true,finalGame:true}).ok,'Native Maple starter entry');
 g.trainTest.preparing=false;
 const t=g.trainTest;t.finalGame.opened=true;place(75,80);
 for(let i=0;i<10;i++){t.time+=.1;tickWildCoastalCritters(g,.1);}
 check(fish().some(a=>courtWater(a.x,a.y)==='grass'),'Reproduced native underlying coastal shoal at dry Maple coordinates');
 t.finalGame.opened=false;check(fish().length===0,'Modern Maple hides stale shoal before first tick');
 place(82,137);tick(15);check(fish().length===0,'Modern map remains clear of wild fish');frame('modern-park',82,137);
 place(176,235);const spot=wildCoastalReleaseSpot(g,p,'fish');check(spot&&mapleFishHabitat(spot.x,spot.y),'Modern release has actual creek water');
 releaseWildCoastalCritter(g,p,'fish',spot);tick(15);check(fish().length===1&&mapleFishHabitat(fish()[0].x,fish()[0].y),'Live fish remains submerged');frame('modern-creek',176,235);
 const car={kind:'time-machine',speed:10000,seats:{},x:p.x,y:p.y};
 crossTimeSpeed(g,p,car,0);check(p.mapleWest&&t.finalGame.western,'Actual time-machine era change');
 place(82,137);tick(15);check(fish().every(a=>mapleFishHabitat(a.x,a.y)),'1871 park remains clear of dry fish');frame('western-park',82,137);
 place(167,235);tick(30);check(fish().length===1&&mapleFishHabitat(fish()[0].x,fish()[0].y),'1871 released fish cannot follow onto land');
 frame('western-creek',176,235);
 place(75,80);check(!wildCoastalReleaseSpot(g,p,'fish'),'1871 rejects release over underlying dry ocean');
 const saved=JSON.parse(JSON.stringify(saveSession(g)));g=restoreSession(saved);p=g.players[0];use();g.trainTest.preparing=false;
 tick(15);check(p.mapleWest&&g.trainTest.finalGame.western&&fish().every(a=>mapleFishHabitat(a.x,a.y)),'Restored 1871 checkpoint has no land fish');
 const decorativeWet=Array.from({length:MAPLE_FISH_COUNT},(_,i)=>fishAt(i,235)).every(a=>courtWater(a.x,a.y)!=='grass'||Math.abs(a.y-Y(297))<63);
 check(decorativeWet,'Existing creek shoals retained in creek or beneath bridge');
 return {checks,images};
}
