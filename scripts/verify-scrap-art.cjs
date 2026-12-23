const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),base=process.env.WILDBOUND_VERIFY_APP||root,out=path.join(root,'test-output','scrap-art-'+Date.now());
fs.mkdirSync(out,{recursive:true});app.disableHardwareAcceleration();app.setPath('userData',path.join(out,'profile'));
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1280,height:800,webPreferences:{backgroundThrottling:false}}),errors=[];win.webContents.setAudioMuted(true);
 win.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message);});
 try{
 await win.loadFile(path.join(base,'index.html'),{query:{tools:'1'}});await win.webContents.executeJavaScript('window.wildboundBoot.ready');await new Promise(r=>setTimeout(r,500));
 await win.webContents.executeJavaScript('verifyVendingUI("xbox")');
 await win.webContents.executeJavaScript(`(async()=>{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=()=>0;await new Promise(raf);})()`);
 const run=js=>win.webContents.executeJavaScript(js);
 const details=await run(`(async()=>{const {g,p,draw}=vendingUIQA;const {ROOM_STATIONS,storageChestPoints}=await import('./src/shops.mjs');g.inventoryAction(p,'close');p.robotRepaired=true;p.robotIntroduced=true;p.roomX=ROOM_STATIONS.robot.x+26;p.roomY=ROOM_STATIONS.robot.y+10;draw();return {machine:ROOM_STATIONS.vending,chest:storageChestPoints()[2],online:p.robotRepaired};})()`);
 win.setContentSize(1282,802);await new Promise(r=>setTimeout(r,100));win.setContentSize(1280,800);await new Promise(r=>setTimeout(r,140));fs.writeFileSync(path.join(out,'room.png'),(await win.webContents.capturePage()).toPNG());
 const views=await run(`(async()=>{const {drawStorageRobot,drawRobotPortrait}=await import('./src/robot-art.mjs');const {directionVector}=await import('./src/player-motion.mjs');const canvas=document.createElement('canvas');canvas.width=320;canvas.height=150;const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;c.fillStyle='#40564c';c.fillRect(0,0,320,150);for(let i=0;i<8;i++){const x=20+i*40,y=85,v=directionVector(i);c.fillStyle='#35493d';c.fillRect(i*40+1,2,38,108);drawStorageRobot(c,{x,y},{roomX:x+v[0]*40,roomY:y+v[1]*40},.5,true);c.fillStyle='#e3d7af';c.font='8px monospace';c.fillText(String(i),x-2,100);}drawStorageRobot(c,{x:40,y:143},{roomX:40,roomY:143},.5,false);const big=document.createElement('canvas');big.width=960;big.height=450;const b=big.getContext('2d');b.imageSmoothingEnabled=false;b.drawImage(canvas,0,0,960,450);return big.toDataURL('image/png');})()`);
 fs.writeFileSync(path.join(out,'robot-facings.png'),Buffer.from(views.split(',')[1],'base64'));
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({details,views:9,errors},null,2));if(errors.length)throw Error(errors.join('\n'));app.exit(0);
 }catch(e){fs.writeFileSync(path.join(out,'error.txt'),String(e.stack)+'\n'+errors.join('\n'));app.exit(1);}
});
