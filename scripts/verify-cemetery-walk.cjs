const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {spawnSync} = require('node:child_process');

const root = path.resolve(__dirname, '..');
const base = path.resolve(process.env.WILDBOUND_VERIFY_APP || root);
const film=process.argv.includes('--lantern-film');
const baseline = process.argv.includes('--baseline');

if (!process.versions.electron) {
 const env = {...process.env};
 delete env.ELECTRON_RUN_AS_NODE;
 const electron = path.join(root, 'node_modules', 'electron', 'dist', process.platform === 'win32' ? 'electron.exe' : 'electron');
 const child = spawnSync(electron, [__filename, ...process.argv.slice(2), '--mute-audio'], {
  cwd: root, env, encoding: 'utf8', timeout: film?1200000:360000, windowsHide: true,
 });
 process.stdout.write(child.stdout || '');
 process.stderr.write(child.stderr || '');
 if (child.error) console.error(child.error);
 process.exit(child.status ?? 1);
}

const {app, BrowserWindow} = require('electron');
const output = path.join(root, 'test-output', 'cemetery', baseline ? 'lighting-before' : base === root ? 'source' : 'packaged');
fs.mkdirSync(output, {recursive: true});
app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'wildbound-terrain-')));
app.commandLine.appendSwitch('mute-audio');
const timer = setTimeout(() => app.exit(1), film?1180000:350000);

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
  if(film){
   const frames=path.join(output,'lantern-frames');
   fs.mkdirSync(frames,{recursive:true});
   await win.webContents.executeJavaScript('('+survey+')(false,true)');
   for(let i=0;i<312;i++){
    const data=await win.webContents.executeJavaScript('window.lanternFrame()');
    fs.writeFileSync(path.join(frames,String(i).padStart(4,'0')+'.png'),Buffer.from(data.split(',')[1],'base64'));
    if(i%24===0)console.log('frame',i);
   }
   console.log(JSON.stringify({errors,muted:win.webContents.isAudioMuted()}));
   app.exit(errors.length?1:0);return;
  }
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

