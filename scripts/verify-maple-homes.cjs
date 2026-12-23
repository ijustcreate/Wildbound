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
const output = path.join(root, 'test-output', 'maple-homes', base === root ? 'source' : 'packaged');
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
 overhead('map',court.left,court.top,court.right-court.left,court.bottom-court.top,.25,(pen,objects)=>{
  drawCourt(pen,court,objects,true,{time:0,players:[]});
  // Sample unobstructed driveway centers from the real baked court surface.
  // Keep the average below pale concrete and ensure native stone joints survive.
  for(const [u,v] of [[181,58],[146,228],[29,310]]){
   const x=Math.round((X(u)-court.left)*.25),y=Math.round((Y(v)-court.top)*.25);
   const pixels=pen.getImageData(x-7,y-7,15,15).data;
   let total=0,lightest=0,darkest=255,opaque=0;
   for(let i=0;i<pixels.length;i+=4){
    const l=(pixels[i]+pixels[i+1]+pixels[i+2])/3;
    total+=l;lightest=Math.max(lightest,l);darkest=Math.min(darkest,l);
    if(pixels[i+3]===255)opaque++;
   }
   const average=total/(pixels.length/4);
   const pass=average>=105&&average<=165&&lightest-darkest>=10&&opaque===225;
   checks.push({driveway:[u,v],average,contrast:lightest-darkest,opaque,pass});
   if(!pass)throw Error('Driveway lost its muted stone material: '+JSON.stringify(checks.at(-1)));
  }
  drawHouseRoof(pen,{house,players:[]},undefined,false);
 });
 view('front',floor.x+floor.w/2,floor.y+floor.h+65);
 view('plant',plant.x+40,plant.y+20);
 view('roof',floor.x+floor.w/2,floor.y+floor.h+15);
 g.sky.elapsed=325;shot('night');
 for(const l of lots)if(l.garage){const {x,y,w,h}=l.garage;view('bay'+l.index,x+w/2,y+h/2)}
 const {interactCourt,courtTarget}=await import('./src/maple-court-life.mjs');
 const {resolveVehicleImpact}=await import('./src/house-vehicles.mjs');
 for(const b of cottages){
  const e=b.rear;
  view('door'+b.index,e.x+e.nx*22,e.y+e.ny*22);
  overhead('room'+b.index,b.left-40,b.top-60,b.right-b.left+80,b.front-b.top+210,1,
   (pen,objects)=>openCottage(pen,homes[b.index],g,objects));
  const actions=[];
  for(const d of [-32,26]){
   actions.push(courtTarget(g,p)?.label);
   interactCourt(g,p);
   if(p.x!==e.x+d*e.nx||p.y!==e.y+d*e.ny)actions.push('FAILED');
  }
  checks.push(actions);
 }
 place(X(80),Y(51)+26);
 p.equipment.hand1='sword';p.faceX=0;p.faceY=-1;
 for(let i=0;i<2;i++)g.resolveMelee(p,0,{damage:1});
 const blocked=u=>courtBlocked(X(u),Y(51),u===92?36:9,[],null,t.finalGame);
 checks.push({swordClear:!blocked(80)});
 shot('sword');
 const car=t.finalGame.courtCars[0];
 place(X(92),Y(51)+car.h/2+6);
 Object.assign(car,{x:p.x,y:p.y,heading:0,speed:115,seats:{driver:p.id}});
 p.vehicleId=car.id;
 resolveVehicleImpact(g,p,p.x,p.y+5);
 checks.push({carClear:!blocked(92)});
 shot('car');
 return {images,checks,failure:checks.flat().includes('FAILED')||blocked(80)||blocked(92)};
}
