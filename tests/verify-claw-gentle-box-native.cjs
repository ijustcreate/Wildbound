const {app,BrowserWindow}=require('electron'),fs=require('fs'),path=require('path');const root=process.cwd(),out=path.join(root,'test-output','claw-gentle-box-native');fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(out,'profile-')));
app.whenReady().then(async()=>{const w=new BrowserWindow({show:false,width:1100,height:720,webPreferences:{backgroundThrottling:false}});w.webContents.setAudioMuted(true);const errors=[],checks=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 try{await w.loadFile(path.join(root,'tests','felix-arcade-checkpoints.browser.html'));
 await w.webContents.executeJavaScript(`(async()=>{
 const {createClawGame}=await import('../src/felix-arcade-claw.mjs');const {createClawStock,clawSlipOutcome}=await import('../src/felix-arcade-claw-stock.mjs');
 const c=document.createElement('canvas');document.body.append(c);c.style.cssText='display:block;width:min(96vw,960px);height:auto;image-rendering:pixelated;margin:20px auto';
 const hero={id:1,profileId:'isolated-test',device:'keyboard',hp:100,coins:100,inventory:Array(32).fill(null),wildLandsRoom:'felix-arcade'};
 const world={phase:'play',players:[hero],trainTest:{design:{wildLands:true,activeRoom:'felix-arcade'}},persist(){}};
 window.qaClaw={c,hero,world,m:null};
 window.initClaw=(reason,full=false)=>{const seed=Array.from({length:500},(_,i)=>i+1).find(s=>clawSlipOutcome(s,1)===reason),stock=createClawStock(seed,'claw-visual-'+seed);
 world.trainTest.felixArcadeClaw=stock;if(qaClaw.m)qaClaw.m.dispose();
 if(!full){for(const e of stock.entries)e.status='claimed';Object.assign(stock.entries[0],{type:'potion',qty:1,x:55,z:28,status:'stock'});Object.assign(stock.entries[1],{type:'potion',qty:1,x:66,z:28,status:'stock'});Object.assign(stock.entries[2],{type:'sword',qty:1,x:48,z:38,status:'stock'});}
 const m=createClawGame({canvas:c,game:world,hero});m.start();qaClaw.m=m;m.draw();return m.getState();};
 window.aimClaw=(full=false,type='potion')=>{const m=qaClaw.m,s=m.getState(),p=full?s.prizes.find(p=>p.type===type):s.prizes[0];m.update(.034,{pointerTap:true,pointerX:p.screen.x,pointerY:p.screen.y});for(let i=0;i<180;i++)m.update(1/60,{});m.draw();return m.getState();};
 window.clawStep=(n,input={})=>{const m=qaClaw.m;for(let i=0;i<n;i++)m.update(1/60,input);m.draw();return m.getState();};
 })()`);
 async function capture(name){await new Promise(r=>setTimeout(r,120));const png=await w.webContents.executeJavaScript('qaClaw.c.toDataURL()');fs.writeFileSync(path.join(out,name+'-canvas.png'),Buffer.from(png.split(',')[1],'base64'));fs.writeFileSync(path.join(out,name+'.png'),(await w.webContents.capturePage()).toPNG());}
 let s=await w.webContents.executeJavaScript('initClaw(null,true)');if(s.remaining!==28)throw Error('stock count');await capture('full-pile');checks.push('28 native material prizes rendered');
 s=await w.webContents.executeJavaScript('aimClaw(true)');await capture('over-prize-shadow');checks.push('unified floor and surface shadow near aim');
 for(const reason of ['top','travel']){
 await w.webContents.executeJavaScript(`initClaw('${reason}');aimClaw();clawStep(1,{action:true})`);
 const phase=reason==='top'?'lifting':'travel';let shake=false,fall=false;
 for(let i=0;i<280;i++){s=await w.webContents.executeJavaScript('clawStep(1)');if(!shake&&s.phase===phase&&Math.abs(s.carried?.wiggle||0)>1.5){await capture(reason+'-shake');shake=true;}if(!fall&&s.result?.reason===reason&&s.prizes.some(p=>p.h>25)){await capture(reason+'-fall');fall=true;}if(i>170&&s.phase==='aim')break;}
 if(!shake||!fall||s.reserved!==0)throw Error(reason+' failed');checks.push(reason+' visible shake then actual high fall');
 }
 await w.webContents.executeJavaScript('initClaw(null);aimClaw();clawStep(1,{action:true,x:.8,y:.6});clawStep(16,{x:.8,y:.6})');s=await w.webContents.executeJavaScript('qaClaw.m.getState()');if(Math.abs(s.claw.swayX)<.035||Math.abs(s.claw.swayZ)<.035||Math.abs(s.claw.swayX)>1.8||Math.abs(s.claw.swayZ)>1.5)throw Error('sway out of range');console.log('gentle moving sway',s.claw);await capture('angled-cable');checks.push('two-axis cable sway');
 await w.webContents.executeJavaScript('initClaw(null);aimClaw();clawStep(1,{action:true});clawStep(91)');await capture('carried-pincers');checks.push('carried prize between rear and near pincers');
 s=await w.webContents.executeJavaScript("initClaw(null,true);aimClaw(true,'chocolate_frog')");if(s.selected?.type!=='chocolate_frog')throw Error('frog target');await capture('closed-box-aim');s=await w.webContents.executeJavaScript('clawStep(1,{action:true});clawStep(20)');if(s.claw.swayX!==0||s.claw.swayZ!==0)throw Error('settled rope not straight');await capture('settled-straight');s=await w.webContents.executeJavaScript('clawStep(320)');if(s.collection[0]?.type!=='chocolate_frog')throw Error('frog not delivered');await capture('boxed-frog-tray');s=await w.webContents.executeJavaScript('clawStep(1,{secondary:true})');if(s.reserved!==0||s.personalClaims!==1)throw Error('frog not claimed');checks.push('closed chocolate frog box grabbed, settled straight rope and native award');w.setContentSize(390,844);await w.webContents.executeJavaScript('initClaw(null,true)');await capture('portrait');checks.push('native portrait render');
 if(errors.length)throw Error(errors.join('\n'));fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({checks,errors},null,2));console.log({checks,errors});app.exit(0);
 }catch(e){console.error(e,errors);app.exit(1)}
});
