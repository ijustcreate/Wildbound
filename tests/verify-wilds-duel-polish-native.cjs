const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const out=path.join(process.cwd(),'test-output','wilds-duel-polish-native');fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wb-duel-polish-')));app.commandLine.appendSwitch('mute-audio');
const timer=setTimeout(()=>app.exit(2),120000);
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1280,height:800,useContentSize:true,webPreferences:{offscreen:true,backgroundThrottling:false}});win.webContents.setAudioMuted(true);
 const errors=[];win.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 try{
 await win.loadFile(path.join(process.cwd(),'tests/felix-arcade-checkpoints.browser.html'));
 const data=await win.webContents.executeJavaScript(`(async()=>{
 const {createWildsDuelGame,WILDS_DUEL_FIGHTERS}=await import('../src/felix-arcade-wilds-duel.mjs'),{duelMoveFor}=await import('../src/felix-arcade-wilds-duel-combat.mjs');
 const cv=document.createElement('canvas');cv.width=384;cv.height=216;
 const sheet=document.createElement('canvas');sheet.width=768;sheet.height=648;const ctx=sheet.getContext('2d'),images={},checks=[];
 const expected=['burst',null,null,'orb','spark','wave'];
 function step(g,n,input={}){for(let i=0;i<n;i++)g.update(1/60,input);}
 for(let i=0;i<6;i++){
  const cfg=WILDS_DUEL_FIGHTERS[i],g=createWildsDuelGame({players:2,seed:77,canvas:cv});await g.assetsReady;
  g.selectFighter(0,i);g.selectFighter(1,(i+1)%6);g.draw();if(i===0)images.roster=cv.toDataURL();g.start();step(g,100);
  const s=g.exportSave();Object.assign(s.fighters[0],{x:100,y:181,vx:0,vy:0,hp:cfg.hp,energy:60,grounded:true,attack:null,landRecovery:0});
  Object.assign(s.fighters[1],{x:expected[i]?290:180,y:181,vx:0,vy:0,grounded:true,attack:null});if(!g.importSave(s))throw Error('fixture');
  g.update(1/60,{attack:'special'});const start=g.inspect().fighters[0];if(start.attack.kind!=='special'||start.energy<29||start.energy>31)throw Error(cfg.id+' press');
  const active=duelMoveFor(cfg,'special').startup;
  let shot=null,contact=false,knockdown=0,marked=false;
  for(let n=0;n<50;n++){
   g.update(1/60,{});const q=g.inspect();
   if(q.shots.length)shot=q.shots[0];if(q.fighters[1].hp<s.fighters[1].hp){contact=true;knockdown=Math.max(knockdown,q.fighters[1].knockdown);}
   if(!marked&&((expected[i]&&shot)||(!expected[i]&&contact))){g.draw();images[cfg.id+'-special']=cv.toDataURL();ctx.drawImage(cv,(i%2)*384,Math.floor(i/2)*216);marked=true;}
  }
  if(expected[i]?shot?.style!==expected[i]:!contact)throw Error(cfg.id+' signature effect '+JSON.stringify(shot));
  if(!marked)throw Error(cfg.id+' no visible contact');
  checks.push({id:cfg.id,special:cfg.special,style:shot?.style||'melee',speed:shot?.vx||null,level:shot?.level||duelMoveFor(cfg,'special').level,knockdown,energyAfterPress:start.energy});
  if(i===0){const result=g.exportSave();result.mode='won';result.winner=0;result.wins=[2,1];if(!g.importSave(result))throw Error('result fixture');g.draw();images.result=cv.toDataURL();}
  g.dispose();
 }
 images.specials=sheet.toDataURL();return {images,checks};
 })()`);
 for(const [name,uri]of Object.entries(data.images))fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(uri.split(',')[1],'base64'));
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({checks:data.checks,errors,muted:win.webContents.isAudioMuted()},null,2));console.log(JSON.stringify({checks:data.checks,errors}));clearTimeout(timer);app.exit(errors.length?1:0);
 }catch(e){fs.writeFileSync(path.join(out,'error.txt'),String(e.stack||e));console.error(e,errors);clearTimeout(timer);app.exit(1);}
});
