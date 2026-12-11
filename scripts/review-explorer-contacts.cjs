// Isolated real-Electron review of slash and landing layers. Never reads personal saves.
const {app,BrowserWindow}=require('electron');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),out=path.join(root,'test-output','native-wardrobe');
const appRoot=path.resolve(process.argv[2]||root);
fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(out,'profile-')));
app.commandLine.appendSwitch('mute-audio');
app.disableHardwareAcceleration();
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,webPreferences:{contextIsolation:true}});
 win.webContents.setAudioMuted(true);
 const errors=[];win.webContents.on('render-process-gone',(_e,d)=>errors.push(d.reason));
 await win.loadFile(path.join(appRoot,'index.html'));
 await win.webContents.executeJavaScript('window.wildboundBoot.ready');
 const result=await win.webContents.executeJavaScript(`(async()=>{
  const {drawPlayer,playerModelFor,directionVector}=await import('./src/player-motion.mjs');
  const playerMotion=playerModelFor({device:0});
  if(!playerMotion.gameplayScale)throw Error('Gameplay rig missing');
  const {WOW_EXPLORER_ACTIONS}=await import('./src/wow-explorer-rebind.mjs');
  for(const key of Object.keys(WOW_EXPLORER_ACTIONS)){
   if(!playerMotion.clips[key]?.bootRoll)throw Error('Missing reviewed clip '+key);
  }
  const {DEFAULT_APPEARANCE}=await import('./src/appearance.mjs');
  const {loadHumanoidArt}=await import('./src/humanoid-hd.mjs');await loadHumanoidArt();


  const {renderLayers}=await import('./src/render-order.mjs');
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=8*160;
  const c=canvas.getContext('2d');c.fillStyle='#1a2825';c.fillRect(0,0,canvas.width,canvas.height);
  let checks=0;
  for(const action of ['slash','land'])for(const equipped of [false,true]){
   const equipment=equipped?{chest:'arena_red_jacket',shoulders:'shoulder_armor',feet:'boots',pants:'ranger_pants'}:{};
   const frames=action==='slash'?[10,11]:[5,6];
   for(let d=0;d<8;d++)for(let frame=0;frame<playerMotion.clips[action].length;frame++){
    const [faceX,faceY]=directionVector(d);
    const actor={device:0,hp:100,faceX,faceY,profileId:'test',appearance:DEFAULT_APPEARANCE,equipment,animationAction:action,playerFrame:frame};
    const row=(equipped?4:0)+(action==='land'?2:0)+frames.indexOf(frame);
    c.save();c.translate(64+d*128,frames.includes(frame)?146+row*160:-400);c.scale(3.3,3.3);
    drawPlayer(c,actor,.2);c.restore();
    const order=renderLayers(playerMotion,d),head=order.indexOf('Head shape');
    if(head<0||order.indexOf('Head and headwear')<head)throw Error('Missing head');
    for(const side of ['L','R']){
     const sleeve=Math.max(order.indexOf('Upper arm '+side),order.indexOf('Arm '+side));
     if(sleeve<0||sleeve>head)throw Error([action,frame,d,side,order].join(' '));
    }
    checks++;
   }
  }
  return {png:canvas.toDataURL().split(',')[1],checks}
 })()`);
 fs.writeFileSync(path.join(out,'contacts.png'),Buffer.from(result.png,'base64'));
 console.log({checks:result.checks,errors});app.exit(errors.length?1:0);
}).catch(e=>{console.error(e);app.exit(1)});
