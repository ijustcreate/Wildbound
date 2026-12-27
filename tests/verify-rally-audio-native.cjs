// Muted real Electron, actual arcade cabinet and native race inputs.
const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const out=path.join(process.cwd(),'test-output','rally-audio-native');fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wb-rally-sound-')));app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:1280,height:720,useContentSize:true,webPreferences:{backgroundThrottling:false}});w.webContents.setAudioMuted(true);
 const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 try{
 await w.loadFile(path.join(process.cwd(),'tests','felix-arcade-checkpoints.browser.html'));for(let i=0;i<100&&!await w.webContents.executeJavaScript('typeof qa!=="undefined"');i++)await new Promise(r=>setTimeout(r,80));
 const result=await w.webContents.executeJavaScript(`(async()=>{
 const {GameAudio}=await import('../src/audio.mjs');const {bindRallyAudioMixer}=await import('../src/felix-arcade-rally-audio.mjs');const {createWildboundRallyGame,RALLY_CARS,rallyPoint}=await import('../src/felix-arcade-rally.mjs');const {normalizeAngle}=await import('../src/felix-arcade-rally-geometry.mjs');
 const audio=new GameAudio();audio.enabled=true;audio.unlock();await audio.ctx.resume();bindRallyAudioMixer(audio);
 const c=audio.ctx,original={osc:c.createOscillator.bind(c),buffer:c.createBufferSource.bind(c)},counts={oscStarts:0,oscStops:0,noiseStarts:0,noiseStops:0,cues:0},checks=[];
 const assert=(v,m)=>{if(!v)throw Error(m+' '+JSON.stringify(counts));checks.push(m)};const wait=ms=>new Promise(r=>setTimeout(r,ms));
 c.createOscillator=()=>{const n=original.osc(),start=n.start.bind(n),stop=n.stop.bind(n);n.start=(...a)=>{counts.oscStarts++;return start(...a)};n.stop=(...a)=>{counts.oscStops++;return stop(...a)};return n};
 c.createBufferSource=()=>{const n=original.buffer(),start=n.start.bind(n),stop=n.stop.bind(n);n.start=(...a)=>{if(n.loop)counts.noiseStarts++;else counts.cues++;return start(...a)};n.stop=(...a)=>{if(n.loop)counts.noiseStops++;return stop(...a)};return n};
 assert(qa.open('wildbound-rally'),'real Rally cabinet opens');for(let j=0;j<3&&qa.mode()==='title';j++)qa.click('.cab-start');
 assert(qa.mode()==='playing'&&counts.oscStarts===2&&counts.noiseStarts===1,'paid race starts two motor oscillators and one tire loop');
 for(let j=0;j<4;j++){qa.advance(50);await wait(100);}assert(counts.cues>=4,'four exact original countdown cues route through existing mixer');
 qa.click('.cab-coin');assert(qa.mode()==='paused'&&counts.oscStops===2&&counts.noiseStops===1,'pause stops all continuous race sounds');
 let before=counts.cues;qa.click('.cab-start');qa.advance(3);assert(qa.mode()==='playing'&&counts.oscStarts===4&&counts.noiseStarts===2,'resume restarts one set of motor/tire loops');assert(counts.cues===before,'resume does not replay countdown');
 qa.close();assert(counts.oscStops===4&&counts.noiseStops===2&&c.state==='running','exit stops Rally audio without closing world context');
 audio.enabled=false;audio.apply();qa.open('wildbound-rally');if(qa.mode()==='paused')qa.click('.cab-start');for(let j=0;j<3&&qa.mode()==='title';j++)qa.click('.cab-start');qa.advance(20);assert(counts.oscStarts===4,'actual mixer mute respected');qa.close();audio.enabled=true;audio.apply();await c.resume();
 const ctor=()=>{const canvas=document.createElement('canvas');return createWildboundRallyGame({canvas,seed:42})};
 const g=ctor();await g.assetsReady;g.start();const idle=g.inspectAudio().tuning.base;g.update(1/60,{fire:true});const rev=g.inspectAudio().tuning.base;assert(rev>idle+20,'actual held throttle revs the motor during countdown');
 // Observation-only race pilot from the existing steering regression. Real
 // physics, not direct sound events or result injection. Allow actual sound
 // envelopes to finish when events occur to test the genuine audio graph.
 let last='',stops=counts.oscStops;
 for(let f=0;f<9300&&g.getState().mode==='playing';f++){
  const {player:p,track:t}=g.snapshot(),s=t.samples[p.hint],aim=rallyPoint(t,s.distance+24+p.speed*.23),err=normalizeAngle(Math.atan2(aim.y-p.y,aim.x-p.x)+Math.PI/2-p.heading);
  const bend=Math.abs(normalizeAngle(aim.angle-s.angle)),target=RALLY_CARS[0].stats.speed*(1-bend*.67),brake=p.speed>target+12||Math.abs(err)>1&&p.speed>70;
  g.update(1/60,{x:Math.max(-1,Math.min(1,err*2.5)),fire:!brake,secondary:brake});
  const event=JSON.stringify(g.inspectAudio().events);if(event!==last){last=event;await wait(160);}else if(f%100===0)await wait(12);
 }
 const race=g.getState(),sound=g.inspectAudio();assert(race.lap===3&&['won','lost'].includes(race.mode),'actual race completes three physical laps');
 assert(sound.events.low===3&&sound.events.go===1,'actual countdown emits three low plus Go');
 assert(sound.events.boost>0&&race.padBoosts>0,'actual boost pad contacts produce boost foley');
 assert(sound.events.gate>0&&sound.events.lap>0&&race.gatePasses>=9,'actual checkpoint and lap crossings produce distinct feedback');
 assert(sound.events[race.mode]===1&&sound.loops===0&&counts.oscStops>=stops+2,'actual result plays once after motor/tire loops stop');g.dispose();
 const h=ctor();await h.assetsReady;h.selectCar('rv');h.start();let offroad=false,grit=false,collision=false,skid=false;for(let f=0;f<1800;f++){
  const s=h.getState();h.update(1/60,{x:f<250?0:f%220<150?1:-1,fire:true,secondary:f%200>170});const tune=h.inspectAudio().tuning;
  offroad ||= s.offroad;grit ||= tune?.surface==='offroad'&&tune.road>0;skid ||= tune?.skid>.012;collision ||= Number(s.collisions)>0;
  if(offroad&&grit&&skid&&collision)break;
  if(f%60===0)await wait(35);
 }
 const rough=h.inspectAudio(),roughState=h.getState();
 assert(offroad&&grit&&skid,'actual RV steering off-road changes rolling sound and skid');
 assert(collision&&['bump','tree','barrier'].some(k=>rough.events[k]>0),'actual collisions produce restrained impact cues');h.dispose();
 bindRallyAudioMixer(null);await c.close();return {checks,counts,race,sound,roughState,rough};
 })()`,true);
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({...result,errors,muted:w.webContents.isAudioMuted()},null,2));app.exit(errors.length?1:0);
 }catch(e){fs.writeFileSync(path.join(out,'error.json'),JSON.stringify({error:String(e),errors},null,2));console.error(e,errors);app.exit(1)}
});
