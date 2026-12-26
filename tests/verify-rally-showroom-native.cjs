const {app,BrowserWindow}=require('electron'),fs=require('fs'),path=require('path');
const root=process.cwd(),out=path.join(root,'test-output','rally-showroom-revision');fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(out,'profile-')));app.disableHardwareAcceleration();
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:1280,height:720,useContentSize:true,webPreferences:{backgroundThrottling:false}});w.webContents.setAudioMuted(true);const errors=[];
 w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 try{
 await w.loadFile(path.join(root,'tests','felix-arcade-checkpoints.browser.html'));
 for(let i=0;i<60&&!await w.webContents.executeJavaScript('typeof window.qa!=="undefined"');i++)await new Promise(r=>setTimeout(r,100));
 const result=await w.webContents.executeJavaScript(`(async()=>{
 const {createWildboundRallyGame,RALLY_CARS}=await import('../src/felix-arcade-rally.mjs');
 const {loadRallyPreview,rallyShowroomScale,rallyShowroomPlane}=await import('../src/felix-arcade-rally-preview.mjs');
 const c=document.createElement('canvas'),g=createWildboundRallyGame({canvas:c,seed:42});await g.assetsReady;
 const montage=document.createElement('canvas');montage.width=8*161;montage.height=12*124;const m=montage.getContext('2d');m.imageSmoothingEnabled=false;m.fillStyle='#142925';m.fillRect(0,0,montage.width,montage.height);const reports=[],images={};
 for(const [i,car] of RALLY_CARS.entries()){
   if(!g.selectCar(car.id)||!await loadRallyPreview(car.id))throw Error('car not loaded '+car.id);
   const hashes=[];
   for(let f=0;f<8;f++){
     for(let n=0;n<16;n++)g.update(.1,{});g.draw();
     const x=f*161,y=i*124;m.drawImage(c,7,29,161,108,x,y+16,161,108);
     let hash=2166136261;for(const n of c.getContext('2d').getImageData(7,29,161,108).data)hash=Math.imul(hash^n,16777619);hashes.push(hash>>>0);
     if(f===2)images[car.id]=c.toDataURL();
   }
   m.fillStyle='#f9e0af';m.font='bold 11px monospace';m.fillText(car.name,8,i*124+12);
   reports.push({id:car.id,scale:rallyShowroomScale(car.id),plane:rallyShowroomPlane(car.id,0),unique:new Set(hashes).size});
 }
 g.dispose();return {montage:montage.toDataURL(),reports,images};
 })()`);
 const png=(name,url)=>fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(url.split(',')[1],'base64'));
 png('showroom-all-12-eight-turns',result.montage);delete result.montage;for(const [k,v] of Object.entries(result.images))png('showroom-'+k,v);delete result.images;
 await w.webContents.executeJavaScript(`(()=>{if(!qa.open('wildbound-rally'))throw Error('seat failed');qa.advance(20);})()`);
 await new Promise(r=>setTimeout(r,500));await w.webContents.executeJavaScript('qa.advance(24)');await new Promise(r=>setTimeout(r,100));fs.writeFileSync(path.join(out,'cabinet-desktop.png'),(await w.webContents.capturePage()).toPNG());
 w.setContentSize(390,844);await w.webContents.executeJavaScript('qa.advance(20)');await new Promise(r=>setTimeout(r,150));fs.writeFileSync(path.join(out,'cabinet-portrait.png'),(await w.webContents.capturePage()).toPNG());
 if(errors.length||result.reports.length!==12||result.reports.some(v=>v.unique<8))throw Error(JSON.stringify({errors,reports:result.reports}));
 fs.writeFileSync(path.join(out,'showroom-report.json'),JSON.stringify({...result,errors},null,2));console.log(JSON.stringify(result.reports));app.exit(0);
 }catch(e){console.error(e,errors);app.exit(1)}
});