async function survey(baseline,film=false) {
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
 if(film){
  const {tendCemetery}=await import('./src/cemetery-residents.mjs');
  place(3660,6485);
  delete t.keeperPair;
  const dt=1/24;
  g.sky.elapsed=336;
  for(let i=0;i<77;i++)tendCemetery(t,dt,true,336);
  const frame=document.createElement('canvas');
  frame.width=768;frame.height=432;
  const pen=frame.getContext('2d');
  pen.imageSmoothingEnabled=false;
  let x=t.keeperPair.man.x,y=t.keeperPair.man.y-20;
  window.lanternFrame=()=>{
   t.time+=dt;g.time+=dt;g.sky.elapsed+=dt;
   tendCemetery(t,dt,true,g.sky.elapsed);
   const {man}=t.keeperPair;
   x+=(man.x-x)*.16;y+=(man.y-20-y)*.16;
   renderer.trainScene=null;
   renderer.cameraOverride={x,y,zoom:2.25};
   renderer.draw(g,dt,{sealCapture:true});
   pen.drawImage(canvas,Math.floor((canvas.width-frame.width)/2),Math.floor((canvas.height-frame.height)/2),frame.width,frame.height,0,0,frame.width,frame.height);
   return frame.toDataURL();
  };
  return true;
 }
 const distance=o=>Math.round(Math.min(...[t.route,...t.otherRoutes].map(r=>nearestTrainTrack(r,o.x,o.y).distance)));
 samples.doors=all.filter(o=>o.kind==='mausoleum').map(o=>[o.x,o.y,distance(o)]);
 samples.site=all.filter(o=>o.id?.startsWith?.('cemetery-cache')).map(o=>[o.kind,o.x,o.y,distance(o)]);
 shot('garden',{x:3700,y:6350,zoom:1});
 const treeScene={x:3800,y:6120,zoom:1};
 place(3750,6176);
 for(const [label,hour] of [['day',120],['dusk',278],['moon',365]]){
  g.sky.elapsed=hour;
  shot('yew-'+label,treeScene);
 }
 place(3540,6300);g.sky.elapsed=365;
 shot('rose-light',{x:3560,y:6250,zoom:1});
 g.sky.elapsed=120;
 if(!baseline){
  const {wildHomestead}=await import('./src/wild-homestead-layout.mjs');
  const home=wildHomestead(design());
  if(home?.hearth){
   const {x,y}=home.hearth;
   place(x,y+54);
   shot('player-home-reference',{x,y:y+45,zoom:1.2});
   place(3750,6176);
  }
  const {stairs,cemeteryDoors}=await import('./src/cemetery-vaults.mjs');
  const stones=all.filter(o=>o.kind==='gravestone');
  samples.stones=stones.length;samples.flowers=stones.filter(o=>o.flowers).length;
  expect(samples.doors.length===5,'Five visible mausoleums');
  const {drawCemeteryFence}=await import('./src/wild-lands-art.mjs');
  let margin=Infinity;
  drawCemeteryFence({fillRect(x,y,w,h){
   margin=Math.min(margin,distance({x:x+w/2,y:y+h/2})-Math.hypot(w,h)/2);
  }},{left:0,top:0,right:16000,bottom:9600},t);
  samples.perimeterMargin=Math.floor(margin);
  expect(Number.isFinite(margin)&&margin>50,'Perimeter pixels and piers clear the rails');
  const {drawGraveyardCritter,cemeteryCritter}=await import('./src/graveyard-art.mjs');
  const rose=all.find(o=>o.rose&&o.variant===0);
  const strip=document.createElement('canvas');strip.width=960;strip.height=144;
  const pen=strip.getContext('2d');
  pen.fillStyle='#303f35';pen.fillRect(0,0,960,144);
  for(let i=0;i<10;i++){
   const time=i*Math.PI*2/(9*15),a=cemeteryCritter(rose,time);
   pen.save();pen.translate(48+i*96,96);pen.scale(4,4);
   drawGraveyardCritter(pen,{...a,x:0,y:0},time);pen.restore();
  }
  images.moths=strip.toDataURL();
  const fx=await import('./src/cemetery-night.mjs');
  const view={},box={left:3340,top:6000,right:3960,bottom:6600};
  const scene=all.filter(o=>o.x>3300&&o.x<4020&&o.y>5950&&o.y<6660);
  const fog=(time,dark,subjects=[])=>fx.prepareCemeteryNight(view,box,time,dark,scene,subjects,()=>true);
  expect(!fog(0,0),'Daylight disables the material');
  const spirits=[],field=fog(0,1,spirits);
  expect(spirits.length>0&&spirits.every(o=>Number.isFinite(o.depth)),'Wisps have ground depth');
  const {paintCemeteryProp,cemeterySky,cemeteryLights}=await import('./src/cemetery-lighting.mjs');
  const {drawGraveyardProp}=await import('./src/graveyard-art.mjs');
  const lights=cemeteryLights(scene,field,1,0);
  expect(lights.some(s=>s.owner.startsWith('wisp:'))&&lights.some(s=>s.color==='#ffb460'),'Shared wisp and candle lights');
  const sample=document.createElement('canvas');sample.width=sample.height=512;
  const brush=sample.getContext('2d',{willReadFrequently:true});
  const dense={w:2,h:2,x:0,y:0,step:10000,alpha:1,image:{data:new Uint8ClampedArray(16).fill(140)}};
  const {drawCemeteryResident,residentLights}=await import('./src/cemetery-resident-art.mjs');
  const {lodge,COTTAGE,room,dogBed,threshold}=await import('./src/keeper-cottage.mjs');
  const {drawLodge}=await import('./src/keeper-cottage-art.mjs');
  for(const kind of ['grave_briar','leafless_tree','keeper','dog',COTTAGE]){
   const actor=kind==='keeper'||kind==='dog';
   const o=actor?{x:3590,y:6300,face:1,id:kind,kind,graveyard:true,size:42}:scene.find(p=>p.kind===kind);
   const render=(sources,mist,elapsed=365)=>{
    brush.resetTransform();brush.clearRect(0,0,512,512);
    brush.translate(256-o.x,440-o.y);
    const frame={sun:elapsed===120?1:0,sources};
    paintCemeteryProp(brush,o,frame,cemeterySky({sky:{elapsed}},frame),mist,pen=>actor?drawCemeteryResident(pen,o,0,0):kind===COTTAGE?drawLodge(pen,0,0):drawGraveyardProp(pen,o,0));
    return brush.getImageData(0,0,512,512).data;
   };
   const base=render([],null),fog=render([],dense),day=render([],null,120);
   const lamp=render(residentLights([{id:'keeper',x:o.x+10,y:o.y,face:1}],1,0),null);
   let foot=0,above=0,warm=0,sun=0,silhouette=0;
   for(let n=0;n<base.length;n+=4){
    if(base[n+3]!==fog[n+3]||base[n+3]!==lamp[n+3])silhouette++;
    if(fog[n+2]>base[n+2]+2){
     if(Math.floor(n/2048)<440-(kind==='leafless_tree'?41:kind===COTTAGE?28:15))above++;else foot++;
    }
    if(lamp[n]>base[n]+5)warm++;
    if(day[n]!==base[n])sun++;
   }
   samples[kind]={foot,above,warm,sun,silhouette};
   expect(foot>12&&!above&&!silhouette,kind+' fog blends only at the base and preserves silhouette');
   expect(warm>12&&sun>12,kind+' responds to moving lights and daylight');
  }
  const sheet=document.createElement('canvas');sheet.width=8*64;sheet.height=4*60;
  const sheetPen=sheet.getContext('2d');
  for(let j=0;j<4;j++)for(let i=0;i<8;i++){
   const angle=i*Math.PI/4;
   drawCemeteryResident(sheetPen,{x:32+64*i,y:50+j*60,face:Math.sin(angle)>0?-1:1,faceX:-Math.sin(angle),faceY:Math.cos(angle),moving:true,id:'keeper'},j*.17,1);
  }
  images['silas-turns']=sheet.toDataURL();
  const lamp=lights.find(s=>s.owner.startsWith('votive:'));
  const nextLamp=cemeteryLights(scene,field,1,.8).find(s=>s.owner===lamp?.owner);
  expect(lamp&&nextLamp&&lamp.x!==nextLamp.x,'Swinging lamp carries its light');
  const {vaultIndex,vaultColors}=await import('./src/cemetery-vaults.mjs');
  const glass=all.filter(p=>p.kind==='mausoleum').map(p=>vaultColors[vaultIndex(p)][1]);
  expect(new Set(glass).size===5,'Five distinct window colors');
  const walker={id:'walker',x:3590,y:6310,hp:20,moving:true};
  const wakeView={};
  const wake=time=>fx.prepareCemeteryNight(wakeView,box,time,1,scene,[],()=>true,[walker]);
  wake(0);walker.x+=8;
  const disturbed=wake(.1);
  expect(Math.min(...disturbed.mask.filter((_,i)=>Math.abs(disturbed.x+i%disturbed.w*disturbed.step-3590)<8&&Math.abs(disturbed.y+Math.floor(i/disturbed.w)*disturbed.step-6310)<8))<.85,'Step opens a wake in the mist');
  walker.moving=false;
  const settled=wake(2),control=fog(2,1);
  expect(settled.mask.every((v,i)=>v===control.mask[i]),'Mist settles after movement');
  const still=[],stirred=[];
  fx.rosePetals(rose,2,[],still);
  fx.rosePetals(rose,2,[{x:still[0].petal.x,y:still[0].depth,moving:true}],stirred);
  expect(stirred[0].petal.y<still[0].petal.y,'Petals rise beside moving player');
  const point=spirits[0].wisp;
  fog(0,1);
  const at=time=>fx.wispAt(point.route,time);
  expect(Math.hypot(at(0).x-at(1).x,at(0).y-at(1).y)>2,'Wisp flight advances');
  for(const kind of ['leafless_tree','mausoleum']){
   const b=scene.find(o=>o.kind===kind).graveyardFootprint;
   expect(fx.mistOpacity(field,{x:b.x+b.w/2,y:b.y+b.h/2})<.04,'Mist excludes '+kind);
  }
  let peak=0,position;
  for(let y=6288;y<6350;y+=4)for(let x=3510;x<3670;x+=4){
   const level=fx.mistOpacity(field,{x,y});
   if(level>peak){peak=level;position={x,y};}
  }
  expect(peak>.25&&fx.mistOpacity(field,{...position,jumpHeight:36})===0,'Dense bank fades grounded players only');
  fog(4,1);
  expect(Math.abs(peak-fx.mistOpacity(field,position))>.01,'Mist advects over the path');
  place(position.x,position.y);
  const original=renderer.animator.draw,alpha=[];
  renderer.animator.draw=function(c,actor,...args){
   if(actor.id===p.id)alpha.push(c.globalAlpha);
   return original.call(this,c,actor,...args);
  };
  const before=t.time;
  t.time=0;g.sky.elapsed=365;
  shot('night',{x:3650,y:6310,zoom:1});
  samples.playerAlpha=alpha.slice();
  expect(alpha.some(a=>a<.8&&a>.35),'The real player fades in dense mist');
  t.time=4;shot('night-drift',{x:3650,y:6310,zoom:1});
  renderer.animator.draw=original;t.time=before;g.sky.elapsed=120;
  const iron=all.filter(o=>['cemetery_gate','cemetery_fence'].includes(o.kind));
  samples.minRail=Math.min(...iron.map(distance));
  expect(samples.minRail>=120,'Ironwork clears every train route');
  expect(samples.flowers/samples.stones>=.08&&samples.flowers/samples.stones<=.12,'One bouquet per ten graves');
  expect(all.filter(o=>o.rose).length===7,'Rose walk');
  const {cemeteryTarget}=await import('./src/cemetery-vaults.mjs');
  expect(stones.every(o=>cemeteryTarget(t,{x:o.x,y:o.y+25})?.stone===o),'All visible stones readable');
  const selected=all.find(o=>o.rose&&o.variant===3);
  place(selected.x,selected.y+32);
  const composition={x:selected.x,y:selected.y+4,zoom:1.6};
  expect(train.trainPrompt(g,p).includes('PICK ROSES'),'Pick prompt by the rose border');
  shot('roses-before',composition);
  const originalPack=p.inventory;
  const {ITEMS,BACKPACK_SLOTS}=await import('./src/items.mjs');
  p.inventory=Array.from({length:BACKPACK_SLOTS},()=>({type:'rose',qty:ITEMS.rose.stack}));
  expect(train.trainInteraction(g,p)&&!selected.picked&&!t.pickedRoses?.[selected.id],'Full pack leaves flowers intact');
  p.inventory=originalPack;
  const count=player=>player.inventory.reduce((n,item)=>n+(item?.type==='rose'?item.qty:0),0);
  const prior=count(p);
  tick({interact:true});tick();
  expect(selected.picked&&count(p)===prior+3,'Interact picks three blooms');
  expect(all.filter(o=>o.rose&&o.picked).length===1,'Neighbors keep their flowers');
  shot('roses-after',composition);
  const copy=sessions.restoreSession(JSON.parse(JSON.stringify(sessions.saveSession(g))));
  const restored=nativeWildProps(copy.trainTest,{left:3460,right:3740,top:6200,bottom:6400});
  expect(restored.find(o=>o.id===selected.id)?.picked&&count(copy.players[0])===prior+3,'Inventory and bare bush restored together');
  const {DAY_LENGTH,tickNightCycle}=await import('./src/night-cycle.mjs');
  tickNightCycle(g,DAY_LENGTH);
  expect(selected.roseBud===1&&!train.trainPrompt(g,p).includes('PICK ROSES'),'Small buds after one day');
  shot('rose-buds',composition);
  const budding=sessions.restoreSession(JSON.parse(JSON.stringify(sessions.saveSession(g))));
  const savedBush=nativeWildProps(budding.trainTest,{left:3460,right:3740,top:6200,bottom:6400}).find(o=>o.id===selected.id);
  expect(savedBush?.roseBud===1&&savedBush.picked,'Saved garden restores buds');
  tickNightCycle(g,DAY_LENGTH);
  expect(selected.roseBud===2&&!train.trainPrompt(g,p).includes('PICK ROSES'),'Closed red buds after two days');
  shot('rose-buds-red',composition);
  tickNightCycle(g,DAY_LENGTH);
  expect(!selected.picked&&train.trainPrompt(g,p).includes('PICK ROSES'),'Flowers return after three days');
  shot('roses-regrown',composition);
  expect(train.trainInteraction(g,p)&&count(p)===prior+6&&selected.picked&&!selected.roseBud,'Regrown flowers harvest again');
  const icon=document.createElement('canvas');icon.width=icon.height=96;
  const {drawItem}=await import('./src/item-art.mjs');
  drawItem(icon.getContext('2d'),'rose',48,48,96);
  images.rose=icon.toDataURL();
  const routes=fx.graveFlights(t.cemeteryMarkers);
  const garden=routes.find(r=>r.id.startsWith('wisp:garden'));
  expect(garden&&garden.stops.every(s=>s.turns>=1&&s.turns<=2&&s.p!==s.next),'Wisps visit different markers after one or two laps');
  const first=garden.stops[0];
  place(first.p.x-46,first.p.y+24);g.sky.elapsed=365;
  const oldTime=t.time;
  t.time=garden.period-garden.offset+.95;
  shot('wisp-orbit',{x:first.p.x,y:first.p.y,zoom:1.35});
  t.time+=first.orbit+first.travel;
  shot('wisp-next',{x:first.next.x,y:first.next.y,zoom:1.35});
  t.time=oldTime;g.sky.elapsed=120;
  const stone=stones.find(o=>o.flowers);
  place(stone.x,stone.y+30);
  expect(train.trainInteraction(g,p)&&train.trainPrompt(g,p).includes('IN MEMORY'),'Read inscription');
  shot('inscription',{x:p.x,y:p.y,zoom:1});
  const {cemeteryResidents,tendCemetery}=await import('./src/cemetery-residents.mjs');
  const pipSheet=document.createElement('canvas');
  pipSheet.width=8*48;pipSheet.height=5*42;
  const pcDog=pipSheet.getContext('2d',{willReadFrequently:true});
  const directions=new Set();
  for(let i=0;i<8;i++){
   const angle=i*Math.PI/4;
   const dog={id:'dog',faceX:-Math.sin(angle),faceY:Math.cos(angle),x:24+i*48};
   for(let j=0;j<5;j++){
    drawCemeteryResident(pcDog,{...dog,y:32+j*42,moving:j<2,speed:j===1?32:23,distance:1+j*3,idle:j===3?2:0,wag:j===4?3:0},.32,1);
   }
   directions.add(pcDog.getImageData(i*48,0,48,42).data.join(','));
  }
  expect(directions.size===8,'Pip has eight unique walk views');
  const dogPreview=document.createElement('canvas');dogPreview.width=pipSheet.width*3;dogPreview.height=pipSheet.height*3;
  const dogPen=dogPreview.getContext('2d');dogPen.fillStyle='#52605b';dogPen.fillRect(0,0,dogPreview.width,dogPreview.height);
  dogPen.imageSmoothingEnabled=false;dogPen.drawImage(pipSheet,0,0,dogPreview.width,dogPreview.height);
  images['pip-turns']=dogPreview.toDataURL();
  const {spirits:castSpecs}=await import('./src/cemetery-spirit-motion.mjs');
  const portrait=document.createElement('canvas');
  portrait.width=5*89;portrait.height=84;
  const pc=portrait.getContext('2d',{willReadFrequently:true});
  const saveTime=t.time;
  const separate=cemeteryResidents(t,cemeteryDoors).filter(a=>typeof a.id==='number');
  expect(separate.length===5,'Five native spirits at distinct haunts');
  for(const a of separate){
   const spec=castSpecs[a.id],samples=new Set();
   const actor={...a,x:44,y:66};
   for(let j=0;j<12;j++){
    pc.clearRect(a.id*89,0,89,84);
    pc.save();pc.translate(a.id*89,0);
    drawCemeteryResident(pc,actor,spec.period*j/12,1);pc.restore();
    const rgba=pc.getImageData(a.id*89,0,89,84).data;
    let maximum=0,checksum=0;
    for(let k=3;k<rgba.length;k+=4){
     maximum=Math.max(maximum,rgba[k]);checksum=(checksum*31+rgba[k])>>>0;
    }
    if(maximum>245||maximum<135)throw Error('Ghost opacity '+spec.name+' '+maximum);
    samples.add(checksum);
   }
   expect(samples.size===12,spec.name+' has a moving translucent silhouette');
   place(a.x+102,a.y+70);g.sky.elapsed=355;
   shot('haunt-'+spec.name,{x:a.x,y:a.y-22,zoom:1.7});
  }
  const lineup=document.createElement('canvas');
  lineup.width=portrait.width*3;lineup.height=portrait.height*3;
  const lp=lineup.getContext('2d');lp.fillStyle='#172331';lp.fillRect(0,0,lineup.width,lineup.height);
  lp.imageSmoothingEnabled=false;lp.drawImage(portrait,0,0,lineup.width,lineup.height);
  images['ghost-lineup']=lineup.toDataURL();
  t.time=saveTime;
  const resident=id=>cemeteryResidents(t,cemeteryDoors).find(a=>a.id===id);
  const blocked=(x,y)=>train.trainWorldBlocked(g,x,y,7,false,false,0,false,p);
  function speak(id){
   const a=resident(id);
   for(const [dx,dy] of [[0,16],[0,6],[12,0],[-12,0],[0,-10],[0,26]]){
    place(a.x+dx,a.y+dy);
    if(!blocked(p.x,p.y)&&train.trainPrompt(g,p).includes(a.name.toUpperCase()))break;
   }
   expect(!blocked(p.x,p.y)&&train.trainPrompt(g,p).includes(a.name.toUpperCase())&&train.trainInteraction(g,p),'Talk to '+a.name+' at '+p.x+','+p.y+' '+train.trainPrompt(g,p));
  }
  delete t.keeperPair;
  for(let j=0;j<50;j++)tendCemetery(t,.05,false);
  place(3552,6289);
  expect(t.keeperPair.man.tending&&train.trainPrompt(g,p).includes('PICK ROSES'),'Picking by a working keeper');
  place(3515,6327);
  shot('keeper-day',{x:3550,y:6260,zoom:1.4});
  delete t.keeperPair;
  tendCemetery(t,.05,false);
  speak('keeper');
  speak('dog');
  t.keeperPair.pause=0;
  t.noticeUntil=0;
  g.sky.elapsed=360;
  let obstruction;
  const pipShots=new Set();
  const groundPass=renderer.worldLights.drawGround,lanternSamples=[];
  renderer.worldLights.drawGround=function(ctx,frame,...args){
   groundPass.call(this,ctx,frame,...args);
   const source=frame?.sources.find(s=>s.owner==='churchyard:keeper');
   if(!source)return;
   brush.resetTransform();brush.clearRect(0,0,512,512);
   brush.translate(256-source.x,256-source.y);
   groundPass.call(this,brush,{...frame,sources:[source]});
   const rgb=brush.getImageData(256,292,1,1).data;
   lanternSamples.push({x:source.x,y:source.y,red:rgb[0],blue:rgb[2],alpha:rgb[3]});
  };
  for(let j=0;j<2360;j++){
   t.time+=.05;
   tendCemetery(t,.05,true);
   const {man,dog,excursion}=t.keeperPair;
   const pose=dog.gesture==='sniff'?excursion.target.kind:dog.gesture|| (dog.speed>50&&dog.moving?'run':null);
   if(pose&&!pipShots.has(pose)&&(!dog.gesture||dog.gestureTime>.42)){
    pipShots.add(pose);
    shot('pip-'+pose,{x:dog.x,y:dog.y-17,zoom:2});
   }
   for(const a of [man,dog])if(!obstruction&&blocked(a.x,a.y))obstruction=[j,a.id,a.x,a.y];
   if(j===380)shot('keeper-lantern',{x:man.x,y:man.y-25,zoom:1.4});
   if(j===645)shot('keeper-night',{x:man.x,y:man.y-25,zoom:1.4});
  }
  renderer.worldLights.drawGround=groundPass;
  samples.lantern=lanternSamples;
  expect(lanternSamples.length>=2&&lanternSamples.every(a=>a.red>a.blue&&a.alpha>4)&&
   Math.hypot(lanternSamples[0].x-lanternSamples.at(-1).x,lanternSamples[0].y-lanternSamples.at(-1).y)>50,'Lantern travels and lights ground away from sprite');
  expect(!obstruction,'Patrol clears collision geometry '+JSON.stringify(obstruction));
  expect(['alert','gravestone','grave_briar','run'].every(pose=>pipShots.has(pose)),'Pip notices Iris, sniffs bushes and stones and runs back');
  expect(t.keeperPair.walk>1500,'Patrol completes a circuit');
  place(lodge.x,lodge.y+26);
  expect(!blocked(p.x,p.y)&&blocked(lodge.x,lodge.y-20)&&distance(lodge)>145,'Lodge clear of rail with solid walls and free doorstep');
  shot('cottage-day',{x:lodge.x,y:lodge.y-45,zoom:1.15});
  shot('cottage-garden',{x:3720,y:6245,zoom:.74});
  g.sky.elapsed=400;
  for(let n=0;n<1570&&!t.keeperHome;n++){
   tendCemetery(t,.05,true,400);
   for(const a of [t.keeperPair.man,t.keeperPair.dog])if(blocked(a.x,a.y))throw Error('Way home blocked '+a.x+','+a.y);
  }
  expect(t.keeperHome&&!resident('keeper')&&!resident('dog'),'Keeper and dog come home together');
  shot('cottage-night',{x:lodge.x,y:lodge.y-45,zoom:1.2});
  expect(train.trainPrompt(g,p).includes('COTTAGE'),'Cottage entry prompt');
  tick({interact:true});tick();
  expect(design().activeRoom===COTTAGE&&train.trainPrompt(g,p).includes('LEAVE'),'Enter cottage by input');
  shot('cottage-inside',{x:room.x,y:room.y-22,zoom:1.23});
  expect(blocked(room.x,room.y-74)&&blocked(dogBed.x,dogBed.y)&&!blocked(p.x,p.y),'Fireplace and basket collision');
  const homeload=sessions.restoreSession(JSON.parse(JSON.stringify(sessions.saveSession(g))));
  expect(homeload.trainTest.keeperHome&&homeload.trainTest.design.activeRoom===COTTAGE&&train.trainPrompt(homeload,homeload.players[0]).includes('LEAVE'),'Reload at home with Pip');
  walk(room.x,room.y);walk(dogBed.x,room.y);walk(dogBed.x,dogBed.y+26);
  expect(train.trainPrompt(g,p).includes('PIP')&&train.trainInteraction(g,p),'Pet Pip in his bed');
  shot('pip-hearth',{x:room.x+18,y:room.y-48,zoom:1.9});
  walk(room.x,room.y);walk(room.x-81,room.y);walk(room.x-81,room.y-66);
  expect(t.keeperAsleep&&train.trainPrompt(g,p).includes('SLEEPING'),'Silas sleeps in his bed');
  expect(homeload.trainTest.keeperAsleep,'Sleep restored after reload');
  walk(room.x-81,room.y);walk(room.x-52,room.y-8);
  g.sky.elapsed=185;tick();
  expect(!t.keeperAsleep&&train.trainPrompt(g,p).includes('SILAS')&&train.trainInteraction(g,p),'Talk to Silas by the fire');
  t.noticeUntil=0;walk(room.x,room.y+42);
  shot('cottage-rocker',{x:room.x,y:room.y-22,zoom:1.2});
  const previous=t.time;
  t.time=Math.PI/3.3;shot('rock-forward',{x:room.x-48,y:room.y-35,zoom:2});
  t.time=3*Math.PI/3.3;shot('rock-back',{x:room.x-48,y:room.y-35,zoom:2});
  t.time=previous;
  walk(room.x,room.y);walk(room.x,threshold.y-28);
  tick({interact:true});tick();
  expect(!design().activeRoom&&p.x===lodge.x,'Return to the garden');
  g.sky.elapsed=15;tick();
  expect(!t.keeperHome&&resident('dog')&&resident('keeper'),'Return to garden at dawn');
  speak(1);
  speak(0);
  speak(2);
  speak(0);
  g.sky.elapsed=360;tick();
  expect(t.cemeteryStory.love===3&&resident(2).duet,'Reunion at Westwatch');
  shot('dance',{x:2704,y:6810,zoom:1.4});
  place(2096,5214);tick();
  expect(train.trainPrompt(g,p).includes('LOCKED')&&train.trainInteraction(g,p)&&!design().activeRoom,'Saltwind sealed');
  speak(3);
  shot('maris',{x:2140,y:5170,zoom:1.35});
  for(const [i,door] of cemeteryDoors.entries()){
   place(door.x,door.y+28);
   expect(!train.trainWorldBlocked(g,p.x,p.y,8,false,false,0,false,p),'Unblocked '+door.name);
   expect(train.trainPrompt(g,p).includes('DESCEND'),'Approach '+door.name);
   expect(train.trainInteraction(g,p)&&design().activeRoom==='cemetery-vaults','Enter '+door.name);
   tick();
   expect(train.trainPrompt(g,p).includes('ASCEND'),'Return available '+door.name);
   if(i===3){
    p.y=stairs[i].y-180;
    shot('singing-shell',{x:p.x,y:p.y-42,zoom:1.5});
    expect(train.trainPrompt(g,p).includes('SHELL')&&train.trainInteraction(g,p)&&t.cemeteryStory.shell===2,'Take shell from bier');
    expect(!train.trainPrompt(g,p).includes('SHELL'),'No duplicate shell');
    p.y=stairs[i].y-28;
   }
   if(i===1){
    shot('crypt',{x:p.x,y:p.y-116,zoom:1});
    const loaded=sessions.restoreSession(JSON.parse(JSON.stringify(sessions.saveSession(g))));
    expect(loaded.trainTest.design.activeRoom==='cemetery-vaults'&&train.trainPrompt(loaded,loaded.players[0]).includes('ASCEND'),'Reload in crypt');
    p.y=stairs[i].y-180;
    expect(train.trainInteraction(g,p)&&train.trainPrompt(g,p).includes('roses'),'Read Ivy memorial');
    p.y=stairs[i].y-28;
   }
   expect(train.trainInteraction(g,p)&&!design().activeRoom&&p.x===door.x,'Return '+door.name);
  }
  speak(4);
  const story=sessions.restoreSession(JSON.parse(JSON.stringify(sessions.saveSession(g)))).trainTest.cemeteryStory;
  expect(story.shell===3&&story.love===3,'Both stories persist');
  place(cemeteryDoors[0].x,cemeteryDoors[0].y+28);
  tick({interact:true});tick();
  expect(design().activeRoom==='cemetery-vaults','Keyboard descent');
  function walk(x,y){
   for(let i=0;i<320&&Math.hypot(x-p.x,y-p.y)>1;i++){
    const dx=x-p.x,dy=y-p.y;
    if(!g.moveActor(p,Math.sign(dx)*Math.min(6,Math.abs(dx)),Math.sign(dy)*Math.min(6,Math.abs(dy))))break;
   }
   expect(Math.hypot(x-p.x,y-p.y)<2,'Walk to '+x+','+y);
  }
  walk(stairs[0].x,stairs[0].y-120);
  walk(stairs[1].x,stairs[1].y-120);
  walk(stairs[2].x,stairs[2].y-120);
  walk(stairs[2].x,stairs[2].y-28);
  tick({interact:true});tick();
  expect(!design().activeRoom&&p.x===cemeteryDoors[2].x,'Walk both tunnels and surface at Bellweather');
 }
 return {images,checks,samples};
}
