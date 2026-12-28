const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const out=path.join(process.cwd(),'test-output','void-prism-audio-native');fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wb-prism-audio-')));app.commandLine.appendSwitch('mute-audio');app.commandLine.appendSwitch('autoplay-policy','no-user-gesture-required');
app.whenReady().then(async()=>{const w=new BrowserWindow({show:false,width:800,height:600,webPreferences:{backgroundThrottling:false}});w.webContents.setAudioMuted(true);const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
try{await w.loadFile(path.join(process.cwd(),'index.html'),{query:{tools:'1'}});const data=await w.webContents.executeJavaScript(`(async()=>{
 const {GameAudio}=await import('./src/audio.mjs'),{updateVoidPrismTone,VOID_PRISM_TONE_GAIN,VOID_PRISM_TONE_RADIUS,createVoidPrismResonance}=await import('./src/void-prism-audio.mjs'),{TWILIGHT_PYRAMID_CHAMBER:C,TWILIGHT_PYRAMID_ROOM:ROOM}=await import('./src/twilight-pyramid-layout.mjs');
 const audio=new GameAudio();audio.enabled=true;audio.unlock();await audio.ctx.resume();const ctx=audio.ctx;
 const wait=ms=>new Promise(r=>setTimeout(r,ms)),checks=[],check=(v,m)=>{if(!v)throw Error(m);checks.push(m)};
 const p={id:1,x:C.x,y:C.y,hp:100,twilightReality:true,wildLandsRoom:ROOM},other={id:2,x:C.x,y:C.y,hp:100,twilightReality:true,wildLandsRoom:'twilight-maze'};
 const g={phase:'play',trainTest:{design:{wildLands:true,activeRoom:ROOM},expeditionRoomActors:{}},players:[p,other]}; audio.listeners=g.players;
 function tick(active=true){updateVoidPrismTone(audio,g,active)}
 tick();const graph=audio.voidPrismTone;check(graph?.voices.length===3,'real WebAudio three fixed partial graph');await wait(400);
 check(graph.gain.gain.value>VOID_PRISM_TONE_GAIN*.92,'center gain rises smoothly');
 p.x=C.x+VOID_PRISM_TONE_RADIUS*.5;tick();await wait(400);check(audio.voidPrismTone===graph&&Math.abs(graph.gain.gain.value-VOID_PRISM_TONE_GAIN*.5)<.002,'same graph fades with distance');check(graph.pan.pan.value<-.4,'pan toward crystal');
 p.wildLandsRoom='twilight-maze';tick();check(!audio.voidPrismTone&&audio.retiredVoidPrismTone===graph,'room exit releases source although nearby other listener is in maze');await wait(300);check(!audio.retiredVoidPrismTone,'retired native oscillators completed');
 p.wildLandsRoom=ROOM;p.x=C.x;p.twilightReality=true;tick();check(!!audio.voidPrismTone,'reentry resumes graph');audio.settings.ambience=0;audio.apply();check(!audio.voidPrismTone,'real mixer ambience mute releases prism');audio.settings.ambience=.45;audio.apply();tick();check(!!audio.voidPrismTone,'unmute reactivates eligible source');
 audio.enabled=false;audio.apply();check(!audio.voidPrismTone,'master mute releases prism');audio.enabled=true;audio.apply();tick();audio.suspend();check(!audio.voidPrismTone&&!audio.retiredVoidPrismTone,'page suspension destroys all prism nodes');
 // Measure actual generated native WebAudio waveform without playing audio.
 const offline=new OfflineAudioContext(1,24000,24000),tone=createVoidPrismResonance(offline,offline.destination);tone.gain.gain.value=VOID_PRISM_TONE_GAIN;
 const samples=(await offline.startRendering()).getChannelData(0);let peak=0,sum=0,cross=0;for(let i=0;i<samples.length;i++){const v=samples[i];peak=Math.max(peak,Math.abs(v));sum+=v*v;if(i&&v>=0&&samples[i-1]<0)cross++;}
 check(peak>.019&&peak<.045&&cross>990&&cross<1110,'quiet steady high-frequency native waveform');
 await ctx.close();return {checks,peak,rms:Math.sqrt(sum/samples.length),frequencyEstimate:cross};
})()`);fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({...data,muted:w.webContents.isAudioMuted(),errors},null,2));console.log(data,errors);app.exit(errors.length?1:0)}catch(e){console.error(e);fs.writeFileSync(path.join(out,'error.txt'),String(e.stack||e));app.exit(1)}});
