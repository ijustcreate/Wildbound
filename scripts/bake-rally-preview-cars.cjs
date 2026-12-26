const {app,BrowserWindow}=require('electron');const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const root=path.resolve(__dirname,'..'),out=path.join(root,'assets','felix-arcade','rally-preview');fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-rally-preview-bake-')));app.commandLine.appendSwitch('mute-audio');app.disableHardwareAcceleration();
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,webPreferences:{offscreen:true,backgroundThrottling:false}});w.webContents.setAudioMuted(true);
 try{await w.loadFile(path.join(root,'docs','arcade-rally-tools','bake-preview-cars.html'));for(let i=0;i<100&&!await w.webContents.executeJavaScript('!!window.ready');i++)await new Promise(r=>setTimeout(r,60));
 const ids=await w.webContents.executeJavaScript('window.ids'),report=[];
 for(const id of ids){const data=await w.webContents.executeJavaScript(`window.bake(${JSON.stringify(id)})`);const buffer=Buffer.from(data.encoded.split(',')[1],'base64');fs.writeFileSync(path.join(out,id+'.png'),buffer);delete data.encoded;data.bytes=buffer.length;data.extents=[Math.min(...data.bounds.map(b=>b[0])),Math.min(...data.bounds.map(b=>b[1])),Math.max(...data.bounds.map(b=>b[2])),Math.max(...data.bounds.map(b=>b[3]))];report.push(data);console.log(id,data.extents,'unique',data.distinct,'bytes',data.bytes);}
 fs.writeFileSync(path.join(root,'docs','arcade-rally-tools','preview-car-audit.json'),JSON.stringify(report,null,2));app.exit(report.every(d=>d.bounds.every(b=>b[0]>0&&b[1]>0&&b[2]<159&&b[3]<159)&&d.distinct===64)?0:1);
 }catch(e){console.error(e);app.exit(1);}
});