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
const output = path.join(root, 'test-output', 'rv-cabin', baseline ? 'lighting-before' : base === root ? 'source' : 'packaged');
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
 const checks=[],images={};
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
 const {syncCourtCars}=await import('./src/maple-court-life.mjs');
 const {drawCar}=await import('./src/car-art.mjs');
 const {X,Y,court,courtBlocked}=await import('./src/maple-court.mjs');
 const {carProject}=await import('./src/car-projection.mjs');
 const {ridingDeck}=await import('./src/car-surface.mjs');
 const t=g.trainTest; t.finalGame={opened:false,neighborhood:true,last:{},cells:{}};
 t.time=110;syncCourtCars(g);
 const fleet=t.finalGame.courtCars.slice(5);
 place(X(94),Y(73));tick();
 const rv=fleet.find(v=>v.kind==='rv');
 const {rvDoor}=await import('./src/rv-cabin.mjs');
 const check=(ok,label)=>checks.push([label,!!ok]);
 const move=q=>place(q.x,q.y);
 const press=()=>{tick({interact:true});tick();};
 move(rvDoor(rv));tick();
 shot('door');check(train.trainPrompt(g,p).includes('ENTER RV'),'door prompt');
 press();check(ridingDeck(rv,p),'inside');shot('inside');
 const walk=(x,y,n)=>{for(let i=0;i<n;i++)tick({x,y});tick();};
 walk(-1,-1,6);check(train.trainPrompt(g,p).includes('COOK BURGER'),'stove prompt');press();shot('stove');
 walk(0,-1,13);walk(1,0,4);p.hp=50;check(train.trainPrompt(g,p).includes('REST IN BED'),'bed prompt');press();walk(0,0,10);shot('bed');check(p.hp>50&&p.rvRest==='bed','healing');press();
 walk(1,0,4);walk(0,1,2);press();shot('chair');check(p.rvRest==='front','chair');press();
 walk(0,1,10);press();check(p.rvRest==='back','second chair');press();
 walk(-1,0,7);walk(0,-1,3);walk(0,0,60);press();check(p.inventory.some(i=>i?.type==='maple_hamburger'),'cook');
 walk(0,1,9);press();check(!p.rvCabin&&!p.vehicleId,'exit');
 move(rvDoor(rv));press();walk(1,-1,23);press();
 check(p.vehicleId===rv.id,'cab via aisle');press();check(p.rvCabin===rv.id,'back to aisle');
 walk(-1,1,23);press();check(!p.rvCabin&&!p.vehicleId,'door after driving');
 move(carProject(rv,30,127));press();walk(0,0,27);check(p.groundHeight===94,'ladder');
 const {give}=await import('./src/items.mjs');
 give(p.inventory,'arrow',50);
 for(const v of fleet.filter(v=>v.kind!=='time-machine')){
  Object.assign(v,{x:X(52),y:Y(64),heading:0});
  Object.assign(p,carProject(v,0,35),{groundHeight:v===rv?94:26,trainVisualLift:0,bowAiming:true,mana:999});
  for(const weapon of ['bow','wand'])for(const charge of [0,1.2])for(const [x,y] of [[1,0],[-1,0],[0,1],[0,-1]]){
   Object.assign(p,{faceX:x,faceY:y});p.equipment.hand1=weapon;
   const enemy={kind:'wolf',id:99999,hp:100,maxHp:100,x:p.x+x*150,y:p.y+y*150};
   g.enemies=[enemy];g.spells=[];g.arrows=[];
   const fired=weapon==='bow'?g.fireArrow(p,charge):g.fireSpell(p,charge);
   const a=g.arrows[0]||g.spells[0];
   for(let i=0;i<55;i++){g.time+=.02;g.tickProjectiles(.02);if(i===5&&x===1&&charge)shot(v.kind+weapon);}
   check(fired&&enemy.hp<100,v.kind+' '+weapon+' '+charge+' '+x+','+y+' '+[a?.launchHeight,enemy.hp]);
  }
  const other=t.finalGame.courtCars[0];
  Object.assign(other,{x:p.x+115,y:p.y});
  Object.assign(p,{faceX:1,faceY:0});
  g.enemies=[];g.spells=[];g.fireSpell(p,0);
  const shotSource=g.spells[0];
  check(!g.projectileBlocked(p.x,p.y,1,false,shotSource)&&g.projectileBlocked(other.x,other.y,1,false,shotSource),v.kind+' ignores only launch vehicle');
  other.x=X(200);v.x=X(145);
 }
 const {homesteadWard}=await import('./src/final-expedition.mjs');
 const kept=fleet.filter(v=>v.kind!=='time-machine');
 for(const [i,v] of kept.entries())Object.assign(v,{x:homesteadWard.left+160+i*160,y:homesteadWard.top+180});
 t.finalGame.opened=true;syncCourtCars(g);
 for(const v of kept){
  check(g.house.vehicles.includes(v),v.kind+' retained');
  // Compare each vehicle along the same firing lane to control for scenery.
  const parkedX=v.x,first=kept[0];
  v.x=first.x;first.x=parkedX;
  const spot=carProject(v,0,35);
  move(spot);p.groundHeight=v===rv?94:26;
  check(g.projectileBlocked(p.x,p.y,1),v.kind+' shell');
  for(const weapon of ['bow','wand']){
   p.equipment.hand1=weapon;
   Object.assign(p,{faceX:0,faceY:1,mana:999,bowAiming:true});
   const enemy={kind:'wolf',id:99999,hp:100,maxHp:100,x:p.x,y:p.y+120};
   g.enemies=[enemy];g.spells=[];g.arrows=[];
   const fired=weapon==='bow'?g.fireArrow(p,1.2):g.fireSpell(p,1.2);
   for(let i=0;i<30;i++){g.time+=.02;g.tickProjectiles(.02);}
   check(fired&&enemy.hp<100,'Wilds '+v.kind+' '+weapon);
  }
  first.x=v.x;v.x=parkedX;
 }
 return {images,checks,failure:checks.some(c=>c[1]===false)};
}
