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
  cwd: root, env, encoding: 'utf8', timeout: 160000, windowsHide: true,
 });
 process.stdout.write(child.stdout || '');
 process.stderr.write(child.stderr || '');
 if (child.error) console.error(child.error);
 process.exit(child.status ?? 1);
}

const {app, BrowserWindow} = require('electron');
const output = path.join(root, 'test-output', 'neighborhood-stories', baseline ? 'lighting-before' : base === root ? 'source' : 'packaged');
fs.mkdirSync(output, {recursive: true});
app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'wildbound-terrain-')));
app.commandLine.appendSwitch('mute-audio');
const timer = setTimeout(() => app.exit(1), 150000);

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
 const [{Game}, {Renderer}, {enterWildLands}, surface, mountain, train, sessions, {nativeWaterRuns,drawWildLandsMap}, {wildLandsTop}] = await Promise.all([
  import('./src/core.mjs'), import('./src/render.mjs'), import('./src/wild-lands.mjs'),
  import('./src/wild-lands-world.mjs'), import('./src/wild-mountain-layout.mjs'), import('./src/train-test.mjs'),
  import('./src/session.mjs'), import('./src/wild-lands-art.mjs'),import('./src/wild-north-geography.mjs'),
 ]);
 const requestFrame = window.requestAnimationFrame.bind(window);
 window.requestAnimationFrame = () => 0;
 await new Promise(resolve => requestFrame(resolve));
 const TerrainWorker = window.Worker;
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
 const canvas = document.getElementById('game-canvas');
 const renderer = new Renderer(canvas, tools.assets);
 tools.renderer = renderer;
 const checks = [], samples = {}, images = {};
 const expect = (value, label) => {
  if (!value) throw Error(label);
  checks.push(label);
 };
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
  if (focus) {
   images[name] = canvas.toDataURL();
   return;
  }
  const {w, h} = renderer.resize(), scale = canvas.width / w;
  const {zoom, x, y} = renderer.camera, {width, height} = design();
  const map = document.createElement('canvas');
  map.width = 1200;
  map.height = 600;
  const c = map.getContext('2d');
  c.imageSmoothingEnabled = false;
  c.drawImage(canvas, (w / 2 - x * zoom) * scale, (h / 2 - y * zoom) * scale,
   width * zoom * scale, height * zoom * scale, 0, 0, map.width, map.height);
  images[name] = map.toDataURL();
 };


 const {nativeWildProps}=await import('./src/wild-native-biomes.mjs');
 const {nearestTrainTrack}=await import('./src/train-track.mjs');
 const t=g.trainTest;
 place(3700,6460);
 const all=nativeWildProps(t,{left:1600,right:6000,top:4300,bottom:8500});

 const {tomorrowStone:stone,stairs,VAULTS}=await import('./src/cemetery-vaults.mjs');
 const {bundles,DEN}=await import('./src/spider-den.mjs');
 const {truckAt,posters,hidingSpot,tickVisits}=await import('./src/maple-visits.mjs');
 const interact=()=>train.trainInteraction(g,p);
 const shotHere=name=>shot(name,{x:p.x,y:p.y-40,zoom:1.2});
 const saved=()=>sessions.restoreSession(JSON.parse(JSON.stringify(sessions.saveSession(g))));
 p.coins=10;
 place(stone.x,stone.y+23);
 expect(all.some(o=>o.id===stone.id),'Named plot exists');
 expect(train.trainPrompt(g,p).includes(p.name)&&interact()&&t.notice.includes('TOMORROW'),'Personal inscription');
 shotHere('grave');
 g.sky.elapsed=330;interact();
 expect(t.tomorrowGraves[0].step==='wait','Same evening too soon');
 g.sky.elapsed=810;interact();
 expect(t.tomorrowGraves[0].step==='echo','Next night');
 const copy=saved();
 expect(copy.trainTest.tomorrowGraves[0].step==='echo'&&copy.sky.elapsed===810,'Clock and quest restored');
 t.design.activeRoom=VAULTS;
 place(stairs[1].x,stairs[1].y-216);
 expect(interact()&&t.tomorrowGraves[0].step==='return','Ivy echo');
 t.design.activeRoom=null;
 place(stone.x,stone.y+23);
 interact();interact();expect(p.coins===22,'Single shadow reward');
 t.design.activeRoom=DEN;
 for(const [i,b] of bundles.entries()){
  place(b.x,b.y+28);
  if(!i)shotHere('silk');
  expect(train.trainPrompt(g,p).includes('CUT THE SILK')&&interact(),'Open bundle '+i);
  t.time+=.6;
  shotHere(t.silkBundles.contents[i]);
  expect(!train.trainPrompt(g,p).includes('CUT THE SILK'),'Bundle consumed '+i);
 }
 expect(g.enemies.filter(e=>e.denSpider).length===8&&p.coins===30,'Brood and rescue');
 t.design.activeRoom=null;
 expect(saved().trainTest.silkBundles.opened.every(Boolean),'Bundles saved');
 t.finalGame={opened:false,neighborhood:true,last:{},cells:{}};
 const v=truckAt(110);
 const {syncCourtCars}=await import('./src/maple-court-life.mjs');
 syncCourtCars(g);
 place(v.x-87,v.y+65);t.time=102;
 g.sky.elapsed=110;
 tick();
 delete t.finalGame.truckBeat;const audio=[];g.onSound=(cue)=>audio.push(cue);
 tickVisits(g);
 expect(audio.some(c=>c.key==='ice-cream'),'Jingle cue');
 const capture=name=>shot(name,{x:v.x,y:v.y-30,zoom:1.45});
 capture('truck');
 expect(interact()&&p.scoopShop,'Rear entry');
 const {merchantAction,merchantRows}=await import('./src/traveling-merchant.mjs');
 expect(interact()&&p.ui?.sundae,'Vendor opens');
 expect(merchantRows(g,p).length===5,'Five flavors');
 merchantAction(g,p,'use');
 expect(p.inventory.some(i=>i?.type==='diagon_ice_cream_mint_chip')&&p.coins===30,'Free mint chip');
 merchantAction(g,p,'close');
 capture('inside');
 expect(saved().players[0].scoopShop,'Shop restored');
 t.time=399.98;tick();tick();
 expect(p.scoopShop&&t.finalGame.truckDelay>0,'Driver waits');
 for(let i=0;i<8;i++)tick({x:-1});
 expect(interact()&&!p.scoopShop,'Leave shop');
 t.time=401.6;capture('walk');
 t.time=404.6;capture('turn');
 t.time=406.2;capture('drive');
 const sedan=t.finalGame.courtCars[0],original={x:sedan.x,y:sedan.y};
 Object.assign(sedan,{x:v.x+220,y:v.y});
 t.time=180;
 shot('fleet',{x:v.x+100,y:v.y-36,zoom:1.3});
 Object.assign(sedan,original);
 t.time=500;expect(!train.trainPrompt(g,p).includes('ICE CREAM SHOP'),'Gone');
 t.time=731;expect(train.trainPrompt(g,p).includes('ICE CREAM SHOP'),'Returned');
 const post=posters[1];place(post.x,post.y+28);shotHere('poster');
 expect(interact()&&t.finalGame.lostCat,'Read poster');
 const cat=t.finalGame.lostCat;
 for(let i=0;i<3;i++){
  cat.index=i;
  const spot=hidingSpot(g,i);place(spot.x,spot.y+38);
  shotHere('cat'+i);
  expect(train.trainPrompt(g,p).includes('PUDDING'),'Reach cat '+i);
 }
 p.dashTime=.2;tickVisits(g);expect(cat.index===0,'Cat fled');
 p.dashTime=0;t.time+=2;
 const a=hidingSpot(g,0);place(a.x,a.y+38);
 expect(interact()&&cat.found,'Return cat');
 expect(saved().trainTest.finalGame.lostCat.found,'Cat saved');
 return {checks,images};
}
