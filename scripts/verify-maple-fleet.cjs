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
const output = path.join(root, 'test-output', 'maple-fleet', baseline ? 'lighting-before' : base === root ? 'source' : 'packaged');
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
 const sheet=document.createElement('canvas');sheet.width=8*238;sheet.height=4*260;
 const pen=sheet.getContext('2d');pen.fillStyle='#858b88';pen.fillRect(0,0,sheet.width,sheet.height);
 for(const [i,v] of fleet.entries()){
  for(let n=0;n<8;n++)drawCar(pen,{...v,x:n*238+119,y:i*260+166,heading:(n+4)*Math.PI/4},g);
  shot(v.kind,{x:v.x,y:v.y-32,zoom:1.1});
 }
 // Look for tinted glass between the roof and the bonnet in both profiles.
 // These are the exact angles where choosing just the rear pane left a hole.
 for(const [row,v] of fleet.slice(0,3).entries()){
  for(const col of [2,6]){
   const time=v.kind==='time-machine';
   const x=col*238+119+(col===2?-38:time?16:23);
   const pixels=pen.getImageData(x,row*260+166-(time?45:54),14,30).data;
   let glass=0;
   for(let i=0;i<pixels.length;i+=4){
    if(pixels[i+1]>pixels[i]+10&&pixels[i+2]>=pixels[i+1]-10&&pixels[i+1]>55)glass++;
   }
   checks.push([v.kind+' windshield '+col,glass>40]);
  }
 }
 images.sheet=sheet.toDataURL();
 // Check off-axis steering, body travel and occupied glass without changing the live fleet.
 pen.fillStyle='#858b88';pen.fillRect(0,0,sheet.width,sheet.height);
 for(const [i,v] of fleet.entries()){
  for(let n=0;n<8;n++)drawCar(pen,{...v,x:n*238+119,y:i*260+166,heading:(n+4.3)*Math.PI/4,
   seats:{driver:p.id},wheelAngle:.32,roll:1,pitch:-1},g);
 }
 images.occupied=sheet.toDataURL();
 // One uninterrupted revolution, including both profiles and near-profile views.
 const coupe=fleet.find(v=>v.kind==='time-machine');
 const turn=document.createElement('canvas');turn.width=8*196;turn.height=4*194;
 const turnPen=turn.getContext('2d');
 turnPen.fillStyle='#858b88';turnPen.fillRect(0,0,turn.width,turn.height);
 for(let n=0;n<32;n++){
  drawCar(turnPen,{...coupe,x:98+(n%8)*196,y:123+Math.floor(n/8)*194,heading:Math.PI+n*Math.PI/16},g);
 }
 images.coupe=turn.toDataURL();
 const angles=document.createElement('canvas');angles.width=turn.width;angles.height=194;
 const ap=angles.getContext('2d');
 for(let i=0;i<8;i++)ap.drawImage(turn,(i%2)*784,Math.floor(i/2)*194,196,194,i*196,0,196,194);
 images['coupe-angles']=angles.toDataURL();
 const detail=document.createElement('canvas');detail.width=1568;detail.height=388;
 const dp=detail.getContext('2d');dp.imageSmoothingEnabled=false;
 [6,8,10,24].forEach((n,i)=>dp.drawImage(turn,n%8*196,Math.floor(n/8)*194,196,194,i*392,0,392,388));
 images['coupe-detail']=detail.toDataURL();
 for(const row of [1,3]){
  // Sample the space above the cabin behind the roof on each profile.
  const pixels=turnPen.getImageData(98+(row===1?26:-26)-8,row*194+48,16,14).data;
  let brass=0;
  for(let i=0;i<pixels.length;i+=4){
   if(pixels[i]>135&&pixels[i]>pixels[i+1]+20&&pixels[i+1]>pixels[i+2]+20)brass++;
  }
  checks.push(['raised brass chamber '+(row===1?'left':'right'),brass>10]);
 }
 shot('street',{x:X(118),y:Y(68),zoom:.63});
 place(court.left+50,Y(121));shot('edge',{x:p.x,y:p.y,zoom:1});

 const {vehicleDoorPoint,VEHICLE_SEATS,interactHouseVehicle}=await import('./src/house-vehicles.mjs');
 const {merchantAction,merchantRows}=await import('./src/traveling-merchant.mjs');
 const {currentTruck}=await import('./src/maple-visits.mjs');
 const interact=()=>train.trainInteraction(g,p);
 const move=q=>place(q.x,q.y);
 const check=(ok,msg)=>checks.push([msg,!!ok]);
 check(renderer.courtBlades?.instances>0,'Wilds blades');
 const {rvDoor}=await import('./src/rv-cabin.mjs');
 const toCab=(player,v)=>{
  Object.assign(player,rvDoor(v),{groundHeight:0});
  check(interactHouseVehicle(g,player)&&ridingDeck(v,player),'board through RV door');
  Object.assign(player,carProject(v,12,12));
 };
 const rider=g.addPlayer('pad:0','Rider');
 rider.invuln=999;
 for(const v of fleet){
  for(const side of [-1,1]){
   const a=carProject(v,side*(v.w/2+16),-v.h*.24);
   check(!courtBlocked(a.x,a.y,8,g.house.vehicles,null,t.finalGame),v.kind+' door '+side);
  }
  if(v.kind==='time-machine'||v.kind==='pickup-red')continue;
  if(v.kind==='rv'){
   // Stage the motion test on the straightaway, clear of the new garage.
   Object.assign(v,{x:X(112),y:Y(64),heading:.95});
   const {RV_ROOF,onRvRoof}=await import('./src/car-surface.mjs');
   const foot=carProject(v,30,127);
   move(foot);
   check(!courtBlocked(foot.x,foot.y,8,g.house.vehicles,null,t.finalGame),'reachable ladder');
   const capture=name=>shot(name,{x:v.x-35,y:v.y-65,zoom:1.28});
   capture('ladder');
   check(train.trainPrompt(g,p).includes('CLIMB'),'ladder prompt');
   tick({interact:true});
   for(let i=0;i<12;i++)tick();
   check(p.rvClimb&&p.groundHeight>25&&p.groundHeight<80,'mid climb');
   capture('climbing');
   for(let i=0;i<16;i++)tick();
   check(onRvRoof(v,p),'reach roof');
   capture('roof');
   tick({interact:true});
   for(let i=0;i<27;i++)tick();
   check(!p.rvClimb&&!p.groundHeight&&Math.hypot(p.x-foot.x,p.y-foot.y)<2,'ladder descent');
   tick({interact:true});
   for(let i=0;i<27;i++)tick();
   const oldX=p.x;
   for(let i=0;i<6;i++)tick({x:Math.sin(v.heading),y:-.72*Math.cos(v.heading)});
   check(onRvRoof(v,p)&&p.x>oldX+2,'walk across roof');
   for(let i=0;i<5;i++)tick({jump:true,y:1});
   check(p.jumpHeight>RV_ROOF,'take off from roof');
   capture('leap');
   for(let i=0;i<35;i++)tick({y:i<12?1:0});
   check(!p.jumpHeight&&!p.groundHeight&&!p.vehicleId,'land outside RV');
   move(foot);tick({interact:true});
   for(let i=0;i<27;i++)tick();
   toCab(rider,v);
   check(interactHouseVehicle(g,rider)&&rider.vehicleId===v.id,'roof ride driver');
   const startX=p.x;
   for(let i=0;i<10;i++)g.update(.05,{'pad:0':{x:.7,vehicleGas:1}});
   check(Math.abs(startX-p.x)>2&&onRvRoof(v,p),'roof rider follows moving RV');
   capture('moving-roof');
   v.speed=0;interactHouseVehicle(g,rider);
   Object.assign(rider,carProject(v,-10,90));interactHouseVehicle(g,rider);
  }
  move(carProject(v,0,v.h*.5+20));
  check(interact()&&ridingDeck(v,p),v.kind+' board');
  const beforeWalk=p.x;
  tick({x:1});
  check(Math.abs(p.x-beforeWalk)>.1,v.kind+' actual step');
  shot('inside-'+v.kind,{x:v.x,y:v.y-35,zoom:1.6});
  check(ridingDeck(v,p),v.kind+' walk');
  check(interact()&&!ridingDeck(v,p),v.kind+' step out');
  Object.assign(rider,carProject(v,0,v.h*.5+20));
  check(interactHouseVehicle(g,rider)&&ridingDeck(v,rider),v.kind+' rider');
  if(v.kind==='rv')toCab(p,v);
  else move(vehicleDoorPoint(v,VEHICLE_SEATS[0]));
  check(interact()&&p.vehicleId===v.id,v.kind+' driver');
  for(let i=0;i<8;i++)tick();
  if(v.kind==='rv'){
   const puff=v.exhaust?.[0];
   const y=puff?.y;tick();
   check(puff?.y<y,'idle exhaust rises');
  }
  const start=v.x;
  for(let i=0;i<9;i++)tick({x:.75,y:-1});
  check(Math.abs(v.x-start)>1&&Math.abs(v.roll)>0,v.kind+' turn');
  check(ridingDeck(v,rider),v.kind+' carried');
  shot('ride-'+v.kind,{x:v.x,y:v.y-35,zoom:1.6});
  for(let i=0;i<6;i++)tick({y:1});
  check(v.pitch>0,v.kind+' brake pitch');
  v.speed=0;if(p.vehicleId)interactHouseVehicle(g,p);
  if(v.kind==='rv')for(const player of [p,rider]){
   Object.assign(player,carProject(v,-10,90));interactHouseVehicle(g,player);
  }
  rider.groundHeight=0;
 }
 const truck=currentTruck(t);
 move(carProject(truck,90,87));
 check(interact()&&p.scoopShop,'visit');
 shot('shop',{x:truck.x,y:truck.y-35,zoom:1.5});
 check(interact()&&p.ui?.sundae,'vendor');
 if(p.ui?.sundae){
  const {merchantPanel}=await import('./src/merchant-ui.mjs');
  const panel=document.createElement('div');
  merchantPanel(panel,g,p,(label,id,fn)=>{const b=document.createElement('button');b.textContent=label;b.onclick=fn;return b;},renderer.animator,{});
  check(panel.querySelectorAll('.merchant-row').length===5&&panel.textContent.includes('Take · Free'),'vendor panel');
  p.coins=0;check(merchantRows(g,p).length===5,'five flavors');
  merchantAction(g,p,'use');check(p.coins===0&&p.inventory.some(i=>i?.type==='diagon_ice_cream_mint_chip'),'free scoop');
  merchantAction(g,p,'close');p.shopAlong=80;interact();
 }
 move(carProject(truck,-55,-53));
 check(interact()&&p.vehicleId===truck.id,'take truck');
 for(let i=0;i<12;i++)tick({y:-1,x:.25});
 check(currentTruck(t).x>truck.x+1,'drive truck');
 check(t.finalGame.speech?.['sundae-driver']?.text.includes('Stop'),'stop bubble');
 shot('drive',{x:p.x,y:p.y-35,zoom:1.4});
 const {GameAudio}=await import('./src/audio.mjs');
 const audio=new GameAudio();
 audio.ctx=new OfflineAudioContext(2,44100,44100);
 audio.buses={sfx:audio.ctx.destination};audio.spatial=()=>({pan:0,attenuation:1});
 audio.updateVehicleEngines({house:{vehicles:[{kind:'rv',engineOn:true}]}},true);
 const samples=(await audio.ctx.startRendering()).getChannelData(0);
 check(samples.some(x=>Math.abs(x)>.0001),'offline idle waveform');
 return {checks,images,failure:checks.some(c=>!c[1])};
}
