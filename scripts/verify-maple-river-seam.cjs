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
const output = path.join(root, 'test-output', 'maple-river-seam', baseline ? 'before' : base === root ? 'source' : 'packaged');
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


async function verify(){try{
 await wildboundBoot.ready;const tools=wildboundPolishTest;
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const [{Game},{Renderer},{enterWildLands},{X,Y,courtWater,makeCourtCars,lots,cottages,courtBlocked},{waterAt},{wildLandsSurfaceAt},{syncCourtCars}]=await Promise.all([
 import('./src/core.mjs'),import('./src/render.mjs'),import('./src/wild-lands.mjs'),import('./src/maple-court.mjs'),import('./src/environment.mjs'),import('./src/wild-lands-world.mjs'),import('./src/maple-court-life.mjs')]);
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Maple river survey');
 const canvas=document.getElementById('game-canvas'),r=new Renderer(canvas,tools.assets),checks=[],images={};
 const check=(v,label)=>{checks.push({pass:!!v,label});};
 const place=(u,v)=>Object.assign(p,{x:X(u),y:Y(v),trainGround:0,trainVisualLift:0,groundHeight:0,jumpHeight:0,jumpVelocity:0,swimming:false,underBridge:false,invuln:999,ui:null});
 const frame=(name,u,v,z=1)=>{r.trainScene=null;r.cameraOverride={x:X(u),y:Y(v),zoom:z};r.draw(g,.05,{sealCapture:true});images[name]=canvas.toDataURL();};
 tools.game=g;tools.renderer=r;tools.show('play');g.persist=g.onSound=()=>{};g.spriteLibrary=tools.assets.library;if(tools.paused)tools.resume();
 check(enterWildLands(g,{persistent:true,homeStart:true,finalGame:true}).ok,'Native starter entry');
 const t=g.trainTest;t.preparing=false;t.noticeUntil=0;g.sky.elapsed=120;syncCourtCars(g);
 const baseline=makeCourtCars().at(-1).y===Y(37);
 place(160,38);g.update(.05,{keyboard:{}});frame('maple-feature',175,37,.9);
 frame('maple-neighborhood',193,2,.35); frame('north-driveway-join',189,59,.85);frame('east-driveway-join',192,128,.85);frame('south-driveway-join',29,310,.85);
 const at=(u,v)=>waterAt(g,X(u),Y(v));
 const water=at(180,41),native=wildLandsSurfaceAt(t.design,X(180),Y(41));
 if(baseline){check(water==='grass'&&native!=='grass','Baseline false dry state at visible Wilds river');}
 else{
  check(cottages[1].left<X(204-31/2),'Park house moved west');
  check(lots[1].left>=X(175.3),'Parcel does not overlap editable villa');
  check(water==='water'&&native==='water','Same water in both layers at annotated location');
  check(at(189,41)==='grass','Walkable bridge over real water');
  check(at(193,9)==='grass','New parcel dry');const {mapleFishHabitat}=await import('./src/wild-coastal-critters.mjs');check(mapleFishHabitat(X(180),Y(41))&&!mapleFishHabitat(X(189),Y(41)),'Fish release habitat covers real river but not deck');
  const b=cottages[1];check(!courtBlocked(b.entry.x,b.entry.y+30,8,t.finalGame.courtCars,null,t.finalGame),'Front door has free standing approach');
  const gate=lots[1].gate;check(!courtBlocked(gate.x,gate.y,8,t.finalGame.courtCars,null,t.finalGame),'Fence gate open and accessible');
  // Real walk into the river from its adjacent grass bank.
  place(160,39);const before=p.x;for(let i=0;i<120;i++){g.update(.05,{keyboard:{x:1,y:0}});if(p.swimming)break;}
  check(p.x>before+10,'Native movement reached river');check(p.swimming,'Native wet actor state triggers swimming');
 }
 // Normal open-Wilds layer after neighborhood event is completed.
 if(!baseline){const {crossTimeSpeed}=await import('./src/car-time.mjs');place(189,60);const car={kind:'time-machine',speed:10000,seats:{},x:p.x,y:p.y};crossTimeSpeed(g,p,car,0);check(p.mapleWest&&t.finalGame.western,'Native time-machine era transition');frame('period-river-and-drive',183,42,.85);check(at(180,41)==='water','Period river remains wet');p.mapleWest=false;t.finalGame.western=false;}t.finalGame.opened=true;place(175,38);g.update(.05,{keyboard:{}});frame('wilds-feature',175,37,.9);
 check(wildLandsSurfaceAt(t.design,X(180),Y(41))===native,'Wilds underlying native feature retained');
 return {images,checks,water,native,failure:checks.some(c=>!c.pass)};}catch(error){return {images:{},checks:[],failure:true,detail:error.stack};}
}