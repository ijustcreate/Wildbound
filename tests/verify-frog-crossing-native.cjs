// Muted, disposable native Electron cabinet QA. Source only; no live saves.
const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path');
const out=path.join(process.cwd(),'test-output','frog-crossing-native');fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(out,'profile-')));app.disableHardwareAcceleration();
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:1280,height:720,useContentSize:true,webPreferences:{backgroundThrottling:false}});w.webContents.setAudioMuted(true);let errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const snap=async n=>{await new Promise(r=>setTimeout(r,100));fs.writeFileSync(path.join(out,n+'.png'),(await w.webContents.capturePage()).toPNG())};
 try{
 await w.loadFile(path.join(process.cwd(),'tests','felix-arcade-checkpoints.browser.html'));
 await w.webContents.executeJavaScript(`(async()=>{
 const {createFrogCrossingGame,crossingLaneObjects,CROSSING_LANES}=await import('../src/felix-arcade-frog-crossing.mjs');
 const checks=[],assert=(v,m)=>{if(!v)throw Error(m);checks.push(m)};
 const g=createFrogCrossingGame({seed:4321});g.start();let save=g.exportSave();save.facing='right';qa.write('frog-crossing',qa.hero,save);
 assert(qa.open('frog-crossing'),'actual Frog Crossing cabinet opens');
 if(qa.mode()==='paused')qa.click('.cab-start');
 assert(qa.mode()==='playing','saved board restored');
 const d=()=>qa.dialog(),canvas=()=>d().querySelector('canvas');
 assert(canvas().width===384&&canvas().height===216,'native 16:9 canvas retained');
 assert(d().querySelector('.cab-start').getAttribute('aria-label')==='TONGUE','A deck exposes tongue action');
 qa.click('.cab-start');qa.advance(5);window.frogQA={checks,assert,g,d,canvas,crossingLaneObjects,CROSSING_LANES,save};
 })()`);await snap('desktop-tongue');
 await w.webContents.executeJavaScript(`(()=>{const {assert}=frogQA;qa.advance(12);qa.close();const s=qa.save('frog-crossing');assert(s.row===10&&s.x===169,'A catch never moves frog');assert(s.bonusBugs===1,'directional A catches optional insect');qa.open('frog-crossing');if(qa.mode()==='paused')qa.click('.cab-start');})()`);
 await snap('desktop-board');
 w.setContentSize(390,844);
 await w.webContents.executeJavaScript(`(()=>{const {assert,d,canvas}=frogQA;qa.advance();const r=canvas().getBoundingClientRect(),sh=d().querySelector('.cab-shell').getBoundingClientRect(),deck=d().querySelector('.cab-control-deck').getBoundingClientRect();assert(Math.abs(r.width/r.height-16/9)<.04&&deck.bottom<=sh.bottom+1,'portrait aspect and control deck visible');const j=d().querySelector('.cab-joystick'),jr=j.getBoundingClientRect();j.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:9,pointerType:'touch',button:0,clientX:jr.right-3,clientY:jr.top+jr.height/2}));qa.advance(1);j.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:9,pointerType:'touch',clientX:jr.right-3,clientY:jr.top+jr.height/2}));qa.advance(12);qa.close();let s=qa.save('frog-crossing');assert(s.x===191&&s.row===10,'touch stick moves exactly one sideways hop');qa.open('frog-crossing');if(qa.mode()==='paused')qa.click('.cab-start');})()`);
 await snap('portrait-board');
 await w.webContents.executeJavaScript(`(()=>{const {assert,canvas}=frogQA;canvas().dispatchEvent(new KeyboardEvent('keydown',{code:'ArrowLeft',key:'ArrowLeft',bubbles:true,cancelable:true}));qa.advance();canvas().dispatchEvent(new KeyboardEvent('keyup',{code:'ArrowLeft',key:'ArrowLeft',bubbles:true,cancelable:true}));qa.advance(12);qa.close();assert(qa.save('frog-crossing').x===169,'keyboard direction restores exact coordinate');qa.hero.device='pad:0';qa.open('frog-crossing');if(qa.mode()==='paused')qa.click('.cab-start');const pad=(held=[])=>({index:0,axes:[0,0],buttons:Array.from({length:16},(_,i)=>({pressed:held.includes(i)}))});qa.dialog().stepFelixArcadeController(pad(),[],{confirm:0,back:1});qa.dialog().stepFelixArcadeController(pad([15]),[],{confirm:0,back:1});qa.advance();qa.dialog().stepFelixArcadeController(pad(),[],{confirm:0,back:1});qa.advance(12);qa.close();assert(qa.save('frog-crossing').x===191,'controller D-pad direction hops');qa.hero.device='keyboard';})()`);
 await w.webContents.executeJavaScript(`(()=>{const {assert,g,crossingLaneObjects,CROSSING_LANES}=frogQA;const v=g.exportSave();v.row=v.fromRow=1;const o=crossingLaneObjects(CROSSING_LANES[1],1,0,1);v.x=v.fromX=Array.from({length:300},(_,i)=>i+16).find(x=>!o.some(q=>x>=q.x+3&&x<=q.x+q.len-3));qa.write('frog-crossing',qa.hero,v);qa.open('frog-crossing');if(qa.mode()==='paused')qa.click('.cab-start');qa.advance(2);})()`);
 await snap('portrait-water-splash');
 await w.webContents.executeJavaScript(`(()=>{const {assert}=frogQA;qa.close();const s=qa.save('frog-crossing');assert(s.freezeReason==='water'&&s.lives===2,'actual cabinet water death immediately starts splash');assert(!qa.isOpen(),'exit restores world');})()`);
 const checks=await w.webContents.executeJavaScript('frogQA.checks');if(errors.length)throw Error(errors.join('\n'));fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({checks,errors},null,2));console.log(JSON.stringify({checks,errors}));app.exit(0);
 }catch(e){console.error(e,errors);app.exit(1)}
});
