const {app,BrowserWindow}=require('electron'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const source=path.resolve(__dirname,'..');
const root=path.resolve(process.env.WILDBOUND_WEB_ROOT||source),route=process.env.WILDBOUND_WEB_ROUTE||'/Wildbound/alpha/',prefix=route.startsWith('/Wildbound/')?'/Wildbound/':'/';
const report=[],errors=[],missing=[],out=path.join(source,'test-output','web-controller');
fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-web-controller-')));
const mime={'.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.html':'text/html','.json':'application/json','.png':'image/png','.mp3':'audio/mpeg','.ogg':'audio/ogg','.wav':'audio/wav','.webp':'image/webp'};
const server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost'),relative=decodeURIComponent(url.pathname.slice(prefix.length)),file=path.resolve(root,relative.endsWith('/')||!relative?relative+'index.html':relative);
  if(!url.pathname.startsWith(prefix)||!file.startsWith(root+path.sep))return res.writeHead(404).end();
  fs.readFile(file,(e,data)=>{if(e){missing.push(url.pathname);return res.writeHead(404).end();}res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});res.end(data);});
});
const baseline=process.env.WILDBOUND_CONTROLLER_BASELINE==='1';
app.whenReady().then(async()=>{
  const timeout=setTimeout(()=>{console.error('Test deadline',JSON.stringify({report,errors,missing}));app.exit(1);},180000);
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const url='http://127.0.0.1:'+server.address().port+route;
  const w=new BrowserWindow({show:false,width:1280,height:800,useContentSize:true,webPreferences:{backgroundThrottling:false,offscreen:true,nodeIntegration:false,contextIsolation:true}});
  w.webContents.setAudioMuted(true);
  w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message);});
  w.webContents.on('render-process-gone',(_,details)=>errors.push(details.reason));
  const wait=ms=>new Promise(r=>setTimeout(r,ms)),run=s=>w.webContents.executeJavaScript(s);
  const deadline=async(fn,ms=10000)=>{const stop=Date.now()+ms;do{if(await run(fn))return true;await wait(50);}while(Date.now()<stop);return false;};
  const check=(name,passed)=>{report.push({name,passed});console.log(JSON.stringify({name,passed}));if(!passed&&!baseline)throw Error(name);};
  const joinVisible="!!document.querySelector('.lobby-player-panel[data-owner-device=\"pad:2\"]')";
  const prepare=async()=>{
    await w.loadURL(url);await run('window.wildboundBoot.ready');
    assert.equal(await deadline("document.querySelector('#loading')?.classList.contains('done')",60000),true,'warmup done');
    assert.equal(await run("!!window.desktop"),false,'real browser route, no desktop preload');
    assert.equal(await run("!document.querySelector('.lobby-landing').hidden"),true,'visible landing');
    await run(`(()=>{const p=window.simPad={id:'Xbox Controller (STANDARD GAMEPAD Vendor: 045e Product: 028e)',index:2,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[null,null,p,null]});})()`);
  };
  const press=i=>run(`window.simPad.buttons[${i}]={pressed:true,value:1}`);
  const release=i=>run(`window.simPad.buttons[${i}]={pressed:false,value:0}`);
  try{
    await prepare();
    const settle=()=>run('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))');
    check('Test browser tab is visible',await run("document.visibilityState==='visible'"));
    await run(`(()=>{const p=window.simPad;dispatchEvent(Object.assign(new Event('gamepadconnected'),{gamepad:p}));p.axes[0]=.6;})()`);
    await settle();
    check('Neutral connection and stick drift do not claim the title',!(await run(joinVisible)));
    await run('window.simPad.axes[0]=0');
    // A temporary browser input API denial must not kill the normal frame loop.
    if(!baseline){
      await run("Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>{throw new DOMException('Denied','SecurityError')}})");
      await settle();
      await run("Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[null,null,window.simPad,null]})");
      await settle();
      check('Browser gamepad API denial leaves the title available',!(await run(joinVisible)));
    }
    // A browser often first presents a previously-connected pad with the user's
    // button press in the connection notification. A tap may finish before the
    // next animation tick, especially while the landing UI is warming.
    const poll=process.env.WILDBOUND_CONTROLLER_MODE==='poll';
    if(!poll){
      await run(`(()=>{const p=window.simPad;p.buttons[0]={pressed:true,value:1};dispatchEvent(Object.assign(new Event('gamepadconnected'),{gamepad:p}));p.buttons[0]={pressed:false,value:0};})()`);
      const quick=await deadline(joinVisible,4000);check('Quick first Chrome connection gesture joins without waiting for a later button hold',quick);
    }
    if(poll||!(await run(joinVisible))){await press(0);check('Held polled controller joins through running frame loop',await deadline(joinVisible));await settle();check('Holding the join gesture cannot select a character',await run("!!document.querySelector('.lobby-player-panel[data-owner-device=\"pad:2\"] .choice-new')"));await release(0);}
    await settle();
    const before=await run("document.querySelectorAll('.lobby-player-panel').length");
    check('Exactly one controller player was created',before===1);
    check('Joined controller opens the character chooser',await deadline("!!document.querySelector('.lobby-player-panel[data-owner-device=\"pad:2\"] .choice-new')"));
    const getFocus="(document.querySelector('.lobby-player-panel[data-owner-device=\"pad:2\"] .lobby-focus')?.textContent||'')";
    const initialFocus=await run(getFocus);
    await press(13);
    check('D-pad down moves the real character chooser selection',await deadline(`${getFocus}!==${JSON.stringify(initialFocus)}`));
    await release(13);await settle();
    await press(12);
    check('D-pad up returns to prior selection',await deadline(`${getFocus}===${JSON.stringify(initialFocus)}`));
    await release(12);await settle();
    await press(0);
    check('After releasing first gesture, controller confirm advances the actual character menu',await deadline("!document.querySelector('.lobby-player-panel[data-owner-device=\"pad:2\"] .choice-new')"));
    await release(0);await settle();
    check('No renderer exceptions or failed resources',errors.length===0&&missing.length===0);
    fs.writeFileSync(path.join(out,baseline?'baseline.json':poll?'poll.json':'quick.json'),JSON.stringify({url,report,errors,missing},null,2));
    console.log(JSON.stringify({url,report,errors,missing}));clearTimeout(timeout);server.close();app.exit(0);
  }catch(e){console.error(e,JSON.stringify({report,errors,missing}));clearTimeout(timeout);server.close();app.exit(1);}
});