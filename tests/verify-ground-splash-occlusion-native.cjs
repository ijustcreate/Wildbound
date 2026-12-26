const {app,BrowserWindow}=require('electron'),fs=require('fs'),path=require('path'),os=require('os');
const root=process.cwd(),out=path.join(root,'test-output','ground-splash-occlusion-native');fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wb-ground-splash-occlusion-')));
app.whenReady().then(async()=>{const w=new BrowserWindow({show:false,width:870,height:305,useContentSize:true});w.webContents.setAudioMuted(true);const errors=[];
w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
try{await w.loadFile(path.join(root,'tests/ground-splash-occlusion-native.browser.html'));for(let i=0;i<50;i++){if(await w.webContents.executeJavaScript('!!window.qa'))break;await new Promise(r=>setTimeout(r,100));}
const cases=await w.webContents.executeJavaScript('window.qa?.cases||[]'),report={passed:cases.filter(c=>c.ok).length,total:cases.length,cases,errors,muted:w.webContents.isAudioMuted()};
fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));fs.writeFileSync(path.join(out,'ground-splash-occlusion.png'),(await w.webContents.capturePage()).toPNG());console.log(JSON.stringify(report));app.exit(cases.length&&report.passed===report.total&&!errors.length?0:1);
}catch(e){console.error(e);app.exit(1)}});
