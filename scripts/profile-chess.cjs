const fs=require('node:fs'),path=require('node:path'),root=path.resolve(__dirname,'..');
if(!process.versions.electron){const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;const result=require('node:child_process').spawnSync(path.join(root,'node_modules/electron/dist/electron.exe'),[__filename,'--mute-audio'],{cwd:root,env,encoding:'utf8',timeout:150000});process.stdout.write(result.stdout||'');process.stderr.write(result.stderr||'');process.exit(result.status??1);}
const {app,BrowserWindow}=require('electron');
const base=require('node:url').pathToFileURL(path.resolve(process.env.WILDBOUND_VERIFY_APP||root)+path.sep).href;
const out=path.join(root,'test-output','chess-profile',process.env.WILDBOUND_VERIFY_APP?'packaged':'');
fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(out,'profile-')));
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:1060,height:850,webPreferences:{backgroundThrottling:false,offscreen:true}});
 w.webContents.setAudioMuted(true);w.webContents.setFrameRate(60);w.webContents.on("paint",()=>{});
 w.webContents.on('console-message',event=>{if(event.level==='error')console.error(event.message)});
 const page=path.join(out,'meadow.html');
 fs.writeFileSync(page,'<meta charset="utf-8"><base href="'+base+'"><link rel="stylesheet" href="src/wildbound-chess.css"><body style="background:#474d40">');
 await w.loadFile(page);
 const run=code=>w.webContents.executeJavaScript(code);
 const shot=async name=>{
  await run('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
  fs.writeFileSync(path.join(out,name+'.png'),(await w.webContents.capturePage()).toPNG());
 };
 w.setContentSize(1440,900);
 const errors=[];w.webContents.on('console-message',event=>{if(event.level==='error')errors.push(event.message)});
 await run(`(async()=>{
   const raf=requestAnimationFrame;window.framesMs=[];window.requestAnimationFrame=fn=>raf(t=>{const a=performance.now();fn(t);framesMs.push(performance.now()-a)});const {openWildboundChess}=await import('./src/wildbound-chess-ui.mjs');
   const hero={inventory:[{type:'starter_wand',qty:1}],device:'pad:0',hp:10,id:1,field:{chessArmies:{wizard:true}}};
   const world={players:[hero],persist(){}};
   openWildboundChess(world,hero);
   const d=document.querySelector('dialog[open]'),board=d.querySelector('.wb-chess-canvas');
   const ok=(v,m)=>{if(!v)throw Error(m)};
   const button=text=>[...document.querySelector('dialog[open]').querySelectorAll('button')].find(b=>b.textContent===text);
   const pad=i=>({index:0,axes:[0,0],buttons:Array.from({length:17},(_,j)=>({pressed:i===j}))});
   const press=i=>{d.stepWildboundChessController(pad(i),[],{confirm:0,back:1});d.stepWildboundChessController(pad(-1),[],{confirm:0,back:1})};
   d.updateControllerFamily('xbox',{confirm:0,back:1});
   press(5);ok(document.activeElement===button('Options'),'RB enters settings control directly');
   ok(d.querySelector('.wb-chess-navigation').textContent.includes('Return to board'),'menu hint: '+d.querySelector('.wb-chess-navigation').textContent);
   press(0);ok(!d.querySelector('.wb-chess-settings').hidden,'confirm opens settings');
   button('Board: Carved').click();
   ok(hero.field.chessArmies.boardType==='meadow','saved meadow');
   ok(d.dataset.chessBoard==='meadow','meadow rendered');
   button('Board: Meadow').focus();press(-1);
   Object.assign(window,{hero,world,d,board,ok,button,press});
 })()`);
 await shot('meadow-options');
 await run(`press(4);ok(document.activeElement===board&&d.querySelector('.wb-chess-settings').hidden,'LB returns to full board');press(5);ok(document.activeElement===button('Board: Meadow')&&!d.querySelector('.wb-chess-settings').hidden,'menu remembers focus');press(1);press(4);`);
 await shot('before-turn');
 const dbg=w.webContents.debugger;
 dbg.attach('1.3');
 await dbg.sendCommand('Profiler.enable');
 await dbg.sendCommand('Profiler.start');
 const timings=await run(`(async()=>{
   const stats=list=>{list.sort((a,b)=>a-b);return [list.length,...[.5,.95,1].map(p=>+list[Math.floor((list.length-1)*p)].toFixed(2))]};
   const sample=async turns=>{
     const dt=[];framesMs.length=0;
     let last=performance.now(),start=last,next=start;
     while(last-start< (turns?3600:2400)){
       if(turns&&last>=next){press(7);next+=450}
       await new Promise(r=>requestAnimationFrame(r));
       const now=performance.now();dt.push(now-last);last=now;
     }
     return {interval:stats(dt),callbacks:stats(framesMs.filter(n=>n>.15))};
   };
   return {idle:await sample(false),turns:await sample(true),warm:await sample(true)};
 })()`);
 const {profile}=await dbg.sendCommand('Profiler.stop');
 console.log(JSON.stringify(timings));
 console.log(profile.nodes.sort((a,b)=>b.hitCount-a.hitCount).slice(0,14).map(n=>[n.callFrame.functionName,n.hitCount]));
 if(errors.length)throw Error(errors.join());
 app.exit(0);
}).catch(e=>{console.error(e);app.exit(1)});