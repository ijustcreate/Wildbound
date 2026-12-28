const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const out=path.join(process.cwd(),'test-output','crystal-help-native');fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wb-crystal-help-')));app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:1100,height:740,useContentSize:true,webPreferences:{offscreen:true,backgroundThrottling:false}});w.webContents.setAudioMuted(true);
 const checks=[],errors=[],wait=ms=>new Promise(r=>setTimeout(r,ms)),ok=(v,m)=>{if(!v)throw Error(m);checks.push(m)};
 w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message);});
 const js=s=>w.webContents.executeJavaScript(s),shot=async n=>{await wait(100);fs.writeFileSync(path.join(out,n+'.png'),(await w.webContents.capturePage()).toPNG())};
 try{
  await w.loadFile(path.join(process.cwd(),'tests/felix-arcade-checkpoints.browser.html'));for(let i=0;i<100&&!await js('!!window.qa').catch(()=>false);i++)await wait(40);
  const setup="(()=>{const hero=qa.hero;hero.coins=20;qa.open('crystal-stack');qa.advance(4);const d=qa.dialog();window.oldStorage=JSON.stringify(Object.entries(localStorage));window.titleArt=d.querySelector('canvas').toDataURL();return [...d.querySelectorAll('.cab-front-choice')].map(b=>b.textContent).join('|');})()";
  ok(await js(setup)==='New Game|How to Play','New Game default and How to Play only; no Continue');
  await js("qa.dialog().querySelectorAll('.cab-front-choice')[1].click();qa.advance()");
  ok(await js("(()=>{const d=qa.dialog(),h=d.querySelector('.cab-crystal-help');window.helpGrid=h.querySelector('.cab-crystal-help-grid');return h.querySelectorAll('.cab-crystal-lesson').length===6&&h.textContent.includes('Prism')&&h.textContent.includes('TOUCH')&&qa.hero.coins===20&&qa.mode()==='title'&&d.querySelector('canvas').toDataURL()===window.titleArt;})()"),'six visual lesson cards, controls and Prism; free with actual game paused');
  await wait(350);ok(await js('getComputedStyle(helpGrid).gridTemplateColumns.split(" ").length===3'),'desktop visual help uses three columns');await shot('desktop-visual');
  const frames=await js("(()=>{const g=helpGrid;return {frame:g.dataset.frame,imgs:[...g.querySelectorAll('img')].map(i=>i.src),view:document.visibilityState}})()");
  await wait(500);const next=await js("(()=>({frame:helpGrid.dataset.frame,imgs:[...helpGrid.querySelectorAll('img')].map(i=>i.src)}))()");
  ok(frames.frame!==next.frame&&next.imgs.some((p,i)=>p!==frames.imgs[i]),'illustrated frames animate without starting game simulation');
  await shot('desktop-animated');
  await js("qa.dialog().dispatchEvent(new KeyboardEvent('keydown',{code:'Escape',bubbles:true,cancelable:true}));qa.advance()");
  ok(await js("!qa.dialog().querySelector('.cab-crystal-help')&&qa.mode()==='title'&&qa.hero.coins===20&&JSON.stringify(Object.entries(localStorage))===window.oldStorage"),'keyboard Back returns to title; unchanged score, storage, and credit');
  const disposed=await js('window.helpGrid.dataset.frame');await wait(400);ok(await js('window.helpGrid.dataset.frame')===disposed,'animation timer disposed on Back');
  await js('qa.close()');
  w.setContentSize(390,844);await wait(350);await js("qa.guest.coins=20;qa.open('crystal-stack',qa.guest);qa.advance(3)");
  const pad=(buttons=[],previous=[])=>js("(()=>{const d=qa.dialog(),p={index:1,axes:[0,0],buttons:Array.from({length:17},(_,i)=>({pressed:"+JSON.stringify(buttons)+".includes(i),value:"+JSON.stringify(buttons)+".includes(i)?1:0}))};d.stepFelixArcadeController(p,Array.from({length:17},(_,i)=>"+JSON.stringify(previous)+".includes(i)),{confirm:0,back:1});qa.advance(4)})()");
  const tap=async i=>{await pad([i]);await pad([],[i]);};await pad();await tap(13);await tap(0);
  const portrait=await js("(()=>{const h=qa.dialog().querySelector('.cab-crystal-help'),card=h.querySelector('.cab-question-card'),back=h.querySelector('button'),scroll=h.querySelector('.cab-crystal-help-scroll'),g=h.querySelector('.cab-crystal-help-grid'),r=back.getBoundingClientRect(),cr=card.getBoundingClientRect();return{lessons:g.children.length,cols:getComputedStyle(g).gridTemplateColumns,scroll:scroll.scrollHeight-scroll.clientHeight,back:[r.x,r.y,r.width,r.height],card:[cr.x,cr.y,cr.width,cr.height],fits:r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth,coins:qa.guest.coins,mode:qa.mode(),center:{x:r.x+r.width/2,y:r.y+r.height/2}}})()");
  ok(portrait.lessons===6&&portrait.fits&&portrait.scroll<=2&&portrait.coins===20&&portrait.mode==='title','portrait controller opens visual help for free, Back fits viewport');
  await shot('portrait-visual');
  // Real emulated touch Back returns owner to the title without a credit.
  const debug=w.webContents.debugger;debug.attach('1.3');await debug.sendCommand('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});await debug.sendCommand('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[portrait.center]});await debug.sendCommand('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await wait(70);await js('qa.advance()');
  ok(await js("!qa.dialog().querySelector('.cab-crystal-help')&&qa.guest.coins===20&&qa.mode()==='title'"),'portrait actual touch Back closes help without spending gold');
  await js("qa.dialog().querySelectorAll('.cab-front-choice')[1].click();qa.advance()");await pad();await tap(1);
  ok(await js("!qa.dialog().querySelector('.cab-crystal-help')&&qa.guest.coins===20&&qa.mode()==='title'"),'controller B also closes only help');
  await js('qa.close()');fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({checks,errors,portrait,muted:w.webContents.isAudioMuted()},null,2));console.log({checks,errors,portrait});app.exit(errors.length?1:0);
 }catch(e){console.error(e);fs.writeFileSync(path.join(out,'error.json'),JSON.stringify({checks,errors,error:String(e.stack||e)},null,2));app.exit(1)}
});