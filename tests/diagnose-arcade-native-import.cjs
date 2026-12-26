const {app,BrowserWindow}=require('electron'),path=require('path'),fs=require('fs'),os=require('os');
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wb-qa-import-diagnostic-')));
app.whenReady().then(async()=>{const w=new BrowserWindow({show:false,width:800,height:600});w.webContents.setAudioMuted(true);
w.webContents.on('console-message',(...a)=>{console.log('console',a[0]?.level,a[0]?.message,a[2]);});
w.webContents.on('did-fail-load',(...args)=>console.log('failed-load',args.slice(1,4)));
try{await w.loadFile(path.join(process.cwd(),'tests/felix-arcade-credit.browser.html'));console.log('loaded');const r=await w.webContents.executeJavaScript("(async()=>{try{ const m=await import('../src/felix-arcade-cabinet.mjs');return {ok:true,keys:Object.keys(m),qa:typeof window.runCreditQA,body:document.body.innerText};}catch(e){return {error:e.message,stack:e.stack};}})()");console.log(JSON.stringify(r));app.exit(r.ok?0:1);}catch(e){console.log(e);app.exit(1)}});
