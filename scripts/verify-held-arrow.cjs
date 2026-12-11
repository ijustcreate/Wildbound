const {app,BrowserWindow}=require('electron');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),out=path.join(root,'test-output','held-arrow');
fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(out,'profile-')));
app.commandLine.appendSwitch('mute-audio');
app.disableHardwareAcceleration();
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,webPreferences:{contextIsolation:true}});
 win.webContents.setAudioMuted(true);
 await win.loadFile(path.join(root,'index.html'));
 await win.webContents.executeJavaScript('window.wildboundBoot.ready');
 const result=await win.webContents.executeJavaScript(`(async()=>{
  const {drawPlayer,playerMotion,directionVector}=await import('./src/player-motion.mjs');
  const {DEFAULT_APPEARANCE}=await import('./src/appearance.mjs');
  const {loadHumanoidArt}=await import('./src/humanoid-hd.mjs');await loadHumanoidArt();
  const canvas=document.createElement('canvas');canvas.width=1280;canvas.height=900;
  const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;c.fillStyle='#24433c';c.fillRect(0,0,1280,900);
  const actions=['idle','walk','run','draw','ranged'];let renders=0;
  for(let row=0;row<actions.length;row++)for(let d=0;d<8;d++){
   const action=actions[row],[faceX,faceY]=directionVector(d);
   const actor={faceX,faceY,hp:100,appearance:DEFAULT_APPEARANCE,inventory:[{type:'arrow',qty:10}],equipment:{hand1:'bow',back:'starter_quiver'},animationAction:action,playerFrame:playerMotion.clips[action].length*.4};
   c.fillStyle='#ead8a8';c.font='12px monospace';c.fillText(action+' '+['S','SW','W','NW','N','NE','E','SE'][d],d*160+12,row*180+16);
   c.save();c.translate(d*160+72,row*180+160);c.scale(3,3);drawPlayer(c,actor,.2,playerMotion);c.restore();
   c.save();c.translate(d*160+140,row*180+160);drawPlayer(c,actor,.2,playerMotion);c.restore();renders+=2;
   for(let frame=0;frame<playerMotion.clips[action].length;frame+=.5){actor.playerFrame=frame;c.save();c.beginPath();c.rect(0,0,0,0);c.clip();drawPlayer(c,actor,.2,playerMotion);c.restore();renders++;}
  }
  return {png:canvas.toDataURL().split(',')[1],renders};
 })()`);
 const label=process.argv[2]||'after';
 fs.writeFileSync(path.join(out,label+'.png'),Buffer.from(result.png,'base64'));
 console.log(JSON.stringify({renders:result.renders,path:path.join(out,label+'.png')}));app.exit(0);
}).catch(e=>{console.error(e);app.exit(1);});
