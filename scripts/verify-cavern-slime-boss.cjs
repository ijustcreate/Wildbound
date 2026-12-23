const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {spawnSync} = require('node:child_process');

const root = path.resolve(__dirname, '..');
const source = path.resolve(process.env.WILDBOUND_VERIFY_APP || root);

if (!process.versions.electron) {
  const env = {...process.env};
  delete env.ELECTRON_RUN_AS_NODE;
  const binary = process.platform === 'win32' ? 'electron.exe' : 'electron';
  const electron = path.join(root, '..', '..', 'node_modules', 'electron', 'dist', binary);
  const result = spawnSync(electron, [__filename, '--mute-audio'], {
    cwd: root, env, encoding: 'utf8', timeout: 160000, windowsHide: true,
  });
  process.stdout.write(result.stdout || '');
  process.stderr.write(result.stderr || '');
  if (result.error) console.error(result.error);
  process.exit(result.status ?? 1);
}

const {app, BrowserWindow} = require('electron');
const output = path.join(root, 'test-output', 'cavern-slime-boss', source === root ? 'source' : 'packaged');
fs.mkdirSync(output, {recursive: true});
app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'wildbound-slime-hollow-')));
app.commandLine.appendSwitch('mute-audio');
const deadline = setTimeout(() => {
  console.error('Mossbell Hollow verification timed out.');
  app.exit(1);
}, 150000);

app.whenReady().then(async () => {
  const win = new BrowserWindow({show: false, width: 1130, height: 780, webPreferences: {backgroundThrottling: false}});
  win.webContents.setAudioMuted(true);
  const errors = [];
  win.webContents.on('console-message', event => {
    if (event.level === 'error') errors.push(event.message);
  });
  try {
    await win.loadFile(path.join(source, 'index.html'), {query: {tools: '1'}});
    const {images, ...result} = await win.webContents.executeJavaScript('(' + verify + ')()');
    const report = {...result, source, errors, muted: win.webContents.isAudioMuted()};
    for (const [name, data] of Object.entries(images)) {
      fs.writeFileSync(path.join(output, name + '.png'), Buffer.from(data.split(',')[1], 'base64'));
    }
    fs.writeFileSync(path.join(output, 'report.json'), JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report));
    app.exit(report.failure || errors.length || !report.muted ? 1 : 0);
  } catch (error) {
    console.error(error.stack, errors);
    app.exit(1);
  } finally {
    clearTimeout(deadline);
  }
});


async function verify(){
 await wildboundBoot.ready;const tools=wildboundPolishTest;
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const [{Game},{Renderer},{enterWildLands},{wildLandsTravel,wildLandsInteract},{CAVERN_SLIME_BASIN:s},{waterAt},{damageEnemy},{saveSession,restoreSession}]=await Promise.all([
 import('./src/core.mjs'),import('./src/render.mjs'),import('./src/wild-lands.mjs'),import('./src/wild-lands-world.mjs'),import('./src/wild-slime-hollow-site.mjs'),import('./src/environment.mjs'),import('./src/enemy-damage.mjs'),import('./src/session.mjs')]);
 let g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Cave explorer');
 const canvas=document.getElementById('game-canvas'),r=new Renderer(canvas,tools.assets),checks=[],images={};
 const check=(v,label)=>{if(!v)throw Error(label);checks.push(label);};
 const use=()=>{tools.game=g;tools.renderer=r;tools.show('play');g.persist=g.onSound=()=>{};g.spriteLibrary=tools.assets.library;if(tools.paused)tools.resume();};
 const tick=()=>g.update(.05,{keyboard:{}}),until=(f,label,n=180)=>{for(let i=0;i<n&&!f();i++)tick();check(f(),label);};
 const frame=name=>{r.trainScene=null;r.cameraOverride={x:s.x,y:s.y,zoom:1.15};r.draw(g,.05,{sealCapture:true});images[name]=canvas.toDataURL();};
 const members=()=>g.enemies.filter(e=>e.group===s.id);
 use();check(enterWildLands(g,{persistent:true}).ok,'Real Wilds entry');
 check(wildLandsTravel(g,'caverns').ok,'Travel to Hollowdeep');
 wildLandsInteract(g,p);check(g.trainTest.design.activeRoom==='caverns','Native cave entrance');
 g.trainTest.preparing=false;Object.assign(p,{x:s.x,y:s.y+150,hp:500,maxHp:500});
 tick();const boss=members().find(e=>e.boss);
 check(boss?.name==='Gloamheart','Cavern boss spawns');check(members().length===5,'One boss and four adds');
 check(members().every(e=>!['water','shallow'].includes(waterAt(g,e.x,e.y))),'Dry ground');
 check(damageEnemy(boss,50,'fire')===0,'Entry immunity');frame('entrance');
 until(()=>boss.wildSlimeMove.phase==='ready','Normal entry completes');
 until(()=>boss.wildSlimeMove.phase==='windup','Slam telegraph through real game update');frame('telegraph');
 Object.assign(p,boss.wildSlimeMove.target,{invuln:0});const before=p.hp;
 until(()=>boss.wildSlimeMove.phase==='recover','Boss lands');check(p.hp<before,'Grounded player damage');frame('impact');
 for(const e of members())damageEnemy(e,10000,'physical',{g,p,secondary:true});
 until(()=>g.trainTest.cavernSlimeBasin.cleared,'Defeat registered');
 check(g.loot.filter(l=>l.source==='Echo Slime Basin reward').length===1,'Reward exactly once');frame('reward');
 const saved=JSON.parse(JSON.stringify(saveSession(g)));g=restoreSession(saved);p=g.players[0];use();g.trainTest.preparing=false;tick();
 check(g.trainTest.cavernSlimeBasin.cleared&&members().every(e=>e.hp<=0),'Reload does not respawn boss');
 check(!g.trainTest.wildSlimeHollow,'Forest encounter untouched');
 return {checks,images};
}