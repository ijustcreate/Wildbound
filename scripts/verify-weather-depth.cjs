const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {spawnSync} = require('node:child_process');

const root = path.resolve(__dirname, '..');
const base = path.resolve(process.env.WILDBOUND_VERIFY_APP || root);

if (!process.versions.electron) {
 const env = {...process.env};
 delete env.ELECTRON_RUN_AS_NODE;
 const executable = process.platform === 'win32' ? 'electron.exe' : 'electron';
 const child = spawnSync(path.join(root, 'node_modules', 'electron', 'dist', executable), [__filename, '--mute-audio'], {
  cwd: root, env, encoding: 'utf8', timeout: 310000, windowsHide: true,
 });
 process.stdout.write(child.stdout || '');
 process.stderr.write(child.stderr || '');
 if (child.error) console.error(child.error);
 process.exit(child.status ?? 1);
}

const {app, BrowserWindow} = require('electron');
const output = path.join(root, 'test-output', 'weather-depth', base === root ? 'source' : 'packaged');
fs.mkdirSync(output, {recursive: true});
app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'wildbound-brinebell-')));
app.commandLine.appendSwitch('mute-audio');
const timer = setTimeout(() => app.exit(1), 300000);

app.whenReady().then(async () => {
 const win = new BrowserWindow({show: false, width: 1240, height: 800, webPreferences: {backgroundThrottling: false}});
 win.webContents.setAudioMuted(true);
 const errors = [];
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
  console.error(error.stack);
  app.exit(1);
 } finally {
  clearTimeout(timer);
 }
});

