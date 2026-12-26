// Muted, disposable native cabinet visual review of all climate and shelter views.
const {app,BrowserWindow}=require('electron'),fs=require('fs'),path=require('path');
const root=process.cwd(),out=path.join(root,'test-output','midnight-hunt-world-native');fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(out,'profile-')));app.disableHardwareAcceleration();
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:1280,height:720,useContentSize:true,webPreferences:{backgroundThrottling:false}});w.webContents.setAudioMuted(true);
 let errors=[],checks=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 try{
 await w.loadFile(path.join(root,'tests','felix-arcade-checkpoints.browser.html'));
 for(let i=0;i<60&&!await w.webContents.executeJavaScript('typeof window.qa!=="undefined"');i++)await new Promise(r=>setTimeout(r,100));
 if(!await w.webContents.executeJavaScript('typeof window.qa!=="undefined"'))throw Error('cabinet QA module did not initialize');
 await w.webContents.executeJavaScript(`(async()=>{
 const {createSurvivorGame}=await import('../src/felix-arcade-survivor.mjs');
 const g=createSurvivorGame({seed:4321});g.start();const d=g.exportSave();
 const example=d.enemies[0];const tree=g.inspect().footprints.find(v=>v.kind==='tree'&&v.x>400&&v.x<700&&v.y>200&&v.y<500);window.treeQA=tree;d.enemies=[];d.spawnClock=99;d.burstClock=99;d.waveBanner=0;d.time=5;
 window.huntNative=async(x,y,withFoe=false)=>{d.enemies=withFoe?[{...example,x:x+16,y:y-2,age:4,hp:600,maxHp:600}]:[];d.p.weapons.forEach(w=>w.cd=99);if(qa.isOpen())qa.close();d.p.x=x;d.p.y=y;qa.write('midnight-hunt',qa.hero,d);if(!qa.open('midnight-hunt'))throw Error('open');qa.advance(10);await new Promise(r=>setTimeout(r,200));if(qa.mode()==='title'){const b=[...qa.dialog().querySelectorAll('button')].find(q=>q.textContent.includes('Continue'));if(!b)throw Error('no resume');b.click();qa.advance(10);}if(qa.mode()!=='playing')throw Error('not playing '+qa.mode());return qa.dialog().querySelector('canvas').getBoundingClientRect().width;};
 })()`);
 for(const [name,x,y] of [['forest',560,352],['cabin-exterior',442,224],['cabin-interior',442,200],['deep-swim',280,463],['shallow-bank',370,460],['snow',970,285],['desert',995,493],['transition',804,345]]){
  const width=await w.webContents.executeJavaScript(`huntNative(${x},${y})`);if(width<1)throw Error('clipped canvas');
  await new Promise(r=>setTimeout(r,150));fs.writeFileSync(path.join(out,name+'.png'),(await w.webContents.capturePage()).toPNG());checks.push(name+' desktop cabinet');
 }
 const tree=await w.webContents.executeJavaScript('treeQA');
 for(const [name,x,y] of [['tree-behind',tree.x,tree.y-9],['tree-front',tree.x,tree.y+9]]){
  await w.webContents.executeJavaScript(`huntNative(${x},${y},true)`);await new Promise(r=>setTimeout(r,150));fs.writeFileSync(path.join(out,name+'.png'),(await w.webContents.capturePage()).toPNG());checks.push(name+' orthographic hero and enemy depth');
 }
 w.setContentSize(390,844);
 for(const [name,x,y] of [['cabin-portrait',442,200],['swim-portrait',280,463],['desert-portrait',995,493]]){
  await w.webContents.executeJavaScript(`huntNative(${x},${y})`);await new Promise(r=>setTimeout(r,150));
  fs.writeFileSync(path.join(out,name+'.png'),(await w.webContents.capturePage()).toPNG());checks.push(name);
 }
 if(errors.length)throw Error(errors.join('\n'));
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({checks,errors},null,2));console.log(JSON.stringify({checks,errors}));app.exit(0);
 }catch(e){console.error(e,errors);app.exit(1);}
});
