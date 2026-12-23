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
  cwd: root, env, encoding: 'utf8', timeout: 1200000, windowsHide: true,
 });
 process.stdout.write(child.stdout || '');
 process.stderr.write(child.stderr || '');
 if (child.error) console.error(child.error);
 process.exit(child.status ?? 1);
}

const {app, BrowserWindow} = require('electron');
const output = path.join(root, 'test-output', 'maple-west', baseline ? 'lighting-before' : base === root ? 'source' : 'packaged');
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
  const {images, ...result} = await win.webContents.executeJavaScript(`(${survey})(${!!process.env.MAPLE_MOVIE})`);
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

async function survey(movie) {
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
 const {vehicleMotion,interactHouseVehicle,vehicleDoorPoint,VEHICLE_SEATS}=await import('./src/house-vehicles.mjs');
 const {carMph}=await import('./src/car-time.mjs');
 const car=fleet.find(v=>v.kind==='time-machine');
 const check=(ok,label)=>{if(!ok)throw Error(label);checks.push(label);};
 const focus={x:X(68),y:Y(41),zoom:.7};
 if(!movie){shot('before',focus);place(X(94),Y(73));shot('normal');}
 if(movie)t.time=15;
 Object.assign(car,{x:X(movie?115:88),y:Y(61),heading:-Math.PI/2});
 const q=vehicleDoorPoint(car,VEHICLE_SEATS[0]);
 place(q.x,q.y);
 check(interactHouseVehicle(g,p)&&p.vehicleId===car.id,'driver entry');
 if(movie){
  const {drawSpeedometer}=await import('./src/car-time.mjs');
  const other=g.addPlayer('pad:0','Witness');
  Object.assign(other,{x:X(62),y:Y(55),hp:100,invuln:999});
  let frame=0;
  function capture(zoom,offset){
   renderer.cameraOverride={x:p.x,y:p.y-offset,zoom};
   renderer.draw(g,.05,{sealCapture:true});
   const {w,h}=renderer.viewport;
   drawSpeedometer(renderer.ctx,g,w,h,renderer.cameraOwnerIds);
   images['frame'+String(frame++).padStart(4,'0')]=canvas.toDataURL();
  }
  const record=(count,y)=>{
   for(let j=0;j<count;j++){
    tick({y});
    renderer.draw(g,.05);
    images['frame'+String(frame++).padStart(4,'0')]=canvas.toDataURL();
   }
  };
  record(10,0);record(146,-1);
  check(p.mapleWest&&!other.mapleWest&&renderer.splitViews?.length===2,'western and present');
  record(1,1);record(18,-1);
  check(!p.mapleWest&&!other.mapleWest,'present');
  record(18,1);
  g.players.splice(g.players.indexOf(other),1);
  const {homesteadWard}=await import('./src/final-expedition.mjs');
  Object.assign(car,{x:homesteadWard.left+200,y:homesteadWard.top+180,speed:0});
  place(car.x,car.y);t.finalGame.opened=true;syncCourtCars(g);
  check(g.house.vehicles.includes(car),'Wilds');
  car.x=homesteadWard.left-290;car.y=homesteadWard.top+180;car.speed=197;
  place(car.x,car.y);
  for(let j=0;j<44;j++){
   g.time+=.05;
   const {dx,dy}=vehicleMotion(g,p,{y:j<17?-1:1},.05);
   car.x+=dx;car.y+=dy;p.x=car.x;p.y=car.y;
   capture(.85,0);
  }
  check(!t.finalGame.western,'Wilds unchanged');
  return {images,checks,frame};
 }
 const startX=car.x;
 const move=g.moveActor;
 try{
  g.moveActor=()=>{};
  car.speed=219.99;tick({y:-1});
  check(!p.mapleWest&&car.speed===0,'blocked car cannot jump');
 }finally{g.moveActor=move;}
 let steps=0;
 while(steps<190&&!t.finalGame.western){tick({y:-1});steps++;}
 const distance=Math.round(startX-car.x);
 check(steps>=144&&steps<=149&&Math.abs(distance-1089)<=15,'run to 88: '+steps+' ticks of 50 ms, '+distance+' world units');
 check(t.finalGame.western&&carMph(car)>=88,'accelerate to 88 on Maple Lane');
 shot('flash');
 for(let i=0;i<11;i++)tick({y:-1});
 check(t.finalGame.western,'held speed');
 shot('west');
 shot('hotel',focus);
 shot('mill',{x:X(42),y:Y(48),zoom:.65});
 shot('town',{x:X(119),y:Y(138),zoom:.066});
 shot('wagon',{x:X(189),y:Y(168),zoom:.85});
 shot('street',{x:X(57),y:Y(49),zoom:.48});
 for(let cycle=0;cycle<3;cycle++){
  // Independent brake/re-engagement fixtures use the same lane; the new
  // longer runway must not run beyond the town edge during repeated audits.
  Object.assign(car,{x:X(88),y:Y(61),speed:220.3});place(car.x,car.y);
  for(let i=0;i<20&&carMph(car)>=88;i++)tick({y:1});
  check(carMph(car)<88,'brake '+cycle);
  for(let i=0;i<50&&carMph(car)<88;i++)tick({y:-1});
  check(!!t.finalGame.western===Boolean(cycle%2),'repeat '+cycle);
 }
 shot('return');
 car.speed=0;
 check(interactHouseVehicle(g,p)&&!p.vehicleId,'exit');
 shot('onFoot');
 for(const vehicle of [t.finalGame.courtCars[0],...fleet.filter(v=>v!==car)]){
  const saved={...vehicle},kind=vehicle.kind||'sedan';
  Object.assign(vehicle,{x:X(23),y:Y(38),heading:0,speed:0});
  const q=vehicleDoorPoint(vehicle,VEHICLE_SEATS[0]);place(q.x,q.y);
  check(interactHouseVehicle(g,p)&&p.vehicleId===vehicle.id,kind+' entry');
  for(let j=0;j<60;j++)tick({y:-1});
  const mph=carMph(vehicle);
  for(let j=0;j<20;j++)tick();
  const coast=carMph(vehicle);
  check(vehicle.y<Y(38)-100&&mph>coast&&coast>mph*.6,kind+' 3s MPH '+mph+', 1s coast '+coast);
  for(let j=0;j<60&&vehicle.speed>0;j++)tick({y:1});
  check(vehicle.speed===0&&interactHouseVehicle(g,p)&&!p.vehicleId,kind+' brake and exit');
  Object.assign(vehicle,saved);
 }
 const other=g.addPlayer('pad:0','Witness');
 Object.assign(car,{x:X(88),y:Y(61),heading:-Math.PI/2,speed:0});
 const start=vehicleDoorPoint(car,VEHICLE_SEATS[0]);place(start.x,start.y);
 Object.assign(other,{x:X(59),y:Y(55),hp:100,invuln:999});
 check(interactHouseVehicle(g,p)&&p.vehicleId===car.id,'driver alone');
 for(let i=0;i<146;i++)tick({y:-1});
 check(p.mapleWest&&!other.mapleWest,'witness stays in present');
 for(let j=0;j<11;j++)renderer.draw(g,.05);
 shot('split');
 check(renderer.splitViews?.length===2,'era split');
 const {houseVehicleEntry}=await import('./src/house-vehicles.mjs');
 Object.assign(other,vehicleDoorPoint(car,VEHICLE_SEATS[1]));
 check(!houseVehicleEntry(g,other),'no cross-era entry');
 car.speed=219.99;vehicleMotion(g,p,{y:-1},.05);
 check(!p.mapleWest,'return to witness');
 car.speed=0;
 check(interactHouseVehicle(g,other)&&other.vehicleId===car.id,'passenger enters');
 car.speed=219.99;vehicleMotion(g,p,{y:-1},.05);
 check(p.mapleWest&&other.mapleWest,'passenger travels');
 for(let j=0;j<24;j++)renderer.draw(g,.05);
 shot('passenger');
 car.speed=219.99;vehicleMotion(g,p,{y:-1},.05);
 check(!p.mapleWest&&!other.mapleWest,'both return');
 car.speed=0;
 interactHouseVehicle(g,other);interactHouseVehicle(g,p);
 g.players.splice(g.players.indexOf(other),1);
 const {homesteadWard}=await import('./src/final-expedition.mjs');
 Object.assign(car,{x:homesteadWard.left+200,y:homesteadWard.top+180});
 const door=vehicleDoorPoint(car,VEHICLE_SEATS[0]);place(door.x,door.y);
 check(interactHouseVehicle(g,p)&&p.vehicleId===car.id,'reenter');
 t.finalGame.opened=true;syncCourtCars(g);
 check(g.house.vehicles.includes(car),'retained Wilds car');
 g.time+=1;shot('wildsBefore');
 const x=car.x,y=car.y;
 car.speed=219.99;vehicleMotion(g,p,{y:-1},.05);
 check(!t.finalGame.western&&car.x===x&&car.y===y,'no Wilds jump');
 shot('wilds');
 g.time+=.55;shot('wheels');
 g.time+=.6;shot('cooled');
 return {images,checks};
}
