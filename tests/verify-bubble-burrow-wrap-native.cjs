const {app,BrowserWindow}=require('electron'),fs=require('fs'),path=require('path');
const root=process.cwd(),out=path.join(root,'test-output','bubble-burrow-wrap-walls');fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(out,'profile-')));app.disableHardwareAcceleration();
const label=process.argv.includes('--before')?'before':'after';
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:1280,height:720,useContentSize:true,webPreferences:{backgroundThrottling:false}});w.webContents.setAudioMuted(true);const errors=[];
 w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 try{
 await w.loadFile(path.join(root,'tests','felix-arcade-checkpoints.browser.html'));
 for(let i=0;i<60&&!await w.webContents.executeJavaScript('typeof window.qa!=="undefined"');i++)await new Promise(r=>setTimeout(r,100));
 const r=await w.webContents.executeJavaScript(`(async()=>{
 const {createBubbleBurrowGame}=await import('../src/felix-arcade-bubble-burrow.mjs');
 const c=document.createElement('canvas'),g=createBubbleBurrowGame({seed:12,canvas:c});await g.assetsReady;g.start();
 const images={};g.draw();images.entry=c.toDataURL();let crossed=false,start=g.inspect().player.x,steps=0;
 while(steps++<60&&!crossed){const prev=g.inspect().player.x;g.update(1/60,{x:-1});g.draw();
   const x=g.inspect().player.x;if(prev>17&&x<17)images.approach=c.toDataURL();
   if(x>300&&prev<40){crossed=true;images.exit=c.toDataURL();}
 }
 if(!crossed)throw Error('actual wrap failed');
 if(!qa.open('bubble-burrow'))throw Error('cabinet not open');qa.advance();if(qa.mode()==='title'){const b=qa.dialog().querySelector('.cab-start-choice,.cab-menu-confirm,.cab-start');if(!b)throw Error('no start button');b.click();qa.advance(2);}return {images,crossed,start,exit:g.inspect().player.x,mode:qa.mode()};
 })()`);
 for(const [n,u] of Object.entries(r.images))fs.writeFileSync(path.join(out,label+'-'+n+'.png'),Buffer.from(u.split(',')[1],'base64'));delete r.images;
 await new Promise(r=>setTimeout(r,500));await w.webContents.executeJavaScript('qa.advance(20)');await new Promise(r=>setTimeout(r,150));fs.writeFileSync(path.join(out,label+'-cabinet.png'),(await w.webContents.capturePage()).toPNG());
 if(errors.length||r.mode!=='playing')throw Error(JSON.stringify({errors,mode:r.mode}));fs.writeFileSync(path.join(out,label+'-report.json'),JSON.stringify({...r,errors},null,2));console.log(JSON.stringify(r));app.exit(0);
 }catch(e){console.error(e,errors);app.exit(1)}
});
