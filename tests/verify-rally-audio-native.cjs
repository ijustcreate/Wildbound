// Muted real Electron cabinet, existing GameAudio graph, isolated storage.
const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path');
const out=path.join(process.cwd(),'test-output','rally-audio-native');fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(out,'profile-')));app.disableHardwareAcceleration();
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:1280,height:720,useContentSize:true,webPreferences:{backgroundThrottling:false}});
 w.webContents.setAudioMuted(true);const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 try{
 await w.loadFile(path.join(process.cwd(),'tests','felix-arcade-checkpoints.browser.html'));
 const checks=await w.webContents.executeJavaScript(`(async()=>{
 const {GameAudio}=await import('../src/audio.mjs');const {bindRallyAudioMixer}=await import('../src/felix-arcade-rally-audio.mjs');
 const audio=new GameAudio();audio.enabled=true;audio.unlock();await audio.ctx.resume();bindRallyAudioMixer(audio);
 const c=audio.ctx,original={osc:c.createOscillator.bind(c),buffer:c.createBufferSource.bind(c)},counts={oscStarts:0,oscStops:0,boops:0},checks=[];
 const assert=(v,m)=>{if(!v)throw Error(m+' '+JSON.stringify(counts));checks.push(m)};
 const wrap=(node,startKey,stopKey)=>{const start=node.start.bind(node),stop=node.stop.bind(node);node.start=(...a)=>{counts[startKey]++;return start(...a)};node.stop=(...a)=>{if(stopKey)counts[stopKey]++;return stop(...a)};return node};
 c.createOscillator=()=>wrap(original.osc(),'oscStarts','oscStops');c.createBufferSource=()=>wrap(original.buffer(),'boops',null);
 assert(qa.open('wildbound-rally'),'real Rally cabinet opens');qa.click('.cab-start');if(qa.mode()==='title')qa.click('.cab-start');
 assert(qa.mode()==='playing','real start begins countdown');assert(counts.oscStarts===2,'two engine hum oscillators');
 qa.advance(200);assert(counts.boops>=4,'four original countdown cues through existing mixer');
 qa.click('.cab-coin');assert(qa.mode()==='paused'&&counts.oscStops===2,'pause stops engine graph');
 let before=counts.boops;qa.click('.cab-start');qa.advance(3);assert(qa.mode()==='playing'&&counts.oscStarts===4,'resume starts one fresh loop');assert(counts.boops===before,'resume does not replay countdown');
 qa.close();assert(counts.oscStops===4&&c.state==='running','exit stops only Rally graph; world audio context remains running');
 audio.enabled=false;audio.apply();qa.open('wildbound-rally');if(qa.mode()==='paused')qa.click('.cab-start');if(qa.mode()==='title')qa.click('.cab-start');qa.advance(20);assert(counts.oscStarts===4,'actual mixer mute respected');qa.close();
 bindRallyAudioMixer(null);await c.close();return checks;
 })()`,true);
 if(errors.length)throw Error(errors.join('\n'));fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({checks,errors},null,2));console.log(JSON.stringify({checks,errors}));app.exit(0);
 }catch(e){console.error(e,errors);app.exit(1)}
});
