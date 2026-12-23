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
const output = path.join(root, 'test-output', 'maple-era-isolation', baseline ? 'lighting-before' : base === root ? 'source' : 'packaged');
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
 const tools=wildboundPolishTest;
 const [{Game},{Renderer},{enterWildLands},{X,Y,courtBlocked}, {syncCourtCars}, {houseVehicleEntry,vehicleDoorPoint,VEHICLE_SEATS,interactHouseVehicle}, {carProject}, time, {treeSeason}, {homesteadWard}, {wildHomesteadPrompt}, {carSupport}, {mapleTeamTarget}] = await Promise.all([
 import('./src/core.mjs'),import('./src/render.mjs'),import('./src/wild-lands.mjs'),import('./src/maple-court.mjs'),import('./src/maple-court-life.mjs'),import('./src/house-vehicles.mjs'),import('./src/car-projection.mjs'),import('./src/car-time.mjs'),import('./src/forest-tree-art.mjs'),import('./src/final-expedition.mjs'),import('./src/wild-homestead.mjs'),import('./src/car-surface.mjs'),import('./src/maple-horse-team.mjs')]);
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Time scout');
 g.persist=g.onSound=()=>{};g.spriteLibrary=tools.assets.library;tools.game=g;
 const entered=enterWildLands(g,{persistent:true,homeStart:true});if(!entered.ok)throw Error('Native Wilds entry failed');
 tools.show('play');
 const canvas=document.getElementById('game-canvas'),renderer=new Renderer(canvas,tools.assets);tools.renderer=renderer;
 const t=g.trainTest;t.finalGame={opened:false,neighborhood:true,last:{},cells:{}};t.time=110;syncCourtCars(g);
 const fleet=t.finalGame.courtCars,rv=fleet.find(v=>v.kind==='rv'), car=fleet.find(v=>v.kind==='time-machine');
 const images={},checks=[],details={};
 const check=(ok,label)=>{checks.push({ok:!!ok,label});if(!ok&&!baseline)throw Error(label);};
 const place=(x,y)=>{Object.assign(p,{x,y,trainGround:0,trainVisualLift:0,groundHeight:0,jumpHeight:0,jumpVelocity:0,swimming:false,underBridge:false,trainDeck:false,invuln:999,ui:null,moving:false});t.previous.clear();t.preparing=false;t.noticeUntil=0;if(g.sky)g.sky.elapsed=120;};
 const tick=(input={})=>g.update(.05,{keyboard:input});
 const shot=(name,x,y,zoom=.75)=>{renderer.trainScene=null;renderer.cameraOverride={x,y,zoom};renderer.draw(g,.05,{sealCapture:true});images[name]=canvas.toDataURL();};
 const ladder=carProject(rv,30,rv.h*.5+23);
 place(ladder.x,ladder.y);tick();check(houseVehicleEntry(g,p)?.ladder,'Modern RV ladder works');
 shot('modern-rv',rv.x,rv.y);
 Object.assign(car,{x:X(88),y:Y(61),heading:-Math.PI/2});
 const q=vehicleDoorPoint(car,VEHICLE_SEATS[0]);place(q.x,q.y);check(interactHouseVehicle(g,p)&&p.vehicleId===car.id,'Delorean actual entry');
 for(let j=0;j<190&&!p.mapleWest;j++)tick({y:-1});
 check(p.mapleWest&&t.finalGame.western,'Native driving transition to West');
 car.speed=0;interactHouseVehicle(g,p);place(ladder.x,ladder.y);tick();
 details.westLadder=houseVehicleEntry(g,p)?.seat?.label||null;details.westPrompt=wildHomesteadPrompt(g,p);
 check(!houseVehicleEntry(g,p),'No modern ladder interaction');
 check(!String(wildHomesteadPrompt(g,p)).includes('RV'),'No RV prompt');
 place(rv.x,rv.y);p.groundHeight=94;check(carSupport(g,p)===0,'No ghost RV roof support');
 check(!courtBlocked(rv.x,rv.y,0,[rv],p,t.finalGame)||courtBlocked(rv.x,rv.y,0,[],p,t.finalGame),'No added RV collision');
 shot('west-rv',rv.x,rv.y);
 place(homesteadWard.left+300,homesteadWard.top+220);tick();shot('west-homestead',p.x,p.y,.5);
 shot('west-woodland',X(70),Y(92),.52);shot('west-farm',X(95),Y(288),.8);
 details.seasons=Array.from({length:100},(_,i)=>treeSeason({x:i,y:i,seed:i,treeType:'oak'},g)).reduce((a,v)=>(a[v]=(a[v]||0)+1,a),{});
 check(details.seasons.autumn>50&&details.seasons.winter>15,'Autumn and bare deciduous mix');
 check(treeSeason({x:1,y:1,treeType:'pine'},g)==='summer','Pines stay evergreen');
 check(t.finalGame.mapleTeams?.wagons?.length>0,'Authentic western wagons remain');
 check(fleet.includes(rv)&&g.house.vehicles.includes(rv),'Modern RV retained in fleet');
 Object.assign(car,{x:X(88),y:Y(61),heading:-Math.PI/2,speed:0});const door=vehicleDoorPoint(car,VEHICLE_SEATS[0]);place(door.x,door.y);
 check(interactHouseVehicle(g,p)&&p.vehicleId===car.id,'West Delorean entry');
 for(let j=0;j<190&&p.mapleWest;j++)tick({y:-1});
 check(!p.mapleWest&&!t.finalGame.western,'Native driving return to present');
 car.speed=0;interactHouseVehicle(g,p);place(ladder.x,ladder.y);tick();
 check(houseVehicleEntry(g,p)?.ladder,'Modern RV ladder restored');
 shot('modern-return',rv.x,rv.y);
 place(homesteadWard.left+300,homesteadWard.top+220);tick();shot('modern-homestead',p.x,p.y,.5);
 return {images,checks,details};
}
