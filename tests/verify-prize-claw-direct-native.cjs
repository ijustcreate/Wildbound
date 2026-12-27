const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=process.cwd(),out=path.join(root,'test-output','prize-claw-direct-native');
fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wb-claw-direct-')));app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:1280,height:800,useContentSize:true,webPreferences:{backgroundThrottling:false}});w.webContents.setAudioMuted(true);
 const reports=[],errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const js=code=>w.webContents.executeJavaScript(code);
 const ready=async fn=>{for(let i=0;i<600;i++){if(await js('typeof window.'+fn+'!=="undefined"'))return;await new Promise(r=>setTimeout(r,50));}throw Error('fixture unavailable: '+fn)};
 try{
  for(const [width,height] of [[1280,800],[390,844]]){
   w.setContentSize(width,height);
   await w.loadFile(path.join(root,'tests/felix-arcade-credit.browser.html'));await ready('runClawDirectQA');
   const result=await js('window.runClawDirectQA()');reports.push({width,height,...result});if(!result.ok)throw Error(result.error);
   await w.loadFile(path.join(root,'tests/felix-arcade-checkpoints.browser.html'));await ready('qa');
   const opening=await js(`(()=>{const gold=qa.hero.coins,open=qa.open('prize-claw');qa.advance(20);const d=qa.dialog(),r=d.getBoundingClientRect();return {open,mode:qa.mode(),free:qa.hero.coins===gold,hidden:d.querySelector('.cab-screen-menu').hidden,fit:r.top>=0&&r.left>=0&&r.bottom<=innerHeight+1&&r.right<=innerWidth+1}})()`);reports.at(-1).opening=opening;
   fs.writeFileSync(path.join(out,width+'-machine.png'),(await w.webContents.capturePage()).toPNG());
   if(!opening.open||opening.mode!=='playing'||!opening.free||!opening.hidden||!opening.fit)throw Error(JSON.stringify(opening));await js('qa.close()');
  }
 }catch(e){errors.push(String(e.stack||e));}finally{fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({reports,errors,muted:w.webContents.isAudioMuted()},null,2));console.log(JSON.stringify({checks:reports.reduce((n,r)=>n+r.checks.length,0),reports:reports.length,errors}));app.exit(errors.length?1:0);}
});
