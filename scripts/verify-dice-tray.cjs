const {app,BrowserWindow}=require('electron');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),out=path.join(root,'test-output','dice-tray');
fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(out,'profile-')));
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:960,height:720,webPreferences:{backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);
 const timeout=setTimeout(()=>app.exit(1),90000);
 try{
  await win.loadURL('about:blank');
  const debug=win.webContents.debugger;debug.attach('1.3');await debug.sendCommand('Debugger.enable');
  await debug.sendCommand('Debugger.setBreakpointByUrl',{urlRegex:'src/debug-tools\\.mjs$',lineNumber:3,condition:'(window.diceQA=ctx,false)'});
  await win.loadFile(path.join(root,'index.html'),{query:{tools:'1'}});
  await win.webContents.executeJavaScript('wildboundBoot.ready');
  await win.webContents.executeJavaScript(`{
   const ctx=diceQA,g=ctx.game;g.players=[];const p=g.addPlayer('keyboard','Explorer');g.phase='lobby';ctx.show('lobby');
   document.querySelector('.lobby-landing').hidden=true;
   const lobby=ctx.playableLobby;lobby.reset();lobby.sync();Object.assign(lobby.state.members.get(p.id),{spawned:true,panel:null});lobby.open(p,'dice-count');
  }`);
  const before=process.argv.includes('--before');
  for(const [name,width,height] of [['desktop',960,720],['phone',390,844],['small',640,480]]){
   win.setContentSize(width,height);
   await new Promise(r=>setTimeout(r,500));
   if(!before)await win.webContents.executeJavaScript(`{
    const l=diceQA.playableLobby,p=diceQA.game.players[0],panel=l.nodes.get(p.id),buttons=[...panel.querySelectorAll('.dice-choice')];
    if(buttons.length!==2)throw Error('Missing dice choices');
    const r=panel.getBoundingClientRect();if(r.left<0||r.right>innerWidth+1||r.bottom>innerHeight+1)throw Error('Panel outside viewport');
    if(panel.scrollHeight>panel.clientHeight+1)throw Error('Panel content overflows');
    for(const b of buttons){if(b.querySelector('canvas').width!==90)throw Error('Missing native art');}
   }`);
   fs.writeFileSync(path.join(out,(before?'before-':'after-')+name+'.png'),(await win.webContents.capturePage()).toPNG());
  }
  if(!before)await win.webContents.executeJavaScript(`{
   const l=diceQA.playableLobby,p=diceQA.game.players[0];
   for(const count of ['1','2']){
    l.nodes.get(p.id).querySelector('[data-dice="'+count+'"]').click();
    if(document.getElementById('dice-count').value!==count||l.nodes.has(p.id))throw Error('Selection failed');
    l.open(p,'dice-count');
    if(l.nodes.get(p.id).querySelector('[aria-pressed="true"]').dataset.dice!==count)throw Error('Selected marker failed');
   }
   l.nodes.get(p.id).querySelector('button:last-of-type').click();if(l.nodes.has(p.id))throw Error('Close failed');
  }`);
  console.log('Dice tray: '+(before?'baseline captured':'three viewport checks, both selections and Close passed')+'; audio muted='+win.webContents.isAudioMuted());
  clearTimeout(timeout);app.exit(0);
 }catch(e){console.error(e);clearTimeout(timeout);app.exit(1);}
});
