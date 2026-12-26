const {app,BrowserWindow}=require('electron');const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const root=path.resolve(__dirname,'..'),out=path.join(root,'test-output','ironwood-title-art');fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-ironwood-art-')));app.commandLine.appendSwitch('mute-audio');app.disableHardwareAcceleration();
const png=(name,url)=>fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(url.split(',')[1],'base64'));
const pause=n=>new Promise(r=>setTimeout(r,n));
app.whenReady().then(async()=>{
 let w=new BrowserWindow({show:false,width:1200,height:850,webPreferences:{offscreen:true,backgroundThrottling:false}});w.webContents.setAudioMuted(true);
 const errors=[];w.webContents.on('console-message',(_,level,message)=>{if(level===3)errors.push(message);});
 w.webContents.on('render-process-gone',(_,d)=>errors.push(d.reason));
 try{
  await w.loadFile(path.join(root,'tests','felix-arcade-ironwood-art.browser.html'));
  for(let i=0;i<80&&!await w.webContents.executeJavaScript('!!window.ready');i++)await pause(50);
  const desktop=await w.webContents.executeJavaScript('window.openQA()');png('raw-title',desktop.title);delete desktop.title;
  fs.writeFileSync(path.join(out,'cabinet-desktop.png'),(await w.webContents.capturePage()).toPNG());
  const desktopWindow=w;w=new BrowserWindow({show:false,width:420,height:840,useContentSize:true,webPreferences:{offscreen:true,backgroundThrottling:false}});w.webContents.setAudioMuted(true);
  w.webContents.on('console-message',(_,level,message)=>{if(level===3)errors.push(message);});
  w.webContents.on('render-process-gone',(_,d)=>errors.push(d.reason));
  await w.loadFile(path.join(root,'tests','felix-arcade-ironwood-art.browser.html'));
  for(let i=0;i<80&&!await w.webContents.executeJavaScript('!!window.ready');i++)await pause(50);
  const portrait=await w.webContents.executeJavaScript('window.openQA()');delete portrait.title;await pause(220);
  fs.writeFileSync(path.join(out,'cabinet-portrait.png'),(await w.webContents.capturePage()).toPNG());
  const flow=await w.webContents.executeJavaScript('window.confirmQA()');png('hero-selection',flow.selection);png('started-from-title',flow.combat);delete flow.selection;delete flow.combat;
  const stages=await w.webContents.executeJavaScript('window.stageQA()');for(const [k,v]of Object.entries(stages.images))png(k,v);delete stages.images;
  const checks={
   titleDesktop:desktop.mode==='title'&&desktop.choosing==='false'&&desktop.deckVisible&&Math.abs(desktop.canvas[0]/desktop.canvas[1]-16/9)<.03,
   titlePortrait:portrait.mode==='title'&&portrait.choosing==='false'&&portrait.deckVisible&&Math.abs(portrait.canvas[0]/portrait.canvas[1]-16/9)<.03,
   alignedPressStart:[desktop,portrait].every(d=>d.confirmLocal[1]<.9&&d.confirmLocal[1]+d.confirmLocal[3]>.96),
   selection:flow.selecting,started:flow.playing,
   stageLandscapeVariety:new Set(stages.stageHashes).size===4,
   scrolling:stages.stageHashes.every((h,i)=>h!==stages.motionHashes[i]),
   noRendererErrors:errors.length===0
  };
  const receipt={checks,desktop,portrait,flow,stages,errors};fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(receipt,null,2));
  console.log(JSON.stringify(receipt));app.exit(Object.values(checks).every(Boolean)?0:1);
 }catch(e){console.error(e.stack,errors);app.exit(1);}
});