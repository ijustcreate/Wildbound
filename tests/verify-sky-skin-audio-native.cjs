const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const out=path.join(process.cwd(),'test-output','sky-skin-audio-native');fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wb-sky-foley-')));app.commandLine.appendSwitch('mute-audio');app.commandLine.appendSwitch('autoplay-policy','no-user-gesture-required');
app.whenReady().then(async()=>{const w=new BrowserWindow({show:false,width:1280,height:800,webPreferences:{backgroundThrottling:false}});w.webContents.setAudioMuted(true);const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});try{
 await w.loadFile(path.join(process.cwd(),'tests','felix-arcade-checkpoints.browser.html'));for(let i=0;i<100&&!await w.webContents.executeJavaScript('typeof qa!=="undefined"');i++)await new Promise(r=>setTimeout(r,60));
 const report=await w.webContents.executeJavaScript(`(async()=>{
  const {GameAudio}=await import('../src/audio.mjs'),{bindArcadeEffectsMixer}=await import('../src/felix-arcade-audio.mjs'),{skySkinCue,skySkinSoundBuffer}=await import('../src/felix-arcade-sky-audio.mjs');
  const audio=new GameAudio();audio.enabled=true;audio.unlock();await audio.ctx.resume();bindArcadeEffectsMixer(audio);
  const c=audio.ctx,original=c.createBufferSource.bind(c),played=[],stopped=[],finger=b=>{if(!b)return '';const a=b.getChannelData(0);let h=0;for(let i=0;i<a.length;i+=11)h=(Math.imul(h,31)+Math.round(a[i]*1e5))|0;return a.length+':'+h};
  const expected={};for(const t of ['planes','dragons'])for(const id of ['sky-launch','sky-fire','sky-flight','sky-bomb','sky-roll'])expected[t+':'+id]=finger(skySkinSoundBuffer(c,skySkinCue(id,t)));
  c.createBufferSource=()=>{const n=original(),start=n.start.bind(n),stop=n.stop.bind(n);n.start=(...args)=>{played.push(finger(n.buffer));return start(...args)};n.stop=(...args)=>{stopped.push(finger(n.buffer));return stop(...args)};return n};
  const checks=[],check=(v,m)=>{if(!v)throw Error(m+' '+JSON.stringify({played,expected}));checks.push(m)};
  const run=async t=>{localStorage.setItem('wildbound-sky-squadron-skin',t);qa.hero.coins=99;qa.open('sky-squadron');qa.click('.cab-start-choice');if(qa.mode()==='map')qa.click('.cab-start');qa.advance(2);check(qa.mode()==='playing','actual '+t+' cabinet starts');
   qa.dialog().dispatchEvent(new KeyboardEvent('keydown',{code:'KeyZ',bubbles:true,cancelable:true}));qa.advance(130);qa.dialog().dispatchEvent(new KeyboardEvent('keyup',{code:'KeyZ',bubbles:true,cancelable:true}));await new Promise(r=>setTimeout(r,40));
   for(const id of ['sky-launch','sky-fire','sky-flight'])check(played.includes(expected[t+':'+id]),t+' actual '+id+' synthesized buffer reached real mixer');
   qa.close();await new Promise(r=>setTimeout(r,25));check(stopped.length>0,t+' close stops active cue');
  };
  await run('dragons');await run('planes');check(expected['dragons:sky-fire']!==expected['planes:sky-fire'],'fire texture differs across skins');
  audio.settings.sfx=0;const before=played.length;qa.open('sky-squadron');qa.click('.cab-start-choice');if(qa.mode()==='map')qa.click('.cab-start');qa.advance(125);check(played.length===before,'existing SFX mute blocks both skin cues');qa.close();await c.close();return {checks,played:played.length,stopped:stopped.length};
 })()`,true);fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({...report,errors,muted:w.webContents.isAudioMuted()},null,2));console.log(report,errors);app.exit(errors.length?1:0);
 }catch(e){console.error(e,errors);app.exit(1)}});
