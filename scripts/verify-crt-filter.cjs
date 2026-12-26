const {app,BrowserWindow}=require('electron'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const base=path.resolve(__dirname,'..'),out=path.join(base,'test-output','crt-filter-native');fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-crt-test-')));app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const w=new BrowserWindow({width:1100,height:720,useContentSize:true,show:false,webPreferences:{offscreen:true,backgroundThrottling:false}});
 w.webContents.setAudioMuted(true);
 const errors=[],checks=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const run=code=>w.webContents.executeJavaScript(code),wait=ms=>new Promise(r=>setTimeout(r,ms)),timeout=setTimeout(()=>app.exit(2),100000);
 const check=(v,name)=>{assert.ok(v,name);checks.push(name);console.log(name)};
 const shot=async(name)=>fs.writeFileSync(path.join(out,name+'.png'),(await w.webContents.capturePage()).toPNG());
 const toggle="document.querySelector('#crt-filter-toggle')",overlay="document.querySelector('#crt-screen-effect')";
 try{
 await w.loadFile(path.join(base,'index.html'),{query:{tools:'1'}});await run('wildboundBoot.ready');
 check(await run(`${overlay}.hidden&&!${toggle}.checked`),'Default off');
 await run("document.querySelector('#settings-button').click();document.querySelector('#camp-tab-graphics').click()");
 check(await run(`${toggle}.closest('[data-settings-panel]').dataset.settingsPanel==='graphics'&&${toggle}.getBoundingClientRect().width>0`),'Graphics tab includes toggle');
 await shot('settings');
 await run(`${toggle}.click()`);
 check(await run(`${toggle}.checked&&!${overlay}.hidden&&localStorage.getItem('wildbound-crt-filter')==='on'`),'Toggle on persists');
 await run(`${toggle}.click();document.querySelector('#close-settings').click()`);
 const scene=await run(`(async()=>{
  const T=wildboundPolishTest,{Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs');
  const g=new Game(()=>.37,{deferWorld:true}),p=g.addPlayer('keyboard','CRT tester');g.houseWorldsEnabled=false;g.environment='forest';g.start();g.openingBoard=null;g.persist=()=>{};g.onSound=()=>{};T.game=g;T.show('play');
  const R=new Renderer(document.querySelector('#game-canvas'),T.assets);T.renderer=R;R.cameraOverride={x:p.x,y:p.y,zoom:1.3};window.crtDraw=()=>R.draw(g,.016);
  const frame=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=()=>0;window.qaNativeFrame=frame;await new Promise(r=>frame(r));crtDraw();return [p.x,p.y];
 })()`);
 await wait(200);await shot('off');
 await run(`${toggle}.click();crtDraw()`);await wait(150);
 check(await run(`(()=>{let a=${overlay},c=document.querySelector('#game-canvas'),r=a.getBoundingClientRect(),s=c.getBoundingClientRect();return Math.abs(r.width-s.width)<2&&Math.abs(r.height-s.height)<2&&getComputedStyle(a).pointerEvents==='none'&&getComputedStyle(a).backgroundImage.includes('repeating-linear-gradient')})()`),'World overlay covers canvas and never intercepts input');
 check(await run(`(async()=>{let {collectPlayHudBounds}=await import('./src/play-hud-bounds.mjs'),R=wildboundPolishTest.renderer;return !collectPlayHudBounds(R).some(r=>r.width>innerWidth*.9&&r.height>innerHeight*.9)})()`),'CRT overlay excluded from HUD bounds');
 await shot('on');
 const timing=async()=>run(`new Promise(resolve=>{let a=[],last=performance.now();function tick(t){crtDraw();a.push(t-last);last=t;if(a.length===16){a.shift();a.sort((a,b)=>a-b);resolve(a[7]);}else qaNativeFrame(tick)}qaNativeFrame(tick)})`);
 await run(`${toggle}.click()`);const off1=await timing();await run(`${toggle}.click()`);const on=await timing();await run(`${toggle}.click()`);const off2=await timing();
 check(await run(`${overlay}.hidden&&localStorage.getItem('wildbound-crt-filter')==='off'`),'Off restores clean scene');
 await run(`${toggle}.click()`);w.setContentSize(390,820);await wait(250);await run('crtDraw()');await shot('portrait');
 check(await run(`getComputedStyle(${overlay}).backgroundImage.includes('0.08')&&getComputedStyle(${overlay}).pointerEvents==='none'`),'Portrait uses gentler mask');
 await w.reload();await wait(800);await run('wildboundBoot.ready');check(await run(`${toggle}.checked&&!${overlay}.hidden`),'Preference survives reload');
 check(errors.length===0,'No renderer errors');
 const report={muted:w.webContents.isAudioMuted(),checks,errors,medianFrameMs:{off1,on,off2}};
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));app.exit(0)
 }catch(e){console.error(e.stack,errors);try{await shot('failed')}catch{}app.exit(1)}finally{clearTimeout(timeout)}
});
