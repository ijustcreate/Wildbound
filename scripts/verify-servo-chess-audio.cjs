const fs=require('node:fs'),path=require('node:path'),root=path.resolve(__dirname,'..');
if(!process.versions.electron){const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;const result=require('node:child_process').spawnSync(path.join(root,'node_modules/electron/dist/electron.exe'),[__filename,'--mute-audio'],{cwd:root,env,encoding:'utf8',timeout:150000});process.stdout.write(result.stdout||'');process.stderr.write(result.stderr||'');process.exit(result.status??1);}
const {app,BrowserWindow}=require('electron');
const base=require('node:url').pathToFileURL(path.resolve(process.env.WILDBOUND_VERIFY_APP||root)+path.sep).href;
const out=path.join(root,'test-output','wizard-chess',process.env.WILDBOUND_VERIFY_APP?'packaged':'');
fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(out,'profile-')));
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:1060,height:850,webPreferences:{backgroundThrottling:false}});
 w.webContents.setAudioMuted(true);
 w.webContents.on('console-message',event=>{if(event.level==='error')console.error(event.message)});
 const page=path.join(out,'regular-army.html');
 fs.writeFileSync(page,'<meta charset="utf-8"><base href="'+base+'"><link rel="stylesheet" href="src/wildbound-chess.css"><body style="background:#474d40">');
 await w.loadFile(page);
 const run=code=>w.webContents.executeJavaScript(code);
 const shot=async name=>{
  await run('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
  fs.writeFileSync(path.join(out,name+'.png'),(await w.webContents.capturePage()).toPNG());
 };

 const result=await run(`(async()=>{
  const {PlayableLobby,LobbyState,LOBBY_OBJECTS}=await import('./src/playable-lobby.mjs');
  const hero={id:1,device:'keyboard',hp:100,inventory:[],equipment:{hand1:'starter_wand'},field:{}};
  const events=[],g={players:[hero],phase:'lobby',trainAudio:{play(c){events.push({key:c.key,at:performance.now()})}},persist(){throw Error('Practice changed save')}};
  const l=Object.create(PlayableLobby.prototype);l.getGame=()=>g;l.state=new LobbyState();l.state.sync(g.players);
  const table=LOBBY_OBJECTS.find(o=>o.id==='chess-table');
  if(!table)throw Error('Lobby chess table missing');
  Object.assign(l.state.members.get(hero.id),{spawned:true,panel:null,x:table.x,y:table.y+40});
  l.open(hero,'chess-table');const d=document.querySelector('dialog[open]');
  if(!d||d.dataset.chessPresentation!=='ready'||events.length)throw Error('Unexpected table opening: '+JSON.stringify({dialog:!!d,presentation:d?.dataset.chessPresentation,events}));
  [...d.querySelectorAll('button')].find(b=>b.textContent==='New game').click();d.querySelector('[data-level="0"]').click();
  for(let i=0;i<1000&&d.dataset.chessPresentation!=='ready';i++)await new Promise(r=>setTimeout(r,50));
  return {events,presentation:d.dataset.chessPresentation};
 })()`);
 console.log(JSON.stringify(result));fs.writeFileSync(path.join(out,'servo-audio.json'),JSON.stringify(result,null,2));
 app.exit(result.events.filter(e=>e.key==='chess-greet').length===1&&result.presentation==='ready'?0:1);
}).catch(e=>{console.error(e);app.exit(1)});
