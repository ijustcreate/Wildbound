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
const output = path.join(root, 'test-output', 'servo-followup',base===root?'source':'packaged');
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
  fs.writeFileSync(path.join(output,'hogwarts-directory-ui.png'),(await win.webContents.capturePage()).toPNG());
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
 document.getElementById('loading')?.remove();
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

 const {X,Y}=await import('./src/maple-court.mjs');
 const {fishAt,MAPLE_FISH_COUNT}=await import('./src/maple-wildlife.mjs');
 const {creekSurface}=await import('./src/maple-court.mjs');
 const {syncCourtCars,interactCourt}=await import('./src/maple-court-life.mjs');
 const {lots}=await import('./src/maple-court.mjs');
 const {activity,tickYard}=await import('./src/maple-yard-play.mjs');
 const {visitNeighbor,neighborTarget}=await import('./src/maple-court-people.mjs');
 const t=g.trainTest;t.finalGame={opened:false,neighborhood:true,last:{},cells:{}};t.time=110;syncCourtCars(g);
 for(const [name,u,v] of [['creek-north',316,117],['creek-bend',161,250],['creek-bridge',156,297],['creek-south',190,394]]){
  place(X(u),Y(v));g.time=137;shot(name,{x:p.x,y:p.y,zoom:1.6});
 }
 let dry=0;
 for(let i=0;i<MAPLE_FISH_COUNT;i++)for(let time=0;time<600;time+=.5){
  const f=fishAt(i,time);if(creekSurface(f.x,f.y)==='grass')dry++;
 }
 checks.push(['fish actual water',dry===0]);
 place(X(76),Y(103));g.sky.elapsed=90;p.inventory=[];visitNeighbor(g,p,neighborTarget(g,p));
 checks.push(['lemonade in real player inventory',p.inventory.some(i=>i?.type==='maple_lemonade')]);
 shot('lemonade',{x:p.x,y:p.y-20,zoom:1.6});
 for(const [kind,f] of [['bike',lots[0].props[3]],['scooter',lots[0].props[6]]]){
  place(f.cx,f.cy+24);interactCourt(g,p);
  checks.push([kind+' interaction',!!activity(g,p)]);
  for(let angle=0;angle<8;angle++){
   const a=angle*Math.PI/4;
   tickYard(g,p,{x:Math.cos(a),y:Math.sin(a)},false,false,.05,(x,y)=>g.blocked(x,y));
   shot(kind+'-'+angle,{x:p.x,y:p.y-18,zoom:2});
  }
  tickYard(g,p,{},false,true,.05,()=>false);
 }
 for(const [index,u,v] of [[0,141,10],[1,141,45],[2,141,70],[3,130,95],[4,110,130]]){place(X(u),Y(v));tick({y:1});shot('south-route-'+index,{x:p.x,y:p.y,zoom:1});}
 const f=lots[0].props[0];place(f.cx,f.cy+26);interactCourt(g,p);
 for(let side=0;side<2;side++){
  for(let k=0;k<31;k++)tickYard(g,p,{},false,false,.05,()=>false);
  tickYard(g,p,{},true,false,.05,()=>false);
 }
 checks.push(['hamburger in real player inventory',p.inventory.some(i=>i?.type==='maple_hamburger')]);
 shot('barbecue',{x:p.x,y:p.y-20,zoom:1.6});
 const {hogwartsPortraitFrames,hogwartsPortraitStand}=await import('./src/hogwarts-portraits.mjs');
 const {hogwartsWorldPoint}=await import('./src/hogwarts-layout.mjs');
 const {trainInteraction}=await import('./src/train-test.mjs');
 const {npcDialogueView}=await import('./src/npc-quests.mjs');
 t.design.activeRoom='hogwarts-floor-1';
 const portrait=hogwartsPortraitFrames(t.design.activeRoom).find(f=>f.id==='hook-quarterdeck');
 Object.assign(p,hogwartsWorldPoint(hogwartsPortraitStand(g,portrait)));p.consumeInput=false;
 trainInteraction(g,p);g.inventoryAction(p,'choice:'+npcDialogueView(g,p).choices.findIndex(c=>c.action==='directions'));
 const directory=npcDialogueView(g,p);checks.push(['single full room directory',directory.roomDirectory&&directory.choices.filter(c=>c.action.startsWith('guide:')).length>30]);
 shot('hogwarts-directory',{x:p.x,y:p.y,zoom:1});
 tools.heroUI.draw(g,renderer);
 const panel=tools.heroUI.panels.get(p.id),body=panel.querySelector('.npc-dialogue-body');
 checks.push(['directory is scrollable',body.scrollHeight>body.clientHeight]);
 p.ui.index=directory.choices.length-3;tools.heroUI.draw(g,renderer);
 const selected=panel.querySelector('.npc-dialogue-choice.selected').getBoundingClientRect(),area=panel.querySelector('.npc-dialogue-body').getBoundingClientRect();
 checks.push(['last room selection scrolls into view',selected.top>=area.top-1&&selected.bottom<=area.bottom+1]);
 await new Promise(resolve=>requestFrame(()=>requestFrame(resolve)));
 return {images,checks,failure:checks.some(c=>!c[1])};
}
