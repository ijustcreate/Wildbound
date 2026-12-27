// Actual Electron media source and GameAudio graph, real cabinet lifecycle;
// intentionally muted before the test loads. No user profile modification.
const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const out=path.join(process.cwd(),'test-output','arcade-audio-native');fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wb-arcade-audio-')));app.commandLine.appendSwitch('mute-audio');app.commandLine.appendSwitch('autoplay-policy','no-user-gesture-required');
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:1280,height:720,webPreferences:{backgroundThrottling:false}});
 w.webContents.setAudioMuted(true);const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const timeout=setTimeout(()=>app.exit(1),60000);
 try{
  await w.loadFile(path.join(process.cwd(),'tests','felix-arcade-checkpoints.browser.html'));for(let i=0;i<100&&!await w.webContents.executeJavaScript('typeof qa!=="undefined"');i++)await new Promise(r=>setTimeout(r,80));
  const checks=await w.webContents.executeJavaScript(`(async()=>{
   const {GameAudio}=await import('../src/audio.mjs');const {ArcadeMusic,bindArcadeEffectsMixer,stopMidnightEffects}=await import('../src/felix-arcade-audio.mjs');
   const audio=new GameAudio();audio.enabled=true;audio.unlock();await audio.ctx.resume();bindArcadeEffectsMixer(audio);
   const c=audio.ctx,original=c.createBufferSource.bind(c),counts={started:0,stopped:0};c.createBufferSource=()=>{const n=original(),start=n.start.bind(n),stop=n.stop.bind(n);n.start=(...a)=>{counts.started++;return start(...a)};n.stop=(...a)=>{counts.stopped++;return stop(...a)};return n;};
   const created=[],m=new ArcadeMusic({audio,createMedia:file=>{const x=new Audio('../'+file);created.push(x);return x;}});
   const checks=[],assert=(v,msg)=>{if(!v)throw Error(msg+' '+JSON.stringify(m.inspect())+' '+JSON.stringify(counts));checks.push(msg)};
   const route=()=>{const d=qa.dialog();return m.update({id:d?.open?d.dataset.game:null,mode:d?.dataset.phase||'playing',volume:.45,enabled:audio.enabled},.05)};
   async function fade(n=55){let value;for(let i=0;i<n;i++){value=route();await new Promise(r=>setTimeout(r,25));}return value;}
   qa.hero.coins=15;assert(qa.open('midnight-hunt'),'real Midnight Hunt cabinet opens');assert(await fade()<.02,'World share fades to zero on real decoded cabinet media');
   assert(m.voice.media.currentTime>0&&m.voice.media.src.includes('the-altar-of-bone.mp3'),'Locally bundled recording advances through live WebAudio retro graph');
   const titleGain=m.voice.gain.gain.value;assert(Math.abs(titleGain-.45*.38*.70)<.025,'Lowered arcade title music trim in actual decoded mixer '+titleGain);
   assert(m.voice.nodes.some(n=>n.curve?.length===4097)&&m.voice.nodes.some(n=>n.type==='highpass')&&m.voice.nodes.some(n=>n.type==='lowpass'),'Actual quantized transfer and bandwidth filters active');
   if(qa.dialog().querySelector('.cab-profile-use'))qa.click('.cab-profile-use');const newGame=[...qa.dialog().querySelectorAll('.cab-start-choice')].find(b=>/new game/i.test(b.textContent));if(newGame)newGame.click();else qa.click('.cab-start');if(qa.mode()==='title')qa.click('.cab-start');
   assert(qa.mode()==='playing'&&counts.started>0,'Actual paid run emits original start cue');await fade(20);const playGain=m.voice.gain.gain.value;assert(Math.abs(playGain-.45*.38)<.025,'Lowered playing music gain in actual mixer '+playGain);
   for(let j=0;j<34&&qa.mode()==='playing';j++){qa.advance(36);await new Promise(r=>setTimeout(r,100));}
   assert(counts.started>1,'Live autonomous combat emits additional original cues');
   if(qa.mode()==='upgrade')qa.click('.cab-choice');qa.click('.cab-coin');assert(qa.mode()==='paused','Real cabinet pauses');await fade(12);assert(m.voice.gain.gain.value<.12,'Pause ducks cabinet soundtrack');
   qa.close();assert(await fade()>.98,'Closing restores world music share');assert(created[0].paused&&m.inspect().voiceCount===0,'Exiting releases media and graph without closing shared audio context');
   assert(qa.open('crystal-stack'),'Second cabinet opens');assert(await fade()<.02&&m.voice.media.src.includes('arcade-crystal-stack.wav')&&m.voice.media.loop&&m.voice.media.duration>25,'Original Crystal Stack puzzle cue decodes, loops and plays');
   audio.enabled=false;audio.apply();assert(route()===1&&m.inspect().voiceCount===0,'Existing mixer mute cancels arcade media');qa.close();stopMidnightEffects();await c.close();return {checks,titleGain,playGain,priorPlayingGain:.45*.74};
  })()`,true);
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({...checks,errors,muted:w.webContents.isAudioMuted()},null,2));console.log(JSON.stringify({checks,errors,muted:w.webContents.isAudioMuted()}));clearTimeout(timeout);app.exit(errors.length?1:0);
 }catch(e){fs.writeFileSync(path.join(out,'error.json'),JSON.stringify({error:String(e),errors},null,2));console.error(e,errors);clearTimeout(timeout);app.exit(1)}
});
