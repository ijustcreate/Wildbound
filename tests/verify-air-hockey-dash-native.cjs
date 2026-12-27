const {app,BrowserWindow}=require('electron'),fs=require('fs'),path=require('path'),os=require('os');
const root=process.cwd(),out=path.join(root,'test-output','air-hockey-dash-native');fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wb-hockey-dash-')));app.commandLine.appendSwitch('mute-audio');app.commandLine.appendSwitch('autoplay-policy','no-user-gesture-required');
app.whenReady().then(async()=>{const w=new BrowserWindow({show:false,width:1200,height:760,webPreferences:{backgroundThrottling:false}});w.webContents.setAudioMuted(true);const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 try{await w.loadFile(path.join(root,'tests/felix-arcade-air-hockey.browser.html'));for(let i=0;i<100&&!await w.webContents.executeJavaScript('typeof qa!=="undefined"');i++)await new Promise(r=>setTimeout(r,80));
 const result=await w.webContents.executeJavaScript(`(async()=>{
 const assert=(x,m)=>{if(!x)throw Error(m);checks.push(m)},checks=[],wait=t=>new Promise(r=>setTimeout(r,t));
 const {GameAudio}=await import('../src/audio.mjs'),{bindArcadeEffectsMixer,playHockeyEffect,stopHockeyEffects}=await import('../src/felix-arcade-audio.mjs');
 const a=new GameAudio();a.enabled=true;a.unlock();await a.ctx.resume();bindArcadeEffectsMixer(a);const src=a.ctx.createBufferSource.bind(a.ctx),starts=[];
 a.ctx.createBufferSource=()=>{const n=src(),start=n.start.bind(n);n.start=(...args)=>{starts.push(n.buffer?.duration||0);return start(...args)};return n};
 assert(qa.open('pad:0',false,{match:'duo'}),'real physical-pad owned match');qa.pad(0,[0,0]);qa.tick(2);const d=document.querySelector('#felix-arcade-cabinet');
 assert(d.textContent.includes('X DASH'),'controller-only HUD shows X DASH');const start=qa.centroid(0);qa.pad(0,[1,0],[2]);qa.tick(4);const boosted=qa.centroid(0).x-start.x;
 assert(boosted>30,'physical X edge dashes actual striker '+boosted);const dash=d.querySelector('canvas').toDataURL();assert(d.textContent.includes('DASH ...'),'cooldown feedback');
 for(let i=0;i<70;i++){qa.pad(0,[0,0],[2],[2]);qa.tick(1);}const before=qa.centroid(0).x;qa.pad(0,[0,0],[2],[2]);qa.tick(8);assert(Math.abs(qa.centroid(0).x-before)<2,'held X never retriggers after cooldown');qa.pad(0,[0,0]);qa.pad(0,[0,-1],[2]);qa.tick(5);assert(d.textContent.includes('DASH ...'),'fresh X edge re-arms');
 qa.close('qa');assert(qa.open('keyboard',false,{match:'duo'}),'keyboard match');const kd=document.querySelector('#felix-arcade-cabinet');assert(!kd.textContent.includes('X DASH'),'no controller dash prompt on keyboard');const k=qa.centroid(0);kd.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyX',bubbles:true}));qa.tick(10);assert(Math.abs(qa.centroid(0).x-k.x)<2,'keyboard X does not dash');qa.close('qa');
 const {createFelixAirHockeyEngine:make,drawFelixAirHockey:draw}=await import('../src/felix-arcade-air-hockey.mjs'),{HOCKEY_CASTLE_TARGETS:T}=await import('../src/felix-arcade-hockey-castle.mjs');
 const events=[],route=id=>{const ok=playHockeyEffect(id);events.push({id,ok})};const e=make({onSound:route});e.start('duo','classic','castle');const s=e.getState();s.serve=0;const step=n=>{for(let i=0;i<n;i++)e.tick(1/60)};
 const set=(x,y,vx,vy)=>Object.assign(s.puck,{x,y,vx,vy});const m=s.mallets[0];set(m.x+40,m.y,-80,0);step(6);await wait(130);set(m.x+40,m.y,-550,0);step(6);await wait(180);set(250,17,0,-300);step(4);await wait(130);set(T[2].x,T[2].y,0,0);step(3);await wait(220);
 const mm=s.mallets[0];set(mm.x+41,mm.y,0,0);e.dash(0,{x:1,y:0});step(3);await wait(220);const c=document.createElement('canvas');draw(c,e);const impact=c.toDataURL();
 s.castleHP[1]=5;set(655,180,500,0);step(3);await wait(450);
 const ids=events.filter(x=>x.ok).map(x=>x.id);for(const id of ['hockey-tap','hockey-strike','hockey-wall','hockey-target','hockey-dash','hockey-dash-hit','hockey-goal','hockey-win'])assert(ids.includes(id),'actual event starts original SFX voice '+id);
 assert(starts.length>=8,'native WebAudio buffer sources started on shared mixer');stopHockeyEffects();await a.ctx.close();return {checks,events,starts,boosted,dash,impact};
 })()`);
 for(const key of ['dash','impact']){fs.writeFileSync(path.join(out,key+'.png'),Buffer.from(result[key].split(',')[1],'base64'));delete result[key];}
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({...result,errors,muted:w.webContents.isAudioMuted()},null,2));console.log(JSON.stringify({...result,errors}));app.exit(errors.length?1:0);
 }catch(e){console.error(e,errors);app.exit(1)}
});
