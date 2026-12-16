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
    cwd: root, env, stdio: 'inherit', timeout: 145000, windowsHide: true,
  });
  if (child.error) console.error(child.error);
  process.exit(child.status ?? 1);
}

const {app, BrowserWindow} = require('electron');
const output = path.join(root, 'test-output', 'vigil-crypt', base === root ? 'source' : 'packaged');
fs.mkdirSync(output, {recursive: true});
app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'wildbound-greyhaven-cast-')));
app.commandLine.appendSwitch('mute-audio');

app.whenReady().then(async () => {
  const window = new BrowserWindow({show: false, width: 1152, height: 760,
    webPreferences: {backgroundThrottling: false}});
  window.webContents.setAudioMuted(true);
  const errors = [];
  window.webContents.on('console-message', event => {
    if (event.level === 'error') errors.push(event.message);
  });
  try {
    await window.loadFile(path.join(base, 'index.html'), {query: {tools: '1'}});
    const {images, ...results} = await window.webContents.executeJavaScript(`(${review})()`);
    for (const [name, data] of Object.entries(images)) {
      fs.writeFileSync(path.join(output, name + '.png'), Buffer.from(data.split(',')[1], 'base64'));
    }
    const report = {base, ...results, errors, muted: window.webContents.isAudioMuted()};
    fs.writeFileSync(path.join(output, 'report.json'), JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report));
    app.exit(report.failure || errors.length || !report.muted ? 1 : 0);
  } catch (error) {
    console.error(error.stack);
    app.exit(1);
  }
});

