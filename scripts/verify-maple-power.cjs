const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {spawnSync} = require('node:child_process');

const root = path.resolve(__dirname, '..');
const base = path.resolve(process.env.WILDBOUND_VERIFY_APP || root);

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
const output = path.join(root, 'test-output', 'maple-power', base === root ? 'source' : 'packaged');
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
  const {images, ...result} = await win.webContents.executeJavaScript(`(${survey})()`);
  for (const [name, image] of Object.entries(images)) {
   fs.writeFileSync(path.join(output, name + '.png'), Buffer.from(image.split(',')[1], 'base64'));
  }
  const report = {base, ...result, errors, muted: win.webContents.isAudioMuted()};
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

async function survey() {
 await wildboundBoot.ready;
 const tools = wildboundPolishTest;
 const [{Game}, {Renderer}, {enterWildLands}, mountain] = await Promise.all([
  import('./src/core.mjs'), import('./src/render.mjs'), import('./src/wild-lands.mjs'),import('./src/wild-mountain-layout.mjs'),
 ]);
 const requestFrame = window.requestAnimationFrame.bind(window);
 window.requestAnimationFrame = () => 0;
 await new Promise(resolve => requestFrame(resolve));
 window.Worker = undefined;
 let g = new Game(() => .5, {deferWorld: true});
 let p = g.addPlayer('keyboard', 'House survey');

  g.persist = g.onSound = () => {};
  g.spriteLibrary = tools.assets.library;
  tools.game = g;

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
 const {X,Y,courtBlocked}=await import('./src/maple-court.mjs');
 const t=g.trainTest; t.finalGame={opened:false,neighborhood:true,last:{},cells:{}};
 t.time=110;syncCourtCars(g);

 const {lots,court}=await import('./src/maple-court.mjs');

 const view=(name,x,y)=>{place(x,y);tick();shot(name)};
 const {courtStructures}=await import('./src/maple-court.mjs');
 const {overlookMazeFor}=await import('./src/overlook-maze.mjs');
 const maze=overlookMazeFor(g),part=maze.parts.find(a=>a.y>court.top+70&&a.x>8100&&!a.entranceGap);
 const x=X(88),y=Y(52);
 view('pole',x+42,y+12);
 view('maze',part.x+22,part.y+45);
 const f=lots[0].props[0];
 view('yard',f.cx,f.cy+36);
 const {tickWildHomesteadVehicle}=await import('./src/wild-homestead.mjs');
 const {tip,spans,headings}=await import('./src/maple-power.mjs');
 const {paintPole,paintShock}=await import('./src/maple-power-art.mjs');
 const {trainWorldBlocked}=await import('./src/train-test.mjs');
 const {yardTarget,parking}=await import('./src/maple-yard-play.mjs');
 const model=courtStructures(t.finalGame);
 const check=(label,pass)=>checks.push([label,!!pass]);
 const sheet=document.createElement('canvas');sheet.width=760;sheet.height=246;
 const pen=sheet.getContext('2d');pen.fillStyle='#73865a';pen.fillRect(0,0,760,246);
 headings.forEach((h,i)=>{pen.save();pen.translate(48+i*95,180);paintPole(pen,g,2,h);pen.restore()});
 for(let i=0;i<13;i++)paintShock(pen,{x:32+i*57,y:232,wireShockUntil:1},i/12);
 images.views=sheet.toDataURL();
 check('hedge solid',trainWorldBlocked(g,part.x+8,part.y+8,3));
 const attack=(x,y)=>{place(x,y+30);p.faceX=0;p.faceY=-1;p.equipment.hand1='sword';g.resolveMelee(p,0,{damage:1});return true};
 check('grill sword',attack(f.cx,f.cy)&&model.lots[0].fixtures[0].destroyed);
 check('grill clear',!courtBlocked(f.cx,f.cy,5,[],null,t.finalGame)&&!yardTarget(g,p,[]));
 const table=lots[0].props[1];
 const crash=(x,y)=>{
  const v=g.house.vehicles.find(v=>v.courtCar);
  const saved={...v};
  place(x,y+v.h/2+8);p.vehicleId=v.id;
  Object.assign(v,{x:p.x,y:p.y,heading:0,speed:155,seats:{driver:p.id},effects:null});
  const drove=tickWildHomesteadVehicle(g,p,{y:-1,x:0},{},.05,false);
  Object.assign(v,saved,{effects:saved.effects});p.vehicleId=null;return drove;
 };
 check('table crash',crash(table.cx,table.cy)&&model.lots[0].fixtures[1].destroyed);
 view('cleared',f.cx,f.cy+36);
 const bike=lots[0].props[3];
 parking(g).set(bike,{x:f.cx,y:f.cy,until:g.time+30});
 attack(bike.cx,bike.cy);
 check('empty bike spot',!model.lots[0].fixtures[3].destroyed);
 attack(f.cx,f.cy);
 check('parked bike',model.lots[0].fixtures[3].destroyed&&!parking(g).has(bike));
 check('hedge opening',!trainWorldBlocked(g,maze.southEntrance.x,maze.southOpening.y,4));
 check('pole crash',crash(X(42),y)&&model.poles[1].destroyed);
 attack(x,y);attack(x,y);check('two chops',!model.poles[2].destroyed);
 check('third chop',attack(x,y)&&model.poles[2].destroyed);
 check('base clear',!courtBlocked(x,y,4,[],null,t.finalGame));
 check('fall starts high',tip(g,spans[2],0,1).z>140);
 for(let i=0;i<12;i++)tick();
 check('disconnected span cold',!tip(g,spans[1],1,1).live);
 shot('broken');
 const q=tip(g,spans[2],0,1);
 place(q.x,q.y+4);p.invuln=0;const hp=p.hp,old=p.y;tick();
 check('shock damage',p.hp<hp);check('push',Math.hypot(p.x-q.x,p.y-old)>12);
 check('stun',p.stun>.94);shot('shock');
 const shockedHP=p.hp;
 for(let i=0;i<18;i++)tick({x:1});
 check('held',p.stun>0&&p.hp===shockedHP&&Math.abs(p.x-q.x)<10);
 for(let i=0;i<4;i++)tick({x:1});
 check('recovered',!p.stun&&p.x>q.x+3);
 check('save reload',courtStructures(JSON.parse(JSON.stringify({courtDamage:t.finalGame.courtDamage}))).poles[2].destroyed);
 return {images,checks,failure:checks.some(v=>!v[1]),hp,after:p.hp,q,part,court};
}
