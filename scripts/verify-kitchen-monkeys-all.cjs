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
const output = path.join(root, 'test-output', 'kitchen-monkeys-all', baseline ? 'lighting-before' : base === root ? 'source' : 'packaged');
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
 const [{Game},{Renderer},{enterWildLands},{wildBoardCards},{beginBoardEncounter,availablePieces,tickBoardEncounters},{wildHomestead},{waterAt},{saveSession,restoreSession},{clearShot},{navigateKitchenMonkey}]=await Promise.all([
 import('./src/core.mjs'),import('./src/render.mjs'),import('./src/wild-lands.mjs'),import('./src/wild-board-cards.mjs'),import('./src/wild-board-encounters.mjs'),import('./src/wild-homestead-layout.mjs'),import('./src/environment.mjs'),import('./src/session.mjs'),import('./src/navigation.mjs'),import('./src/kitchen-monkeys.mjs')]);
 let g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Kitchen explorer');
 const canvas=document.getElementById('game-canvas'),r=new Renderer(canvas,tools.assets),checks=[],images={};
 const check=(v,label)=>{if(!v)throw Error(label+" after "+checks.join(" | "));checks.push(label);};
 const use=()=>{tools.game=g;tools.renderer=r;tools.show('play');g.persist=g.onSound=()=>{};g.spriteLibrary=tools.assets.library;if(tools.paused)tools.resume();};
 const tick=(input={})=>g.update(.05,{keyboard:input});
 const advance=(n)=>{for(let i=0;i<n;i++)tick();};
 const until=(fn,label,n=200)=>{for(let i=0;i<n&&!fn();i++)tick();check(fn(),label);};
 const frame=(name,x,y,zoom=1)=>{r.trainScene=null;r.cameraOverride={x,y,zoom};r.draw(g,.05,{sealCapture:true});images[name]=canvas.toDataURL();};
 use();check(enterWildLands(g,{persistent:true,homeStart:true,finalGame:true}).ok,'Actual Wildbound starter adventure');
 g.trainTest.preparing=false;const house=wildHomestead(g.trainTest.design),s=g.trainTest.homesteadBoard={pawns:[{id:p.id,device:p.device,name:p.name,color:p.color,hp:p.hp,progress:0,boardProgress:0,rolls:0}],turnOrder:[],turn:0,round:1,locked:false,roll:null,rollCooldown:0,event:null},home={x:p.x,y:p.y};
 const q=beginBoardEncounter(g,s,wildBoardCards.find(c=>c.id==='wild-12'),home,p.id,home);
 const monkeys=()=>g.enemies.filter(e=>e.group===q.group&&e.hp>0&&!e.escaped);
 check(monkeys().length===8,'Actual card spawns exactly 8 kitchen monkeys');
 const kitchen=house.floorZones.find(z=>z.material==='checker');
 check(monkeys().every(e=>e.x>kitchen.x&&e.x<kitchen.x+kitchen.w&&e.y>kitchen.y&&e.y<kitchen.y+kitchen.h&&waterAt(g,e.x,e.y)==='grass'&&!g.blocked(e.x,e.y,9,false,false,false,0)),'All eight on dry, clear kitchen floor');
 check(availablePieces(q).length===3,'Three separate banana objectives');
 p.hp=p.maxHp=5000;p.invuln=0;
 const e=monkeys()[0];
 for(let i=0;i<16;i++){const a=i*Math.PI/8,q={x:e.x+Math.cos(a)*92,y:e.y+Math.sin(a)*92};if(!g.blocked(q.x,q.y,8,false,false,false,0)&&clearShot(g,e,q)){Object.assign(p,q);break;}}
 frame('kitchen',8024,6845,1.4);
 const initial=monkeys().slice();for(const a of initial)if(a!==e)a.stun=10;
 e.bananaTimer=0;e.cooldown=0;e.flash=0;
 until(()=>(g.bananas||[]).some(b=>b.kitchenProp),'Actual game update launches telegraphed kitchen prop');
 frame('throw',8024,6845,1.4);
 const hp=p.hp;until(()=>p.hp<hp,'Kitchen prop damages player through native projectile tick',40);
 e.bananaTimer=100;
 // Place the player within normal jump pursuit range, in an unobstructed direction.
 const toward=Array.from({length:16},(_,i)=>({x:e.x+Math.cos(i*Math.PI/8)*85,y:e.y+Math.sin(i*Math.PI/8)*85})).find(q=>!g.blocked(q.x,q.y,8,false,false,false,0)&&clearShot(g,e,q));
 if(toward)Object.assign(p,toward);
 until(()=>e.jumpHeight>0,'Existing monkey jump remains active',80);
 frame('jump',8024,6845,1.4);
 until(()=>monkeys().some(a=>a.kitchenIncoming),'Periodic reinforcements spawn outdoors',150);
 const incoming=monkeys().find(a=>a.kitchenIncoming);
 check(house.floors.every(f=>incoming.x<f.x||incoming.x>f.x+f.w||incoming.y<f.y||incoming.y>f.y+f.h),'Reinforcement begins outside house');
 frame('outside',incoming.x,incoming.y,1.25);
 const door=house.doors.filter(d=>d.kind==="door").sort((a,b)=>Math.hypot(a.x+a.w/2-incoming.kitchenEntry.x,a.y+a.h/2-incoming.kitchenEntry.y)-Math.hypot(b.x+b.w/2-incoming.kitchenEntry.x,b.y+b.h/2-incoming.kitchenEntry.y))[0];
 until(()=>!incoming.kitchenIncoming,'Reinforcement navigates through real exterior door',220);
 check(door?.open,'Door opened in world without player input');
 // The native board input handler accepts each objective exactly once.
 for(const point of q.steps){Object.assign(p,point,{hp:5000,invuln:999,ui:null});tick({interact:true});tick({});}
 check(q.done&&monkeys().every(a=>a.kitchenFlee),'Third banana completes actual objective and all living monkeys flee');
 check(!(g.bananas||[]).some(b=>b.kitchenGroup===q.group),'Outstanding kitchen props canceled immediately');
 p.ui=null;g.paused=false;if(tools.paused)tools.resume();if(g.trainTest.boardInvitation){tick({jump:true});tick();}const count=monkeys().length,retreat=monkeys().find(a=>a.kitchenFlee);
 frame('retreat',retreat.x,retreat.y,1.1);
 for(let i=0;i<700&&g.enemies.includes(retreat)&&!retreat.escaped;i++)tick(); if(g.enemies.includes(retreat)&&!retreat.escaped)throw Error(JSON.stringify({retreat:{x:retreat.x,y:retreat.y,phase:retreat.kitchenExitPhase,inside:retreat.kitchenExitInside,outside:retreat.kitchenExitOutside,goal:retreat.kitchenExitGoal,state:retreat.state,stun:retreat.stun,flash:retreat.flash,last:retreat.kitchenFleeSince,time:g.time,paused:g.paused,gamePhase:g.phase,playerUi:p.ui,speed:retreat.speed},all:monkeys().map(a=>[a.id,a.x,a.y,a.kitchenExitPhase,a.kitchenExitGoal])}));check(true,'A fleeing monkey exits and despawns naturally');
 check(monkeys().length<=count,'No further monkeys after completion');for(let i=0;i<1200&&monkeys().length;i++)tick();if(monkeys().length)throw Error(JSON.stringify({time:g.time,all:monkeys().map(a=>[a.id,a.x,a.y,a.kitchenExitPhase,a.kitchenExitInside,a.kitchenExitOutside,a.kitchenExitGoal,a.state,a.stun])}));check(true,'All '+count+' surviving raid monkeys exit naturally');
 const record=JSON.parse(JSON.stringify(saveSession(g)));g=restoreSession(record);p=g.players[0];use();g.trainTest.preparing=false;
 check(!g.trainTest.homesteadBoard?.quests?.some(a=>a.card.id==='wild-12'&&!a.done),'Completion persists on restore');
 return {checks,images};
}
