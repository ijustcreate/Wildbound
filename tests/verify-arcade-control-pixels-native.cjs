const {app,BrowserWindow}=require('electron'),fs=require('fs'),path=require('path'),os=require('os');
const root=process.cwd(),label=process.argv.includes('--after')?'after':'before',out=path.join(root,'test-output','arcade-control-pixels',label);fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wb-control-')));app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{const w=new BrowserWindow({show:false,width:1280,height:800,webPreferences:{backgroundThrottling:false}});w.webContents.setAudioMuted(true);const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const run=s=>w.webContents.executeJavaScript(s);const shot=async name=>{await new Promise(r=>setTimeout(r,180));fs.writeFileSync(path.join(out,name+'.png'),(await w.webContents.capturePage()).toPNG());};
 try{await w.loadFile(path.join(root,'tests/felix-arcade-checkpoints.browser.html'));for(let i=0;i<100&&!await run('typeof qa!=="undefined"');i++)await new Promise(r=>setTimeout(r,80));
 await run('qa.open("crystal-stack");qa.click(".cab-start");qa.advance(4)');
 for(const [width,height] of [[1280,800],[390,844]]){w.setContentSize(width,height);await run('qa.advance(4)');
 for(const [name,x,y] of [['neutral',0,0],['left',-.95,0],['right',.95,0],['up-left',-.65,-.65],['down-right',.65,.65]]){
 const state=await run(`(()=>{const d=qa.dialog(),j=d.querySelector('.cab-joystick'),r=j.getBoundingClientRect();j.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:33,clientX:r.x+r.width*(.5+${x}*.4),clientY:r.y+r.height*(.5+${y}*.4)}));j.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,pointerId:33,clientX:r.x+r.width*(.5+${x}*.4),clientY:r.y+r.height*(.5+${y}*.4)}));qa.advance(2);return {active:j.dataset.active,background:getComputedStyle(j).backgroundImage,rect:r.toJSON(),phase:d.dataset.phase,pose:j.dataset.stickPose}})()`);await shot(width+'-'+name);await run('qa.dialog().querySelector(".cab-joystick").dispatchEvent(new PointerEvent("pointerup",{bubbles:true,pointerId:33}));qa.advance(1)');console.log(name,JSON.stringify(state));
 }}
 await run('qa.close();qa.open("wilds-duel");qa.click(".cab-start");qa.click(".cab-start");qa.advance(4)');await shot('duel');console.log(JSON.stringify({muted:w.webContents.isAudioMuted(),errors}));app.exit(errors.length?1:0);
 }catch(e){console.error(e,errors);app.exit(1)}
});
