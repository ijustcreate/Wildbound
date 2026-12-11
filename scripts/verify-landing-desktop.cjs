const {app,BrowserWindow}=require('electron');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),out=path.join(root,'test-output/mobile-landing');
fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(out,'electron-profile-')));
app.whenReady().then(async()=>{
  const win=new BrowserWindow({show:false,width:1280,height:800,useContentSize:true,webPreferences:{backgroundThrottling:false,offscreen:true}});
  win.webContents.setAudioMuted(true);
  const errors=[];win.webContents.on('render-process-gone',(_,details)=>errors.push(details.reason));
  try {
    await win.loadFile(path.join(root,'index.html'));
    await win.webContents.executeJavaScript('window.wildboundBoot.ready');
    await win.webContents.executeJavaScript(`new Promise(resolve=>{const check=()=>document.querySelector('#loading').classList.contains('done')?resolve():setTimeout(check,100);check();})`);
    await new Promise(resolve=>setTimeout(resolve,1000));
    const state=await win.webContents.executeJavaScript(`({error:window.wildboundBoot.error||null,visible:!document.querySelector('.lobby-landing').hidden,image:document.querySelector('.landing-scene img').currentSrc,prompt:getComputedStyle(document.querySelector('.landing-join')).display})`);
    assert.equal(state.error,null);assert.equal(state.visible,true);assert.ok(state.image.endsWith('wildbound-landing-v1.png'));assert.notEqual(state.prompt,'none');
    fs.writeFileSync(path.join(out,'desktop.png'),(await win.webContents.capturePage()).toPNG());
    win.webContents.sendInputEvent({type:'keyDown',keyCode:'A'});
    win.webContents.sendInputEvent({type:'keyUp',keyCode:'A'});
    await new Promise(resolve=>setTimeout(resolve,500));
    assert.equal(await win.webContents.executeJavaScript("document.querySelector('.lobby-landing').hidden"),true);
    assert.deepEqual(errors,[]);
    fs.writeFileSync(path.join(out,'desktop-report.json'),JSON.stringify({passed:true,...state,keyboardJoin:true,errors},null,2));
    console.log('Passed: muted Electron boot, desktop illustration, keyboard prompt and join.');
    app.exit(0);
  }catch(error){console.error(error);app.exit(1);}
});
