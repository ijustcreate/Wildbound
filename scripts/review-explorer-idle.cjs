// Isolated real-Electron review of timed player idles. Never reads personal saves.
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



  const {Animator}=await import('./src/animation.mjs');
  const animator=new Animator({});
  const canvas=document.createElement('canvas');canvas.width=1100;canvas.height=6*200;
  const c=canvas.getContext('2d');c.fillStyle='#1a2825';c.fillRect(0,0,canvas.width,canvas.height);
  const snapshots=[0,3.2,7.2,30,50,70].flatMap((start,r)=>[0,.24,.46,.68,.9].map(f=>Math.round(15*(start+[3.2,4,2.8,3.2,3.2,3.2][r]*f))));
  for(let i=0;i<2;i++){
   const [faceX,faceY]=directionVector(i*2);
   const actor={id:10+i,sprite:'player',device:0,x:0,y:0,hp:100,faceX,faceY,profileId:'test',appearance:DEFAULT_APPEARANCE,equipment:i?{chest:'arena_red_jacket',feet:'boots',shoulders:'shoulder_armor'}:{}};
   for(let frame=0;frame<=1100;frame++){
    const t=frame/15,index=snapshots.indexOf(frame);
    if(index<0){
     animator.locomotionHistory.sample(actor,t,'idle',0);
     continue;
    }
    c.save();c.translate(55+(i*5+index%5)*110,170+Math.floor(index/5)*200);c.scale(3.3,3.3);
    animator.draw(c,actor,t,48);c.restore();
    const elapsed=animator.locomotionHistory.samples.get(actor.id)?.presentation.idleSeconds;
    if(elapsed!==t)throw Error('Idle clock mismatch '+elapsed+' at '+t);
   }
   animator.draw(c,{...actor,moving:true,step:1},74,48);
   if(animator.locomotionHistory.samples.get(actor.id).presentation.idleSeconds!==null)throw Error('Still idle');
  }
  return canvas.toDataURL().split(',')[1]
 })()`);
 fs.writeFileSync(path.join(out,'idle.png'),Buffer.from(result,'base64'));
 console.log({errors});app.exit(errors.length?1:0);
}).catch(e=>{console.error(e);app.exit(1)});

