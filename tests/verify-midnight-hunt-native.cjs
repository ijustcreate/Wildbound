// Real native cabinet, muted and isolated. Run from project root with Electron.
const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path');
const root=process.cwd(),out=path.join(root,'test-output','midnight-hunt-native');fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(out,'profile-')));app.disableHardwareAcceleration();
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:1280,height:720,useContentSize:true,webPreferences:{backgroundThrottling:false}});w.webContents.setAudioMuted(true);const errors=[];
 w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});w.webContents.on('render-process-gone',(_,e)=>errors.push(e.reason));
 try{
 await w.loadFile(path.join(root,'tests','felix-arcade-checkpoints.browser.html'));
 const results=await w.webContents.executeJavaScript(`(async()=>{
 const {createSurvivorGame}=await import('../src/felix-arcade-survivor.mjs');
 const {writeArcadeSave}=await import('../src/felix-arcade-persistence.mjs');
 const checks=[],assert=(v,m)=>{if(!v)throw Error(m);checks.push(m)};
 let g=createSurvivorGame({seed:4321});g.start();
 for(let i=0;i<24000&&g.getState().mode==='playing';i++){
   const s=g.inspect(),p=s.player,nearest=s.gems.sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0];
   let dx=nearest?nearest.x-p.x:560+Math.cos(i/100)*20-p.x,dy=nearest?nearest.y-p.y:352+Math.sin(i/100)*20-p.y,n=Math.hypot(dx,dy)||1;
   g.update(1/60,{x:dx/n,y:dy/n});
 }
 assert(g.getState().mode==='upgrade','actual simulated gameplay earned upgrade');
 writeArcadeSave('midnight-hunt',qa.hero,g.exportSave());assert(qa.open('midnight-hunt'),'real cabinet opens with checkpoint');
 assert(qa.mode()==='title','pending checkpoint waits on title');qa.click('.cab-start-choice:nth-child(2)');assert(qa.mode()==='upgrade','Continue restores pending categorized choice');
 const q=()=>qa.dialog();
 assert(q().querySelectorAll('.cab-choice').length===3,'three actual cabinet choice buttons');
 assert([...q().querySelectorAll('.cab-native-upgrade-hit')].map(e=>e.getAttribute('aria-label').split('. ')[0]).join(',')==='SKILL,UPGRADE,ITEM','accessible category labels ordered');
 assert(q().querySelectorAll('.cab-choice canvas').length===0,'no duplicate DOM icon layer over native artwork');
 assert([...q().querySelectorAll('.cab-native-upgrade-hit')].every(b=>getComputedStyle(b).backgroundColor==='rgba(0, 0, 0, 0)'),'native cards only: transparent hit targets');
 window.nativeHuntQA={checks,assert,g};
 return checks;
 })()`);
 const shot=async name=>{await new Promise(r=>setTimeout(r,100));fs.writeFileSync(path.join(out,name+'.png'),(await w.webContents.capturePage()).toPNG())};
 await shot('desktop-upgrades');
 w.setContentSize(390,844);await w.webContents.executeJavaScript('qa.advance()');await shot('portrait-upgrades');
 await w.webContents.executeJavaScript(`(()=>{let {assert}=nativeHuntQA;const d=qa.dialog(),buttons=[...d.querySelectorAll('.cab-choice')];assert(buttons.every(b=>b.getBoundingClientRect().width>0),'portrait buttons rendered');buttons[1].click();qa.advance(4);assert(qa.mode()==='playing','click upgrade resumes game');qa.advance(120);assert(qa.mode()==='playing','gameplay continues');})()`);
 await shot('portrait-play');w.setContentSize(1280,720);await w.webContents.executeJavaScript('qa.advance()');await shot('desktop-play');
 await w.webContents.executeJavaScript(`(()=>{let {assert}=nativeHuntQA;qa.close();assert(!qa.isOpen(),'close restores owner');assert(!!qa.save('midnight-hunt'),'saved game persisted');})()`);
 const checks=await w.webContents.executeJavaScript('nativeHuntQA.checks');
 if(errors.length)throw Error(errors.join('\n'));fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({checks,errors},null,2));console.log(JSON.stringify({checks,errors}));app.exit(0);
 }catch(e){console.error(e,errors);app.exit(1)}
});
