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
const output = path.join(root, 'test-output', 'plant-invasion', baseline ? 'lighting-before' : base === root ? 'source' : 'packaged');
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
 const [{Game},{Renderer},{enterWildLands},{wildBoardCards},{beginBoardEncounter},{wildHomestead},{saveSession,restoreSession}]=await Promise.all([
 import('./src/core.mjs'),import('./src/render.mjs'),import('./src/wild-lands.mjs'),import('./src/wild-board-cards.mjs'),import('./src/wild-board-encounters.mjs'),import('./src/wild-homestead-layout.mjs'),import('./src/session.mjs')]);
 let g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Bloom explorer');
 const canvas=document.getElementById('game-canvas'),r=new Renderer(canvas,tools.assets),checks=[],images={};
 const check=(v,label)=>{if(!v)throw Error(label+" after "+checks.join(" | "));checks.push(label);};
 const use=()=>{tools.game=g;tools.renderer=r;tools.show('play');g.persist=g.onSound=()=>{};g.spriteLibrary=tools.assets.library;if(tools.paused)tools.resume();};
 const tick=()=>g.update(.05,{keyboard:{}});
 const until=(fn,label,n=200)=>{for(let i=0;i<n&&!fn();i++)tick();check(fn(),label);};
 const frame=(name,x,y,zoom=1.3)=>{r.trainScene=null;r.cameraOverride={x,y,zoom};r.draw(g,.05,{sealCapture:true});images[name]=canvas.toDataURL();};
 use();check(enterWildLands(g,{persistent:true,homeStart:true,finalGame:true}).ok,'Actual Wildbound starter adventure');
 g.trainTest.preparing=false;g.trainTest.finalGame.opened=true;let house=wildHomestead(g.trainTest.design),s=g.trainTest.homesteadBoard={pawns:[{id:p.id,device:p.device,name:p.name,color:p.color,hp:p.hp,progress:0,boardProgress:0,rolls:0}],turnOrder:[],turn:0,round:1,locked:false,roll:null,rollCooldown:0,event:null},home={x:p.x,y:p.y};
 let q=beginBoardEncounter(g,s,wildBoardCards.find(c=>c.id==='wild-11'),home,p.id,home);
 const blooms=()=>g.enemies.filter(e=>e.group===q.group&&e.hp>0);
 check(blooms().length===2,'Actual card starts two blooms');
 check(q.plantInvasion.births[0].room!==q.plantInvasion.births[1].room,'Initial blooms in distinct rooms');
 p.hp=p.maxHp=5000;p.invuln=999;
 Object.assign(p,{x:blooms()[0].x,y:blooms()[0].y+46});for(let i=0;i<8;i++)tick();frame('normal-bloom',blooms()[0].x,blooms()[0].y);
 until(()=>blooms().length===3,'Timed giant emerges in native update',80);
 let giant=blooms().find(e=>e.boardPlantRole==='giant'),fixture=house.furniture.find(f=>f.id===q.plantInvasion.fixtureId);
 check(giant&&giant.vineTendrilCount===3&&giant.boardPlantScale===1.7,'Giant metadata and three integrated tendrils');
 check(fixture?.destroyed&&['bed','desk','sofa','couch'].includes(fixture.kind),'Real eligible furniture destroyed');
 check(!g.blocked(giant.x,giant.y,8,false,false,false,0),'Giant occupies previously blocked fixture footprint');
 check(!q.plantInvasion.births.slice(0,2).some(b=>b.room===q.plantInvasion.births[2].room),'Giant in another room');
 Object.assign(p,{x:giant.x,y:giant.y+50});frame('burst-from-furniture',giant.x,giant.y);for(let i=0;i<10;i++)tick();frame('giant-after-burst',giant.x,giant.y);
 until(()=>blooms().length===5,'Two smaller sprouts emerge in native update',120);
 check(blooms().filter(e=>e.boardPlantScale===.68).length===2,'Two smaller sprouts');
 const sprout=blooms().find(e=>e.boardPlantRole==='sprout');Object.assign(p,{x:sprout.x,y:sprout.y+48});for(let i=0;i<6;i++)tick();frame('sprout',sprout.x,sprout.y);
 const group=q.group,fixtureId=fixture.id;
 g=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));p=g.players[0];use();g.trainTest.preparing=false;
 s=g.trainTest.homesteadBoard;q=s.quests.find(x=>x.group===group);house=wildHomestead(g.trainTest.design);
 check(q.plantInvasion.sent===5&&blooms().length===5,'All 5 native actors survive save/restore once');
 check(house.furniture.find(f=>f.id===fixtureId).destroyed,'Actual furniture destruction persisted');
 for(const e of blooms())g.hurt(e,e.hp+1000,p,{unmitigated:true});
 until(()=>q.done,'Native defeat completes actual objective',100);
 check(s.treasureMarks===1,'One victory mark');
 for(let i=0;i<30;i++)tick();
 check(s.treasureMarks===1&&blooms().length===0,'No duplicate reward or respawn');
 return {checks,images};
}
