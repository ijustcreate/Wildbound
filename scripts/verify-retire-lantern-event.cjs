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
const output = path.join(root, 'test-output', 'retire-lantern-event', baseline ? 'lighting-before' : base === root ? 'source' : 'packaged');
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


async function verify(){
 await wildboundBoot.ready;const tools=wildboundPolishTest;
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const [{Game},{Renderer},{enterWildLands},{wildBoardCards,drawWildBoardCard},{saveSession,restoreSession},{homesteadBoardView,dismissHomesteadBoardResult},{beginBoardEncounter},{wildHomesteadBoardTable}]=await Promise.all([
 import('./src/core.mjs'),import('./src/render.mjs'),import('./src/wild-lands.mjs'),import('./src/wild-board-cards.mjs'),import('./src/session.mjs'),import('./src/homestead-board.mjs'),import('./src/wild-board-encounters.mjs'),import('./src/wild-homestead-layout.mjs')]);
 let g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Explorer');
 const canvas=document.getElementById('game-canvas'),r=new Renderer(canvas,tools.assets),checks=[],images={};
 const check=(v,label)=>{if(!v)throw Error(label+' after '+checks.join(' | '));checks.push(label);};
 const legacy={id:'wild-7',name:'The White Hush Comes Home',site:'home',actors:[],mode:'trail',steps:['Relight the path lantern','Relight the porch lantern','Relight the door lantern'],verse:'Snow swallows every step from sight.',prop:'lantern',hazard:'whiteout'};
 const use=()=>{tools.game=g;tools.renderer=r;tools.show('play');g.persist=g.onSound=()=>{};g.spriteLibrary=tools.assets.library;if(tools.paused)tools.resume();};
 const tick=(input={})=>g.update(.05,{keyboard:input});
 use();check(enterWildLands(g,{persistent:true,homeStart:true}).ok,'Native Wildbound board entry');g.trainTest.preparing=false;
 const eligible=wildBoardCards.filter(c=>c.site==='home'&&c.id!=='wild-17'&&c.hazard!=='stampede');
 const deck={cardHistory:['wild-7']};
 for(let cycle=0;cycle<2;cycle++){
  const seen=new Set();for(let i=0;i<eligible.length;i++){const c=drawWildBoardCard(g,deck,false);if(!c||c.id==='wild-7'||seen.has(c.id))throw Error('Deck sequence changed');seen.add(c.id);}
  check(seen.size===eligible.length,'Complete non-repeating home deck cycle '+(cycle+1));
 }
 check(wildBoardCards.some(c=>c.id==='wild-20'&&c.prop==='lantern'),'Separate Bayou lantern event preserved');
 const b=wildHomesteadBoardTable(g.trainTest.design);
 Object.assign(p,{x:b.x+32,y:b.y+56});const seed=[.61,.78,.2,.15,.1,.16,.1,.1];g.random=()=>seed.shift()??.1;
 tick({interact:true});tick();
 let s=g.trainTest.homesteadBoard;
 for(let i=0;i<100&&!s?.roll?.resolved;i++)tick();
 check(s?.roll?.resolved&&s.roll.total===9,'Actual native non-travel roll resolves');
 const home={x:p.x,y:p.y};s.roll.homeCard={card:legacy,home,playerId:p.id};s.event={cardId:legacy.id,name:legacy.name,tip:legacy.steps[0],verse:legacy.verse};
 s.quests=[{group:123,card:legacy,steps:legacy.steps.map((label,i)=>({x:home.x+i*100,y:home.y,label})),index:1,done:false,room:null,time:5}];
 s.cardHistory=['wild-8',legacy.id,'wild-12'];s.treasureMarks=2;s.forecast=legacy;
 const progress=s.pawns[0].progress,coins=p.coins,loot=g.loot.length;
 const record=JSON.parse(JSON.stringify(saveSession(g)));g=restoreSession(record);p=g.players[0];use();g.trainTest.preparing=false;s=g.trainTest.homesteadBoard;
 check(!s.quests.some(q=>q.card.id==='wild-7')&&s.forecast===undefined,'Saved incomplete quest and forecast retired before first rendered frame');
 check(s.roll.resolved&&!s.roll.homeCard&&homesteadBoardView(g,true).event===null,'Saved roll remains dismissible with no old hint');
 check(s.pawns[0].progress===progress&&s.treasureMarks===2&&p.coins===coins&&g.loot.length===loot,'Progress and rewards unchanged');
 check(s.cardHistory.join(',')==='wild-8,wild-12','Other deck history preserved');
 check(dismissHomesteadBoardResult(g)&&!s.roll,'Normal board result dismissal still advances');
 check(beginBoardEncounter(g,s,legacy,home,p.id,home)===null,'Legacy result cannot stage obsolete objective');
 check(!s.quests.length&&s.treasureMarks===2,'No replacement quest or arbitrary completion mark');
 for(let i=0;i<35;i++)tick();Object.assign(p,{x:b.x+32,y:b.y+56});tick({interact:true});tick();
 check(!!s.roll,'Next real native board roll can start');
 r.cameraOverride={x:home.x,y:home.y,zoom:1.1};r.trainScene=null;r.draw(g,.05,{sealCapture:true});images.after=canvas.toDataURL();
 return {checks,images};
}
