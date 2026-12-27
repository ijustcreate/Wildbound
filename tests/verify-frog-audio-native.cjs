// Muted actual WebAudio / Frog Crossing cabinet check, isolated test profile.
const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const out=path.join(process.cwd(),'test-output','frog-audio-native');fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wb-frog-audio-')));app.commandLine.appendSwitch('mute-audio');app.commandLine.appendSwitch('autoplay-policy','no-user-gesture-required');
app.whenReady().then(async()=>{const w=new BrowserWindow({show:false,width:1024,height:768,webPreferences:{backgroundThrottling:false}});w.webContents.setAudioMuted(true);const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});const timeout=setTimeout(()=>app.exit(1),60000);
 try {await w.loadFile(path.join(process.cwd(),'tests','felix-arcade-checkpoints.browser.html'));
 const checks=await w.webContents.executeJavaScript(`(async()=>{
  const {GameAudio}=await import('../src/audio.mjs');const {FrogAmbience,bindArcadeEffectsMixer,stopFrogEffects}=await import('../src/felix-arcade-audio.mjs');const {createFrogCrossingGame,crossingLaneObjects,CROSSING_LANES,CROSSING_STAGES}=await import('../src/felix-arcade-frog-crossing.mjs');const {markFrogExit}=await import('../src/felix-arcade-frog-reentry.mjs');
  const a=new GameAudio();a.enabled=true;a.unlock();await a.ctx.resume();bindArcadeEffectsMixer(a);
  const c=a.ctx,orig=c.createBufferSource.bind(c),sources=[];c.createBufferSource=()=>{const n=orig(),start=n.start.bind(n),stop=n.stop.bind(n);n.start=(...args)=>{sources.push({node:n,loop:n.loop,duration:n.buffer.duration,stopped:false});return start(...args)};n.stop=(...args)=>{const r=sources.find(x=>x.node===n);if(r)r.stopped=true;return stop(...args)};return n};
  const checks=[],assert=(v,m)=>{if(!v)throw Error(m+' '+JSON.stringify(sources.map(({node,...r})=>r)));checks.push(m)};
  const wait=ms=>new Promise(r=>setTimeout(r,ms)),g=createFrogCrossingGame({seed:4321});g.start();const id='frog-crossing',base=g.exportSave();
  const open=s=>{qa.write(id,qa.hero,s);markFrogExit(qa.hero,s.mode);assert(qa.open(id),'Frog cabinet opens fixture');if(qa.mode()!=='playing'){const b=qa.dialog().querySelector('.cab-start-choice,.cab-start');b.click();qa.advance();}if(qa.mode()==='paused'){qa.click('.cab-start');}assert(qa.mode()==='playing'||(s.stage===CROSSING_STAGES&&qa.mode()==='won'),'Saved Frog run resumes');};
  const near=x=>sources.some(v=>!v.loop&&Math.abs(v.duration-x)<.001);
  qa.hero.coins=10;open({...base,row:5,fromRow:5,x:169,fromX:169});
  qa.advance(70);assert(sources.filter(s=>s.loop).length===1,'Near river, real owner cabinet starts one actual filtered loop');
  const live=sources.find(s=>s.loop);assert(Math.abs(live.duration-2.8)<.001&&live.node.loopStart===.14,'Loop is generated noise with overlap boundary');
  qa.click('.cab-coin');qa.close();assert(live.stopped,'Pause/close releases actual river node');
  const traffic=CROSSING_LANES[9],objects=crossingLaneObjects(traffic,9,base.time,1),roadX=Array.from({length:300},(_,i)=>i+15).find(x=>objects.some(o=>x>=o.x-23&&x<=o.x-7)&&!objects.some(o=>x>=o.x-4&&x<=o.x+o.len+4));
  open({...base,row:9,fromRow:9,x:roadX,fromX:roadX});qa.advance(2);assert(near(.20),'Actual approaching road car emits original car cue');qa.close();
  const waterX=Array.from({length:300},(_,i)=>i+16).find(x=>!crossingLaneObjects(CROSSING_LANES[1],1,base.time,1).some(o=>x>=o.x+3&&x<=o.x+o.len-3));
  open({...base,row:1,fromRow:1,x:waterX,fromX:waterX});qa.advance(3);assert(near(.34),'Actual water death emits new splatter cue');const splash=sources.find(v=>!v.loop&&Math.abs(v.duration-.34)<.001),samples=splash.node.buffer.getChannelData(0);let early=0,tail=0;for(let i=0;i<samples.length;i++){const e=samples[i]*samples[i];if(i<c.sampleRate*.16)early+=e;else tail+=e;}assert(tail>early*.045,'Actual splash has irregular water runoff tail');qa.close();
  open({...base,row:0,fromRow:0,x:169,fromX:169});qa.advance(2);assert(near(.25),'Actual successful nest emits distinct arrival cue');qa.close();
  open({...base,stage:CROSSING_STAGES,row:0,fromRow:0,x:299,fromX:299,filled:[0,1,2,3]});qa.advance(3);assert(qa.mode()==='won'&&near(.52),'Final-stage real victory emits original short victory effect');qa.close();
  const river=new FrogAmbience(a);river.update(.3);let graph=river.graph;await wait(80);river.update(.8);assert(graph===river.graph,'Changing proximity retains same real river graph');await wait(200);assert(graph.gain.gain.value>.08,'Real gain increases near water');river.update(0);await wait(550);assert(!river.inspect().active,'River fades out and automatically releases without extra update');
  a.enabled=false;a.apply();river.update(1);assert(!river.inspect().active,'Existing master mute prevents river graph');stopFrogEffects();await c.close();return checks;
 })()`,true);
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({checks,errors,muted:w.webContents.isAudioMuted()},null,2));console.log(JSON.stringify({checks,errors}));clearTimeout(timeout);app.exit(errors.length?1:0);
 }catch(e){console.error(e,errors);clearTimeout(timeout);app.exit(1)}});
