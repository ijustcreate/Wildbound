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
  cwd: root, env, encoding: 'utf8', timeout: 900000, windowsHide: true,
 });
 process.stdout.write(child.stdout || '');
 process.stderr.write(child.stderr || '');
 if (child.error) console.error(child.error);
 process.exit(child.status ?? 1);
}

const {app, BrowserWindow} = require('electron');
const output = path.join(root, 'test-output', 'maple-heritage', base === root ? 'source' : 'packaged');
fs.mkdirSync(output, {recursive: true});
app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'wildbound-terrain-')));
app.commandLine.appendSwitch('mute-audio');
const timer = setTimeout(() => app.exit(1), 890000);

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
 const {wildHomestead}=await import('./src/wild-homestead-layout.mjs');
 const {lots,cottages,homes,court}=await import('./src/maple-court.mjs');
 const house=wildHomestead(t.design);
 const view=(name,x,y)=>{place(x,y);tick();shot(name)};
 const floor=house.floors[0],plant=house.furniture.find(f=>f.kind==='plant');
 const {drawCourt}=await import('./src/maple-court-art.mjs');
 const {openCottage}=await import('./src/maple-court-props.mjs');
 const {drawHouseRoof}=await import('./src/house-roof.mjs');
 const overhead=(name,x,y,w,h,scale,draw)=>{
  const map=document.createElement('canvas'),objects=[];
  map.width=Math.ceil(w*scale);map.height=Math.ceil(h*scale);
  const pen=map.getContext('2d');pen.scale(scale,scale);pen.translate(-x,-y);
  draw(pen,objects);
  objects.sort((a,b)=>a.depth-b.depth).forEach(o=>o.courtPaint(pen));
  images[name]=map.toDataURL();
 };
 const {interactCourt,courtTarget}=await import('./src/maple-court-life.mjs');
 const {houseVehicleEntry,vehicleDoorPoint,VEHICLE_SEATS,interactHouseVehicle,vehicleMotion}=await import('./src/house-vehicles.mjs');
 const {residents}=await import('./src/maple-court-people.mjs');
 const {homesteadBoardPrompt}=await import('./src/homestead-board.mjs');
 const {updateTrainWater}=await import('./src/train-test.mjs');
 const {pioneerDress}=await import('./src/maple-trade-art.mjs');
 const check=(name,ok)=>checks.push([name,!!ok]);
 p.mapleWest=true;t.finalGame.western=true;
 place(X(202),Y(128));tick();
 const fleet=t.finalGame.courtCars;
 const car=fleet.find(v=>v.kind==='time-machine');
 const idx=fleet.indexOf(car);
 fleet[idx]={...car,seats:{driver:999},occupiedBy:999};delete fleet[idx].mapleWest;
 syncCourtCars(g);
 const reset=fleet[idx];
 check('repair stale car',reset.mapleWest&&g.house.vehicles.includes(reset)&&!reset.occupiedBy);
 check('recall',courtTarget(g,p)?.recover&&interactCourt(g,p));
 const q=vehicleDoorPoint(reset,VEHICLE_SEATS[0]);place(q.x,q.y);
 check('garage entry',houseVehicleEntry(g,p)?.vehicle===reset&&interactHouseVehicle(g,p));
 reset.speed=219;vehicleMotion(g,p,{y:-1},.05);
 check('back to 2020',!p.mapleWest&&!t.finalGame.western);
 reset.speed=0;interactHouseVehicle(g,p);
 const pool=house.pools[0];
 place(pool.x+pool.w/2,pool.y+pool.h/2);updateTrainWater(t,p);
 check('pool restored',p.swimming);
 p.mapleWest=true;t.finalGame.western=true;updateTrainWater(t,p);
 check('dry prairie',!p.swimming);
 view('yard',p.x,p.y);
 const board=house.board;view('board',board.x+32,board.y+52);
 check('board',homesteadBoardPrompt(g,p));
 view('ranch',floor.x+floor.w/2,floor.y+floor.h+72);
 view('farm',X(95),Y(287));check('gather seed',interactCourt(g,p)&&p.reedSeed);
 view('history',X(90),Y(53));check('chronicle',interactCourt(g,p)&&p.mapleChronicle===1);
 overhead('map',court.left,court.top,court.right-court.left,court.bottom-court.top,.25,(pen,objects)=>drawCourt(pen,court,objects,true,g));
 for(const b of cottages){
  for(const e of [b.entry,b.rear]){
   place(e.x+e.nx*23,e.y+e.ny*23);
   interactCourt(g,p);
   const offset=e===b.entry?42:32;
   check('enter '+b.index,p.x===e.x-e.nx*offset&&p.y===e.y-e.ny*offset);
   if(e===b.entry){
    overhead('room'+b.index,b.left-35,b.top-65,b.right-b.left+70,b.front-b.top+115,1,
     (pen,objects)=>openCottage(pen,homes[b.index],g,objects));
   }
   interactCourt(g,p);check('leave '+b.index,p.x===e.x+e.nx*26&&p.y===e.y+e.ny*26);
  }
  const x=(b.left+b.right)/2,y=(b.front+b.top)/2;
  place(x,y);check('shop '+b.index,interactCourt(g,p));
  shot('inside'+b.index,{x,y,zoom:.72});
  place(b.entry.x+b.entry.nx*76,b.entry.y+b.entry.ny*76);
  shot('outside'+b.index,{x,y:y+32,zoom:.59});
 }
 const people=residents(g);
 check('residents',people.length===14&&people.every(a=>a.job));
 overhead('wardrobe',0,0,720,315,2,c=>{
  people.forEach((a,i)=>{
   const pose={...a,x:48+i%7*103,y:73+Math.floor(i/7)*88,faceX:0,faceY:1,walking:false,moving:false};
   renderer.animator.draw(c,pose,g.time,a.size);pioneerDress(c,pose);
  });
  for(let i=0;i<8;i++){
   const pose={...people[6],x:47+i*90,y:260,faceX:Math.sin(i*Math.PI/4),faceY:Math.cos(i*Math.PI/4)};
   renderer.animator.draw(c,pose,g.time,50);pioneerDress(c,pose);
  }
 });
 place(X(66),Y(50));g.sky.elapsed=360;shot('night',{x:X(66),y:Y(44),zoom:.62});
 return {images,checks,failure:checks.some(c=>!c[1])};
}
