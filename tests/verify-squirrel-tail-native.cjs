const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path');
const root=process.cwd(),out=path.join(root,'test-output','squirrel-tail-underside');fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(out,'profile-')));app.disableHardwareAcceleration();
const label=process.argv.includes('--before')?'before':'after';
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,webPreferences:{offscreen:true,backgroundThrottling:false}});w.webContents.setAudioMuted(true);let errors=[];
 w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 try{
 await w.loadFile(path.join(root,'tests','felix-arcade-checkpoints.browser.html'));
 const report=await w.webContents.executeJavaScript(`(async()=>{
 const {defaultSquirrelMouseMotion,drawSquirrelMouse}=await import('../src/squirrel-mouse-motion.mjs');const {directionVector}=await import('../src/player-motion.mjs');
 const m=defaultSquirrelMouseMotion(),canvas=document.createElement('canvas'),cell=54;canvas.width=cell*8;canvas.height=cell*3;let c=canvas.getContext('2d');c.imageSmoothingEnabled=false;const clips=['idle','scamper','idle_groom'],checks=[];
 for(const [j,clip] of clips.entries())for(let d=0;d<8;d++){let [faceX,faceY]=directionVector(d);c.save();c.translate(d*cell+cell/2,j*cell+cell-7);drawSquirrelMouse(c,{hp:22,faceX,faceY,animationAction:clip,poseTime:.27},.12,m);c.restore();checks.push({clip,d});}
 return {encoded:canvas.toDataURL(),checks};
 })()`);
 fs.writeFileSync(path.join(out,label+'.png'),Buffer.from(report.encoded.split(',')[1],'base64'));delete report.encoded;
 if(errors.length)throw Error(errors.join('\n'));fs.writeFileSync(path.join(out,label+'-report.json'),JSON.stringify({...report,errors},null,2));app.exit(0);
 }catch(e){console.error(e,errors);app.exit(1)}
});