async function review() {
  await wildboundBoot.ready;
  const load = name => import('./src/' + name + '.mjs');
  const [{Game},{Renderer},{enterWildLands},{toCastleWorld},{trainPrompt,trainWorldBlocked},{switchWildLandsLayer}]=await Promise.all([
    'core','render','wild-lands','wild-castle','train-test','wild-lands-world',
  ].map(load));
  const frame = requestAnimationFrame.bind(window);
  window.requestAnimationFrame = () => 0;
  await new Promise(resolve => frame(resolve));
  const tools = wildboundPolishTest;
  const g = new Game(() => .5, {deferWorld: true});
  g.addPlayer('keyboard', 'Castle explorer');
  tools.game = g;
  g.spriteLibrary = tools.assets.library;
  g.onSound = g.persist = () => {};
  if (!enterWildLands(g, {persistent: true, homeStart: true}).ok) throw Error('Could not enter the Wilds');
  tools.show('play');
  const t = g.trainTest;
  t.terrainStream?.worker.terminate();
  delete t.terrainStream;
  t.preparing = false;
  t.streamDisabled = true;
  t.noticeUntil = 0;
  const p = g.players[0];
  const canvas = document.getElementById('game-canvas');
  const renderer = new Renderer(canvas, tools.assets);
  tools.renderer = renderer;
  const checks = [], images = {};
  const assert = (value, name) => {
    if (!value) throw Error(name);
    checks.push(name);
  };
  const save = (name, surface) => { images[name] = surface.toDataURL(); };
  let dt=.04;
  const input = keys => g.update(dt, {keyboard: keys});

  const shot = name => {
    renderer.camera.x=p.x; renderer.camera.y=p.y;
    renderer.draw(g,.04);
    save(name,canvas);
  };
  try {
    switchWildLandsLayer(g,'castle-greyhaven-1');
    Object.assign(p,toCastleWorld({x:354,y:435}),{room:null,swimming:false});
    input({});
    const wait=()=>{for(let i=0;i<30;i++)input({});};
    const walk=(x,y,until)=>{
      for(let i=0;i<110&&!until();i++) input({x,y});
      input({});
      if(!until())throw Error('stuck '+[p.x-16000,p.y-5200,t.vigilSlide,trainPrompt(g,p)]);
    };
    const blocked=(x,y)=>trainWorldBlocked(g,16000+x,5200+y,7);
    wait();
    shot('cellar');
    walk(-1,0,()=>p.x<=16310);
    walk(0,1,()=>p.y>=5697);
    assert(!trainPrompt(g,p).includes('CRYPT')&&blocked(277,498),'Hidden stairs blocked and unprompted');
    const ctx=new OfflineAudioContext(2,48000,48000);
    g.trainAudio={enabled:true,unlocked:true,ctx,settings:{master:1,sfx:1},buses:{sfx:ctx.destination},spatial:()=>({attenuation:1,pan:0})};
    dt=1/60;
    walk(-1,0,()=>t.vigilSlide===54);
    dt=.04;
    const buffer=await ctx.startRendering();
    assert(buffer.getChannelData(0).some(n=>Math.abs(n)>.001),'Body push produces shove audio');
    delete g.trainAudio;
    assert(!blocked(277,498)&&blocked(216,498)&&trainPrompt(g,p).includes('CRYPT'),'Collision and prompt follow shove');
    shot('open');
    input({interact:true});wait();
    assert(t.design.activeRoom==='castle-greyhaven-4','Descend through revealed stairs');
    shot('arrival');
    const {snapshotWildLands,restoreWildLands}=await load('wild-lands-session');
    const restored=restoreWildLands(structuredClone(snapshotWildLands(t)));
    assert(restored.design.activeRoom===t.design.activeRoom&&restored.vigilSlide===54,'Checkpoint preserves crypt and crate position');
    const {cryptGround,cryptSubjects}=await load('vigil-crypt');
    const all=document.createElement('canvas');
    all.width=410;all.height=560;
    const pen=all.getContext('2d');
    pen.translate(-275,-25);cryptGround(pen);
    for(const item of cryptSubjects(g.time,renderer.animator)){pen.save();item.paint(pen);pen.restore();}
    save('overview',all);
    assert(!t.vigilStage&&blocked(480,300)&&blocked(348,300)&&blocked(327,359)&&!blocked(480,350),'Dormant sentries, fires, pillars and aisle');
    walk(0,-1,()=>p.y<=5590);
    const foes=()=>g.enemies.filter(e=>e.vigilRole&&e.hp>0);
    const boss=foes().find(e=>e.boss);
    assert(foes().length===3&&boss&&!blocked(480,300),'Awaken three native skeletons and release plinths');
    const until=(predicate,label)=>{
     for(let i=0;i<300&&!predicate();i++)input({});
     if(!predicate())throw Error(label+JSON.stringify([p.hp,boss.hp,boss.state,boss.speciesCombat,t.vigilStage]));
    };
    const zone=()=>boss.speciesCombat?.vigil;
    until(()=>zone()?.shape==='ring'&&boss.timer<.6,'ring');
    shot('crown');
    const {saveSession,restoreSession}=await load('session');
    const saved=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));
    assert(saved.enemies.filter(e=>e.vigilRole).length===3&&saved.trainTest.vigilStage==='awake','Midfight checkpoint retains all three actors');
    const {damageEnemy}=await load('enemy-damage');
    const copy=saved.enemies.find(e=>e.vigilRole==='warden'),explorer=saved.players[0];
    saved.persist=saved.onSound=()=>{};
    saved.trainTest.terrainStream?.worker.terminate();
    delete saved.trainTest.terrainStream;
    saved.trainTest.preparing=false;
    saved.trainTest.streamDisabled=true;
    explorer.device='keyboard';
    damageEnemy(copy,10,'physical',{g:saved,p:explorer,heavy:true,melee:true});
    assert(copy.speciesCombat.phase==='recover','Heavy melee interrupts a special');
    const before=copy.hp;
    damageEnemy(copy,10,'magic',{g:saved,p:explorer});
    assert(before-copy.hp>10,'Exposed boss takes opening damage');
    const step=keys=>saved.update(.04,{keyboard:keys});
    for(let i=0;i<70&&explorer.y<5735;i++)step({y:1});
    step({});step({interact:true});step({});
    assert(saved.trainTest.design.activeRoom==='castle-greyhaven-1'&&!saved.enemies.some(e=>e.vigilRole),'Retreat keeps enemies downstairs '+JSON.stringify([explorer.x,explorer.y,explorer.hp,saved.trainTest.design.activeRoom,trainPrompt(saved,explorer)]));
    Object.assign(explorer,toCastleWorld({x:272,y:498}));
    step({interact:true});step({});
    assert(saved.trainTest.design.activeRoom==='castle-greyhaven-4'&&saved.enemies.filter(e=>e.vigilRole).length===3&&saved.enemies.find(e=>e.vigilRole==='warden').hp===copy.hp,'Return resumes the same fight');
    const hp=p.hp;
    until(()=>zone()?.inner>0,'echo');
    assert(p.hp<hp,'Standing inside the first blast damages the player');
    shot('ring');
    for(const e of foes())if(e!==boss)damageEnemy(e,1000,'magic',{g,p});
    damageEnemy(boss,175,'magic',{g,p});
    wait();
    assert(foes().length===1&&boss.vigilEnraged,'Defeat escorts and trigger second phase');
    until(()=>zone()?.shape==='cross'&&boss.timer<.65,'cross');
    shot('cross');
    const crossHp=p.hp;
    for(let i=0;i<8;i++)input({x:1,y:1});
    until(()=>zone()?.diagonal,'diagonal');
    shot('echo');
    for(let i=0;i<6;i++)input({x:-1});
    until(()=>!zone(),'exposed');
    assert(p.hp===crossHp,'Walk diagonally out of the cross and sideways out of its echo');
    shot('exposed');
    damageEnemy(boss,1000,'magic',{g,p});
    wait();
    assert(t.vigilStage==='cleared'&&!foes().length&&g.killedCreatures.skeleton_boss,'Boss defeat and native kill credit');
    assert(restoreSession(JSON.parse(JSON.stringify(saveSession(g)))).trainTest.vigilStage==='cleared','Victory checkpoint');
    wait();wait();shot('vigil');
    walk(0,-1,()=>p.y<=5530);
    wait();shot('altar');
    walk(1,0,()=>p.x>=16511);
    walk(0,-1,()=>p.y<=5462);
    wait();shot('window');
    walk(0,1,()=>p.y>=5555);
    walk(0,1,()=>p.y>=5585);
    walk(-1,0,()=>p.x<=16349);
    walk(0,1,()=>p.y>=5615);
    shot('depth');
    walk(1,0,()=>p.x>=16478);
    walk(0,1,()=>p.y>=5737);
    assert(trainPrompt(g,p).includes('GREAT HALL'),'Return stair prompt');
    input({interact:true});wait();
    assert(t.design.activeRoom==='castle-greyhaven-1'&&!blocked(p.x-16000,p.y-5200)&&t.vigilSlide===54,'Return landing clear and stairs open');
  } catch(error){return {checks,images,failure:String(error)+error.stack};}
  return {checks,images};
}

