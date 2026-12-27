const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=path.resolve(__dirname,'..'),runtime=path.resolve(process.env.WILDBOUND_VERIFY_APP||root);
const output=path.join(root,'test-output','observatory-polish-'+Date.now());
fs.mkdirSync(output,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-observatory-polish-')));
app.commandLine.appendSwitch('mute-audio');
const setupSource=fs.readFileSync(path.join(root,'scripts/verify-observatory-meteors.cjs'),'utf8').split('async function setup()')[1].split('async function verifyAtlas')[0];
// Fixed seasonal chart views selected above the horizon in both hemispheres.
const views=[{"id":"Cnc","site":"stockton","time":1768377600000,"az":137.6808015500515,"alt":65.63470350892922,"fov":25.28867654543455},{"id":"Gem","site":"stockton","time":1768377600000,"az":200.3542330386448,"alt":75.5103338032931,"fov":30.64060662198186},{"id":"Leo","site":"stockton","time":1773475200000,"az":203.65440862045705,"alt":59.521837892685284,"fov":61.43631149686892},{"id":"Psc","site":"stockton","time":1789372800000,"az":139.69067642753612,"alt":59.050031118377625,"fov":62.001333032519916},{"id":"Ari","site":"stockton","time":1794643200000,"az":226.43195905780476,"alt":72.08314915333469,"fov":24.20977429696252},{"id":"Tau","site":"stockton","time":1794643200000,"az":159.61526553282692,"alt":78.57782237129067,"fov":71.7773262815596},{"id":"Vir","site":"sydney","time":1773496800000,"az":41.64996435792989,"alt":50.028448670183685,"fov":59.33746143421647},{"id":"Lib","site":"sydney","time":1778767200000,"az":353.7928607865149,"alt":75.18428919935391,"fov":26.15941604715456},{"id":"Sco","site":"sydney","time":1778767200000,"az":86.6422297502179,"alt":72.47408004576441,"fov":52.12242581404309},{"id":"Cap","site":"sydney","time":1784037600000,"az":52.89825197537192,"alt":64.00625603463139,"fov":36.86327811903036},{"id":"Sgr","site":"sydney","time":1784037600000,"az":291.29542610694534,"alt":82.40955303027839,"fov":37.64540432371773},{"id":"Aqr","site":"sydney","time":1789394400000,"az":310.7115091220803,"alt":62.25474326542694,"fov":53.7122803945919}];
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:1100,height:850,useContentSize:true,webPreferences:{offscreen:true,backgroundThrottling:false}});
 w.webContents.setAudioMuted(true);
 const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const run=s=>w.webContents.executeJavaScript(s),wait=ms=>new Promise(r=>setTimeout(r,ms)),checks=[];
 const assert=(value,label)=>{if(!value)throw Error(label);checks.push(label);console.log(label);};
 const canvasShot=async name=>{const data=await run("starQA.canvas.toDataURL('image/png')");fs.writeFileSync(path.join(output,name+'.png'),Buffer.from(data.split(',')[1],'base64'));};
 const screenshot=async name=>{try{await wait(100);fs.writeFileSync(path.join(output,name+'.png'),(await w.webContents.capturePage()).toPNG());}catch(e){console.warn('Window screenshot unavailable',e.message)}};
 const watchdog=setTimeout(()=>app.exit(2),150000);
 try{
  await w.loadFile(path.join(runtime,'index.html'),{query:{tools:'1'}});
  await run('(async function setup()'+setupSource+')()');
  assert(await run('starQA.d.open'),'Physical room interaction opens native telescope');
  const dbg=w.webContents.debugger;dbg.attach();await dbg.sendCommand('Debugger.enable');
  const line=fs.readFileSync(path.join(runtime,'src/observatory-ui.mjs'),'utf8').split('\n').findIndex(l=>l.includes('if(!state.dialog.open||state!==active)'));
  await dbg.sendCommand('Debugger.setBreakpointByUrl',{urlRegex:'observatory-ui\\.mjs$',lineNumber:line,condition:'(window.scopeQA={state,applySite,presets},false)'});
  for(let i=0;i<50&&!await run('!!window.scopeQA');i++)await wait(100);
  dbg.detach();assert(await run('!!window.scopeQA'),'Actual telescope frame captured for deterministic sky fixtures');
  assert(await run("getComputedStyle(scopeQA.state.motionButton.parentElement).display==='none'"),'Desktop mouse-and-keyboard telescope has no motion-control clutter');
  await run("const s=scopeQA.state;s.previewInstant=Date.parse('2026-12-27T03:07:52Z');s.az=304;s.alt=89;s.fov=76;s.lastPaint=-Infinity;s.keys.add('ArrowUp')");
  await wait(650);
  assert(await run("scopeQA.state.dialog.open&&scopeQA.state.alt>89.9"),'Actual desktop pitch input survives Stockton exact zenith');
  await run("scopeQA.state.keys.delete('ArrowUp');scopeQA.state.keys.add('ArrowDown')");await wait(650);
  await run("scopeQA.state.keys.delete('ArrowDown')");
  assert(await run("scopeQA.state.alt<89&&scopeQA.state.dialog.open"),'Desktop can pitch down again from zenith');
  for(const v of views){
   await run('('+async function(v){
     const {state,applySite,presets}=scopeQA;
     if(state.site.id!==v.site)applySite(state,presets.get(v.site));
     state.previewInstant=v.time;state.az=v.az;state.alt=v.alt;state.fov=v.fov;state.keys.delete('KeyI');state.atlasOpacity=0;state.lastPaint=-Infinity;
     await new Promise(r=>setTimeout(r,180));
   }+')('+JSON.stringify(v)+')');
   if(v.id==='Gem'||v.id==='Tau'||v.id==='Sco')await canvasShot(v.id+'-measured');
   await run("scopeQA.state.keys.add('KeyI');scopeQA.state.lastPaint=-Infinity");
   await wait(580);
   assert(await run("scopeQA.state.atlasOpacity>.9"),v.id+' atlas rendered at registered historical coordinates');
   await canvasShot(v.id+'-figure');
   if(v.id==='Gem')await screenshot('desktop-gemini');
  }
  const performanceSamples=await run('('+async function(){
    const {observeSky}=await import('./src/observatory-sky.mjs'),{renderObservatoryEyepiece}=await import('./src/observatory-eyepiece.mjs');
    const sky=observeSky({date:'2026-12-04T07:43:00Z',latitude:37.96,longitude:-121.29,apparent:true}),canvas=document.createElement('canvas');canvas.width=canvas.height=700;
    const a=sky.constellations.find(c=>c.id==='Tau'),samples=[];
    for(let i=0;i<15;i++){const t=performance.now();renderObservatoryEyepiece(canvas,sky,{az:a.az+(i-7)*.2,alt:a.alt,fov:56,atlasOpacity:1,illustratedBezel:true,reducedMotion:true});samples.push(performance.now()-t);}
    return samples.sort((a,b)=>a-b);
  }+')()');
  console.log('Eyepiece draw median ms',performanceSamples[7]);
  w.setContentSize(390,844);await wait(450);
  await run("scopeQA.state.keys.delete('KeyI');scopeQA.state.atlasOpacity=0;scopeQA.state.lastPaint=-Infinity");
  // Synthetic event injection is an isolated fixture, not phone hardware.
  const permission=await run('('+async function(){
    const s=scopeQA.state;
    let requests=0;Object.defineProperty(DeviceOrientationEvent,'requestPermission',{configurable:true,value:async flag=>{requests++;return 'denied';}});
    s.motionButton.click();await new Promise(r=>setTimeout(r,100));return {requests,text:s.motionStatus.textContent,active:!!s.motion};
  }+')()');
  assert(permission.requests===1&&!permission.active&&permission.text.includes('denied'),'Motion permission denial keeps manual control');
  const motion=await run('('+async function(){
    const s=scopeQA.state;
    let requests=0;Object.defineProperty(DeviceOrientationEvent,'requestPermission',{configurable:true,value:async flag=>{if(!flag)throw Error('Absolute permission requested');requests++;return 'granted';}});
    const emit=(a,b,g=0,absolute=true)=>window.dispatchEvent(new DeviceOrientationEvent('deviceorientation',{alpha:a,beta:b,gamma:g,absolute}));
    s.motionButton.click();await new Promise(r=>setTimeout(r,100));emit(270,135);await new Promise(r=>setTimeout(r,550));
    return {requests,az:s.az,alt:s.alt,text:s.motionStatus.textContent,pressed:s.motionButton.getAttribute('aria-pressed'),button:s.motionButton.getBoundingClientRect().toJSON(),dialog:s.dialog.getBoundingClientRect().toJSON(),view:[innerWidth,innerHeight]};
  }+')()');
  assert(motion.requests===1&&Math.abs(motion.az-90)<1&&Math.abs(motion.alt-45)<1&&motion.pressed==='true','Granted sensor orientation sets actual east heading and 45° elevation');
  assert(motion.button.height>=43&&motion.button.bottom<=motion.view[1]&&motion.button.right<=motion.view[0]&&motion.dialog.right<=motion.view[0]+1,'Motion control fits the phone-sized viewport');
  await canvasShot('phone-motion-east');await screenshot('phone-motion-east-ui');
  await run("window.dispatchEvent(new DeviceOrientationEvent('deviceorientation',{alpha:270,beta:180,gamma:0,absolute:true}))");
  await wait(900);
  assert(await run("scopeQA.state.alt>89.9&&scopeQA.state.dialog.open&&!!scopeQA.state.motion"),'Portrait synthetic phone orientation reaches zenith without freezing');
  await canvasShot('phone-motion-zenith');await screenshot('phone-motion-zenith-ui');
  await run("window.dispatchEvent(new DeviceOrientationEvent('deviceorientation',{alpha:270,beta:135,gamma:0,absolute:true}))");await wait(700);
  assert(await run("Math.abs(scopeQA.state.alt-45)<1&&scopeQA.state.dialog.open"),'Phone can tilt back down after zenith');

  await run("scopeQA.state.motionButton.click()");
  assert(await run("!scopeQA.state.motion&&scopeQA.state.roll===0&&scopeQA.state.motionButton.getAttribute('aria-pressed')==='false'"),'Stopping motion restores upright manual controls');
  const relative=await run('('+async function(){
   const s=scopeQA.state;s.az=225;s.alt=36;s.motionButton.click();await new Promise(r=>setTimeout(r,100));window.dispatchEvent(new DeviceOrientationEvent('deviceorientation',{alpha:350,beta:110,gamma:0,absolute:false}));await new Promise(r=>setTimeout(r,200));
   return {az:s.az,alt:s.alt,text:s.motionStatus.textContent};
  }+')()');
  assert(Math.abs(relative.az-225)<1&&Math.abs(relative.alt-20)<1&&relative.text.includes('relative'),'Relative-only sensors retain chosen heading and label calibration');
  await run("scopeQA.state.motionButton.click();scopeQA.state.dialog.close()");
  assert(await run("!scopeQA.state.dialog.open&&!scopeQA.state.motion"),'Closing the telescope removes the motion-view session');
  const report={output,checks,performanceSamples,permission,motion,relative,errors};fs.writeFileSync(path.join(output,'report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));app.exit(errors.length?1:0);
 }catch(e){fs.writeFileSync(path.join(output,'error.txt'),e.stack+'\n'+errors.join('\n'));console.error(e,errors);app.exit(1);}finally{clearTimeout(watchdog);}
});