async function survey(){
 await wildboundBoot.ready;
 const tools=wildboundPolishTest,load=n=>import('./src/'+n+'.mjs');
 const [{Game},{Renderer},{enterWildLands},{WILD_HOMESTEAD:home},{wildHomestead}]=await Promise.all(['core','render','wild-lands','overlook-maze-layout','wild-homestead-layout'].map(load));
 const next=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=()=>0;await new Promise(resolve=>next(resolve));
 window.Worker=undefined;
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','North fence');
 g.persist=g.onSound=()=>{};g.spriteLibrary=tools.assets.library;tools.game=g;
 enterWildLands(g,{persistent:true,homeStart:true,finalGame:true});tools.show('play');
 const canvas=document.getElementById('game-canvas'),r=new Renderer(canvas,tools.assets);tools.renderer=r;
 const t=g.trainTest,images={},checks=[],expect=(v,k)=>{if(!v)throw Error(k);checks.push(k);};
 t.preparing=false;g.sky.elapsed=120;g.time=11;t.time=11;r.setDynamicShadows(false);
 const x=home.x-160,y=home.y-688+11;
 Object.assign(p,{x,y,faceX:0,faceY:1,ui:null,trainRide:null,moving:false});r.cameraOverride={x,y:y-12,zoom:1.45};
 function frame(){r.draw(g,.05,{sealCapture:true});return canvas.toDataURL();}
 for(let i=0;i<3;i++)frame();
 images['north-ward']=frame();
 expect(!!t.finalGame&&!t.finalGame.opened,'Unopened ward, hero eleven units inside the northern boundary');
 const [{weatherShelters,daylightBeams,beamExposure,rainRoofAt,weatherBounds},{drawWorldRain,drawRainImpact},{runtimeSun}]=await Promise.all(['weather-shelter','rain-contacts','realtime-shadows'].map(load));
 const house=wildHomestead(t.design),floor=house.floors[0];
 const cam=(x,y,zoom=.9)=>{r.cameraOverride={x,y,zoom};r.trainScene=null;};
 const set=(x,y)=>Object.assign(p,{x,y,room:null,ui:null});
 t.finalGame.opened=true;t.noticeUntil=0;g.sky.elapsed=4;
 const angle=runtimeSun(g,206,54).azimuth*Math.PI/180,dx=-Math.cos(angle),dy=-Math.sin(angle);
 const door=house.doors.find(d=>d.y===floor.y&&d.kind==='door');
 const windowWall=house.walls.find(b=>b.kind==='window'&&b.y===floor.y);
 const entry=slot=>({x:slot.x+slot.w/2+dx*32,y:slot.y+slot.h+.5+dy*32});
 const inner=entry(door);set(inner.x,inner.y);cam(inner.x,inner.y,.92);
 const bounds=weatherBounds(r.cameraOverride,800,600);
 const shelter=()=>weatherShelters(g,bounds).find(s=>s.floor===floor);
 const exposure=point=>beamExposure(daylightBeams(shelter(),angle,g.time),point.x,point.y);
 door.open=false;images['sun-closed-door']=frame();expect(exposure(inner)===0,'Closed north door blocks direct flare');
 door.open=true;images['sun-open-door']=frame();expect(exposure(inner)>.3,'Open north door admits a shaft and direct flare');door.open=false;
 const winPoint=entry(windowWall);set(winPoint.x,winPoint.y);cam(p.x,p.y,.92);images['sun-window']=frame();expect(exposure(winPoint)>.2,'Sun-facing glass transmits light into the room');
 const solid=entry(house.walls.find(b=>b.kind==='wall'&&b.y===floor.y&&b.w>40));
 expect(exposure(solid)===0,'An intact sun-facing wall blocks direct light');
 g.sky.elapsed=105;g.time=12.25;
 const weatherQuest={done:false,x:floor.x+floor.w/2,y:floor.y-30,card:{weather:'rain'},steps:[],index:0};
 // Lighting and rain use the real scene. Suppress board objective labels for this weather-only fixture.
 weatherQuest.room='weather-fixture';(t.homesteadBoard??={}).quests=[weatherQuest];
 const viewAt=(x,y)=>{cam(x,y,.72);for(let i=0;i<6;i++){g.time+=.16;r.draw(g,.16,{sealCapture:true});}return frame();};
 set(floor.x+floor.w/2,floor.y-50);images['rain-roof']=viewAt(p.x,p.y+85);
 expect(rainRoofAt(weatherShelters(g,bounds),floor.x+60,floor.y+80)==='roof','Exterior roof receives rain contacts');
 set(floor.x+floor.w/2,floor.y+70);images['rain-cutaway']=viewAt(p.x,p.y-40);
 const test=document.createElement('canvas');test.width=500;test.height=300;const pen=test.getContext('2d');
 const camera={x:p.x,y:floor.y,zoom:1};pen.translate(250-camera.x,150-camera.y);
 drawWorldRain(pen,g,camera,500,300,1);
 const pixelCount=(x,y,w,h)=>{const pixels=pen.getImageData(x,y,w,h).data;let count=0;for(let i=3;i<pixels.length;i+=4)if(pixels[i])count++;return count;};
 expect(pixelCount(30,152,440,146)===0,'Cutaway room has zero painted rain pixels');
 expect(pixelCount(30,1,440,115)>15,'Rain remains visible outside the same cutaway');
 const gallery=document.createElement('canvas');gallery.width=620;gallery.height=150;const gc=gallery.getContext('2d');
 gc.fillStyle='#23332f';gc.fillRect(0,0,620,150);gc.font='14px system-ui';gc.fillStyle='#eee3c0';gc.fillText('Rain contacts  ·  early, middle and late impact frames',17,25);
 for(const [i,kind] of ['ground','water','roof'].entries()){
  gc.fillStyle='#ccbfa0';gc.fillText(kind,16+i*204,53);
  for(let j=0;j<3;j++){gc.save();gc.translate(42+i*204+j*57,93);gc.scale(2,2);drawRainImpact(gc,0,0,[.12,.46,.8][j],kind);gc.restore();}
 }
 images['rain-contacts']=gallery.toDataURL();

 return {images,checks};
}
