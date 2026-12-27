const {app,BrowserWindow}=require('electron'),fs=require('fs'),path=require('path'),os=require('os');
const root=process.cwd(),out=path.join(root,'test-output','air-hockey-sports-native');fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wb-hockey-sports-')));app.commandLine.appendSwitch('mute-audio');app.commandLine.appendSwitch('autoplay-policy','no-user-gesture-required');
app.whenReady().then(async()=>{const w=new BrowserWindow({show:false,width:1200,height:760,webPreferences:{backgroundThrottling:false}});w.webContents.setAudioMuted(true);const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});const timeout=setTimeout(()=>app.exit(1),35000);
 try{await w.loadFile(path.join(root,'tests/felix-arcade-air-hockey.browser.html'));
 const report=await w.webContents.executeJavaScript(`(async()=>{
 const checks=[],assert=(x,msg)=>{if(!x)throw Error(msg);checks.push(msg)};
 const {GameAudio}=await import('../src/audio.mjs'),{ArcadeMusic,arcadeTrackFile,ARCADE_MUSIC_PROFILES,bindArcadeEffectsMixer}=await import('../src/felix-arcade-audio.mjs');
 const audio=new GameAudio();audio.enabled=true;audio.unlock();await audio.ctx.resume();bindArcadeEffectsMixer(audio);const original=audio.ctx.createBufferSource.bind(audio.ctx);let started=0,stopped=0;audio.ctx.createBufferSource=()=>{const n=original(),begin=n.start.bind(n),end=n.stop.bind(n);n.start=(...args)=>{started++;return begin(...args)};n.stop=(...args)=>{stopped++;return end(...args)};return n;};const m=new ArcadeMusic({audio,createMedia:file=>new Audio('../'+file)});
 const route=()=>{const d=document.querySelector('#felix-arcade-cabinet');return m.update({id:d?.open?d.dataset.game:null,mode:d?.dataset.phase,volume:.45},.05)};
 const fade=async(n=45)=>{let value;for(let i=0;i<n;i++){value=route();await new Promise(r=>setTimeout(r,28))}return value;};
 assert(qa.open('keyboard'),'actual Air Hockey lobby opens');assert(await fade()<.02,'real decoded sports loop crossfades in');
 const v=m.voice.media;assert(v.src.endsWith('arcade-air-hockey.wav')&&v.loop&&v.duration===32&&v.currentTime>0,'original 32s loop decoded natively and advances');
 const titleGain=m.voice.gain.gain.value;
 const play=[...document.querySelectorAll('#felix-arcade-cabinet button')].find(b=>b.textContent.includes('1 PLAYER'));play.click();qa.tick(90);await fade(20);assert(started===1,'velocity-responsive slide starts one actual SFX voice');
 assert(document.querySelector('#felix-arcade-cabinet').dataset.phase==='playing'&&m.voice.media===v&&m.voice.gain.gain.value>titleGain,'same seamless loop continues match, gain increases without restarting');
 v.currentTime=31.96;await new Promise(r=>setTimeout(r,250));assert(v.currentTime<1,'native media loops over the boundary');
 qa.close('qa');assert(stopped===1,'slide released on real exit');assert(await fade()>.98&&v.paused,'close releases sports media and restores world bus');
 assert(arcadeTrackFile(ARCADE_MUSIC_PROFILES['star-runner']).endsWith('triumph-at-the-worlds-edge.mp3'),'original fantasy track still routed to Star Runner');
 function key(type){document.querySelector('#felix-arcade-cabinet').dispatchEvent(new KeyboardEvent(type,{key:'d',code:'KeyD',bubbles:true}));}
 assert(qa.open('keyboard',false,{match:'duo'}),'real keyboard versus table');qa.tick(1);const keyStart=qa.centroid(0);key('keydown');qa.tick(12);key('keyup');qa.tick(1);const keyMove=qa.centroid(0).x-keyStart.x;qa.close('qa');
 assert(qa.open('pad:0',false,{match:'duo'}),'real controller versus table');qa.pad(0,[0,0]);qa.tick(1);const padStart=qa.centroid(0);qa.pad(0,[1,0]);qa.tick(12);qa.pad(0,[0,0]);qa.tick(1);const padMove=qa.centroid(0).x-padStart.x;
 assert(keyMove>30&&Math.abs(padMove/keyMove-.9)<.04,'actual controller movement 10% slower than keyboard: '+padMove+'/'+keyMove);
 qa.pad(0,[1,-.55]);qa.tick(160);qa.pad(0,[1,0]);qa.tick(160);qa.pad(0,[0,0]);const center=qa.centroid(0);assert(Math.abs(center.x-320)<4,'controller striker center reaches stripe; half-overlap');
 const centerPNG=document.querySelector('#felix-arcade-cabinet canvas').toDataURL();qa.close('qa');const {createFelixAirHockeyEngine,drawFelixAirHockey}=await import('../src/felix-arcade-air-hockey.mjs');const e=createFelixAirHockeyEngine();e.start('duo');e.setAppearance('skaters');e.setVector(0,1,-.55);e.setVector(1,-1,.55);for(let i=0;i<25;i++)e.tick(1/60);assert(e.getSkateMarks().length>12,'actual native engine yields bounded blade tracks');const canvas=document.createElement('canvas');canvas.style.cssText='display:block;width:900px;margin:30px auto';document.body.append(canvas);drawFelixAirHockey(canvas,e,false);audio.enabled=false;audio.apply();m.suspend();await audio.ctx.close();return {checks,titleGain,keyMove,padMove,center,centerPNG,tracksPNG:canvas.toDataURL()};
 })()`);
 fs.writeFileSync(path.join(out,'center-overlap.png'),Buffer.from(report.centerPNG.split(',')[1],'base64'));fs.writeFileSync(path.join(out,'skate-tracks.png'),Buffer.from(report.tracksPNG.split(',')[1],'base64'));delete report.centerPNG;delete report.tracksPNG;fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({...report,errors,muted:w.webContents.isAudioMuted()},null,2));console.log(JSON.stringify({...report,errors}));clearTimeout(timeout);app.exit(errors.length?1:0);
 }catch(e){console.error(e,errors);clearTimeout(timeout);app.exit(1)}
});
