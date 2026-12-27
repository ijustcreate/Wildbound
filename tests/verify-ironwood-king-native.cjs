const {app,BrowserWindow}=require('electron'),fs=require('fs'),path=require('path');
const root=process.cwd(),out=path.join(root,'test-output','ironwood-king-native');fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(out,'profile-')));app.disableHardwareAcceleration();
const label=process.argv.includes('--before')?'before':'after';
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:1280,height:720,useContentSize:true,webPreferences:{backgroundThrottling:false}});w.webContents.setAudioMuted(true);const errors=[];
 w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 try{
 await w.loadFile(path.join(root,'tests','felix-arcade-checkpoints.browser.html'));
 for(let i=0;i<60&&!await w.webContents.executeJavaScript('typeof window.qa!=="undefined"');i++)await new Promise(r=>setTimeout(r,100));
 await w.webContents.executeJavaScript(`(async()=>{
 const {createIronwoodSiegeGame,IRONWOOD_STAGES}=await import('../src/felix-arcade-ironwood-siege.mjs');
 const c=document.createElement('canvas');const g=createIronwoodSiegeGame({canvas:c,seed:42});await g.assetsReady;g.start();
 const d=g.exportSave(),e=d.enemies[0];d.stage=IRONWOOD_STAGES.length-1;d.wave=1;d.stageId=IRONWOOD_STAGES[d.stage].id;d.camera=d.stage*544;d.player.x=d.camera+126;d.player.y=171;d.banner=0;d.props=[];d.time=12;d.gateOpen=false;d.enemies=[{...e,type:'golem',x:d.camera+196,y:171,radius:19,hp:660,maxHp:660,dir:-1,phase:'approach',timer:.5,cd:.9,anim:1.7,moving:false}];
 window.kingFixture=(p)=>{const s=structuredClone(d),b=s.enemies[0];Object.assign(b,p);if(p.dead){s.enemies=[];s.corpses=[{...b,hp:0,life:.2}];delete s.corpses[0].dead;}return s;};
 window.kingDirect=(p)=>{const s=kingFixture(p);if(!g.importSave(s))throw Error('fixture rejected');g.draw();return c.toDataURL();};
 window.kingCabinet=async(p)=>{if(qa.isOpen())qa.close();const s=kingFixture(p);qa.write('ironwood-siege',qa.hero,s);if(!qa.open('ironwood-siege'))throw Error('cabinet declined');await new Promise(r=>setTimeout(r,240));qa.advance();if(qa.mode()==='title')qa.click('.cab-start-choice:nth-child(2)');qa.advance(1);if(qa.mode()!=='playing')throw Error('not playing '+qa.mode());};
 })()`);
 const phases={idle:{},walk:{moving:true,anim:1.3},windup:{phase:'windup',timer:.40},strike:{phase:'strike',timer:.20},recover:{phase:'recover',timer:.45},hurt:{flash:.18,stun:.1},rage:{phase:'windup',hp:230,timer:.35},charge:{phase:'strike',hp:130,timer:.32},reverse:{dir:1},collapse:{dead:true}};
 for(const [n,p] of Object.entries(phases)){
  const url=await w.webContents.executeJavaScript(`kingDirect(${JSON.stringify(p)})`);fs.writeFileSync(path.join(out,label+'-'+n+'.png'),Buffer.from(url.split(',')[1],'base64'));
 }
 await w.webContents.executeJavaScript('kingCabinet({phase:"windup",timer:.43})');await new Promise(r=>setTimeout(r,150));fs.writeFileSync(path.join(out,label+'-cabinet.png'),(await w.webContents.capturePage()).toPNG());
 if(errors.length)throw Error(errors.join('\n'));fs.writeFileSync(path.join(out,label+'-report.json'),JSON.stringify({phases:Object.keys(phases),nativeCabinet:true,errors},null,2));app.exit(0);
 }catch(e){console.error(e,errors);app.exit(1);}
});
