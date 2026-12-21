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
 const electron = path.join(root, 'node_modules', 'electron', 'dist', process.platform === 'win32' ? 'electron.exe' : 'electron');
 const child = spawnSync(electron, [__filename, ...process.argv.slice(2), '--mute-audio'], {
  cwd: root, env, encoding: 'utf8', timeout: 300000, windowsHide: true,
 });
 process.stdout.write(child.stdout || '');
 process.stderr.write(child.stderr || '');
 if (child.error) console.error(child.error);
 process.exit(child.status ?? 1);
}

const {app, BrowserWindow} = require('electron');
const output = path.join(root, 'test-output', 'maple-route-light',baseline?'before':base===root?'after':'packaged');
fs.mkdirSync(output, {recursive: true});
app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'wildbound-terrain-')));
app.commandLine.appendSwitch('mute-audio');
const timer = setTimeout(() => app.exit(1), 290000);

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
  const {images, ...result} = await win.webContents.executeJavaScript(`(${survey})(${baseline})`);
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

async function survey(baseline) {
 await wildboundBoot.ready;
 const tools = wildboundPolishTest;
 const [{Game}, {Renderer}, {enterWildLands}, mountain] = await Promise.all([
  import('./src/core.mjs'),import('./src/render.mjs'),import('./src/wild-lands.mjs'),import('./src/wild-mountain-layout.mjs'),
 ]);
 const requestFrame = window.requestAnimationFrame.bind(window);
 window.requestAnimationFrame = () => 0;
 await new Promise(resolve => requestFrame(resolve));
 // Keep the route deterministic without background terrain work.
 window.Worker = undefined;
 let g = new Game(() => .5, {deferWorld: true});
 let p = g.addPlayer('keyboard', 'Terrain scout');
 const use = () => {
  g.persist = g.onSound = () => {};
  g.spriteLibrary = tools.assets.library;
  tools.game = g;
 };
 use();
 const entered = enterWildLands(g, {persistent: true, homeStart: true});
 if (!entered.ok) throw Error('The native Wilds expedition could not start');
 tools.show('play');
 document.getElementById('loading')?.remove();
 const canvas = document.getElementById('game-canvas');
 const renderer = new Renderer(canvas, tools.assets);
 tools.renderer = renderer;
 const checks=[],images={};
 const {weatherShelters,weatherBounds}=await import('./src/weather-shelter.mjs');
 const tick = (input = {}) => g.update(.05, {keyboard: input});
 const design = () => g.trainTest.design;
 const place = (x, y) => {
  const z = mountain.mountainHeight(design(), x, y);
  Object.assign(p, {x, y, trainGround: z, trainVisualLift: z, groundHeight: 0, jumpHeight: 0, jumpVelocity: 0,
   swimming: false, underBridge: false, trainDeck: false, invuln: 999, ui: null, moving: false});
  delete p.mountainDescent;
  const t = g.trainTest;
  t.previous.clear();
  t.preparing = false;
  t.noticeUntil = 0;
  if (g.sky) g.sky.elapsed = 120;
 };
 const shot = (name, focus = null) => {
  renderer.trainScene = null;
  renderer.cameraOverride = focus;
  renderer.draw(g, .05, {sealCapture: Boolean(focus)});
  images[name]=canvas.toDataURL();
 };

 const {X,Y}=await import('./src/maple-court.mjs');
 const {syncCourtCars}=await import('./src/maple-court-life.mjs');
 const t=g.trainTest;t.finalGame={opened:false,neighborhood:true,last:{},cells:{}};t.time=110;syncCourtCars(g);
 const {timeOfDay,daylight}=await import('./src/night-cycle.mjs');
 const sheet=document.createElement('canvas');sheet.width=1600;sheet.height=6*202;
 const pen=sheet.getContext('2d');
 for(const [index,u,v] of [[0,141,10],[1,141,45],[2,141,70],[3,130,95],[4,110,130]]){
  place(X(u),Y(v));tick({y:1});
  if(index===2){
   const bounds=weatherBounds({x:p.x,y:p.y,zoom:1},1226,718);
   const occupied=()=>weatherShelters(g,bounds).filter(s=>s.occupied);
   const road=occupied();
   t.finalGame.neighborhood=false;
   const station=occupied();
   t.finalGame.neighborhood=true;
   if(!baseline&&(road.length||!station.length))throw Error('Road / Wilds shelter mismatch');
  }
  for(const [i,elapsed] of [270,360,474].entries()){
   g.sky.elapsed=elapsed;g.sky.phase=timeOfDay(g);
   for(const dynamic of [true,false]){
    renderer.setDynamicShadows(dynamic);
    const label=[index,g.sky.phase,dynamic?'on':'off'].join('-');
    shot(label,{x:p.x,y:p.y,zoom:1});
    pen.drawImage(canvas,index*320,(2*i+Number(!dynamic))*202,320,201);
    if(index===2&&elapsed===474){
     // Check the actual rendered seam on the road, clear of the player.
     // The train camera presents two raster pixels per world unit at zoom 1.
     const x=Math.round(canvas.width/2),y=Math.round(canvas.height/2+2*(7992-p.y-22));
     const band=canvas.getContext('2d').getImageData(x-360,y-3,280,6).data;
     let edge=0;
     for(let col=0;col<280;col++)edge+=Math.abs(band[col*4]-band[(col+280*5)*4]);
     edge/=280;
     if(!baseline&&edge>25)throw Error('Dawn edge '+edge);
     checks.push(['edge',dynamic,edge]);
    }
    checks.push([label,p.x,p.y,daylight(g),renderer.dynamicShadows]);
   }
  }
 }
 images.summary=sheet.toDataURL();
 return {images,checks};
}
