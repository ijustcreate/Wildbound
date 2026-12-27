const {app,BrowserWindow}=require('electron'),fs=require('fs'),os=require('os'),path=require('path'),assert=require('node:assert/strict');
const root=process.cwd(),out=path.join(root,'test-output','ember-matriarch-camera-native');fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wb-ember-camera-qa-')));
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:1280,height:800,useContentSize:true,webPreferences:{backgroundThrottling:false}});w.webContents.setAudioMuted(true);
 const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message);});
 const js=s=>w.webContents.executeJavaScript(s);
 try{
  const report=[];
  for(const [width,height] of [[1280,800],[390,844]]){
   w.setContentSize(width,height);await w.loadFile(path.join(root,'tests/felix-arcade-checkpoints.browser.html'));
   for(let n=0;n<300&&!await js("typeof qa!=='undefined'");n++)await new Promise(r=>setTimeout(r,40));
   await js('localStorage.clear()');
   const result=await js(`(async()=>{const {checkEmberMatriarchNative}=await import('./ember-matriarch-camera.browser.mjs');const captures=[];const r=await checkEmberMatriarchNative(qa,{capture:name=>captures.push({name,png:qa.dialog().querySelector('canvas').toDataURL()})});return {...r,captures};})()`);
   for(const capture of result.captures)fs.writeFileSync(path.join(out,width+'-'+capture.name+'.png'),Buffer.from(capture.png.split(',')[1],'base64'));
   delete result.captures;report.push({width,height,...result});
  }
  assert.deepEqual(errors,[]);console.log(JSON.stringify({report,errors,muted:true}));app.quit();
 }catch(e){console.error(e,errors);app.exit(1);}
});
