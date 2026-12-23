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
const output = path.join(root, 'test-output', 'zombie-house-raid', baseline ? 'lighting-before' : base === root ? 'source' : 'packaged');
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
 await wildboundBoot.ready;const tools=wildboundPolishTest;window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const [{Game},{Renderer},{enterWildLands},{wildHomestead},{beginBoardEncounter,tickBoardEncounters},{wildBoardCards},{damageEnemy},{saveSession,restoreSession}]=await Promise.all([
 import('./src/core.mjs'),import('./src/render.mjs'),import('./src/wild-lands.mjs'),import('./src/wild-homestead-layout.mjs'),import('./src/wild-board-encounters.mjs'),import('./src/wild-board-cards.mjs'),import('./src/enemy-damage.mjs'),import('./src/session.mjs')]);
 let g=new Game(()=>.31,{deferWorld:true}),p=g.addPlayer('keyboard','Homestead defender'),q,s;
 const canvas=document.getElementById('game-canvas'),r=new Renderer(canvas,tools.assets),checks=[],images={};
 const check=(v,label)=>{checks.push({pass:!!v,label});};
 const use=()=>{tools.game=g;tools.renderer=r;tools.show('play');g.persist=g.onSound=()=>{};g.spriteLibrary=tools.assets.library;if(tools.paused)tools.resume();};
 use();check(enterWildLands(g,{persistent:true,homeStart:true}).ok,'Native Wilds home start');
 const house=wildHomestead(g.trainTest.design),home={x:house.board.x+house.board.w/2,y:house.board.y+house.board.h/2};
 g.trainTest.preparing=false;g.trainTest.noticeUntil=0;p.hp=p.maxHp=2000;p.invuln=9999;
 s=g.trainTest.homesteadBoard={pawns:[{id:p.id,device:p.device,name:p.name,hp:p.hp,progress:0,boardProgress:0,rolls:0}],turnOrder:[],turn:0,round:1,locked:false,roll:null,rollCooldown:0,event:null,quests:[]};
 const card=structuredClone(wildBoardCards.find(c=>c.id==='wild-4'));
 q=beginBoardEncounter(g,s,card,home,p.id,home);
 const live=()=>g.enemies.filter(e=>e.group===q.group&&e.hp>0);
 const inside=e=>wildHomestead(g.trainTest.design).floors.some(f=>e.x>f.x&&e.x<f.x+f.w&&e.y>f.y&&e.y<f.y+f.h);
 const frame=(name,focus=home,zoom=.7)=>{r.trainScene=null;r.cameraOverride={...focus,zoom};r.draw(g,.05,{sealCapture:true});images[name]=canvas.toDataURL();};
 const tick=(dt=.05)=>{g.time+=dt;g.trainTest.time+=dt;g.tickCombatActors(dt);tickBoardEncounters(g,s,dt,{});};
 const setPlayer=(x,y)=>Object.assign(p,{x,y,invuln:9999,faceX:0,faceY:1,ui:null,room:null});
 setPlayer(home.x,home.y+52);
 check(live().length===13,'Exactly 13 initial zombies');
 check(live().filter(e=>e.boardCardMember<3&&inside(e)).length===3,'Three spawn beside the board');
 check(new Set(q.homeRaid.members.slice(3,8).map(m=>m.spawnRoom)).size===5,'Five separate other rooms');
 check(live().filter(e=>e.boardCardMember>=8&&!inside(e)).length===5,'Five genuinely outdoors');
 frame('01-initial-board');
 const outsiders=live().filter(e=>e.boardCardMember>=8).map(e=>({index:e.boardCardMember,x:e.x,y:e.y}));
 let entered=new Set(),doorsBefore=house.doors.filter(d=>d.open).length;
 for(let i=0;i<800;i++){
  tick();for(const e of live())if(e.boardCardMember>=8&&e.boardCardMember<13&&inside(e))entered.add(e.boardCardMember);
  if(entered.size===5)break;
 }
 const paths=outsiders.map(a=>{const e=live().find(e=>e.boardCardMember===a.index);return {index:a.index,start:[a.x,a.y],at:[e?.x,e?.y],entered:entered.has(a.index),before:Math.hypot(a.x-home.x,a.y-home.y),after:e&&Math.hypot(e.x-home.x,e.y-home.y)}});
 check(paths.every(a=>a.after<a.before),'All five exterior raiders approach the board');
 check(entered.size===5,'All exterior raiders actually cross the house boundary');
 check(house.doors.filter(d=>d.open).length>doorsBefore,'Real doors open during pursuit');
 frame('02-raid-arrival',home,.5);
 const kill=e=>{damageEnemy(e,Math.max(10000,e.hp*10),'physical',{g,p,melee:true});};
 for(let n=0;n<2;n++){
  const e=live().find(a=>a.boardCardMember<13&&inside(a));kill(e);tickBoardEncounters(g,s,.05,{});check(q.homeRaid.members.filter(m=>m.status!=='queued').length===14+n,'Inside defeat releases reinforcement '+(n+1));
 }
 for(const e of live())kill(e);
 tickBoardEncounters(g,s,.05,{});
 check(q.homeRaid.phase==='warning'&&!q.done,'Bell warning appears only after 15 ordinary defeats');frame('03-bell-warning');
 const stored=JSON.parse(JSON.stringify(saveSession(g)));g=restoreSession(stored);p=g.players[0];use();s=g.trainTest.homesteadBoard;q=s.quests[0];
 tickBoardEncounters(g,s,2.4,{});check(live().length===0,'Reload retains telegraph countdown');
 tickBoardEncounters(g,s,.2,{});check(live().length===5,'Exactly five boss-wave actors');
 check(live().filter(e=>e.zombieVariant==='gravebell').length===1&&live().filter(e=>e.zombieVariant==='runner').length===4,'Bellkeeper and four runners');
 check(live().every(e=>!inside(e)),'Final wave all outside');
 frame('04-boss-wave',{x:home.x,y:home.y+220},.45);
 const saved=JSON.parse(JSON.stringify(saveSession(g)));g=restoreSession(saved);p=g.players[0];use();s=g.trainTest.homesteadBoard;q=s.quests[0];
 tickBoardEncounters(g,s,10,{});check(live().length===5,'Reload keeps exactly the same five boss actors, no duplicate');
 for(const e of live())kill(e);
 tickBoardEncounters(g,s,.05,{});check(q.done&&s.treasureMarks===1,'20 total defeats grant one victory mark');
 tickBoardEncounters(g,s,10,{});check(s.treasureMarks===1,'No duplicate completion reward');
 return {images,checks,paths,failure:checks.some(a=>!a.pass)};
 }catch(error){return {images:{},checks:[],failure:true,detail:error.stack};}}