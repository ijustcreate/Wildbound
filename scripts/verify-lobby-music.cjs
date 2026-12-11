const {app,BrowserWindow}=require('electron');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),out=path.join(root,'test-output','lobby-music');
fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(out,'profile-')));
app.commandLine.appendSwitch('autoplay-policy','no-user-gesture-required');
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,webPreferences:{backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);
 const errors=[];
 win.webContents.on('render-process-gone',(_event,details)=>errors.push(details.reason));
 const timeout=setTimeout(()=>{console.error('Music verification timed out');app.exit(1);},90000);
 try{
  await win.loadURL('about:blank');
  const debug=win.webContents.debugger;debug.attach('1.3');
  await debug.sendCommand('Debugger.enable');
  await debug.sendCommand('Debugger.setBreakpointByUrl',{urlRegex:'src/debug-tools\\.mjs$',lineNumber:3,condition:'(window.musicQAContext=ctx,false)'});
  await debug.sendCommand('Page.enable');
  await debug.sendCommand('Page.addScriptToEvaluateOnNewDocument',{source:`window.qaMedia=[];const OriginalAudio=window.Audio;window.Audio=function(...args){const media=new OriginalAudio(...args);qaMedia.push(media);return media;};`});
  await win.loadFile(path.join(root,'index.html'),{query:{tools:'1'}});
  await win.webContents.executeJavaScript('wildboundBoot.ready');
  const checks=await win.webContents.executeJavaScript(`(async()=>{
   const ctx=musicQAContext,checks=[],wait=ms=>new Promise(r=>setTimeout(r,ms));
   const assert=(ok,label)=>{if(!ok)throw Error(label);checks.push(label);};
   const audible=()=>qaMedia.filter(a=>!a.paused&&a.volume>.001);
   const g=ctx.game;g.players=[];const p=g.addPlayer('pad:0','Explorer');g.phase='lobby';ctx.show('lobby');
   document.querySelector('.lobby-landing').hidden=true;
   const lobby=ctx.playableLobby;lobby.reset();lobby.sync();Object.assign(lobby.state.members.get(p.id),{spawned:true,panel:null});
   window.dispatchEvent(new Event('pointerdown'));await wait(1800);
   assert(audible().length===1,'Lobby has one audible soundtrack');
   const original=ctx.music.voices.find(v=>v.media.volume>.001).media;
   lobby.open(p,'environment');await wait(400);
   assert(audible().length===1&&audible()[0]===original,'Opening expedition menu preserves the sole lobby song');
   lobby.nodes.get(p.id).querySelector('.expedition-classic').click();
   lobby.nodes.get(p.id).querySelector('[data-map="ice"]').click();await wait(400);
   assert(audible().length===1&&audible()[0]===original,'Selecting an expedition map does not layer music');
   lobby.close(p);
   const dialog=document.getElementById('settings-dialog');dialog.showModal();
   const picker=document.querySelector('.music-picker');picker.open=true;await wait(30);
   for(const id of ['village-gate','ancient-gate','swinging-vines']){
    picker.querySelector('[data-track="'+id+'"]').dispatchEvent(new Event('pointerenter'));
    assert(ctx.music.voices.every(v=>v.media.volume===0),'Preview '+id+' immediately silences background music');
    await wait(500);
    assert(audible().length===1&&audible()[0].src.includes(id==='village-gate'?'beyond-the-village-gate':id==='ancient-gate'?'beyond-the-ancient-gate':'beyond-the-swinging-vines'),'Only selected preview is audible: '+id);
   }
   dialog.close();await wait(500);
   assert(audible().length===1&&audible()[0]===original,'Closing settings stops preview and restores original lobby media');
   assert(!original.paused&&original.currentTime>0,'Lobby timeline remains playing');
   return checks;
  })()`);
  if(errors.length)throw Error(errors.join('\n'));
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({checks,errors,muted:win.webContents.isAudioMuted()},null,2));
  console.log(JSON.stringify({checks:checks.length,errors,muted:win.webContents.isAudioMuted()}));
  clearTimeout(timeout);app.exit(0);
 }catch(error){console.error(error);clearTimeout(timeout);app.exit(1);}
});
