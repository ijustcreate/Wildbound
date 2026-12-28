const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const out=path.join(process.cwd(),'test-output','legendary-frontier-native');fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wb-frontier-')));app.commandLine.appendSwitch('mute-audio');
const timer=setTimeout(()=>app.exit(2),150000);
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1280,height:800,useContentSize:true,webPreferences:{offscreen:true,backgroundThrottling:false}});win.webContents.setAudioMuted(true);
 const errors=[];win.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const run=s=>win.webContents.executeJavaScript(s),shot=async n=>{await new Promise(r=>setTimeout(r,120));const uri=await run("qa.dialog()?.querySelector('canvas')?.toDataURL()");if(uri)fs.writeFileSync(path.join(out,n+'.png'),Buffer.from(uri.split(',')[1],'base64'));};
 try{
 await win.loadFile(path.join(process.cwd(),'tests/felix-arcade-checkpoints.browser.html'));
 await run('new Promise(r=>{const t=setInterval(()=>{if(window.qa){clearInterval(t);r(true)}},20)})');
 const native=await run(`(async()=>{
 const {createLegendaryFrontierGame,FRONTIER_STAGES}=await import('../src/felix-arcade-legendary-frontier.mjs'),store=await import('../src/felix-arcade-persistence.mjs');
 const img={},checks=[],ok=(v,n)=>{if(!v)throw Error(n);checks.push(n)};
 const c=document.createElement('canvas'),g=createLegendaryFrontierGame({canvas:c,seed:4321});await g.assetsReady;g.draw();img.cover=c.toDataURL();g.start();
 const base=g.exportSave();
 for(let i=0;i<10;i++){
  const d=FRONTIER_STAGES[i],s=structuredClone(base);Object.assign(s,{stage:i,home:360+i*18,homeMax:360+i*18,keep:d.keep,keepMax:d.keep,elapsed:d.boss?22+i*1.5:12,ore:320,spawnClock:0});
  ok(g.importSave(s),'Sector '+(i+1)+' native fixture loads');
  for(let j=0;j<5;j++){g.update(.05,{pointerTap:true,pointerX:3+76*j+10,pointerY:190});g.update(.05,{pointerTap:true,pointerX:150,pointerY:67+42*(j%3)});for(let f=0;f<30;f++)g.update(1/60,{});}
  g.update(.05,{});if(d.boss)ok(g.inspect().units.some(u=>u.boss&&u.type===d.boss),'Sector '+(i+1)+' actual '+d.boss+' native spawn');
  g.draw();img['sector-'+(i+1)]=c.toDataURL();
 }
 const save=g.exportSave();ok(g.validateSave(save),'Native campaign checkpoint validates');
 window.frontierQA={store,checks,ok,seed:save};
 qa.hero.coins=12;ok(qa.open('legendary-frontier'),'actual cabinet opens');qa.advance(3);
 return {images:img,checks};
 })()`);
 for(const [name,uri]of Object.entries(native.images))fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(uri.split(',')[1],'base64'));
 await shot('desktop-title');fs.writeFileSync(path.join(out,'progress.json'),JSON.stringify(await run('frontierQA.checks'),null,2));
 await run(`(()=>{const d=qa.dialog(),b=[...d.querySelectorAll('button')].find(q=>q.textContent==='New Game');frontierQA.ok(!!b,'New Game default');b.click();qa.advance(3);frontierQA.ok(qa.mode()==='playing'&&qa.hero.coins===11,'actual New Game charges one credit');
 const press=(type,code)=>d.dispatchEvent(new KeyboardEvent(type,{code,bubbles:true,cancelable:true}));press('keydown','KeyZ');qa.advance(2);press('keyup','KeyZ');qa.advance(10);qa.close();
 const slots=frontierQA.store.arcadeInitialsSlots('legendary-frontier',qa.hero),s=frontierQA.store.readArcadeSave('legendary-frontier',qa.hero,slots[0]);frontierQA.ok(!!s&&s.units.some(u=>u.type==='scout'),'actual keyboard deploy writes valid slot');
 frontierQA.slot=slots[0];frontierQA.snapshot=s;
 })()`);
 await run(`(()=>{qa.hero.device='pad:0';frontierQA.ok(qa.open('legendary-frontier'),'controller cabinet opens');qa.advance(1);const d=qa.dialog();const b=[...d.querySelectorAll('button')].find(q=>q.textContent==='Continue');frontierQA.ok(!!b,'Continue available');b.click();qa.advance(1);const use=d.querySelector('.cab-profile-use');if(use)use.click();qa.advance(2);frontierQA.ok(qa.mode()==='playing'&&qa.hero.coins===11,'Continue is free');const pad=held=>({index:0,axes:[0,0],buttons:Array.from({length:17},(_,i)=>({pressed:held.includes(i),value:+held.includes(i)}))});d.stepFelixArcadeController(pad([]),[],{confirm:0,back:1});d.stepFelixArcadeController(pad([2]),[],{confirm:0,back:1});qa.advance(2);d.stepFelixArcadeController(pad([]),[],{confirm:0,back:1});qa.advance(2);qa.close();const s=frontierQA.store.readArcadeSave('legendary-frontier',qa.hero,frontierQA.slot);frontierQA.ok(s.score>frontierQA.snapshot.score,'actual controller X harvest increases ore score');frontierQA.ok(frontierQA.store.readArcadeBest('legendary-frontier',qa.hero)>=s.score,'local high score records actual play');})()`);
 fs.writeFileSync(path.join(out,'progress.json'),JSON.stringify(await run('frontierQA.checks'),null,2));
 win.setContentSize(390,844);
 await run(`(()=>{qa.hero.device='keyboard';qa.open('legendary-frontier');qa.advance(1);const d=qa.dialog(),b=[...d.querySelectorAll('button')].find(q=>q.textContent==='Continue');b.click();qa.advance(1);d.querySelector('.cab-profile-use')?.click();qa.advance(2);frontierQA.ok(qa.mode()==='playing','portrait resume');const cv=d.querySelector('canvas'),r=cv.getBoundingClientRect();frontierQA.ok(r.width>200&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1,'portrait display fits');const tap=(x,y)=>cv.dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:r.left+x*r.width/384,clientY:r.top+y*r.height/216}));tap(3+4*76+10,190);qa.advance(30);tap(150,67);qa.advance(4);})()`);
 await shot('portrait-playing');
 await run(`(()=>{qa.close();const s=frontierQA.store.readArcadeSave('legendary-frontier',qa.hero,frontierQA.slot);frontierQA.ok(s.units.some(u=>u.type==='miner'&&u.lane===0),'actual portrait card and lane tap places miner');frontierQA.ok(qa.hero.coins===11,'no extra credit on resumes');})()`);
 const checks=await run('frontierQA.checks');fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({checks,errors,muted:win.webContents.isAudioMuted()},null,2));console.log(JSON.stringify({checks,errors}));clearTimeout(timer);app.exit(errors.length?1:0);
 }catch(e){fs.writeFileSync(path.join(out,'error.txt'),String(e.stack||e));console.error(e,errors);clearTimeout(timer);app.exit(1);}
});
