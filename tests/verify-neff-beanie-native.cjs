const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=process.cwd(),out=path.join(root,'test-output','neff-beanies');
fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wb-neff-')));
app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:1100,height:1040,webPreferences:{offscreen:true,backgroundThrottling:false}});
 w.webContents.setAudioMuted(true);
 const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const watchdog=setTimeout(()=>app.exit(2),100000);
 try{
  await w.loadFile(path.join(root,'tests','neff-beanie-native.browser.html'));
  const data=await w.webContents.executeJavaScript('(async()=>{for(let i=0;i<2000;i++){if(window.receipt)return {result:window.receipt,sheet:document.querySelector("#sheet").toDataURL()};await new Promise(r=>setTimeout(r,40));}throw Error("Native review timed out");})()');
  fs.writeFileSync(path.join(out,'review.png'),Buffer.from(data.sheet.split(',')[1],'base64'));
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({result:data.result,errors,muted:w.webContents.isAudioMuted()},null,2));
  if(data.result.error||errors.length||data.result.poses!==960)throw Error(JSON.stringify(data.result)+JSON.stringify(errors));
  console.log(JSON.stringify(data.result));clearTimeout(watchdog);app.exit(0);
 }catch(e){console.error(e.stack||String(e));clearTimeout(watchdog);app.exit(1);}
});
