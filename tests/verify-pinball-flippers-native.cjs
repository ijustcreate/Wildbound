const {app,BrowserWindow}=require('electron'),fs=require('fs'),path=require('path'),os=require('os');
const out=path.join(process.cwd(),'test-output','pinball-flippers-native');fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wb-pinball-flippers-')));app.commandLine.appendSwitch('mute-audio');
const checks=[],errors=[];
app.whenReady().then(async()=>{const w=new BrowserWindow({show:false,width:1280,height:800,useContentSize:true,webPreferences:{backgroundThrottling:false}});w.webContents.setAudioMuted(true);w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});try{
 await w.loadFile(path.join(process.cwd(),'tests/felix-arcade-checkpoints.browser.html'));for(let i=0;i<200&&!await w.webContents.executeJavaScript('!!window.qa').catch(()=>false);i++)await new Promise(r=>setTimeout(r,80));
 for(const [label,width,height] of [['desktop',1280,800],['portrait',390,844]]){
  w.setContentSize(width,height);await new Promise(r=>setTimeout(r,40));
  const result=await w.webContents.executeJavaScript(`(async()=>{localStorage.clear();const {checkPinballInputNative}=await import('./felix-arcade-pinball-input.browser.mjs');const captures=[];return {...await checkPinballInputNative(qa,{capture:name=>captures.push({name,png:qa.dialog().querySelector('canvas').toDataURL()})}),captures};})()`);
  checks.push(...result.checks.map(c=>({viewport:label,...c})));
  for(const c of result.captures)fs.writeFileSync(path.join(out,label+'-'+c.name+'.png'),Buffer.from(c.png.split(',')[1],'base64'));
 }
}catch(e){errors.push(String(e.stack||e))}finally{fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({checks,errors,muted:w.webContents.isAudioMuted()},null,2));console.log(JSON.stringify({checks:checks.length,errors}));app.exit(errors.length?1:0)}});
