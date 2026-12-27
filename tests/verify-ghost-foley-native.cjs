const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=process.cwd(),out=path.join(root,'test-output','ghost-foley-native');
fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wb-ghost-foley-')));
app.commandLine.appendSwitch('mute-audio');app.commandLine.appendSwitch('autoplay-policy','no-user-gesture-required');
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:1280,height:760,useContentSize:true,webPreferences:{offscreen:true,backgroundThrottling:false}});w.webContents.setAudioMuted(true);const errors=[];
 w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const run=s=>w.webContents.executeJavaScript(s);
 try{
  await w.loadFile(path.join(root,'tests/felix-arcade-checkpoints.browser.html'));
  for(let i=0;i<300&&!await run('!!window.qa');i++)await new Promise(r=>setTimeout(r,50));
  const result=await run(`(async()=>{const {checkGhostFoleyNative}=await import('../tests/felix-arcade-ghost-foley.browser.mjs');const captures=[];const result=await checkGhostFoleyNative(qa,{capture:name=>captures.push({name,png:qa.dialog().querySelector('canvas').toDataURL()})});return {...result,captures};})()`);
  for(const {name,png} of result.captures)fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(png.split(',')[1],'base64'));
  const report={checks:result.checks,events:result.events,errors,muted:w.webContents.isAudioMuted()};fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));app.exit(errors.length?1:0);
 }catch(e){console.error(e,errors);fs.writeFileSync(path.join(out,'error.txt'),String(e.stack)+'\n'+errors.join('\n'));app.exit(1);}
});
