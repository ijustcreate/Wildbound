const {app,BrowserWindow}=require('electron'),fs=require('fs'),path=require('path'),os=require('os');
const root=process.cwd(),out=path.join(root,'test-output/rally-intro-native');fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wb-rally-intro-')));app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{const w=new BrowserWindow({show:false,width:1280,height:800,webPreferences:{backgroundThrottling:false}});w.webContents.setAudioMuted(true);const errors=[],checks=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const evalJS=s=>w.webContents.executeJavaScript(s),capture=async n=>{await new Promise(r=>setTimeout(r,250));fs.writeFileSync(path.join(out,n+'.png'),(await w.webContents.capturePage()).toPNG());const img=await evalJS('qa.dialog().querySelector("canvas").toDataURL()');fs.writeFileSync(path.join(out,n+'-canvas.png'),Buffer.from(img.split(',')[1],'base64'));};
 const ok=(v,n)=>{if(!v)throw Error(n);checks.push(n)};
 try{await w.loadFile(path.join(root,'tests/felix-arcade-checkpoints.browser.html'));for(let i=0;i<90&&!await evalJS('typeof window.qa!=="undefined"');i++)await new Promise(r=>setTimeout(r,100));await evalJS('qa.open("wildbound-rally");qa.advance(20)');await new Promise(r=>setTimeout(r,500));await evalJS('qa.advance(20)');await capture('intro-desktop');
 ok(await evalJS('qa.dialog().dataset.rallyStage==="intro" && qa.hero.coins===1000'),'native illustrated intro and free close');
 await evalJS('qa.click(".cab-menu-confirm")');await capture('format-desktop');
 ok(await evalJS('qa.dialog().dataset.rallyStage==="format"&&qa.hero.coins===1000'),'native mouse intro to format no credit');
 await evalJS('(()=>{const c=qa.dialog().querySelector("canvas"),r=c.getBoundingClientRect();c.dispatchEvent(new MouseEvent("click",{bubbles:true,clientX:r.left+r.width*.72,clientY:r.top+r.height*.57}));qa.advance(2);})()');
 ok(await evalJS('qa.dialog().dataset.rallyStage==="garage"&&qa.hero.coins===1000'),'touch coordinate circuit selection opens free garage');
 await capture('garage-desktop');
 w.setContentSize(390,844);await evalJS('qa.advance(30)');await capture('garage-portrait');
 ok(await evalJS('(()=>{const r=qa.dialog().querySelector("canvas").getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1;})()'),'portrait garage fit');
 await evalJS('qa.click(".cab-menu-confirm")');ok(await evalJS('qa.mode()==="playing"&&qa.hero.coins===999'),'actual race only costs one Gold');
 await capture('race-portrait');await evalJS('qa.close()');ok(await evalJS('qa.save("wildbound-rally").cup.total===3 && qa.save("wildbound-rally").cup.route==="modern-three"'),'saved modern three circuit');
 await evalJS('qa.open("wildbound-rally");qa.advance(2)');ok(await evalJS('qa.mode()==="paused" && qa.hero.coins===999'),'existing checkpoint resumes paused free');await evalJS('qa.close()');
 // Fresh controller owner, genuine cabinet input events through keyboard equivalent and native directional fixture.
 w.setContentSize(1280,800);await evalJS('qa.open("wildbound-rally", qa.guest);qa.advance(2)');await capture('intro-pad-guest');
 const padPress=async(idx)=>await evalJS(`(()=>{const d=qa.dialog(),data=(p)=>({index:1,axes:[0,0],buttons:Array.from({length:16},(_,i)=>({pressed:p===i}))});d.stepFelixArcadeController(data(${idx}),Array(16).fill(false),{confirm:0,back:1});qa.advance(2);d.stepFelixArcadeController(data(-1),Array.from({length:16},(_,i)=>i===${idx}),{confirm:0,back:1});qa.advance(2);})()`);
 await padPress(-1);await padPress(0);ok(await evalJS('qa.dialog().dataset.rallyStage==="format"&&qa.guest.coins===1000'),'controller A opens format free');await padPress(15);await padPress(0);ok(await evalJS('qa.dialog().dataset.rallyStage==="garage"&&qa.guest.coins===1000'),'controller directional format and A garage free');await padPress(0);ok(await evalJS('qa.mode()==="playing"&&qa.guest.coins===999'),'controller A races at one Gold');await evalJS('qa.close()');
 // Actual circuit result from the native engine, then cabinet next race on an empty purse.
 const saved=await evalJS(`(async()=>{const {createWildboundRallyGame}=await import('../src/felix-arcade-rally.mjs');const g=createWildboundRallyGame({seed:4,rules:{timeout:.2}});g.selectTrack('cup');g.start();for(let i=0;i<850;i++)g.update(1/60,{});return g.exportSave();})()`);
 if(saved.mode!=='lost'||saved.cup.results.length!==1)throw Error('actual test race must reach result');await evalJS(`qa.hero.coins=0;qa.write('wildbound-rally',qa.hero,${JSON.stringify(saved)});qa.open('wildbound-rally');qa.advance(3)`);
 ok(await evalJS('qa.mode()==="lost"&&qa.hero.coins===0'),'first circuit result reopens free');await evalJS('qa.click(".cab-menu-confirm")');ok(await evalJS('qa.mode()==="playing"&&qa.hero.coins===0'),'next circuit race starts with no extra Gold');await evalJS('qa.close()');ok(await evalJS('qa.save("wildbound-rally").cup.round===1'),'circuit advancement persists');
 if(errors.length)throw Error(errors.join('\\n'));fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({checks,errors},null,2));console.log({checks,errors});app.exit(0);
 }catch(e){fs.writeFileSync(path.join(out,"error.json"),JSON.stringify({checks,error:String(e),errors},null,2));console.error(e,errors);app.exit(1)}})
