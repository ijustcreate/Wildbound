// Muted real Electron ghost maze cabinet QA, disposable character saves.
const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path');
const out=path.join(process.cwd(),'test-output','ghost-maze-native');fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(out,'profile-')));app.disableHardwareAcceleration();
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:1280,height:720,useContentSize:true,webPreferences:{backgroundThrottling:false}});w.webContents.setAudioMuted(true);let errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const shot=async name=>{await new Promise(r=>setTimeout(r,120));await w.webContents.executeJavaScript('qa.advance()');fs.writeFileSync(path.join(out,name+'.png'),(await w.webContents.capturePage()).toPNG());const png=await w.webContents.executeJavaScript("qa.dialog().querySelector('canvas').toDataURL('image/png').split(',')[1]");fs.writeFileSync(path.join(out,name+'-native.png'),Buffer.from(png,'base64'));};
 try{
  await w.loadFile(path.join(process.cwd(),'tests','felix-arcade-checkpoints.browser.html'));
  await w.webContents.executeJavaScript(`(async()=>{
    const {createGhostMazeGame}=await import('../src/felix-arcade-ghost-maze.mjs');
    const checks=[],assert=(v,m)=>{if(!v)throw Error(m);checks.push(m)};
    const g=createGhostMazeGame({seed:4321});g.start();let save=g.exportSave();save.freeze=0;save.transition='';save.p.dir=-1;save.queued=-1;
    qa.write('ghost-maze',qa.hero,save);
    assert(qa.open('ghost-maze'),'real Ghost Maze cabinet opens');if(qa.mode()==='paused')qa.click('.cab-start');
    const d=()=>qa.dialog(),canvas=()=>d().querySelector('canvas'),pos=s=>{const v=[{x:0,y:-1},{x:-1,y:0},{x:0,y:1},{x:1,y:0}][s.p.dir]||{x:0,y:0};return {x:s.p.cell%27+(s.p.next>=0?v.x*s.p.progress:0),y:Math.floor(s.p.cell/27)+(s.p.next>=0?v.y*s.p.progress:0)}};
    const key=(code,type)=>canvas().dispatchEvent(new KeyboardEvent(type,{code,key:code,bubbles:true,cancelable:true}));
    assert(qa.mode()==='playing','real saved maze resumes');assert(canvas().width===384&&canvas().height===216,'native 16:9 game canvas');
    window.mazeQA={checks,assert,g,d,canvas,pos,key,save};
  })()`);await shot('desktop-crypt');
  await w.webContents.executeJavaScript(`(()=>{const {assert,key,pos}=mazeQA;key('ArrowLeft','keydown');qa.advance(24);key('ArrowLeft','keyup');qa.close();const save=qa.save('ghost-maze');assert(pos(save).x<12&&pos(save).y===15,'keyboard turn traverses corridor and eats dots');assert(save.score>0,'score earned by actual movement');assert(!qa.save('ghost-maze',qa.guest),'per-character checkpoints isolated');assert(qa.best('ghost-maze')>0,'actual score persisted');qa.open('ghost-maze');if(qa.mode()==='paused')qa.click('.cab-start');})()`);
  w.setContentSize(390,844);await w.webContents.executeJavaScript(`(()=>{const {assert,d,canvas,pos}=mazeQA;qa.advance();const r=canvas().getBoundingClientRect(),sh=d().querySelector('.cab-shell').getBoundingClientRect(),deck=d().querySelector('.cab-control-deck').getBoundingClientRect();assert(Math.abs(r.width/r.height-16/9)<.04&&deck.bottom<=sh.bottom+1,'portrait aspect and controls reachable');const j=d().querySelector('.cab-joystick'),jr=j.getBoundingClientRect();j.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:9,pointerType:'touch',button:0,clientX:jr.right-3,clientY:jr.top+jr.height/2}));qa.advance(24);j.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:9,pointerType:'touch',clientX:jr.right-3,clientY:jr.top+jr.height/2}));qa.close();assert(pos(qa.save('ghost-maze')).x>12,'touch joystick reverses direction on corridor');qa.open('ghost-maze');if(qa.mode()==='paused')qa.click('.cab-start');})()`);
  await shot('portrait-crypt');
  await w.webContents.executeJavaScript(`(()=>{const {assert,pos}=mazeQA;qa.close();qa.hero.device='pad:0';qa.open('ghost-maze');if(qa.mode()==='paused')qa.click('.cab-start');const pad=(held=[])=>({index:0,axes:[0,0],buttons:Array.from({length:16},(_,i)=>({pressed:held.includes(i)}))});
    qa.dialog().stepFelixArcadeController(pad(),[],{confirm:0,back:1});qa.dialog().stepFelixArcadeController(pad([14]),[],{confirm:0,back:1});qa.advance(24);qa.dialog().stepFelixArcadeController(pad(),[],{confirm:0,back:1});qa.close();assert(pos(qa.save('ghost-maze')).x<13,'synthetic D-pad routes cardinal move');qa.hero.device='keyboard';})()`);
  w.setContentSize(1280,720);
  await w.webContents.executeJavaScript(`(()=>{const {assert,key,pos}=mazeQA;qa.write('ghost-maze',qa.hero,null);qa.write('ghost-maze',qa.guest,null);assert(qa.open('ghost-maze',qa.hero,true),'second local player invited');qa.click('.cab-invite-yes');assert(qa.dialog().querySelector('.cab-party-board'),'independent second board is present');qa.click('.cab-start');qa.click('.cab-party-confirm');
    const pad=(held=[])=>({index:1,axes:[0,0],buttons:Array.from({length:16},(_,i)=>({pressed:held.includes(i)}))});
    qa.dialog().stepFelixArcadeController(pad(),[],{confirm:0,back:1});qa.dialog().stepFelixArcadeController(pad([15]),[],{confirm:0,back:1});
    key('ArrowLeft','keydown');qa.advance(100);key('ArrowLeft','keyup');qa.dialog().stepFelixArcadeController(pad(),[],{confirm:0,back:1});
  })()`);await shot('two-local-boards');
  await w.webContents.executeJavaScript(`(()=>{const {assert,pos}=mazeQA;qa.close();const owner=qa.save('ghost-maze'),guest=qa.save('ghost-maze',qa.guest);assert(owner&&guest,'both character checkpoints written separately');assert(pos(owner).x<pos(guest).x,'owners moved independently');assert(qa.leaderboard().length===13&&qa.leaderboard().some(r=>r.gameId==='ghost-maze'&&r.score>0),'Ghost Maze read-only leaderboard entry scored');assert(!qa.isOpen(),'exit restores owner world');})()`);
 const checks=await w.webContents.executeJavaScript('mazeQA.checks');if(errors.length)throw Error(errors.join('\n'));fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({checks,errors},null,2));console.log(JSON.stringify({checks,errors}));app.exit(0);
 }catch(e){console.error(e,errors);app.exit(1)}
});
