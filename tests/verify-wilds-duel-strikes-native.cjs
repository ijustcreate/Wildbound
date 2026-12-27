const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const out=path.join(process.cwd(),'test-output','wilds-duel-strikes-native');fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wb-duel-strikes-')));app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:1280,height:800,useContentSize:true,webPreferences:{offscreen:true,backgroundThrottling:false}});
 w.webContents.setAudioMuted(true);const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const deadline=setTimeout(()=>app.exit(1),60000);
 try{await w.loadFile(path.join(process.cwd(),'tests/felix-arcade-checkpoints.browser.html'));
  await w.webContents.executeJavaScript('new Promise(r=>{let t=setInterval(()=>{if(window.qa){clearInterval(t);r(true)}},20)})');
  const q=await w.webContents.executeJavaScript("(async()=>{const m=await import('./wilds-duel-strike-native-check.mjs');return m.verifyDuelStrikesNative()})()");
  for(const [name,data]of Object.entries(q.pictures))fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(data.split(',')[1],'base64'));
  delete q.pictures;fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({...q,errors,muted:w.webContents.isAudioMuted()},null,2));console.log(JSON.stringify({...q,errors}));clearTimeout(deadline);app.exit(errors.length?1:0);
 }catch(e){console.error(e,errors);clearTimeout(deadline);app.exit(1);}
});
