// Isolated real-Electron audit of gameplay head clearance. Never reads personal saves.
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
  const {playerModelFor,directionVector}=await import('./src/player-motion.mjs');
  const playerMotion=playerModelFor({device:0});
  if(!playerMotion.gameplayScale)throw Error('Gameplay rig missing');
  const {WOW_EXPLORER_ACTIONS}=await import('./src/wow-explorer-rebind.mjs');
  for(const key of Object.keys(WOW_EXPLORER_ACTIONS)){
   if(!playerMotion.clips[key]?.bootRoll)throw Error('Missing reviewed clip '+key);
  }
  const {DEFAULT_APPEARANCE}=await import('./src/appearance.mjs');
  const {loadHumanoidArt}=await import('./src/humanoid-hd.mjs');await loadHumanoidArt();



  const pm=await import('./src/player-motion.mjs');

  const actor={device:0,hp:100,profileId:'test',appearance:DEFAULT_APPEARANCE,equipment:{}};
  const audit={};
  const sub=(a,b)=>a.map((x,i)=>x-b[i]),len=v=>Math.hypot(...v);
  for(const [action,clip] of Object.entries(playerMotion.clips)){
   let max=0,min=Infinity,jump=0,rise=0,samples=0;
   for(const heightLevel of [1,2,3,4,5])for(let d=0;d<8;d++){
    const [faceX,faceY]=directionVector(d);
    let last;
    for(let i=0;i<=2*(clip.loop?clip.length:clip.length-1);i++){
     const pose=pm.playerPose({...actor,appearance:{...DEFAULT_APPEARANCE,heightLevel},faceX,faceY,animationAction:action,playerFrame:i/2,dashTime:action==='dash'?.1:0},0);
     const collar=pose.shoulderL.map((v,j)=>(v+pose.shoulderR[j])/2);
     const delta=sub(pose.head,collar);
     if(!Number.isFinite(len(delta)))throw Error(action);
     min=Math.min(min,len(delta));max=Math.max(max,len(delta));rise=Math.max(rise,delta[2]);
     if(last)jump=Math.max(jump,len(sub(delta,last)));
     last=delta;samples++;
    }
   }
   if(max>6.650001)throw Error('Excess head clearance '+action+' '+max);
   audit[action]={min,max,jump,rise,samples};
  }
  return {audit};
 })()`);
 fs.writeFileSync(path.join(out,'head-audit.json'),JSON.stringify(result.audit,null,2));
 for(const [k,r] of Object.entries(result.audit))console.log(k,...[r.min,r.max,r.jump].map(v=>v.toFixed(1)));
 app.exit(errors.length?1:0);
}).catch(e=>{console.error(e);app.exit(1)});
