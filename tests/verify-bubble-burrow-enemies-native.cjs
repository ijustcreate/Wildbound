const {app,BrowserWindow}=require('electron'),fs=require('fs'),path=require('path');
const root=process.cwd(),out=path.join(root,'test-output','bubble-burrow-enemies');fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(out,'profile-')));app.disableHardwareAcceleration();
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:1280,height:720,useContentSize:true,webPreferences:{backgroundThrottling:false}});w.webContents.setAudioMuted(true);const errors=[];
 w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 try{
 await w.loadFile(path.join(root,'tests','felix-arcade-checkpoints.browser.html'));
 for(let i=0;i<60&&!await w.webContents.executeJavaScript('typeof window.qa!=="undefined"');i++)await new Promise(r=>setTimeout(r,100));
 const r=await w.webContents.executeJavaScript(`(async()=>{
  const {createBubbleBurrowGame:game}=await import('../src/felix-arcade-bubble-burrow.mjs');
  const {makeBurrowBot}=await import('./bubble-burrow-bot.mjs');const c=document.createElement('canvas'),sounds=[],g=game({seed:42,canvas:c,onSound:id=>sounds.push(id)});await g.assetsReady;
  const images={},stages=new Set(),seen=new Set();
  const snap=n=>{g.draw();images[n]=c.toDataURL();};
  g.start();let bot=makeBurrowBot();
  for(let i=0;i<60*180&&g.getState().mode==='playing';i++){
   const s=g.inspect(),n=s.state.stage;
   if(!stages.has(n)){stages.add(n);snap('stage-'+n);}
   for(const e of s.enemies)if(e.status==='active'){
    if(e.id==='spider'&&Math.abs(e.crawlAngle-Math.PI)<.15&&!seen.has('spider-underside')){seen.add('spider-underside');snap('spider-underside');}
    if(e.id==='spider'&&Math.abs(Math.abs(e.crawlAngle)-Math.PI/2)<.15&&!seen.has('spider-side')){seen.add('spider-side');snap('spider-side');}
    if(e.spiderDrop&&!seen.has('spider-drop')){seen.add('spider-drop');snap('spider-drop');}
    if(e.id==='golem'&&e.weak&&!seen.has('golem-cracked')){seen.add('golem-cracked');snap('golem-cracked');}
   }
   if(s.fireballs.length&&!seen.has('imp-fireball')){seen.add('imp-fireball');snap('imp-fireball');}
   g.update(1/60,bot(s));
  }
  const state=g.getState();if(state.mode!=='won'||stages.size!==6)throw Error(JSON.stringify(state));
  snap('win');
  if(!qa.open('bubble-burrow'))throw Error('cabinet not open');qa.advance();if(qa.mode()==='title'){const b=qa.dialog().querySelector('.cab-start-choice,.cab-menu-confirm,.cab-start');if(!b)throw Error('no start button');b.click();qa.advance(2);}
  return {images,stages:[...stages],seen:[...seen],state,sounds:[...new Set(sounds)],mode:qa.mode()};
 })()`);
 for(const [n,u] of Object.entries(r.images))fs.writeFileSync(path.join(out,n+'.png'),Buffer.from(u.split(',')[1],'base64'));delete r.images;
 await new Promise(r=>setTimeout(r,500));await w.webContents.executeJavaScript('qa.advance(20)');fs.writeFileSync(path.join(out,'cabinet.png'),(await w.webContents.capturePage()).toPNG());
 if(errors.length||r.mode!=='playing')throw Error(JSON.stringify({errors,mode:r.mode}));fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({...r,errors},null,2));console.log(JSON.stringify(r));app.exit(0);
 }catch(e){console.error(e,errors);app.exit(1)}
});
